"""Setup, the picker, the sensors and what the card receives."""

from __future__ import annotations

import asyncio
from datetime import timedelta
import time
from typing import Any
from unittest.mock import patch

from freezegun.api import FrozenDateTimeFactory
from homeassistant.config_entries import SOURCE_USER, ConfigEntryState
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import entity_registry as er
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed

from custom_components.host_pulse.config_flow import tidy
from custom_components.host_pulse.const import DOMAIN
from custom_components.host_pulse.sources.glances.api import (
    GlancesAuthError,
    GlancesError,
    GlancesVersionError,
)

from .conftest import HOST, OVERLAYS, Server

WHERE = {"host": HOST, "port": 61208, "ssl": False, "verify_ssl": True}
CHOICE = {"machine": ["cpu", "started"], "disks": ["/", "/srv/media"], "disk_readings": ["percent"]}


def add_entry(hass: HomeAssistant, **options: Any) -> MockConfigEntry:
    entry = MockConfigEntry(
        domain=DOMAIN, title="Atlas", data={**WHERE, "os": "Debian 13"}, options=options or CHOICE
    )
    entry.add_to_hass(hass)
    return entry


async def set_up(hass: HomeAssistant, **options: Any) -> MockConfigEntry:
    entry = add_entry(hass, **options)
    assert await async_setup_component(hass, DOMAIN, {})
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.LOADED
    return entry


def fields(result: Any) -> dict[str, Any]:
    return {str(k): v for k, v in result["data_schema"].schema.items()}


def defaults(result: Any) -> dict[str, Any]:
    return result["data_schema"]({})


async def test_adding_a_machine(hass: HomeAssistant, server: Server) -> None:
    flow = hass.config_entries.flow
    result = await flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    result = await flow.async_configure(
        result["flow_id"], {**WHERE, "host": f"http://{HOST.upper()}:61208/"}
    )
    assert result["step_id"] == "sensors"
    assert len(fields(result)["disks"].config["options"]) == 2

    # ask for everything: the list grows, what was chosen so far stays
    chosen = {**defaults(result), "name": "Server", "disks": ["/"]}
    result = await flow.async_configure(result["flow_id"], {**chosen, "show_all": True})
    assert result["type"] is FlowResultType.FORM
    assert len(fields(result)["disks"].config["options"]) == OVERLAYS + 8
    again = defaults(result)
    assert (again["name"], again["disks"]) == ("Server", ["/"])

    result = await flow.async_configure(result["flow_id"], again)
    await hass.async_block_till_done()
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "Server"
    assert result["data"]["host"] == HOST
    # Debian is what the container runs, not the machine
    assert result["data"]["os"] == "Linux"
    assert "show_all" not in result["options"]
    # cpu, memory, download, upload, 2 for the disk, 1 temperature, 3 for the graphics card
    assert len(hass.states.async_entity_ids("sensor")) == 10

    result = await flow.async_init(DOMAIN, context={"source": SOURCE_USER}, data=WHERE)
    assert result["reason"] == "already_configured"


async def test_adding_goes_wrong(hass: HomeAssistant, server: Server) -> None:
    flow = hass.config_entries.flow
    result = await flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    for error, key in (
        (GlancesError, "cannot_connect"),
        (GlancesAuthError, "invalid_auth"),
        (GlancesVersionError, "wrong_version"),
    ):
        server.error = error
        result = await flow.async_configure(result["flow_id"], WHERE)
        assert result["errors"] == {"base": key}
    server.error = None
    result = await flow.async_configure(result["flow_id"], WHERE)
    assert result["step_id"] == "sensors"


