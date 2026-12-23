"""What is kept of what happened."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from dataclasses import replace
from typing import Any
from unittest.mock import patch

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
import pytest

from custom_components.host_pulse.const import DOMAIN
from custom_components.host_pulse.events import KEEP, KEEP_SECONDS, Event, Events, Kind
from custom_components.host_pulse.model import Cpu, Disk, Level, Reading
from custom_components.host_pulse.sources.glances.api import GlancesAuthError, GlancesError

from .conftest import Server
from .test_integration import set_up

GLANCES = "custom_components.host_pulse.sources.glances"
START = 1_800_000_000
DAY = 86400

type Then = Callable[..., Awaitable[list[tuple[Any, ...]]]]


def told(events: Events) -> list[tuple[Any, ...]]:
    return [
        (str(e.kind), e.name, e.start - START, None if e.end is None else e.end - START)
        for e in events._all
        if e.kind is not Kind.DISK
    ]


@pytest.fixture
async def machine(hass: HomeAssistant, server: Server, freezer: FrozenDateTimeFactory) -> Any:
    freezer.move_to("2027-01-15T08:00:00+00:00")
    entry = await set_up(hass)

    async def then(seconds: float, *, up: float | None = None) -> list[tuple[Any, ...]]:
        """One reading, this much later; `up` is the uptime it then tells."""
        freezer.tick(seconds)
        host = entry.runtime_data
        host.source._minute_at = host.source._slow_at = float("-inf")
        if up is None:
            await host.async_refresh()
        else:
            with patch(f"{GLANCES}.reader.uptime", return_value=up):
                await host.async_refresh()
        await hass.async_block_till_done()
        return told(host.events)

    return entry, then


async def test_a_machine_that_is_off(hass: HomeAssistant, server: Server, machine: Any) -> None:
    entry, then = machine
    assert await then(60, up=10 * DAY + 60) == []
    # one that fails isn't an outage
    server.error = GlancesError
    assert await then(60) == []
    server.error = None
    assert await then(60, up=10 * DAY + 180) == []
    # two are, since it last answered
    server.error = GlancesError
    assert await then(60) == []
    assert await then(60) == [("offline", None, 180, None)]
    # it is the same one after a reload
    await hass.config_entries.async_reload(entry.entry_id)
    assert await then(60) == [("offline", None, 180, None)]
    server.error = None
    assert await then(60, up=10 * DAY + 420) == [("offline", None, 180, 420)]
    assert entry.runtime_data.events._all[-1].booted is None

    # a wrong password isn't one
    server.error = GlancesAuthError
    for _ in range(3):
        events = await then(60)
    assert len(events) == 1


async def test_a_machine_that_restarts(server: Server, machine: Any) -> None:
    entry, then = machine
    await then(60, up=10 * DAY)
    # between two readings
    assert await then(60, up=30) == [("restart", None, 90, 90)]
    assert await then(60, up=90) == [("restart", None, 90, 90)]
    # while it couldn't be reached: told once, however late the uptime comes
    server.error = GlancesError
    await then(400)
    await then(60)
    server.error = None
    events = await then(60, up=100)
    assert events[1:] == [("offline", None, 180, 700)]
    assert entry.runtime_data.events._all[-1].booted == START + 600
    assert len(await then(60, up=160)) == 2


async def test_containers(server: Server, machine: Any) -> None:
    entry, then = machine

    def run(*names: str) -> None:
        server.containers = [(n, "running", 1.0) for n in names]

    run("caddy", "jellyfin")
    await then(60, up=10 * DAY)
    run("caddy")
    assert await then(60, up=10 * DAY) == []
    assert await then(60, up=10 * DAY) == [("stopped", "jellyfin", 60, None)]
    run("caddy", "jellyfin")
    one = ("stopped", "jellyfin", 60, 240)
    assert await then(60, up=10 * DAY) == [one]

    # they are given a moment after a restart, and only the one that stays away is told
    restart = ("restart", None, 270, 270)
    run()
    assert await then(60, up=30) == [one, restart]
    assert await then(60, up=90) == [one, restart]
    run("caddy")
    await then(60, up=150)
    assert await then(60, up=210) == [one, restart]
    left = await then(120, up=330)
    assert left == [one, ("stopped", "jellyfin", 240, None), restart]
    await entry.runtime_data.forget_container("jellyfin")
    assert told(entry.runtime_data.events)[1] == ("stopped", "jellyfin", 240, 600)
    assert entry.runtime_data.events._all[-2].gone or entry.runtime_data.events._all[-1].gone

    server.containers = [("caddy", "unhealthy", 1.0)]
    assert len(await then(60, up=390)) == 3
    assert (await then(60, up=450))[-1] == ("unhealthy", "caddy", 660, None)
    run("caddy")
    await then(60, up=510)
    assert (await then(60, up=570))[-1] == ("unhealthy", "caddy", 660, 780)


def reading(at: float, load: float = 10, disks: list[Disk] | None = None) -> Reading:
    level = Level.CRITICAL if load > 90 else Level.OK
    cpu = Cpu(percent=load, level=level, warning=70, critical=90, cores=[])
    return Reading(at=at, cpu=cpu, disks=disks or [])


@pytest.mark.parametrize("pace", [2, 60])
async def test_busy_for_long(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, pace: int
) -> None:
    """Told by the clock, whether it is read often or not."""
    freezer.move_to("2027-01-15T08:00:00+00:00")
    events = Events(hass, "x")
    now = START

    def go(seconds: int, load: float) -> list[tuple[Any, ...]]:
        nonlocal now
        for _ in range(seconds // pace):
            now += pace
            freezer.tick(pace)
            events.answered(reading(now, load))
        return told(events)

    go(120, 10)
    assert go(540, 95) == []
    assert go(120, 10) == []
    begun = now + pace - START
    assert go(720, 99) == [("processor", None, begun, None)]
    # an empty sample now and then doesn't end it
    go(60, 0)
    go(60, 95)
    assert told(events)[0][3] is None
    over = now + pace - START
    assert go(240, 10) == [("processor", None, begun, over)]
    assert events._all[0].value == 99

    # one that goes up and down around the limit is still busy
    for i in range(720 // pace):
        go(pace, 89 if i % 3 == 1 else 97)
    assert len(told(events)) == 2
    go(240, 10)

    # nobody knows how it went on while nobody looked
    go(720, 95)
    seen = now - START
    now += 3600
    freezer.tick(3600)
    events.answered(reading(now, 95))
    assert told(events)[2][3] == seen

    # or while the machine was off
    go(720, 95)
    seen = now - START
    for _ in range(2):
        freezer.tick(60)
        events.failed()
    assert told(events)[3][3] == seen
    assert told(events)[4] == ("offline", None, seen, None)
    await hass.async_block_till_done()


async def test_full_disks(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    freezer.move_to("2027-01-15T08:00:00+00:00")
    events = Events(hass, "x")
    now = START

    def go(seconds: int, percent: float | None, hidden: bool = True) -> list[Event]:
        nonlocal now
        now += seconds
        freezer.tick(seconds)
        level = Level.CRITICAL if percent and percent >= 90 else Level.OK
        disk = Disk("/media", 100, 0, 0, percent or 0, level)
        again = replace(disk, path="/etc/hosts", hidden=True)
        events.answered(reading(now, disks=[] if percent is None else [disk, again]))
        return [e for e in events._all if e.kind is Kind.DISK]

    first = go(0, 92)
    assert [(e.name, e.before, e.end) for e in first] == [("/media", True, None)]
    # no answer about disks says nothing, and around the limit it stays the same one
    go(60, None)
    go(60, 89.8)
    go(600, 93)
    assert len(go(60, 89.8)) == 1
    ended = now
    go(900, 89)
    assert go(1000, 89)[0].end == ended
    assert go(0, 89)[0].value == 93
    go(60, 91)
    assert [e.before for e in go(60, 91)] == [True, False]
    await hass.async_block_till_done()


async def test_how_much_is_kept(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    freezer.move_to("2027-01-15T08:00:00+00:00")
    events = Events(hass, "x")
    going = Event(Kind.STOPPED, START - 2 * KEEP_SECONDS, name="old")
    events._add(Event(Kind.RESTART, START - KEEP_SECONDS - 9, START - KEEP_SECONDS - 9))
    events._add(going)
    assert events._all == [going]
    for i in range(KEEP + 20):
        events._add(Event(Kind.RESTART, START - 5000 + i, START - 5000 + i))
    assert len(events._all) == KEEP
    assert events._all[0] is going
    assert events._all[-1].start == START - 5000 + KEEP + 19
    await hass.async_block_till_done()
    again = Events(hass, "x")
    await again.load()
    assert again._all == events._all


async def test_a_card_of_events(
    hass: HomeAssistant,
    server: Server,
    machine: Any,
    hass_ws_client: Any,
    hass_read_only_access_token: str,
    hass_storage: dict[str, Any],
) -> None:
    entry, then = machine
    client = await hass_ws_client(hass, hass_read_only_access_token)
    await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe_events"})
    assert (await client.receive_json())["success"]
    event = (await client.receive_json())["event"]
    assert (event["type"], event["since"]) == ("events", START)
    # the full disk of the machine in the tests
    assert [(e["kind"], e["name"], e["before"]) for e in event["events"]] == [
        ("disk", "/srv/media", True)
    ]
    # it isn't read more often for it
    assert entry.runtime_data.update_interval.total_seconds() == 60
    server.error = GlancesError
    # less than the connection goes without a sign of life
    await then(1)
    await then(46)
    event = (await client.receive_json())["event"]
    assert event["events"][-1]["kind"] == "offline"
    await hass.config_entries.async_reload(entry.entry_id)
    assert (await client.receive_json())["event"] == {"type": "gone"}
    key = f"{DOMAIN}.{entry.entry_id}.events"
    assert len(hass_storage[key]["data"]["events"]) == 2
    await hass.config_entries.async_remove(entry.entry_id)
    await hass.async_block_till_done()
    assert key not in hass_storage
