"""Adding a machine: where it is, then which of its readings become sensors."""

from __future__ import annotations

from collections.abc import Mapping
import re
from typing import Any, override

from homeassistant.config_entries import (
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlowWithReload,
)
from homeassistant.const import (
    CONF_HOST,
    CONF_NAME,
    CONF_PASSWORD,
    CONF_PORT,
    CONF_SSL,
    CONF_USERNAME,
    CONF_VERIFY_SSL,
)
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.selector import (
    BooleanSelector,
    SelectOptionDict,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
    TextSelector,
    TextSelectorConfig,
    TextSelectorType,
)
import probatio
from yarl import URL

from .catalog import Offer, offers
from .const import (
    CONF_DISK_READINGS,
    CONF_MACHINE,
    CONF_OS,
    CONF_SHOW_ALL,
    CONF_SOURCE,
    CONF_UPS,
    DOMAIN,
)
from .coordinator import HostConfigEntry
from .model import Reading
from .power import Unit, power
from .sources import (
    DEFAULT_SOURCE,
    Found,
    SourceAuthError,
    SourceError,
    SourceVersionError,
    create,
)
from .sources.glances import DEFAULT_PORT, DEFAULT_USERNAME

PASSWORD = TextSelector(TextSelectorConfig(type=TextSelectorType.PASSWORD))
# What Docker calls a container that wasn't given a name
CONTAINER_ID = re.compile(r"^[0-9a-f]{12}$")


def where_schema(known: Mapping[str, Any]) -> probatio.Schema:
    """The form for where Glances is. A saved password is never sent back to the browser."""
    return probatio.Schema(
        {
            probatio.Required(CONF_HOST, default=known.get(CONF_HOST, probatio.UNDEFINED)): str,
            probatio.Required(CONF_PORT, default=known.get(CONF_PORT, DEFAULT_PORT)): int,
            probatio.Optional(
                CONF_USERNAME,
                description={"suggested_value": known.get(CONF_USERNAME)},
            ): str,
            probatio.Optional(CONF_PASSWORD): PASSWORD,
            probatio.Required(CONF_SSL, default=known.get(CONF_SSL, False)): bool,
            probatio.Required(CONF_VERIFY_SSL, default=known.get(CONF_VERIFY_SSL, True)): bool,
        }
    )


def tidy(where: dict[str, Any]) -> dict[str, Any]:
    """Accepts a whole address pasted as the host: http://192.168.1.5:61208/

    A username and password in it are left out.
    """
    typed = where[CONF_HOST].strip()
    where = {**where, CONF_HOST: typed}
    whole = "://" in typed
    # Several colons without brackets are an IPv6 address
    if whole or "@" in typed or typed.startswith("[") or typed.count(":") == 1:
        try:
            url = URL(typed if whole else f"http://{typed}")
        except ValueError:
            url = URL()
        if url.host:
            where[CONF_HOST] = url.host
            if whole:
                where[CONF_SSL] = url.scheme == "https"
            if url.explicit_port:
                where[CONF_PORT] = url.explicit_port
    where[CONF_HOST] = where[CONF_HOST].rpartition("@")[2].strip("/[]").lower()
    return where


async def look(
    hass: HomeAssistant, where: Mapping[str, Any]
) -> tuple[Found | None, dict[str, str]]:
    """The machine as its source finds it, or the form's errors."""
    try:
        return await create(hass, where).find(), {}
    except SourceAuthError:
        return None, {"base": "invalid_auth"}
    except SourceVersionError:
        return None, {"base": "wrong_version"}
    except SourceError:
        return None, {"base": "cannot_connect"}


def machine_name(where: Mapping[str, Any], found: Found) -> str:
    """What to call the machine: its own name, unless that is only a container's."""
    host = found.hostname or ""
    return where[CONF_HOST] if not host or CONTAINER_ID.match(host) else host


