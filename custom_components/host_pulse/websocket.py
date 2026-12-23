"""The commands cards use: the machines, one's readings, its containers and what happened."""

from __future__ import annotations

import asyncio
from collections.abc import Awaitable, Callable
from typing import Any

from homeassistant.components import websocket_api
from homeassistant.config_entries import (
    SIGNAL_CONFIG_ENTRY_CHANGED,
    ConfigEntry,
    ConfigEntryChange,
    ConfigEntryState,
)
from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
import probatio

from .const import CONF_OS, DETAILS_SECONDS, DOMAIN
from .coordinator import HostConfigEntry, HostCoordinator
from .power import power
from .sources import SourceAuthError, SourceError


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register the commands, once per run."""
    websocket_api.async_register_command(hass, ws_subscribe_hosts)
    websocket_api.async_register_command(hass, ws_subscribe_power)
    websocket_api.async_register_command(hass, ws_subscribe)
    websocket_api.async_register_command(hass, ws_subscribe_details)
    websocket_api.async_register_command(hass, ws_subscribe_containers)
    websocket_api.async_register_command(hass, ws_forget_container)
    websocket_api.async_register_command(hass, ws_subscribe_events)


def _find(hass: HomeAssistant, msg: dict[str, Any]) -> HostConfigEntry | None:
    """The machine asked for, or the only one there is."""
    entries = [
        e
        for e in hass.config_entries.async_entries(DOMAIN)
        if e.state is ConfigEntryState.LOADED and msg.get("entry_id") in (None, e.entry_id)
    ]
    return entries[0] if len(entries) == 1 else None


def _missing(connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "No such machine is set up")


def _feed(
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
    entry: HostConfigEntry,
    watch: Callable[[CALLBACK_TYPE], CALLBACK_TYPE],
    message: Callable[[], dict[str, Any] | None],
) -> None:
    """Send a message now and after each change, and "gone" when the machine's setup ends."""
    gone = False

    @callback
    def update() -> None:
        if not gone and (event := message()):
            connection.send_message(websocket_api.event_message(msg["id"], event))

    @callback
    def unloaded() -> None:
        # Reloaded with other options, or removed. The card subscribes again by itself.
        nonlocal gone
        if not gone and entry.state is not ConfigEntryState.LOADED:
            gone = True
            connection.send_message(websocket_api.event_message(msg["id"], {"type": "gone"}))

    connection.send_result(msg["id"])
    leave = watch(update)
    stop_unload = entry.async_on_state_change(unloaded)

    @callback
    def stop() -> None:
        nonlocal gone
        gone = True
        leave()
        stop_unload()

    connection.subscriptions[msg["id"]] = stop
    update()