async def test_only_chosen_sensors(hass: HomeAssistant, server: Server) -> None:
    entry = await set_up(hass)
    assert {s.entity_id: s.state for s in hass.states.async_all("sensor")} == {
        "sensor.atlas_processor_use": "23.5",
        "sensor.atlas_started": hass.states.get("sensor.atlas_started").state,
        "sensor.atlas_system_disk_use": "41.0",
        "sensor.atlas_srv_media_use": "92.0",
    }

    # choose again: fewer disks, and a container that has since gone stays listed
    options = hass.config_entries.options
    hass.config_entries.async_update_entry(entry, options={**CHOICE, "containers": ["old"]})
    await hass.async_block_till_done()
    result = await options.async_init(entry.entry_id)
    values = [o["value"] for o in fields(result)["containers"].config["options"]]
    assert values == ["backup", "jellyfin", "old"]
    result = await options.async_configure(
        result["flow_id"], {**defaults(result), "disks": ["/"], "containers": ["jellyfin"]}
    )
    await hass.async_block_till_done()
    assert result["type"] is FlowResultType.CREATE_ENTRY
    known = er.async_entries_for_config_entry(er.async_get(hass), entry.entry_id)
    assert {e.entity_id for e in known} == {
        "sensor.atlas_processor_use",
        "sensor.atlas_started",
        "sensor.atlas_system_disk_use",
        "sensor.atlas_jellyfin_processor_use",
        "sensor.atlas_jellyfin_memory_used",
    }


async def test_switched_off_and_back(
    hass: HomeAssistant, server: Server, freezer: FrozenDateTimeFactory
) -> None:
    server.error = GlancesError
    await set_up(hass)
    assert hass.states.get("sensor.atlas_processor_use").state == "unavailable"
    server.error = None
    freezer.tick(timedelta(seconds=62))
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert hass.states.get("sensor.atlas_processor_use").state == "23.5"


async def test_an_empty_sample_is_asked_again(hass: HomeAssistant, server: Server) -> None:
    server.measured = False

    async def wait(_: float) -> None:
        server.measured = True

    with patch("custom_components.host_pulse.sources.glances.source.asyncio.sleep", wait):
        await set_up(hass)
    assert hass.states.get("sensor.atlas_processor_use").state == "23.5"


async def test_a_changed_password(hass: HomeAssistant, server: Server) -> None:
    server.error = GlancesAuthError
    entry = await set_up(hass)
    flows = hass.config_entries.flow.async_progress()
    assert [f["context"]["source"] for f in flows] == ["reauth"]
    server.error = None
    result = await hass.config_entries.flow.async_configure(
        flows[0]["flow_id"], {"username": "kim", "password": "new"}
    )
    await hass.async_block_till_done()
    assert result["reason"] == "reauth_successful"
    assert entry.data["password"] == "new"


async def test_a_refused_password_is_not_tried_again(
    hass: HomeAssistant, server: Server, hass_ws_client: Any
) -> None:
    entry = await set_up(hass)
    sleep = asyncio.sleep

    async def soon(_: float) -> None:
        await sleep(0)

    async def asked() -> set[str]:
        """What is asked for in a while, without the time that passes in between."""
        server.asked.clear()
        for _ in range(50):
            await sleep(0)
        return set(server.asked)

    with patch("asyncio.sleep", soon):
        for command in ("subscribe_containers", "subscribe_details"):
            client = await hass_ws_client(hass)
            await client.send_json_auto_id({"type": f"{DOMAIN}/{command}"})
            assert (await client.receive_json())["success"]
        assert await asked() == {"containers", "processlist/top/40"}
        server.error = GlancesAuthError
        await entry.runtime_data.async_refresh()
        await asked()
        assert await asked() == set()
        flows = hass.config_entries.flow.async_progress()
        assert [f["context"]["source"] for f in flows] == ["reauth"]

        # a card opened later asks again
        server.error = None
        client = await hass_ws_client(hass)
        await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe_containers"})
        assert (await client.receive_json())["success"]
        assert await asked() == {"containers"}


async def test_nothing_is_left_of_a_removed_machine(
    hass: HomeAssistant, server: Server, hass_ws_client: Any, hass_storage: dict[str, Any]
) -> None:
    entry = await set_up(hass)
    host = entry.runtime_data
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe_containers"})
    assert (await client.receive_json())["success"]
    kept = host.events.save

    async def save() -> None:
        await kept()
        await host.async_refresh()

    with patch.object(host.events, "save", save):
        assert await hass.config_entries.async_remove(entry.entry_id)
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(hours=1))
    await hass.async_block_till_done(wait_background_tasks=True)
    assert [key for key in hass_storage if key.startswith(DOMAIN)] == []


