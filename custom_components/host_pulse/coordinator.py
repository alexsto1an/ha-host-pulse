"""Keeps one machine's readings: every minute for sensors, every 2 seconds while a card is open."""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import replace
from datetime import timedelta
from itertools import pairwise
import logging
import time
from typing import Any, override

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .const import CONF_MACHINE, DOMAIN, GLANCED, HISTORY_SECONDS, OFFLINE, UNWATCHED, WATCHED
from .containers import Containers
from .events import Events
from .model import Reading
from .sources import Ask, Source, SourceAuthError, SourceError
from .sources.base import CONTAINERS, UPTIME

_LOGGER = logging.getLogger(__name__)

# How often the sensors wait for a better reading while a card is open
PUT_OFF = 3
# Sensors follow the slow pace even while a card makes the readings fast, or a card left open
# would fill the recorder.
SENSOR_SECONDS = UNWATCHED.total_seconds() - 5

type HostConfigEntry = ConfigEntry[HostCoordinator]


def recent(points: Sequence[dict[str, Any]], now: float) -> list[dict[str, Any]]:
    """What the graphs show, and the point before it, where the line comes from."""
    first = 0
    while first + 1 < len(points) and now - points[first + 1]["t"] >= HISTORY_SECONDS:
        first += 1
    return list(points[first:])


class HostCoordinator(DataUpdateCoordinator[Reading]):
    """One machine."""

    config_entry: HostConfigEntry

    def __init__(self, hass: HomeAssistant, entry: HostConfigEntry, source: Source) -> None:
        super().__init__(
            hass,
            _LOGGER,
            config_entry=entry,
            name=f"{DOMAIN} {entry.title}",
            update_interval=UNWATCHED,
        )
        self.source = source
        # When it last answered; None until it has
        self.seen: float | None = None
        # Whether this reading is one the sensors should take
        self.sensors_due = True
        self._sensors_at = float("-inf")
        # How many readings the sensors have let pass, waiting for a measured one
        self._put_off = 0
        self._history: list[dict[str, Any]] = []
        self._cards = 0
        self._calm = 0
        self.containers = Containers(hass, entry, self.read_containers)
        self.events = Events(hass, entry.entry_id)

    @property
    def interval(self) -> float:
        """Seconds until the next reading, as cards should expect it."""
        return self._watched.total_seconds()

    @property
    def _watched(self) -> timedelta:
        """The pace with cards open: the calm one only while all of them are content with it."""
        return GLANCED if self._cards and self._cards == self._calm else WATCHED

    @callback
    def watch(self, update: CALLBACK_TYPE, calm: bool = False) -> CALLBACK_TYPE:
        """Follow the machine for a card; readings come fast until the last card leaves."""
        self._cards += 1
        self._calm += calm
        self._pace()
        stop = self.async_add_listener(update)

        @callback
        def leave() -> None:
            self._cards -= 1
            self._calm -= calm
            self._pace()
            stop()

        return leave

    @callback
    def _pace(self, offline: bool = False) -> None:
        if not self._cards:
            self.update_interval = UNWATCHED
        else:
            self.update_interval = OFFLINE if offline else self._watched

    def fresh(self) -> bool:
        """Whether readings already come fast, and the last one is recent."""
        return (
            self._cards > 1
            and self.last_update_success
            and self.seen is not None
            and time.time() - self.seen < self.interval * 2
        )

    @override
    async def _async_update_data(self) -> Reading:
        now = time.monotonic()
        ask = Ask(
            watched=bool(self._cards),
            again=not self.last_update_success,
            processes="processes" in self.config_entry.options.get(CONF_MACHINE, []),
        )
        try:
            reading = await self.source.read(ask)
        except SourceAuthError as err:
            self._lost()
            raise ConfigEntryAuthFailed(str(err)) from err
        except SourceError as err:
            self._lost()
            self.events.failed()
            raise UpdateFailed(str(err)) from err
        reading = replace(reading, gap=not self.last_update_success)
        self.seen = reading.at
        if CONTAINERS in reading.fresh:
            self.containers.take(reading.containers)
            self._note_containers()
        if UPTIME in reading.fresh and reading.uptime is not None:
            self.events.started(reading.uptime)
        self.events.answered(reading)
        self._history.append(reading.point())
        self._history = recent(self._history, reading.at)
        due = self._put_off or now - self._sensors_at >= SENSOR_SECONDS
        self.sensors_due = bool(due or not self.last_update_success)
        if self.sensors_due and self._cards and self._put_off < PUT_OFF and reading.rough:
            # The next one is moments away, and likely better
            self._put_off += 1
            self.sensors_due = False
        elif self.sensors_due:
            self._put_off = 0
            self._sensors_at = now
        self._pace()
        return reading

    def _lost(self) -> None:
        self.source.lost()
        self.containers.lost()
        self._pace(offline=True)

    async def history(self) -> list[dict[str, Any]]:
        """The last two minutes: what was read here, and what the machine remembers in between.

        While no card is open that is a reading a minute.
        """
        own = list(self._history)
        now = time.time()
        theirs = await self.source.history(HISTORY_SECONDS, now)
        times = [p["t"] for p in own]
        near = self.interval * 1.5
        # What it noted while it couldn't be reached would shorten the gap in some graphs only
        gaps = [(a["t"], b["t"]) for a, b in pairwise(own) if b.get("gap")]
        points = [
            p
            for p in theirs
            if all(abs(p["t"] - t) > near for t in times)
            and not any(start < p["t"] < end for start, end in gaps)
        ]
        return recent(sorted([*points, *own], key=lambda p: p["t"]), now)

    async def read_containers(self) -> None:
        """Read them now, for a card."""
        self.containers.take(await self.source.containers())
        self._note_containers()

    def _note_containers(self) -> None:
        self.events.containers(self.containers.stops(), self.containers.listed)

    async def forget_container(self, name: str) -> None:
        """Leave out one that was removed for good."""
        await self.containers.forget(name)
        self._note_containers()

    async def busiest(self) -> list[dict[str, Any]]:
        """The busiest processes, for a card that has its details open."""
        return await self.source.processes()
