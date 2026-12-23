"""UPS units from the NUT integration: the feed, the link in the options, and what happened."""

from __future__ import annotations

from typing import Any

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.host_pulse.const import DOMAIN
from custom_components.host_pulse.power import power

from .conftest import Server
from .test_integration import CHOICE, WHERE, fields, set_up

SERIAL = "CPS_CP1500_000123"


def add_unit(hass: HomeAssistant, name: str = "Rack UPS", serial: str = SERIAL) -> str:
    """A UPS as the NUT integration registers it; its sensors have no state yet."""
    nut = MockConfigEntry(domain="nut", title=name)
    nut.add_to_hass(hass)
    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=nut.entry_id,
        identifiers={("nut", serial)},
        name=name,
        manufacturer="CPS",
        model="CP1500",
    )
    entities = er.async_get(hass)
    for variable in (
        "ups.status",
        "ups.status.display",
        "battery.charge",
        "battery.runtime",
        "battery.runtime.low",
        "ups.load",
        "input.voltage",
        "battery.voltage",
        "ups.alarm",
        "ups.beeper.status",
    ):
        entities.async_get_or_create(
            "sensor",
            "nut",
            f"{serial}_{variable}",
            config_entry=nut,
            device_id=device.id,
            suggested_object_id=f"{serial}_{variable}".lower().replace(".", "_"),
        )
    return device.id


def say(hass: HomeAssistant, variable: str, value: str, serial: str = SERIAL, **more: Any) -> None:
    entity = er.async_get(hass).async_get_entity_id("sensor", "nut", f"{serial}_{variable}")
    assert entity
    hass.states.async_set(entity, value, more)


def told(entry: MockConfigEntry) -> list[tuple[Any, ...]]:
    return [
        (str(e.kind), e.name, e.value, e.end is None)
        for e in entry.runtime_data.events._all
        if e.kind.startswith("battery")
    ]


async def test_the_units(hass: HomeAssistant, server: Server, hass_ws_client: Any) -> None:
    # another integration's device, whose identifier has three parts
    other = MockConfigEntry(domain="other")
    other.add_to_hass(hass)
    dr.async_get(hass).async_get_or_create(
        config_entry_id=other.entry_id,
        identifiers={("other", "hub", "7")},  # type: ignore[arg-type]
        name="Something else",
    )
    unit = add_unit(hass)
    entry = await set_up(hass, **CHOICE, ups=unit)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe_power"})
    assert (await client.receive_json())["success"]
    # NUT has no word from it yet
    assert (await client.receive_json())["event"]["units"] == [
        {
            "id": unit,
            "name": "Rack UPS",
            "model": "CPS CP1500",
            "status": None,
            "since": None,
            "charge": None,
            "estimated": False,
            "runtime": None,
            "runtime_estimated": False,
            "load": None,
            "voltage": None,
            "watts": None,
            "output": None,
            "battery_voltage": None,
            "frequency": None,
            "alarm": None,
            "beeper": None,
            "feeds": [entry.entry_id],
        }
    ]
    say(hass, "ups.status", "OL CHRG")
    await hass.async_block_till_done()
    assert (await client.receive_json())["event"]["units"][0]["status"] == ["CHRG", "OL"]
    say(hass, "battery.charge", "97")
    say(hass, "ups.load", "23")
    # the unit of a sensor is the user's to choose
    say(hass, "battery.runtime", "42", unit_of_measurement="min")
    # not one of the readings
    say(hass, "battery.runtime.low", "300")
    await hass.async_block_till_done()
    rows = None
    for _ in range(3):
        rows = (await client.receive_json())["event"]["units"]
    assert rows is not None
    assert (rows[0]["charge"], rows[0]["load"], rows[0]["runtime"]) == (97, 23, 2520)
    say(hass, "ups.alarm", "Replace battery! ")
    say(hass, "ups.beeper.status", "muted")
    await hass.async_block_till_done()
    for _ in range(2):
        rows = (await client.receive_json())["event"]["units"]
    assert (rows[0]["alarm"], rows[0]["beeper"]) == ("Replace battery!", "muted")
    # a second one, which feeds nothing
    desk = add_unit(hass, "Desk UPS", "APC_BX_9")
    await hass.async_block_till_done()
    rows = (await client.receive_json())["event"]["units"]
    assert [(r["name"], r["feeds"]) for r in rows] == [
        ("Desk UPS", []),
        ("Rack UPS", [entry.entry_id]),
    ]
    assert rows[0]["id"] == desk
    dr.async_get(hass).async_update_device(unit, name_by_user="Cellar")
    await hass.async_block_till_done()
    rows = (await client.receive_json())["event"]["units"]
    assert [r["name"] for r in rows] == ["Cellar", "Desk UPS"]


async def test_a_charge_from_the_volts(hass: HomeAssistant, server: Server) -> None:
    unit = add_unit(hass)
    await set_up(hass, **CHOICE, ups=unit)

    def now() -> tuple[Any, Any]:
        row = power(hass).rows()[0]
        return row["charge"], row["estimated"]

    assert now() == (None, False)
    # two blocks, held full by the charger
    say(hass, "battery.voltage", "27.7")
    assert now() == (100, True)
    say(hass, "battery.voltage", "24.7")
    assert now() == (75, True)
    # as low as it has been, it is still two blocks
    say(hass, "battery.voltage", "20.1")
    assert now() == (0, True)
    say(hass, "battery.voltage", "unavailable")
    assert now() == (None, False)
    # what the unit tells itself comes first
    say(hass, "battery.voltage", "24.7")
    say(hass, "battery.charge", "64")
    assert now() == (64, False)