def _select(options: list[SelectOptionDict], key: str | None = None) -> SelectSelector:
    config = SelectSelectorConfig(
        options=options, multiple=True, mode=SelectSelectorMode.DROPDOWN, sort=False
    )
    if key:
        config["translation_key"] = key
    return SelectSelector(config)


class Picker:
    """The form for choosing sensors, shared by setup and the options."""

    def __init__(
        self,
        reading: Reading,
        chosen: Mapping[str, Any] | None = None,
        units: list[Unit] | None = None,
    ) -> None:
        self.reading = reading
        self.chosen = dict(chosen) if chosen is not None else None
        self.everything = False
        # The UPS units there are, for saying which one feeds the machine
        self.units = units or []

    def schema(self, name: str | None = None) -> probatio.Schema:
        """The form: what this machine has, less the duplicates unless asked for."""
        fields: dict[Any, Any] = {}
        if name is not None:
            fields[probatio.Required(CONF_NAME, default=name)] = str
        found = offers(self.reading, self.everything)
        # Chosen before and gone since, such as a stopped container: still there to keep or drop
        for key, saved in (self.chosen or {}).items():
            if saved and key not in found and isinstance(saved, list):
                found[key] = Offer([], [])
        for key, offer in found.items():
            chosen = offer.default if self.chosen is None else self.chosen.get(key, [])
            labels = dict(offer.options)
            options = [
                SelectOptionDict(value=value, label=label)
                for value, label in (*offer.options, *((c, c) for c in chosen if c not in labels))
            ]
            fixed = key in (CONF_MACHINE, CONF_DISK_READINGS)
            fields[probatio.Optional(key, default=list(chosen))] = _select(
                options, key if fixed else None
            )
        linked = (self.chosen or {}).get(CONF_UPS)
        if self.units or linked:
            # One that was linked and is gone stays, to keep or to drop
            gone = [] if not linked or any(u.id == linked for u in self.units) else [linked]
            options = [
                *(SelectOptionDict(value=u.id, label=u.name) for u in self.units),
                *(SelectOptionDict(value=i, label=i) for i in gone),
            ]
            fields[probatio.Optional(CONF_UPS, description={"suggested_value": linked})] = (
                SelectSelector(
                    SelectSelectorConfig(options=options, mode=SelectSelectorMode.DROPDOWN)
                )
            )
        if self.everything or self.hidden:
            fields[probatio.Required(CONF_SHOW_ALL, default=self.everything)] = BooleanSelector()
        return probatio.Schema(fields)

    @property
    def hidden(self) -> int:
        return sum(offer.hidden for offer in offers(self.reading).values())

    def take(self, user_input: dict[str, Any]) -> bool:
        """Keeps a submitted form; False when it only asked to list more, or less."""
        everything = user_input.get(CONF_SHOW_ALL, self.everything)
        self.chosen = {k: v for k, v in user_input.items() if isinstance(v, list)}
        if user_input.get(CONF_UPS):
            self.chosen[CONF_UPS] = user_input[CONF_UPS]
        if everything == self.everything:
            return True
        self.everything = everything
        return False