@pytest.mark.parametrize(
    ("typed", "host", "port", "ssl"),
    [
        ("http://192.168.1.5:61209/", "192.168.1.5", 61209, False),
        ("https://nas.local", "nas.local", 61208, True),
        ("kim:secret@192.168.1.5", "192.168.1.5", 61208, False),
        ("https://kim:secret@nas.local:443/", "nas.local", 443, True),
        ("192.168.1.5:61209", "192.168.1.5", 61209, False),
        ("[fe80::1]:61209", "fe80::1", 61209, False),
        ("[fe80::1]", "fe80::1", 61208, False),
        ("fe80::1", "fe80::1", 61208, False),
        (" NAS.local/ ", "nas.local", 61208, False),
    ],
)
def test_an_address_as_it_is_typed(typed: str, host: str, port: int, ssl: bool) -> None:
    found = tidy({"host": typed, "port": 61208, "ssl": False})
    assert found == {"host": host, "port": port, "ssl": ssl}


async def test_moving_never_sends_the_saved_password(hass: HomeAssistant, server: Server) -> None:
    entry = add_entry(hass)
    hass.config_entries.async_update_entry(
        entry, data={**entry.data, "username": "kim", "password": "secret"}
    )
    flow = hass.config_entries.flow
    context = {"source": "reconfigure", "entry_id": entry.entry_id}
    result = await flow.async_init(DOMAIN, context=context)
    assert "secret" not in str(result["data_schema"].schema)
    result = await flow.async_configure(
        result["flow_id"], {**WHERE, "username": "kim", "port": 61209}
    )
    assert result["reason"] == "reconfigure_successful"
    assert (entry.data["password"], entry.data["port"]) == ("secret", 61209)
    result = await flow.async_init(DOMAIN, context=context)
    await flow.async_configure(
        result["flow_id"], {**WHERE, "username": "kim", "host": "other.test"}
    )
    assert "password" not in entry.data
    assert entry.options == CHOICE
    await hass.async_block_till_done()


async def test_the_card(
    hass: HomeAssistant, server: Server, hass_ws_client: Any, freezer: FrozenDateTimeFactory
) -> None:
    entry = await set_up(hass)
    client = await hass_ws_client(hass)

    async def later(seconds: float) -> None:
        freezer.tick(timedelta(seconds=seconds))
        async_fire_time_changed(hass)
        await hass.async_block_till_done(wait_background_tasks=True)

    await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe", "entry_id": "nope"})
    assert (await client.receive_json())["error"]["code"] == "not_found"

    # no entry_id: the only machine there is
    await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe"})
    assert (await client.receive_json())["success"]
    first = (await client.receive_json())["event"]
    assert first["type"] == "init"
    assert first["host"] == {
        "id": entry.entry_id,
        "name": "Atlas",
        "os": "Debian 13",
        "cpu_name": None,
    }
    snapshot = first["snapshot"]
    assert [d["path"] for d in snapshot["disks"]] == ["/", "/srv/media"]
    assert snapshot["cpu"]["limits"] == {"warning": 70, "critical": 95}
    assert snapshot["network"] == {"rx": 2000, "tx": 500}
    assert first["history"]
    assert snapshot["activity"] == {"read": 1050, "write": 300}
    assert [d["name"] for d in snapshot["drives"]] == ["sda", "sdb"]
    assert snapshot["point"]["t"] == snapshot["at"]

    # readings come fast, without the slow ones each time, and the sensors keep their own pace
    server.load = 60.0
    server.asked.clear()
    await later(2.5)
    event = (await client.receive_json())["event"]
    assert (event["type"], event["snapshot"]["cpu"]["percent"]) == ("snapshot", 60)
    assert "fs" not in server.asked
    assert event["snapshot"]["disks"]
    assert hass.states.get("sensor.atlas_processor_use").state == "23.5"

    server.error = GlancesError
    await later(2.5)
    assert (await client.receive_json())["event"]["type"] == "offline"
    server.error = None
    # back with an empty sample: the sensors wait for the next one
    server.measured = False
    await later(16)
    assert (await client.receive_json())["event"]["type"] == "snapshot"
    assert hass.states.get("sensor.atlas_processor_use").state == "unavailable"
    server.measured = True
    await later(2.5)
    assert (await client.receive_json())["event"]["type"] == "snapshot"
    assert hass.states.get("sensor.atlas_processor_use").state == "60.0"

    await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe_details"})
    assert (await client.receive_json())["success"]
    # the containers first, then the processes with them
    assert (await client.receive_json())["event"]["processes"] is None
    details = (await client.receive_json())["event"]
    assert [p["name"] for p in details["processes"]] == ["ffmpeg", "python3"]
    assert details["processes"][0]["cpu"] == 50
    assert [c["running"] for c in details["containers"]] == [False, True]

    await hass.config_entries.async_reload(entry.entry_id)
    assert (await client.receive_json())["event"] == {"type": "gone"}
    # said once
    await client.send_json_auto_id({"type": "ping"})
    assert (await client.receive_json())["type"] == "pong"


