"""What happened to a machine: when it was off, what stopped, what was full or busy for long.

Each is kept once, with its start and its end; one without an end is still going on.
"""

from __future__ import annotations

import asyncio
from collections.abc import Iterable, Mapping
from dataclasses import asdict, dataclass
from enum import StrEnum
import time
from typing import Any

from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .const import DOMAIN
from .model import Container, Level, ProbeKind, Reading
from .power import Unit

KEEP_SECONDS = 30 * 86400
KEEP = 500
SAVE_SECONDS = 1800
# A failed reading can be a hiccup; one more after this long isn't
OUTAGE_SECONDS = 45
# Containers need a moment to start after the machine did
GRACE = 300
# A boot time is the reading's time without the uptime, and that can be a reading old
BOOT_SLACK = 120
# With less known than this, nobody can say whether it stayed busy
BLIND_SECONDS = 170


class Kind(StrEnum):
    OFFLINE = "offline"
    RESTART = "restart"
    STOPPED = "stopped"
    UNHEALTHY = "unhealthy"
    RESTARTING = "restarting"
    DISK = "disk"
    MEMORY = "memory"
    PROCESSOR = "processor"
    TEMPERATURE = "temperature"
    # What the machine's UPS says
    BATTERY = "battery"
    BATTERY_LOW = "battery_low"
    BATTERY_OLD = "battery_old"


# NUT's word for each thing a UPS can be up to
POWER = {Kind.BATTERY: "OB", Kind.BATTERY_LOW: "LB", Kind.BATTERY_OLD: "RB"}

# Seconds it has to last to count, and seconds it has to be over to have ended
PATIENCE: dict[Kind, tuple[float, float]] = {
    Kind.UNHEALTHY: (OUTAGE_SECONDS, 60),
    Kind.RESTARTING: (OUTAGE_SECONDS, 60),
    Kind.DISK: (OUTAGE_SECONDS, 1800),
    Kind.MEMORY: (300, 180),
    Kind.PROCESSOR: (600, 180),
    Kind.TEMPERATURE: (180, 180),
}
# A dip this short doesn't mean it was over before it counted
DIP = 60
# What is only true while it is being watched
PASSING = (Kind.MEMORY, Kind.PROCESSOR, Kind.TEMPERATURE)

type Key = tuple[Kind, str | None]


@dataclass(slots=True)
class Event:
    kind: Kind
    start: float
    end: float | None = None
    # The container, the disk's path, the sensor or the UPS
    name: str | None = None
    # The highest percentage, or temperature in Celsius; on battery, the lowest charge
    value: float | None = None
    # Already so when the machine was first looked at: it began before `start`
    before: bool = False
    # The machine started anew while it was offline: when
    booted: float | None = None
    # A container that didn't come back, and was taken off the list
    gone: bool = False

    @property
    def key(self) -> Key:
        return self.kind, self.name


def events_storage(hass: HomeAssistant, entry_id: str) -> Store[dict[str, Any]]:
    return Store(hass, 1, f"{DOMAIN}.{entry_id}.events")


