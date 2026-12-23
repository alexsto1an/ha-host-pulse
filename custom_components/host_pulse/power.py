"""UPS units, as Home Assistant's NUT integration has them.

Nothing here talks to a UPS: the units are NUT's devices and their readings NUT's sensors, found by
what they are rather than by their names. A machine is linked to the unit that feeds it in its
options, and several machines can share one.
"""

from __future__ import annotations

from dataclasses import dataclass
import re
from typing import Any

from homeassistant.config_entries import ConfigEntry, ConfigEntryState
from homeassistant.const import (
    ATTR_UNIT_OF_MEASUREMENT,
    STATE_UNAVAILABLE,
    STATE_UNKNOWN,
    UnitOfTime,
)
from homeassistant.core import CALLBACK_TYPE, Event, HomeAssistant, callback
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_track_state_change_event
from homeassistant.util import dt as dt_util
from homeassistant.util.hass_dict import HassKey
from homeassistant.util.unit_conversion import DurationConverter

from .const import CONF_UPS, DOMAIN

NUT = "nut"
# NUT's variables, as its sensors' unique ids end, and what they are called here
READINGS = {
    "ups.status": "status",
    "battery.charge": "charge",
    "battery.runtime": "runtime",
    "ups.load": "load",
    "input.voltage": "voltage",
    "ups.realpower": "watts",
    "output.voltage": "output",
    "battery.voltage": "battery_voltage",
    "input.frequency": "frequency",
    "ups.alarm": "alarm",
    "ups.beeper.status": "beeper",
}
# What some units give as their maker and model when they have none: their USB ids
USB_ID = re.compile(r"^[0-9a-f]{4}$", re.I)
# A lead-acid battery is blocks of 12 V: what one holds when empty and when full, and about where
# its charger keeps it
EMPTY, FULL, BLOCK = 10.4, 13.0, 13.0
# How long a unit must run from its battery, in seconds, and how far its charge must fall, in
# percent, before the fall tells how long the rest lasts
WATCHED, FALLEN = 120, 2

POWER: HassKey[Power] = HassKey(f"{DOMAIN}_power")


@dataclass(frozen=True, slots=True)
class Unit:
    """One UPS now. Charge and load are percent, the time left seconds; None is not told."""

    id: str
    name: str
    model: str | None = None
    # NUT's own words, such as OL, OB, LB, RB and CHRG. None while NUT has no word from it, which
    # is neither on mains nor on battery.
    status: frozenset[str] | None = None
    # Since when it runs from its battery, or else when its status last changed
    since: float | None = None
    charge: float | None = None
    # The charge is reckoned here from the battery's volts, as the unit tells none
    estimated: bool = False
    runtime: float | None = None
    # The time left is reckoned here from how fast the charge falls, as the unit tells none
    runtime_estimated: bool = False
    load: float | None = None
    voltage: float | None = None
    watts: float | None = None
    # Volts going out, volts of the battery, and the mains' hertz
    output: float | None = None
    battery_voltage: float | None = None
    frequency: float | None = None
    # What it warns of, in its own words, and its beeper: enabled, disabled or muted
    alarm: str | None = None
    beeper: str | None = None

    def row(self, feeds: list[str]) -> dict[str, Any]:
        """What the cards get (src/data/types.ts), with the machines it feeds."""
        return {
            "id": self.id,
            "name": self.name,
            "model": self.model,
            "status": None if self.status is None else sorted(self.status),
            "since": self.since,
            "charge": self.charge,
            "estimated": self.estimated,
            "runtime": self.runtime,
            "runtime_estimated": self.runtime_estimated,
            "load": self.load,
            "voltage": self.voltage,
            "watts": self.watts,
            "output": self.output,
            "battery_voltage": self.battery_voltage,
            "frequency": self.frequency,
            "alarm": self.alarm,
            "beeper": self.beeper,
            "feeds": feeds,
        }


def _number(state: Any) -> float | None:
    if state is None or state.state in (STATE_UNAVAILABLE, STATE_UNKNOWN):
        return None
    try:
        return float(state.state)
    except ValueError:
        return None


def _words(state: Any) -> str | None:
    if state is None or state.state in (STATE_UNAVAILABLE, STATE_UNKNOWN):
        return None
    return state.state.strip() or None


