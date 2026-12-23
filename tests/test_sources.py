"""A machine whose readings come from something other than Glances."""

from __future__ import annotations

from typing import Any, ClassVar
from unittest.mock import patch

from homeassistant.core import HomeAssistant
import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.host_pulse.const import DOMAIN
from custom_components.host_pulse.model import Container, Cpu, Level, Reading, Usage
from custom_components.host_pulse.sources import SOURCES, Ask, Found, Source, SourceError, create

GB = 1024**3


class Other(Source):
    """A source that has all it says at hand."""

    kind: ClassVar[str] = "other"
    title: ClassVar[str] = "Other"
    down = False
    asked: ClassVar[list[Ask]] = []

    def reading(self, at: float = 1000.0) -> Reading:
        return Reading(
            at=at,
            cpu=Cpu(12.5, Level.OK, 75, 85, [10.0, 15.0]),
            memory=Usage(50.0, 8 * GB, 16 * GB, Level.OK),
            uptime=3600,
            containers=[Container("web", "running", True)],
            fresh=frozenset({"containers", "uptime"}),
        )

    async def find(self) -> Found:
        return Found(self.reading(), "nas", "TrueNAS 25")

    async def read(self, ask: Ask) -> Reading:
        self.asked.append(ask)
        if self.down:
            raise SourceError("off")
        return self.reading()

    async def containers(self) -> list[Container] | None:
        return [Container("web", "running", True), Container("db", "running", True)]


@pytest.fixture
def other() -> Any:
    Other.asked = []
    with patch.dict(SOURCES, {Other.kind: Other}):
        yield Other


async def set_up(hass: HomeAssistant) -> MockConfigEntry:
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="nas",
        data={"source": "other", "host": "nas.test", "port": 1},
        options={"machine": ["cpu", "containers_running"]},
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def test_another_source(hass: HomeAssistant, other: type[Other], hass_ws_client: Any) -> None:
    entry = await set_up(hass)
    host = entry.runtime_data
    assert isinstance(host.source, other)
    assert hass.states.get("sensor.nas_processor_use").state == "12.5"
    assert hass.states.get("sensor.nas_containers_running").state == "1"
    assert other.asked[0] == Ask()

    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe"})
    assert (await client.receive_json())["success"]
    first = (await client.receive_json())["event"]
    assert first["type"] == "init"
    assert first["snapshot"]["cpu"]["cores"] == [10.0, 15.0]
    # it remembers nothing itself: the past is what was read here
    assert [p["v"]["processor"] for p in first["history"]] == [12.5]

    await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe_containers"})
    assert (await client.receive_json())["success"]
    names = {c["name"] for c in (await client.receive_json())["event"]["containers"]}
    assert names >= {"web"}

    host.source.down = True
    await host.async_refresh()
    seen = []
    while "offline" not in seen:
        seen.append((await client.receive_json())["event"]["type"])
    assert set(seen) <= {"containers", "offline"}


async def test_an_unknown_source(hass: HomeAssistant) -> None:
    with pytest.raises(SourceError):
        create(hass, {"source": "gone", "host": "x", "port": 1})
    entry = MockConfigEntry(domain=DOMAIN, data={"source": "gone", "host": "x", "port": 1})
    entry.add_to_hass(hass)
    assert not await hass.config_entries.async_setup(entry.entry_id)


async def test_glances_is_the_one_without_a_name(hass: HomeAssistant, server: Any) -> None:
    assert create(hass, {"host": "x", "port": 1}).kind == "glances"