class Events:
    """Keeps one machine's."""

    def __init__(self, hass: HomeAssistant, entry_id: str) -> None:
        self._hass = hass
        self._store = events_storage(hass, entry_id)
        # Oldest first
        self._all: list[Event] = []
        # True, but not for long enough to count: since when, and the highest value
        self._early: dict[Key, tuple[float, float | None]] = {}
        # Not so right now, but not for long enough to be over: since when
        self._over: dict[Key, float] = {}
        # When it began to keep them, and when the machine last answered
        self.since: float | None = None
        self.seen: float | None = None
        # When the machine started, and when it told so
        self._boot: float | None = None
        self._boot_told = 0.0
        self._failing: float | None = None
        self._updates: list[CALLBACK_TYPE] = []
        self._saved_at = 0.0
        self._telling = False

    async def load(self) -> None:
        if data := await self._store.async_load():
            self.since, self.seen = data["since"], data["seen"]
            self._boot, self._boot_told = data["boot"], data["boot_told"]
            self._all = [Event(**{**e, "kind": Kind(e["kind"])}) for e in data["events"]]

    async def save(self) -> None:
        self._saved_at = time.time()
        await self._store.async_save(self._data())

    def _data(self) -> dict[str, Any]:
        return {
            "since": self.since,
            "seen": self.seen,
            "boot": self._boot,
            "boot_told": self._boot_told,
            "events": self.rows(),
        }

    def rows(self) -> list[dict[str, Any]]:
        return [asdict(e) for e in self._all]

    @callback
    def watch(self, update: CALLBACK_TYPE) -> CALLBACK_TYPE:
        """Hear of changes. The machine isn't read more often for it."""
        self._updates.append(update)
        return lambda: self._updates.remove(update)

    # What the machine does

    @callback
    def failed(self) -> None:
        """The machine didn't answer."""
        now = time.time()
        first = self.since is None
        self.since = self.since or now
        if self._open((Kind.OFFLINE, None)):
            return
        if self._failing is None:
            self._failing = now
        if first or now - self._failing >= OUTAGE_SECONDS:
            self._add(Event(Kind.OFFLINE, self.seen or self._failing, before=self.seen is None))
            self._lose_sight()

    @callback
    def answered(self, reading: Reading) -> None:
        """Take a reading."""
        now = reading.at
        first = self.since is None
        self.since = self.since or now
        self._failing = None
        if offline := self._open((Kind.OFFLINE, None)):
            self._end(offline, now)
        if self.seen and now - self.seen > BLIND_SECONDS:
            self._lose_sight()
        self.seen = now

        if reading.cpu:
            busy = reading.cpu.level is Level.CRITICAL
            self._judge((Kind.PROCESSOR, None), busy, now, reading.cpu.percent, first)
        if reading.memory:
            full = reading.memory.level is Level.CRITICAL
            self._judge((Kind.MEMORY, None), full, now, reading.memory.percent, first)
        heat = [p for p in reading.probes if p.kind is ProbeKind.TEMPERATURE]
        if heat:
            # The machine is hot once, however many sensors say so
            hot = max(heat, key=lambda p: (p.level is Level.CRITICAL, p.value))
            critical = hot.level is Level.CRITICAL
            self._judge((Kind.TEMPERATURE, None), critical, now, hot.value, first)
        if disks := {d.path: d for d in reading.disks if not d.hidden}:
            for path, disk in disks.items():
                full = disk.level is Level.CRITICAL
                self._judge((Kind.DISK, path), full, now, disk.percent, first)
            self._others((Kind.DISK,), disks, now)
        if now - self._saved_at > SAVE_SECONDS:
            self._hass.async_create_task(self.save())
        else:
            # When it was last seen; written when Home Assistant stops, or with the next save
            self._store.async_delay_save(self._data, SAVE_SECONDS)

    def _lose_sight(self) -> None:
        """Nobody knows how it went on with what passes by itself."""
        for key in [k for k in self._early if k[0] in PASSING]:
            del self._early[key]
            self._over.pop(key, None)
        for event in [e for e in self._all if e.end is None and e.kind in PASSING]:
            self._end(event, self.seen or event.start)

    @callback
    def started(self, uptime: int) -> None:
        """How long the machine has been up, as it says now."""
        now = time.time()
        boot, before, told = now - uptime, self._boot, self._boot_told
        self._boot, self._boot_told = boot, now
        if before is None or boot - before <= BOOT_SLACK or boot <= told - BOOT_SLACK:
            return
        offline = next((e for e in reversed(self._all) if e.kind is Kind.OFFLINE), None)
        if offline and offline.start - BOOT_SLACK <= boot <= (offline.end or now):
            offline.booted = boot
            self._changed()
        else:
            self._add(Event(Kind.RESTART, boot, boot))

    @callback
    def containers(
        self, stops: Mapping[str, float | None], listed: Iterable[Container] | None
    ) -> None:
        """When each container that ever ran stopped, if it did, and what is listed now."""
        now = time.time()
        for name, stopped in stops.items():
            event = self._open((Kind.STOPPED, name))
            if stopped is None:
                if event:
                    self._end(event, now)
            elif not event and not (self._boot and now - self._boot < GRACE):
                self._add(Event(Kind.STOPPED, stopped, name=name))
        for event in [e for e in self._all if e.kind is Kind.STOPPED and e.end is None]:
            if event.name not in stops:
                event.gone = True
                self._end(event, now)
        there = {c.name: c.status for c in listed or []}
        for name, status in there.items():
            for kind in (Kind.UNHEALTHY, Kind.RESTARTING):
                self._judge((kind, name), status == kind, now)
        self._others((Kind.UNHEALTHY, Kind.RESTARTING), there, now)

    @callback
    def power(self, unit: Unit | None) -> None:
        """What the machine's UPS says now; None when it has none. These begin and end at once."""
        now = time.time()
        for event in [e for e in self._all if e.end is None and e.kind in POWER]:
            if unit is None or event.name != unit.name:
                self._end(event, now)
        # Without a word from it, it is neither on mains nor on battery
        if unit is None or unit.status is None:
            return
        self.since = self.since or now
        for kind, word in POWER.items():
            event = self._open((kind, unit.name))
            if word not in unit.status:
                if event:
                    self._end(event, now)
                continue
            charge = None if kind is Kind.BATTERY_OLD else unit.charge
            if not event:
                self._add(Event(kind, now, name=unit.name, value=charge))
            elif charge is not None and (event.value is None or charge < event.value):
                told = event.value is None or round(charge) != round(event.value)
                event.value = charge
                if told:
                    self._changed()

    # Keeping them

    def _open(self, key: Key) -> Event | None:
        return next((e for e in reversed(self._all) if e.end is None and e.key == key), None)

    def _others(self, kinds: tuple[Kind, ...], there: Iterable[str], now: float) -> None:
        """What is no longer there isn't full or unhealthy either."""
        keys = {*self._early, *(e.key for e in self._all if e.end is None)}
        for key in keys:
            if key[0] in kinds and key[1] not in there:
                self._judge(key, False, now)

    def _judge(
        self, key: Key, true: bool, now: float, value: float | None = None, first: bool = False
    ) -> None:
        """Whether something is the case now. It begins and ends only once that lasted."""
        event = self._open(key)
        lasts, over = PATIENCE[key[0]]
        if not true:
            if not event and key not in self._early:
                return
            since = self._over.setdefault(key, now)
            if event and now - since >= over:
                self._end(event, since)
            elif not event and now - since >= DIP:
                del self._early[key], self._over[key]
            return
        self._over.pop(key, None)
        if event:
            if value is not None and value > (event.value or 0):
                told = round(value) != round(event.value or 0)
                event.value = value
                if told:
                    self._changed()
            return
        since, highest = self._early.get(key, (now, value))
        if value is not None:
            highest = max(value, highest or 0)
        self._early[key] = (since, highest)
        # What is full on the first look was so before
        before = first and key[0] is Kind.DISK
        if before or now - since >= lasts:
            del self._early[key]
            self._add(Event(key[0], since, name=key[1], value=highest, before=before))

    def _add(self, event: Event) -> None:
        self._all.append(event)
        self._changed()

    def _end(self, event: Event, at: float) -> None:
        event.end = max(at, event.start)
        self._over.pop(event.key, None)
        self._changed()

    def _changed(self) -> None:
        old = time.time() - KEEP_SECONDS
        self._all = [e for e in self._all if e.end is None or e.end > old]
        self._all.sort(key=lambda e: e.start)
        if extra := len(self._all) - KEEP:
            ended = [id(e) for e in self._all if e.end is not None][: max(0, extra)]
            self._all = [e for e in self._all if id(e) not in ended]
        if not self._telling:
            self._telling = True
            self._hass.async_create_task(self._tell())

    async def _tell(self) -> None:
        # Once for all that happened together
        await asyncio.sleep(0)
        self._telling = False
        for update in list(self._updates):
            update()
        await self.save()
