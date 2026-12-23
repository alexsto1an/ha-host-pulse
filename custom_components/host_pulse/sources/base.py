"""What a machine's readings can come from.

A source knows one kind of server, such as Glances, and turns what it says into the readings in
model.py. Everything else, from the pace of the readings to the cards and the sensors, only knows
this file.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from collections.abc import Mapping
from dataclasses import dataclass
from typing import Any, ClassVar

from homeassistant.core import HomeAssistant

from ..model import Container, Reading

# What a reading can say is new in it
CONTAINERS = "containers"
UPTIME = "uptime"


class SourceError(Exception):
    """The machine can't be reached or doesn't answer as expected."""


class SourceAuthError(SourceError):
    """The username or password is wrong, or missing."""


class SourceVersionError(SourceError):
    """Something answers there, but nothing this source can read."""


@dataclass(frozen=True, slots=True)
class Ask:
    """What a reading is for."""

    # A card is open: the next reading is moments away
    watched: bool = False
    # The reading before failed, so nothing that is kept can be trusted
    again: bool = False
    # Whether the number of processes is wanted, which some machines need long for
    processes: bool = False


@dataclass(frozen=True, slots=True)
class Found:
    """A machine as it is when it is added."""

    # Everything it has, for choosing sensors
    reading: Reading
    # What it calls itself, and its system: "atlas", "Debian 13"
    hostname: str | None = None
    system: str | None = None


class Source(ABC):
    """One machine's server."""

    # The name in the entry's data, and the one people read
    kind: ClassVar[str]
    title: ClassVar[str]

    def __init__(self, hass: HomeAssistant, where: Mapping[str, Any]) -> None:
        self.hass = hass
        self.where = where

    @property
    def url(self) -> str | None:
        """Where a person can look at the server."""
        return None

    @property
    def software(self) -> str | None:
        """What answers, once it has: "Glances 5"."""
        return None

    @abstractmethod
    async def find(self) -> Found:
        """One full reading and what the machine says it is, for adding it."""

    @abstractmethod
    async def read(self, ask: Ask) -> Reading:
        """The reading now. Its `fresh` names what was read anew, of what isn't in every one."""

    def lost(self) -> None:  # noqa: B027
        """The reading failed, or the machine is no longer followed: drop what is on its way."""

    async def history(self, seconds: int, now: float) -> list[dict[str, Any]]:
        """The points the server itself remembers of the last seconds, on this clock."""
        return []

    async def containers(self) -> list[Container] | None:
        """The containers now; None without a container engine."""
        return None

    async def processes(self) -> list[dict[str, Any]]:
        """The busiest programs, as the card shows them."""
        return []