@websocket_api.websocket_command({probatio.Required("type"): f"{DOMAIN}/subscribe_hosts"})
@callback
def ws_subscribe_hosts(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Send the machines there are, and again when one is added, renamed or removed."""
    sent: list[dict[str, str]] | None = None

    @callback
    def send(change: ConfigEntryChange | None = None, entry: ConfigEntry | None = None) -> None:
        nonlocal sent
        if entry is not None and entry.domain != DOMAIN:
            return
        # One that is reloading stays in the list, so its row doesn't come and go
        hosts = [
            {"id": e.entry_id, "name": e.title}
            for e in hass.config_entries.async_entries(DOMAIN, include_disabled=False)
            if change is not ConfigEntryChange.REMOVED or e is not entry
        ]
        if hosts != sent:
            sent = hosts
            connection.send_message(websocket_api.event_message(msg["id"], {"hosts": hosts}))

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(
        hass, SIGNAL_CONFIG_ENTRY_CHANGED, send
    )
    connection.send_result(msg["id"])
    send()


@websocket_api.websocket_command({probatio.Required("type"): f"{DOMAIN}/subscribe_power"})
@callback
def ws_subscribe_power(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Send the UPS units there are and the machines each feeds, and again when one changes."""
    units = power(hass)
    sent: list[dict[str, Any]] | None = None

    @callback
    def send() -> None:
        nonlocal sent
        rows = units.rows()
        if rows != sent:
            sent = rows
            connection.send_message(websocket_api.event_message(msg["id"], {"units": rows}))

    connection.subscriptions[msg["id"]] = units.watch(send)
    connection.send_result(msg["id"])
    send()


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/subscribe",
        probatio.Optional("entry_id"): str,
        # For a card that shows many machines at a glance
        probatio.Optional("calm", default=False): bool,
    }
)
@websocket_api.async_response
async def ws_subscribe(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Send the machine and its recent past, then each reading."""
    if (entry := _find(hass, msg)) is None:
        _missing(connection, msg)
        return
    host: HostCoordinator = entry.runtime_data
    ready = False
    gone = False

    def send(event: dict[str, Any]) -> None:
        connection.send_message(websocket_api.event_message(msg["id"], event))

    @callback
    def update() -> None:
        if not ready or gone:
            return
        if host.last_update_success and host.data is not None:
            send({"type": "snapshot", "snapshot": host.data.snapshot(host.interval)})
        else:
            send({"type": "offline", "since": host.seen})

    leave = host.watch(update, msg["calm"])

    @callback
    def stop() -> None:
        nonlocal gone
        gone = True
        leave()
        stop_unload()

    @callback
    def unloaded() -> None:
        # Reloaded with other options, or removed. The card subscribes again by itself.
        nonlocal gone
        if not gone and entry.state is not ConfigEntryState.LOADED:
            gone = True
            send({"type": "gone"})

    stop_unload = entry.async_on_state_change(unloaded)
    connection.subscriptions[msg["id"]] = stop
    connection.send_result(msg["id"])

    def begin(past: list[dict[str, Any]]) -> None:
        nonlocal ready
        ready = True
        reading = host.data
        send(
            {
                "type": "init",
                "host": {
                    "id": entry.entry_id,
                    "name": entry.title,
                    "os": entry.data.get(CONF_OS),
                    "cpu_name": None,
                },
                "history": past,
                "snapshot": reading and reading.snapshot(host.interval),
            }
        )
        if not host.last_update_success:
            send({"type": "offline", "since": host.seen})

    if not host.last_update_success:
        # Trying again can take a while: say what is known first
        begin([])
        await host.async_refresh()
        return
    if not host.fresh():
        await host.async_refresh()
    past = await host.history()
    if not gone:
        begin(past)


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/subscribe_details",
        probatio.Optional("entry_id"): str,
    }
)
@callback
def ws_subscribe_details(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Send containers and processes every few seconds, for as long as somebody reads them."""
    if (entry := _find(hass, msg)) is None:
        _missing(connection, msg)
        return
    host: HostCoordinator = entry.runtime_data

    connection.send_result(msg["id"])
    # The processes are None until they are read: containers don't wait for them
    details: dict[str, Any] = {"containers": None, "processes": None}

    async def containers() -> list[dict[str, Any]] | None:
        await host.read_containers()
        return host.containers.rows() or None

    async def follow(name: str, read: Callable[[], Awaitable[Any]]) -> None:
        while True:
            began = hass.loop.time()
            try:
                details[name] = await read()
            except SourceAuthError:
                return  # Home Assistant asks for the password; until then it isn't tried again
            except SourceError:
                pass  # the readings say that it is offline
            else:
                connection.send_message(websocket_api.event_message(msg["id"], dict(details)))
            # A machine that needs long for it gets as long a rest
            await asyncio.sleep(max(DETAILS_SECONDS, hass.loop.time() - began))

    tasks = [
        entry.async_create_background_task(hass, follow(name, read), f"{DOMAIN} {name}")
        for name, read in (("containers", containers), ("processes", host.busiest))
    ]

    @callback
    def stop() -> None:
        for task in tasks:
            task.cancel()

    connection.subscriptions[msg["id"]] = stop


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/subscribe_containers",
        probatio.Optional("entry_id"): str,
    }
)
@callback
def ws_subscribe_containers(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Send a machine's containers every few seconds, also the ones that stopped."""
    if (entry := _find(hass, msg)) is None:
        _missing(connection, msg)
        return
    containers = entry.runtime_data.containers

    def message() -> dict[str, Any] | None:
        # Before the first answer there is nothing to say, unless the machine is known to be off
        if containers.there is None and entry.runtime_data.last_update_success:
            return None
        return {
            "type": "containers",
            "online": containers.online,
            "since": containers.seen,
            "engine": containers.there,
            "containers": containers.rows() or [],
        }

    _feed(connection, msg, entry, containers.watch, message)


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/subscribe_events",
        probatio.Optional("entry_id"): str,
    }
)
@callback
def ws_subscribe_events(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Send what happened to a machine, and again when something does."""
    if (entry := _find(hass, msg)) is None:
        _missing(connection, msg)
        return
    events = entry.runtime_data.events

    def message() -> dict[str, Any]:
        return {"type": "events", "since": events.since, "events": events.rows()}

    _feed(connection, msg, entry, events.watch, message)


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/forget_container",
        probatio.Required("entry_id"): str,
        probatio.Required("name"): str,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_forget_container(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Leave out a container that stopped for good."""
    if (entry := _find(hass, msg)) is None:
        _missing(connection, msg)
        return
    await entry.runtime_data.forget_container(msg["name"])
    connection.send_result(msg["id"])
