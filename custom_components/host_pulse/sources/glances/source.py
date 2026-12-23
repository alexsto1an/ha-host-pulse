"""Reads one Glances server: what to ask it for, how often, and what to do while it is slow."""

from __future__ import annotations

import asyncio
from collections.abc import Mapping
from dataclasses import replace
from functools import partial
import logging
import time
from typing import Any, ClassVar, override

from homeassistant.const import (
    CONF_HOST,
    CONF_PASSWORD,
    CONF_PORT,
    CONF_SSL,
    CONF_USERNAME,
    CONF_VERIFY_SSL,
)
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from ...model import Container, Reading
from ..base import CONTAINERS, UPTIME, Ask, Found, Source
from .api import GlancesClient, GlancesError
from .reader import Reader, cores, memory_size, processes, unmeasured

_LOGGER = logging.getLogger(__name__)

DEFAULT_PORT = 61208
DEFAULT_USERNAME = "glances"

FAST = ["cpu", "percpu", "mem", "network"]
# As often as the fast ones while a card is open, but a reading hardly waits for them
LIVE = ["diskio", "sensors", "gpu", "memswap", "load"]
SLOW = ["uptime", "fs"]
# On Windows, Glances can need half a minute to go through the processes. It is asked for them only
# when somebody wants them, and nothing else waits.
COUNT = "processcount"
PROCESSES_TIMEOUT = 120
# Disks, temperatures and the like change slowly, even while watched.
SLOW_SECONDS = 10
# Containers and the number of processes, also for the sensors
MINUTE_SECONDS = 55
# How long a reading waits for the slow plugins; what comes later is in the next one
PATIENCE = 1
LIVE_PATIENCE = 0.3
LIMITS_SECONDS = 3600
# Glances keeps a processor sample for up to 2 seconds
RESAMPLE_SECONDS = 2.2
# Files that Docker lends every container
LENT = {"/etc/hosts", "/etc/hostname", "/etc/resolv.conf"}


async def get_measured(client: GlancesClient, names: list[str]) -> dict[str, Any]:
    """The plugins' answers, asking once more when the processor's sample was empty."""
    raw = await client.get_plugins(names)
    if unmeasured(raw):
        await asyncio.sleep(RESAMPLE_SECONDS)
        again = await client.get_plugins(["cpu", "percpu"])
        raw |= {k: v for k, v in again.items() if not unmeasured({k: v})}
    return raw


def system_name(system: Mapping[str, Any], reading: Reading) -> str | None:
    """The machine's system: "Debian 13"."""
    distro = str(system.get("linux_distro") or "").strip()
    other = f"{system.get('os_name') or ''} {system.get('os_version') or ''}".strip()
    paths = {disk.path for disk in reading.disks}
    if paths & LENT and "/etc/os-release" not in paths:
        # Glances runs in a container and names that container's system
        distro, other = "", str(system.get("os_name") or "")
    return distro or other or None