class Power:
    """Every unit there is, for the cards and for what happened to the machines they feed."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass
        # By device, each reading's entity
        self._entities: dict[str, dict[str, str]] = {}
        self._stop_states: CALLBACK_TYPE | None = None
        # When each unit that runs from its battery began to: its status changes on the way down
        self._cut: dict[str, float] = {}
        # The most volts each unit's battery had, which tell how many blocks it is
        self._most: dict[str, float] = {}
        # When each unit that runs from its battery was first seen to, and its charge then
        self._from: dict[str, tuple[float, float]] = {}
        self._updates: list[CALLBACK_TYPE] = []
        self._started = False

    @callback
    def start(self) -> None:
        """Find the units, and keep up with them from here on."""
        if self._started:
            return
        self._started = True
        for event in (er.EVENT_ENTITY_REGISTRY_UPDATED, dr.EVENT_DEVICE_REGISTRY_UPDATED):
            self._hass.bus.async_listen(event, self._registry_changed)
        self._resolve()

    @callback
    def _registry_changed(self, event: Event[Any]) -> None:
        before = self._entities
        self._resolve()
        # A unit that was renamed is the same entities under another name
        if self._entities != before or event.event_type == dr.EVENT_DEVICE_REGISTRY_UPDATED:
            self.changed()

    @callback
    def _resolve(self) -> None:
        devices = dr.async_get(self._hass)
        entities = er.async_get(self._hass)
        found: dict[str, dict[str, str]] = {}
        for device in list(devices.devices):
            # Some integrations give their devices identifiers of three parts
            if not any(identifier[0] == NUT for identifier in device.identifiers):
                continue
            readings: dict[str, str] = {}
            for entry in er.async_entries_for_device(entities, device.id):
                if entry.platform != NUT or entry.domain != "sensor":
                    continue
                for variable, name in READINGS.items():
                    if entry.unique_id.endswith(f"_{variable}"):
                        readings[name] = entry.entity_id
            found[device.id] = readings
        if found == self._entities and self._stop_states:
            return
        self._entities = found
        if self._stop_states:
            self._stop_states()
        watched = [e for readings in found.values() for e in readings.values()]
        self._stop_states = (
            async_track_state_change_event(self._hass, watched, self._state_changed)
            if watched
            else None
        )

    @callback
    def _state_changed(self, event: Event[Any]) -> None:
        self.changed()

    @callback
    def watch(self, update: CALLBACK_TYPE) -> CALLBACK_TYPE:
        """Hear of every change to a unit, or to which machines it feeds."""
        self._updates.append(update)
        return lambda: self._updates.remove(update)

    @callback
    def changed(self) -> None:
        """Something is different: tell the machines' events, and the cards."""
        for entry in self._hass.config_entries.async_entries(DOMAIN):
            if entry.state is ConfigEntryState.LOADED:
                self.tell(entry)
        for update in list(self._updates):
            update()

    @callback
    def tell(self, entry: ConfigEntry[Any]) -> None:
        """Tell a machine's events what its unit says now."""
        linked = entry.options.get(CONF_UPS)
        unit = next((u for u in self.units() if u.id == linked), None)
        # A unit that is linked and gone says nothing; without a link nothing goes on
        if unit or not linked:
            entry.runtime_data.events.power(unit)

    def units(self) -> list[Unit]:
        devices = dr.async_get(self._hass)
        found = [self._read(device) for i in self._entities if (device := devices.async_get(i))]
        return sorted(found, key=lambda u: u.name.lower())

    def _read(self, device: dr.DeviceEntry) -> Unit:
        states = self._hass.states
        entities = self._entities[device.id]

        def read(name: str) -> Any:
            return states.get(entities[name]) if name in entities else None

        status = read("status")
        told = status is not None and status.state not in (STATE_UNAVAILABLE, STATE_UNKNOWN)
        runtime = read("runtime")
        seconds = _number(runtime)
        words = frozenset(status.state.split()) if told else None
        since = status.last_changed.timestamp() if told else None
        if words is not None and since is not None:
            if "OB" in words:
                since = self._cut.setdefault(device.id, since)
            else:
                self._cut.pop(device.id, None)
        if seconds is not None and runtime is not None:
            unit = runtime.attributes.get(ATTR_UNIT_OF_MEASUREMENT) or UnitOfTime.SECONDS
            if unit != UnitOfTime.SECONDS and unit in DurationConverter.VALID_UNITS:
                seconds = DurationConverter.convert(seconds, unit, UnitOfTime.SECONDS)
        charge = _number(read("charge"))
        volts = _number(read("battery_voltage"))
        estimated = charge is None and volts is not None and volts > 0
        if estimated and volts is not None:
            charge = self._reckon(device.id, volts)
        reckoned = None
        if words is None or "OB" not in words:
            self._from.pop(device.id, None)
        elif seconds is None and charge is not None:
            reckoned = seconds = self._lasting(device.id, charge)
        return Unit(
            id=device.id,
            name=device.name_by_user or device.name or "UPS",
            model=" ".join(
                p for p in (device.manufacturer, device.model) if p and not USB_ID.match(p)
            )
            or None,
            status=words,
            since=since,
            charge=charge,
            estimated=estimated,
            runtime=seconds,
            runtime_estimated=reckoned is not None,
            load=_number(read("load")),
            voltage=_number(read("voltage")),
            watts=_number(read("watts")),
            output=_number(read("output")),
            battery_voltage=volts,
            frequency=_number(read("frequency")),
            alarm=_words(read("alarm")),
            beeper=_words(read("beeper")),
        )

    def _reckon(self, unit: str, volts: float) -> float:
        """About how full a battery is, from its volts. Rough: they sag under load."""
        most = self._most[unit] = max(volts, self._most.get(unit, 0))
        blocks = max(1, round(most / BLOCK))
        share = (volts / blocks - EMPTY) / (FULL - EMPTY)
        return round(min(1, max(0, share)) * 100)

    def _lasting(self, unit: str, charge: float) -> float | None:
        """About how long a battery still lasts, from how fast it went down so far."""
        now = dt_util.utcnow().timestamp()
        began, full = self._from.setdefault(unit, (now, charge))
        if now - began < WATCHED or full - charge < FALLEN:
            return None
        return round(charge * (now - began) / (full - charge))

    def feeds(self, unit: str) -> list[str]:
        """The machines linked to a unit, by their entry."""
        return [
            e.entry_id
            for e in self._hass.config_entries.async_entries(DOMAIN, include_disabled=False)
            if e.options.get(CONF_UPS) == unit
        ]

    def rows(self) -> list[dict[str, Any]]:
        return [u.row(self.feeds(u.id)) for u in self.units()]


@callback
def power(hass: HomeAssistant) -> Power:
    """The one there is."""
    if POWER not in hass.data:
        hass.data[POWER] = Power(hass)
    hass.data[POWER].start()
    return hass.data[POWER]