async def test_the_card_of_a_machine_that_is_off(
    hass: HomeAssistant, server: Server, hass_ws_client: Any
) -> None:
    server.error = GlancesError
    await set_up(hass)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe"})
    assert (await client.receive_json())["success"]
    event = (await client.receive_json())["event"]
    assert (event["type"], event["snapshot"]) == ("init", None)
    assert (await client.receive_json())["event"] == {"type": "offline", "since": None}


async def test_nobody_watching(
    hass: HomeAssistant, server: Server, hass_ws_client: Any, freezer: FrozenDateTimeFactory
) -> None:
    entry = await set_up(hass)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe"})
    reply = await client.receive_json()
    await client.receive_json()
    assert entry.runtime_data.update_interval == timedelta(seconds=2)
    await client.send_json_auto_id({"type": "unsubscribe_events", "subscription": reply["id"]})
    assert (await client.receive_json())["success"]
    assert entry.runtime_data.update_interval == timedelta(seconds=60)


async def test_a_calm_card(hass: HomeAssistant, server: Server, hass_ws_client: Any) -> None:
    """One that shows many machines reads each less often, until somebody looks closer."""
    host = (await set_up(hass)).runtime_data
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe", "calm": True})
    assert (await client.receive_json())["success"]
    assert (await client.receive_json())["event"]["snapshot"]["interval"] == 5
    assert host.update_interval == timedelta(seconds=5)
    leave = host.watch(lambda: None)
    assert host.update_interval == timedelta(seconds=2)
    assert host.interval == 2
    leave()
    assert host.update_interval == timedelta(seconds=5)


async def test_the_past_is_filled_up(hass: HomeAssistant, server: Server) -> None:
    """Glances remembers what was between the readings here, and the first one may be older."""
    host = (await set_up(hass)).runtime_data
    now = time.time()
    theirs = [{"t": now - ago, "v": {"processor": 1.0}} for ago in range(200, 0, -10)]
    own = [{"t": now - ago, "v": {"processor": 2.0}} for ago in (240, 170, 110.5, 50.5, 0)]
    host._history = own
    with patch.object(type(host.source.reader), "history", return_value=theirs):
        past = await host.history()
    assert [round(now - p["t"], 1) for p in past] == [
        *(130, 120, 110.5, 100, 90, 80, 70, 60, 50.5, 40, 30, 20, 10, 0)
    ]
    with patch.object(type(host.source.reader), "history", return_value=[]):
        assert await host.history() == own[1:]
    own[3]["gap"] = True
    with patch.object(type(host.source.reader), "history", return_value=theirs):
        past = await host.history()
    assert [round(now - p["t"], 1) for p in past] == [130, 120, 110.5, 50.5, 40, 30, 20, 10, 0]


