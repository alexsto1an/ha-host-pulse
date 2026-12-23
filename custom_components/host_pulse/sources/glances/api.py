"""A small client for Glances' REST API, versions 4 and 5."""

from __future__ import annotations

import asyncio
from typing import Any

import aiohttp

from ..base import SourceAuthError, SourceError, SourceVersionError

TIMEOUT = 10
VERSIONS = (5, 4)


class GlancesError(SourceError):
    """Glances can't be reached or doesn't answer as expected."""


class GlancesAuthError(GlancesError, SourceAuthError):
    """The username or password is wrong, or missing."""


class GlancesVersionError(GlancesError, SourceVersionError):
    """Something answers, but it isn't Glances 4 or 5."""


class GlancesClient:
    """Talks to one Glances server."""

    def __init__(
        self,
        session: aiohttp.ClientSession,
        host: str,
        port: int,
        *,
        ssl: bool = False,
        username: str | None = None,
        password: str | None = None,
    ) -> None:
        bare = f"[{host}]" if ":" in host else host
        self.url = f"{'https' if ssl else 'http'}://{bare}:{port}"
        self.version: int | None = None
        self.plugins: frozenset[str] = frozenset()
        self._session = session
        self._headers = (
            {"Authorization": aiohttp.encode_basic_auth(username or "glances", password)}
            if password
            else {}
        )

    async def connect(self) -> None:
        """Find out which version answers and what it can read."""
        for version in VERSIONS:
            plugins = await self._fetch(version, "pluginslist")
            if isinstance(plugins, list):
                self.version = version
                self.plugins = frozenset(plugins)
                return
        raise GlancesVersionError("Neither Glances 5 nor 4 answers there")

    async def get(self, path: str, timeout: float = TIMEOUT) -> Any:
        """One answer, or None when this server doesn't have it."""
        if self.version is None:
            await self.connect()
        assert self.version is not None
        return await self._fetch(self.version, path, timeout)

    async def get_plugins(self, names: list[str]) -> dict[str, Any]:
        """Several plugins' answers at once, without those that are missing or fail.

        Raises only when none of them answers, or the password is wrong.
        """
        wanted = [name for name in names if name in self.plugins]
        found: dict[str, Any] = {}
        failed: list[GlancesError] = []
        answers = await asyncio.gather(*(self.get(n) for n in wanted), return_exceptions=True)
        for name, answer in zip(wanted, answers, strict=True):
            if isinstance(answer, GlancesError) and not isinstance(answer, GlancesAuthError):
                failed.append(answer)
            elif isinstance(answer, BaseException):
                raise answer
            elif answer is not None:
                found[name] = answer
        if failed and not found:
            raise failed[0]
        if wanted and not found:
            # Replaced by another version, most likely
            raise GlancesError("Glances stopped answering for everything it listed")
        return found

    async def _fetch(self, version: int, path: str, timeout: float = TIMEOUT) -> Any:
        url = f"{self.url}/api/{version}/{path}"
        try:
            async with self._session.get(
                url, headers=self._headers, timeout=aiohttp.ClientTimeout(total=timeout)
            ) as response:
                if response.status in (401, 403):
                    raise GlancesAuthError("Glances refused the username or password")
                if response.status in (400, 404):
                    return None
                if response.status != 200:
                    raise GlancesError(f"Glances answered {response.status}")
                return await response.json(content_type=None)
        except (TimeoutError, aiohttp.ClientError) as err:
            raise GlancesError(f"Can't reach Glances: {err or type(err).__name__}") from err
        except ValueError as err:
            raise GlancesError("The answer isn't from Glances") from err
