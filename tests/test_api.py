"""Talking to the server itself."""

from __future__ import annotations

import base64
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
import pytest

from custom_components.host_pulse.sources.glances.api import (
    GlancesAuthError,
    GlancesClient,
    GlancesError,
    GlancesVersionError,
)

URL = "http://atlas.test:61208"


def client(hass: HomeAssistant, **options: Any) -> GlancesClient:
    return GlancesClient(async_get_clientsession(hass), "atlas.test", 61208, **options)


async def test_finds_the_version(hass: HomeAssistant, aioclient_mock: Any) -> None:
    aioclient_mock.get(f"{URL}/api/5/pluginslist", status=404)
    aioclient_mock.get(f"{URL}/api/4/pluginslist", json=["cpu"])
    aioclient_mock.get(f"{URL}/api/4/cpu", json={"total": 1})
    glances = client(hass)
    await glances.connect()
    assert glances.version == 4
    assert await glances.get_plugins(["cpu", "gpu"]) == {"cpu": {"total": 1}}


async def test_signs_in(hass: HomeAssistant, aioclient_mock: Any) -> None:
    aioclient_mock.get(f"{URL}/api/5/pluginslist", json=["cpu"])
    await client(hass, password="pass").connect()
    expected = base64.b64encode(b"glances:pass").decode()
    assert aioclient_mock.mock_calls[0][3]["Authorization"] == f"Basic {expected}"


@pytest.mark.parametrize(
    ("answer", "error"),
    [
        ({"status": 401}, GlancesAuthError),
        ({"status": 500}, GlancesError),
        ({"exc": TimeoutError}, GlancesError),
        ({"text": "<html>a router</html>"}, GlancesError),
        ({"status": 404}, GlancesVersionError),
    ],
)
async def test_what_goes_wrong(
    hass: HomeAssistant, aioclient_mock: Any, answer: dict[str, Any], error: type[Exception]
) -> None:
    for version in (4, 5):
        aioclient_mock.get(f"{URL}/api/{version}/pluginslist", **answer)
    with pytest.raises(error):
        await client(hass).connect()