async def test_the_time_left_from_the_fall(
    hass: HomeAssistant, server: Server, freezer: FrozenDateTimeFactory
) -> None:
    unit = add_unit(hass)
    await set_up(hass, **CHOICE, ups=unit)

    def now() -> tuple[Any, Any]:
        row = power(hass).rows()[0]
        return row["runtime"], row["runtime_estimated"]

    say(hass, "ups.status", "OL")
    say(hass, "battery.charge", "100")
    assert now() == (None, False)
    say(hass, "ups.status", "OB DISCHRG")
    assert now() == (None, False)
    # too soon to tell
    freezer.tick(60)
    say(hass, "battery.charge", "97")
    assert now() == (None, False)
    # ten percent in five minutes: the other ninety take forty-five
    freezer.tick(240)
    say(hass, "battery.charge", "90")
    assert now() == (2700, True)
    # what the unit tells itself comes first
    say(hass, "battery.runtime", "1200")
    assert now() == (1200, False)
    say(hass, "battery.runtime", "unknown")
    # back on mains there is no fall to go by
    say(hass, "ups.status", "OL CHRG")
    assert now() == (None, False)


async def test_power_cuts(
    hass: HomeAssistant, server: Server, freezer: FrozenDateTimeFactory
) -> None:
    unit = add_unit(hass)
    atlas = await set_up(hass, **CHOICE, ups=unit)
    # two machines on the one unit
    ember = MockConfigEntry(
        domain=DOMAIN, title="Ember", data={**WHERE, "host": "ember.test"}, options={"ups": unit}
    )
    ember.add_to_hass(hass)
    assert await hass.config_entries.async_setup(ember.entry_id)
    await hass.async_block_till_done()
    assert told(atlas) == told(ember) == []
    say(hass, "ups.status", "OL")
    say(hass, "battery.charge", "100")
    await hass.async_block_till_done()
    assert told(atlas) == []

    say(hass, "ups.status", "OB DISCHRG")
    await hass.async_block_till_done()
    assert told(atlas) == told(ember) == [("battery", "Rack UPS", 100, True)]
    freezer.tick(60)
    say(hass, "battery.charge", "81")
    await hass.async_block_till_done()
    assert told(atlas) == [("battery", "Rack UPS", 81, True)]
    began = power(hass).units()[0].since
    assert began is not None
    # NUT loses the unit: it is neither on mains nor on battery
    say(hass, "ups.status", "unavailable")
    say(hass, "battery.charge", "unavailable")
    await hass.async_block_till_done()
    assert told(atlas) == [("battery", "Rack UPS", 81, True)]
    freezer.tick(60)
    say(hass, "ups.status", "OB LB DISCHRG")
    say(hass, "battery.charge", "12")
    await hass.async_block_till_done()
    # since when it runs from its battery, not since its status last changed
    assert power(hass).units()[0].since == began
    assert told(atlas) == [
        ("battery", "Rack UPS", 12, True),
        ("battery_low", "Rack UPS", 12, True),
    ]
    freezer.tick(60)
    say(hass, "ups.status", "OL CHRG RB")
    await hass.async_block_till_done()
    assert told(atlas) == [
        ("battery", "Rack UPS", 12, False),
        ("battery_low", "Rack UPS", 12, False),
        ("battery_old", "Rack UPS", None, True),
    ]
    cut = atlas.runtime_data.events._all[-3]
    assert cut.end is not None and cut.end - cut.start == 180

    # without the link, nothing goes on
    hass.config_entries.async_update_entry(atlas, options=CHOICE)
    await hass.config_entries.async_reload(atlas.entry_id)
    await hass.async_block_till_done()
    assert told(atlas)[-1] == ("battery_old", "Rack UPS", None, False)
    assert told(ember)[-1] == ("battery_old", "Rack UPS", None, True)
    assert power(hass).feeds(unit) == [ember.entry_id]


async def test_linking_a_unit(hass: HomeAssistant, server: Server) -> None:
    entry = await set_up(hass)
    options = hass.config_entries.options
    result = await options.async_init(entry.entry_id)
    # no units, nothing to ask
    assert "ups" not in fields(result)
    await options.async_configure(result["flow_id"], CHOICE)
    await hass.async_block_till_done()

    unit = add_unit(hass)
    result = await options.async_init(entry.entry_id)
    assert fields(result)["ups"].config["options"] == [{"value": unit, "label": "Rack UPS"}]
    result = await options.async_configure(result["flow_id"], {**CHOICE, "ups": unit})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    assert entry.options["ups"] == unit
    assert power(hass).feeds(unit) == [entry.entry_id]

    # it stays chosen, and can be dropped
    result = await options.async_init(entry.entry_id)
    key = next(k for k in result["data_schema"].schema if k == "ups")
    assert key.description == {"suggested_value": unit}
    result = await options.async_configure(result["flow_id"], CHOICE)
    await hass.async_block_till_done()
    assert "ups" not in entry.options
