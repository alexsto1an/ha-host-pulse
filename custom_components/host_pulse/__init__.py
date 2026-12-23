"""Host Pulse: a machine's live vitals, as cards and as the sensors you choose."""

from __future__ import annotations

import hashlib
import logging
from pathlib import Path

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from .const import DOMAIN, MODULE_FILENAME, URL_BASE
from .containers import storage
from .coordinator import HostConfigEntry, HostCoordinator
from .events import events_storage
from .power import power
from .sources import create
from .websocket import async_register

_LOGGER = logging.getLogger(__name__)

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
PLATFORMS = [Platform.SENSOR]
FRONTEND_DIR = Path(__file__).parent / "frontend"


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Serve the card and register its commands, once per run."""
    await hass.http.async_register_static_paths(
        [StaticPathConfig(URL_BASE, str(FRONTEND_DIR), cache_headers=True)]
    )
    add_extra_js_url(hass, await _module_url(hass))
    async_register(hass)
    power(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: HostConfigEntry) -> bool:
    """Set up one machine. One that is switched off stays set up, and offline until it answers."""
    host = HostCoordinator(hass, entry, create(hass, entry.data))
    await host.containers.load()
    await host.events.load()
    await host.async_refresh()
    entry.runtime_data = host
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    # What its UPS says goes into what happened; the cards hear which machines a unit feeds
    power(hass).tell(entry)
    power(hass).changed()
    return True


async def async_unload_entry(hass: HomeAssistant, entry: HostConfigEntry) -> bool:
    """Unload one machine."""
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    host = entry.runtime_data
    await host.async_shutdown()
    host.source.lost()
    await host.containers.close()
    await host.events.save()
    return True


async def async_remove_entry(hass: HomeAssistant, entry: HostConfigEntry) -> None:
    """Forget what is kept about one machine."""
    await storage(hass, entry.entry_id).async_remove()
    await events_storage(hass, entry.entry_id).async_remove()
    power(hass).changed()


async def _module_url(hass: HomeAssistant) -> str:
    """The card's address. Its own hash is in it, so browsers notice a new one."""
    integration = await async_get_integration(hass, DOMAIN)

    def digest() -> str:
        try:
            return hashlib.sha256((FRONTEND_DIR / MODULE_FILENAME).read_bytes()).hexdigest()[:10]
        except OSError:
            _LOGGER.error("The card is missing from the integration: %s", MODULE_FILENAME)
            return "missing"

    found = await hass.async_add_executor_job(digest)
    return f"{URL_BASE}/{MODULE_FILENAME}?v={integration.version}-{found}"
