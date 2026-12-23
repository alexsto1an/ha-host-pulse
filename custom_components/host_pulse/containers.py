"""A machine's containers, and the ones that stopped: Glances only lists those that are running."""

from __future__ import annotations

import asyncio
from collections.abc import Awaitable, Callable
from dataclasses import asdict, dataclass, replace
import re
import time
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .const import DOMAIN, GLANCED, OFFLINE
from .model import Container
from .sources import SourceAuthError, SourceError

# Seconds one has to be missing: an update takes it away for a moment
CONFIRM = 20
# One that ran for less than this did its job, or was only tried out
BRIEF = 600
FORGET = 7 * 86400
SAVE_SECONDS = 1800


@dataclass(slots=True)
class Known:
    """One that has been seen running."""

    first: float
    seen: float
    stopped: float | None = None
    image: str | None = None


def began(c: Container, now: float) -> float:
    """When it started, as far as Glances tells; version 4 only says "5 mins" or "3 days"."""
    if c.started:
        return min(now, c.started)
    young = not c.up or re.search(r"now|sec|min", c.up)
    return now if young else now - BRIEF


def storage(hass: HomeAssistant, entry_id: str) -> Store[dict[str, Any]]:
    return Store(hass, 1, f"{DOMAIN}.{entry_id}")


class Containers:
    """Follows one machine's containers."""

    def __init__(
        self, hass: HomeAssistant, entry: ConfigEntry, read: Callable[[], Awaitable[Any]]
    ) -> None:
        self._hass = hass
        self._entry = entry
        # Reads them and hands them to `take`
        self._read = read
        self._store = storage(hass, entry.entry_id)
        self._known: dict[str, Known] = {}
        self._listed: dict[str, Container] = {}
        # Missing, but not for long enough: what they were, and since when
        self._held: dict[str, tuple[Container, float]] = {}
        self._updates: list[CALLBACK_TYPE] = []
        self._task: asyncio.Task[None] | None = None
        self._saved_at = 0.0
        # Whether the machine has a container engine; None until it has told
        self.there: bool | None = None
        self.online = False
        self.seen: float | None = None

    @property
    def watched(self) -> bool:
        return bool(self._updates)

    async def load(self) -> None:
        for name, known in ((await self._store.async_load()) or {}).items():
            self._known[name] = Known(**known)

    async def close(self) -> None:
        """Stop reading them, and keep what is known."""
        if self._task:
            self._task.cancel()
            self._task = None
        await self.save()

    async def save(self) -> None:
        self._saved_at = time.time()
        await self._store.async_save(self._data())

    def _data(self) -> dict[str, Any]:
        return {name: asdict(known) for name, known in self._known.items()}

    @callback
    def take(self, found: list[Container] | None) -> None:
        """What Glances lists now; None without a container engine."""
        now = time.time()
        self.there = found is not None
        self.online = True
        self.seen = now
        before = self._listed
        self._listed = {c.name: c for c in found or []}
        changed = False
        for c in self._listed.values():
            self._held.pop(c.name, None)
            known = self._known.get(c.name)
            if c.alive:
                if known is None:
                    known = self._known[c.name] = Known(began(c, now), now)
                    changed = True
                elif known.stopped is not None:
                    known.stopped = None
                    changed = True
                known.seen = now
                known.image = c.image
            elif known is not None and known.stopped is None:
                known.stopped = known.seen
                changed = True
        for name, known in list(self._known.items()):
            if name in self._listed:
                continue
            if known.stopped is not None:
                if now - known.stopped > FORGET:
                    del self._known[name]
                    changed = True
                continue
            if name in before and name not in self._held:
                self._held[name] = (before[name], now)
            if name in self._held and now - self._held[name][1] < CONFIRM:
                continue
            self._held.pop(name, None)
            if known.seen - known.first < BRIEF:
                del self._known[name]
            else:
                known.stopped = known.seen
            changed = True
        if changed or now - self._saved_at > SAVE_SECONDS:
            self._hass.async_create_task(self.save())
        else:
            # When each was last seen; written when Home Assistant stops, or with the next one above
            self._store.async_delay_save(self._data, SAVE_SECONDS)
        self._tell()

    @callback
    def lost(self) -> None:
        """The machine doesn't answer, which says nothing about its containers."""
        if self.online:
            self.online = False
            self._tell()

    async def forget(self, name: str) -> None:
        """Leave out one that was removed for good."""
        known = self._known.get(name)
        if known is None or known.stopped is None:
            return
        del self._known[name]
        await self.save()
        self._tell()

    def rows(self) -> list[dict[str, Any]] | None:
        """All of them for a card, by name; None without a container engine or before it told."""
        if not self.there:
            return None
        rows = [*self._listed.values(), *(c for c, _ in self._held.values())]
        rows += [
            Container(name=name, status="stopped", running=False, image=known.image)
            for name, known in self._known.items()
            if known.stopped is not None and name not in self._listed
        ]
        stops = self.stops()
        return [
            asdict(replace(c, stopped=stops.get(c.name)))
            for c in sorted(rows, key=lambda c: c.name.lower())
        ]

    def stops(self) -> dict[str, float | None]:
        """When each one that was seen running stopped; None for those that run."""
        return {name: known.stopped for name, known in self._known.items()}

    @property
    def listed(self) -> list[Container]:
        return list(self._listed.values())

    def _tell(self) -> None:
        for update in list(self._updates):
            update()

    @callback
    def watch(self, update: CALLBACK_TYPE) -> CALLBACK_TYPE:
        """Follow them for a card; they are read often until the last card leaves."""
        self._updates.append(update)
        if self._task is None or self._task.done():
            self._task = self._entry.async_create_background_task(
                self._hass, self._follow(), f"{DOMAIN} containers"
            )

        @callback
        def leave() -> None:
            self._updates.remove(update)
            if not self._updates and self._task:
                self._task.cancel()
                self._task = None

        return leave

    async def _follow(self) -> None:
        while True:
            try:
                await self._read()
            except SourceAuthError:
                # Home Assistant asks for the password; until then it isn't tried again
                self.lost()
                return
            except SourceError:
                self.lost()
            await asyncio.sleep((GLANCED if self.online else OFFLINE).total_seconds())
