"""The sources there are, by the name kept in a machine's entry."""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

from homeassistant.core import HomeAssistant

from ..const import CONF_SOURCE
from .base import Ask, Found, Source, SourceAuthError, SourceError, SourceVersionError
from .glances import GlancesSource

SOURCES: dict[str, type[Source]] = {GlancesSource.kind: GlancesSource}
# Machines added before there was a choice
DEFAULT_SOURCE = GlancesSource.kind

__all__ = [
    "DEFAULT_SOURCE",
    "SOURCES",
    "Ask",
    "Found",
    "Source",
    "SourceAuthError",
    "SourceError",
    "SourceVersionError",
    "create",
]


def create(hass: HomeAssistant, where: Mapping[str, Any]) -> Source:
    """The source for a machine, from its entry's data or a filled-in form."""
    kind = where.get(CONF_SOURCE, DEFAULT_SOURCE)
    if kind not in SOURCES:
        raise SourceVersionError(f"Nothing here reads {kind}")
    return SOURCES[kind](hass, where)