class GlancesSource(Source):
    """One Glances server."""

    kind: ClassVar[str] = "glances"
    title: ClassVar[str] = "Glances"

    def __init__(self, hass: HomeAssistant, where: Mapping[str, Any]) -> None:
        super().__init__(hass, where)
        self.client = GlancesClient(
            async_get_clientsession(hass, verify_ssl=where.get(CONF_VERIFY_SSL, True)),
            where[CONF_HOST],
            where[CONF_PORT],
            ssl=where.get(CONF_SSL, False),
            username=where.get(CONF_USERNAME),
            password=where.get(CONF_PASSWORD),
        )
        self.reader: Reader | None = None
        self._reader_at = 0.0
        self._raw: dict[str, Any] = {}
        self._slow_at = float("-inf")
        self._minute_at = float("-inf")
        self._late: dict[str, asyncio.Task[Any]] = {}

    @property
    @override
    def url(self) -> str:
        return self.client.url

    @property
    @override
    def software(self) -> str | None:
        return f"Glances {self.client.version}" if self.client.version else None

    @override
    async def find(self) -> Found:
        await self.client.connect()
        assert self.client.version is not None
        raw = await get_measured(self.client, [*FAST, *LIVE, *SLOW, CONTAINERS])
        reader = Reader(self.client.version, await self.client.get("all/limits"))
        reading = reader.read(raw, time.time())
        if COUNT in self.client.plugins:
            # Can be chosen; the number itself isn't worth the wait here
            reading = replace(reading, processes=0)
        system = await self.client.get("system")
        system = system if isinstance(system, Mapping) else {}
        hostname = str(system.get("hostname") or "").split(".")[0]
        return Found(reading, hostname or None, system_name(system, reading))

    @override
    async def read(self, ask: Ask) -> Reading:
        now = time.monotonic()
        reader = await self._get_reader(now)
        self._ask_slow(now, ask)
        # With a card open the next reading is as near as a second try
        get = self.client.get_plugins if ask.watched else partial(get_measured, self.client)
        raw = await get(FAST)
        for name in FAST:
            self._raw.pop(name, None)
        self._raw.update(raw)
        fresh = await self._collect(
            PATIENCE if now in (self._slow_at, self._minute_at) else LIVE_PATIENCE
        )
        reading = reader.read(self._raw, time.time())
        return replace(reading, fresh=fresh & {CONTAINERS, UPTIME}, rough=unmeasured(raw))

    def _ask_slow(self, now: float, ask: Ask) -> None:
        """Ask for what changes slowly, if it is time and it isn't still on its way."""
        names = [*LIVE]
        if now - self._slow_at >= SLOW_SECONDS - 1 or ask.again:
            self._slow_at = now
            names += SLOW
        if now - self._minute_at >= MINUTE_SECONDS:
            self._minute_at = now
            names.append(CONTAINERS)
            if ask.processes:
                names.append(COUNT)
        for name in names:
            if self._has(name) and name not in self._late:
                timeout = {"timeout": PROCESSES_TIMEOUT} if name == COUNT else {}
                self._late[name] = self.hass.async_create_background_task(
                    self.client.get(name, **timeout), f"Glances {self.client.url} {name}"
                )

    async def _collect(self, patience: float) -> frozenset[str]:
        """Take the slow answers that are here, and say which."""
        if self._late and patience:
            await asyncio.wait(self._late.values(), timeout=patience)
        taken = set()
        for name, task in list(self._late.items()):
            if not task.done():
                continue
            del self._late[name]
            answer = None
            if not task.cancelled():
                try:
                    answer = task.result()
                except GlancesError as err:
                    _LOGGER.debug("No %s from Glances: %s", name, err)
            if answer is None:
                self._raw.pop(name, None)
            else:
                self._raw[name] = answer
                taken.add(name)
        return frozenset(taken)

    @override
    def lost(self) -> None:
        for task in self._late.values():
            task.cancel()
        self._late.clear()
        self._minute_at = float("-inf")
        # It may come back as another version, with other limits
        self.reader = None

    async def _get_reader(self, now: float) -> Reader:
        if self.reader is None or now - self._reader_at > LIMITS_SECONDS:
            await self.client.connect()
            assert self.client.version is not None
            self.reader = Reader(self.client.version, await self.client.get("all/limits"))
            self._reader_at = now
        return self.reader

    @override
    async def history(self, seconds: int, now: float) -> list[dict[str, Any]]:
        """Glances knows more than was read here when something else asked it, but only of a few
        series."""
        if self.reader is None:
            return []
        tail = f"?nb={seconds}" if self.reader.version >= 5 else f"/{seconds}"
        try:
            names = [n for n in ("cpu", "mem", "network", "diskio") if self._has(n)]
            answers = await asyncio.gather(
                *(self.client.get(f"{name}/history{tail}") for name in names)
            )
            return self.reader.history(dict(zip(names, answers, strict=True)), now)
        except (GlancesError, TypeError, ValueError, IndexError, AttributeError) as err:
            _LOGGER.debug("No history from Glances: %s", err)
            return []

    @override
    async def containers(self) -> list[Container] | None:
        if not self.client.plugins:
            raise GlancesError("Glances hasn't answered yet")
        if not self._has(CONTAINERS):
            return None
        answer = await self.client.get(CONTAINERS)
        if answer is None:
            raise GlancesError("Glances didn't tell about its containers")
        self._raw[CONTAINERS] = answer
        reader = self.reader or Reader(self.client.version or 5)
        return reader.containers(answer, cores(self._raw), memory_size(self._raw))

    @override
    async def processes(self) -> list[dict[str, Any]]:
        """May take half a minute."""
        if not self._has("processlist"):
            return []
        listed = await self.client.get("processlist/top/40", PROCESSES_TIMEOUT)
        return processes(listed, cores(self._raw))

    def _has(self, plugin: str) -> bool:
        return plugin in self.client.plugins