class HostPulseConfigFlow(ConfigFlow, domain=DOMAIN):
    """Adds a machine."""

    VERSION = 1

    def __init__(self) -> None:
        self._where: dict[str, Any] = {}
        self._name = ""
        self._picker: Picker | None = None

    @staticmethod
    @callback
    @override
    def async_get_options_flow(config_entry: HostConfigEntry) -> HostPulseOptionsFlow:
        """The picker again, whenever the choice should change."""
        return HostPulseOptionsFlow()

    @override
    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Ask where Glances is."""
        errors: dict[str, str] = {}
        if user_input is not None:
            user_input = tidy(user_input)
            self._async_abort_entries_match(
                {CONF_HOST: user_input[CONF_HOST], CONF_PORT: user_input[CONF_PORT]}
            )
            user_input = {CONF_SOURCE: DEFAULT_SOURCE, **user_input}
            found, errors = await look(self.hass, user_input)
            if found is not None:
                self._name = machine_name(user_input, found)
                self._where = {**user_input, CONF_OS: found.system}
                self._picker = Picker(found.reading, units=power(self.hass).units())
                return await self.async_step_sensors()
        return self.async_show_form(
            step_id="user",
            data_schema=where_schema(user_input or {}),
            errors=errors,
            description_placeholders={"port": str(DEFAULT_PORT), "username": DEFAULT_USERNAME},
        )

    async def async_step_sensors(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Ask which readings become sensors."""
        assert self._picker is not None
        if user_input is not None:
            self._name = user_input.get(CONF_NAME, "").strip() or self._name
            if self._picker.take(user_input):
                self._async_abort_entries_match(
                    {CONF_HOST: self._where[CONF_HOST], CONF_PORT: self._where[CONF_PORT]}
                )
                return self.async_create_entry(
                    title=self._name, data=self._where, options=self._picker.chosen
                )
        return self.async_show_form(
            step_id="sensors",
            data_schema=self._picker.schema(self._name),
            description_placeholders={"hidden": str(self._picker.hidden)},
        )

    async def async_step_reconfigure(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Change where Glances is; the sensors stay as they are."""
        entry = self._get_reconfigure_entry()
        errors: dict[str, str] = {}
        if user_input is not None:
            user_input = tidy(user_input)
            for other in self._async_current_entries():
                if other.entry_id != entry.entry_id and (
                    (other.data[CONF_HOST], other.data[CONF_PORT])
                    == (user_input[CONF_HOST], user_input[CONF_PORT])
                ):
                    return self.async_abort(reason="already_configured")
            # An empty password keeps the saved one, but only for the machine it was given for:
            # it is never sent to another address. Clearing the username drops both.
            same = user_input[CONF_HOST] == entry.data[CONF_HOST]
            if same and user_input.get(CONF_USERNAME) and CONF_PASSWORD not in user_input:
                saved = entry.data.get(CONF_PASSWORD)
                if saved:
                    user_input[CONF_PASSWORD] = saved
            user_input = {CONF_SOURCE: entry.data.get(CONF_SOURCE, DEFAULT_SOURCE), **user_input}
            found, errors = await look(self.hass, user_input)
            if found is not None:
                data = {**user_input, CONF_OS: found.system}
                return self.async_update_reload_and_abort(entry, data=data)
        return self.async_show_form(
            step_id="reconfigure",
            data_schema=where_schema(user_input or entry.data),
            errors=errors,
        )

    async def async_step_reauth(self, entry_data: Mapping[str, Any]) -> ConfigFlowResult:
        """Glances refused the saved password."""
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Ask for the username and password again."""
        entry = self._get_reauth_entry()
        errors: dict[str, str] = {}
        if user_input is not None:
            found, errors = await look(self.hass, {**entry.data, **user_input})
            if found is not None:
                return self.async_update_reload_and_abort(entry, data_updates=user_input)
        username = entry.data.get(CONF_USERNAME) or DEFAULT_USERNAME
        return self.async_show_form(
            step_id="reauth_confirm",
            data_schema=probatio.Schema(
                {
                    probatio.Required(CONF_USERNAME, default=username): str,
                    probatio.Required(CONF_PASSWORD): PASSWORD,
                }
            ),
            errors=errors,
            description_placeholders={"name": entry.title},
        )


class HostPulseOptionsFlow(OptionsFlowWithReload):
    """The picker again."""

    def __init__(self) -> None:
        self._picker: Picker | None = None

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Show and save the choice."""
        if self._picker is None:
            found, errors = await look(self.hass, self.config_entry.data)
            if found is None:
                return self.async_abort(reason=errors["base"])
            self._picker = Picker(
                found.reading, self.config_entry.options, power(self.hass).units()
            )
        if user_input is not None and self._picker.take(user_input):
            return self.async_create_entry(data=self._picker.chosen or {})
        return self.async_show_form(
            step_id="init",
            data_schema=self._picker.schema(),
            description_placeholders={"hidden": str(self._picker.hidden)},
        )