async def test_a_gap_in_the_past(hass: HomeAssistant, server: Server) -> None:
    """Only not answering is one."""
    host = (await set_up(hass)).runtime_data
    await host.async_refresh()
    server.error = GlancesError
    await host.async_refresh()
    server.error = None
    await host.async_refresh()
    await host.async_refresh()
    assert [p.get("gap") for p in host._history] == [None, None, True, None]


async def test_containers_that_stop(
    hass: HomeAssistant,
    server: Server,
    hass_ws_client: Any,
    hass_read_only_access_token: str,
    freezer: FrozenDateTimeFactory,
) -> None:
    """Glances stops listing them; a card still shows them, until they are back or forgotten."""
    entry = await set_up(hass)
    host = entry.runtime_data
    start = time.time()

    async def then(seconds: float, *names: str) -> dict[str, tuple[str, float | None]]:
        freezer.tick(seconds)
        server.containers = [(n, "running", 1.0) for n in names]
        await host.read_containers()
        return {
            r["name"]: (r["status"], r["stopped"] and r["stopped"] - start)
            for r in host.containers.rows()
        }

    both = {"caddy": ("running", None), "jellyfin": ("running", None)}
    assert await then(0, "caddy", "jellyfin") == both
    assert await then(100, "caddy", "jellyfin") == both
    # an update takes one away for a moment
    assert await then(5, "caddy") == both
    stopped = {"caddy": ("running", None), "jellyfin": ("stopped", 100)}
    assert await then(30, "caddy") == stopped
    # one that only ran for a moment isn't missed
    server.young.add("job")
    assert "job" in await then(5, "caddy", "job")
    await then(5, "caddy")
    assert await then(30, "caddy") == stopped

    # no answer says nothing about them
    with patch.object(host.source.client, "get", return_value=None), pytest.raises(GlancesError):
        await host.read_containers()
    assert not host.containers.rows()[1]["running"]
    assert host.containers.rows()[0]["running"]
    server.error = GlancesError
    await host.async_refresh()
    assert not host.containers.online
    server.error = None
    # remembered when Home Assistant starts again, and when all of them are gone
    await hass.config_entries.async_reload(entry.entry_id)
    host = entry.runtime_data
    await then(0)
    gone = await then(30)
    assert gone["jellyfin"] == ("stopped", 100)
    assert gone["caddy"][0] == "stopped"

    client = await hass_ws_client(hass, hass_read_only_access_token)
    forget = {"type": f"{DOMAIN}/forget_container", "entry_id": entry.entry_id, "name": "jellyfin"}
    await client.send_json_auto_id(forget)
    assert (await client.receive_json())["error"]["code"] == "unauthorized"
    client = await hass_ws_client(hass)
    await client.send_json_auto_id(forget)
    assert (await client.receive_json())["success"]
    assert await then(5, "caddy") == {"caddy": ("running", None)}
    await then(0)
    await then(30)
    assert await then(8 * 86400) == {}
    assert await hass.config_entries.async_remove(entry.entry_id)


async def test_a_card_of_containers(
    hass: HomeAssistant, server: Server, hass_ws_client: Any
) -> None:
    entry = await set_up(hass)
    host = entry.runtime_data
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe_containers"})
    reply = await client.receive_json()
    assert reply["success"]
    event = (await client.receive_json())["event"]
    assert (event["type"], event["online"], event["engine"]) == ("containers", True, True)
    # one that Glances lists and that never ran here has no time it stopped
    assert [(c["name"], c["status"], c["stopped"]) for c in event["containers"]] == [
        ("backup", "exited", None),
        ("jellyfin", "running", None),
    ]
    # the machine's own readings keep their pace
    assert host.update_interval == timedelta(seconds=60)
    assert host.containers.watched
    await client.send_json_auto_id({"type": "unsubscribe_events", "subscription": reply["id"]})
    while (await client.receive_json())["type"] != "result":
        pass
    assert not host.containers.watched


async def test_the_list_of_machines(
    hass: HomeAssistant, server: Server, hass_ws_client: Any, hass_read_only_access_token: str
) -> None:
    """Kept up to date, for every user."""
    entry = await set_up(hass)
    atlas = {"id": entry.entry_id, "name": "Atlas"}
    client = await hass_ws_client(hass, hass_read_only_access_token)
    await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe_hosts"})
    assert (await client.receive_json())["success"]
    assert (await client.receive_json())["event"] == {"hosts": [atlas]}

    # nothing is said about a reload
    await hass.config_entries.async_reload(entry.entry_id)
    other = MockConfigEntry(domain=DOMAIN, title="Ember", data=entry.data, unique_id="ember")
    other.add_to_hass(hass)
    await hass.config_entries.async_setup(other.entry_id)
    ember = {"id": other.entry_id, "name": "Ember"}
    assert (await client.receive_json())["event"] == {"hosts": [atlas, ember]}

    hass.config_entries.async_update_entry(other, title="Cinder")
    assert (await client.receive_json())["event"]["hosts"][1]["name"] == "Cinder"
    await hass.config_entries.async_remove(entry.entry_id)
    assert [h["name"] for h in (await client.receive_json())["event"]["hosts"]] == ["Cinder"]


async def test_a_machine_slow_with_its_processes(
    hass: HomeAssistant, server: Server, hass_ws_client: Any
) -> None:
    """As Glances is on Windows: nothing waits for the processes."""
    server.stuck = {path: asyncio.Event() for path in ("processcount", "processlist/top/40")}
    flow = hass.config_entries.flow
    result = await flow.async_init(DOMAIN, context={"source": SOURCE_USER}, data=WHERE)
    assert result["step_id"] == "sensors"
    offered = [o["value"] for o in fields(result)["machine"].config["options"]]
    assert "processes" in offered
    assert "processcount" not in server.asked
    with patch("custom_components.host_pulse.sources.glances.source.PATIENCE", 0.01):
        result = await flow.async_configure(
            result["flow_id"], {**defaults(result), "machine": ["cpu", "processes"]}
        )
        await hass.async_block_till_done()
        assert hass.states.get("sensor.atlas_processor_use").state == "23.5"
        assert hass.states.get("sensor.atlas_processes").state == "unknown"
        assert hass.states.get("sensor.atlas_system_disk_use").state == "41.0"

        client = await hass_ws_client(hass)
        await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe_details"})
        assert (await client.receive_json())["success"]
        event = (await client.receive_json())["event"]
        assert event["processes"] is None
        assert len(event["containers"]) == 2

        for event in server.stuck.values():
            event.set()
        event = (await client.receive_json())["event"]
        assert event["processes"][0]["name"] == "ffmpeg"
        assert len(event["containers"]) == 2

        # the next reading the sensors take
        host = hass.config_entries.async_entries(DOMAIN)[0].runtime_data
        host._sensors_at = float("-inf")
        await host.async_refresh()
        assert hass.states.get("sensor.atlas_processes").state == "311"


async def test_one_broken_reading(hass: HomeAssistant, server: Server) -> None:
    server.broken = {"fs", "network"}
    await set_up(hass)
    assert hass.states.get("sensor.atlas_processor_use").state == "23.5"
    assert hass.states.get("sensor.atlas_system_disk_use").state == "unknown"


async def test_processes_are_not_asked_for_unless_chosen(
    hass: HomeAssistant, server: Server
) -> None:
    await set_up(hass)
    assert "fs" in server.asked
    assert "processcount" not in server.asked


async def test_disk_space_counts_in_1024(hass: HomeAssistant, server: Server) -> None:
    await set_up(hass, disks=["/", "/srv/media"], disk_readings=["free"])
    small = hass.states.get("sensor.atlas_system_disk_free")
    assert (small.state, small.attributes["unit_of_measurement"]) == ("295.0", "GiB")
    # 8% of 8000 GiB
    large = hass.states.get("sensor.atlas_srv_media_free")
    assert (large.state, large.attributes["unit_of_measurement"]) == ("0.625", "TiB")
