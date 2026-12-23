"""What a release has to get right before anybody can install it."""

from __future__ import annotations

import json
from pathlib import Path
import struct
import tomllib

ROOT = Path(__file__).parent.parent
INTEGRATION = ROOT / "custom_components" / "host_pulse"


def load(path: Path) -> dict:
    return json.loads(path.read_text())


def test_one_version() -> None:
    """The release workflow refuses a tag that differs from any of them."""
    version = load(INTEGRATION / "manifest.json")["version"]
    assert load(ROOT / "package.json")["version"] == version
    lock = load(ROOT / "package-lock.json")
    assert lock["version"] == lock["packages"][""]["version"] == version
    assert tomllib.loads((ROOT / "pyproject.toml").read_text())["project"]["version"] == version


def test_the_manifest() -> None:
    """What HACS asks of an integration, and where the repository is."""
    manifest = load(INTEGRATION / "manifest.json")
    for key in ("domain", "documentation", "issue_tracker", "codeowners", "name", "version"):
        assert manifest[key]
    assert manifest["issue_tracker"] == load(ROOT / "package.json")["bugs"]["url"]
    # Hassfest wants the domain, the name, then the rest by name
    assert list(manifest) == ["domain", "name", *sorted(set(manifest) - {"domain", "name"})]
    assert load(ROOT / "hacs.json")["name"] == manifest["name"]


def test_translations() -> None:
    """A custom integration ships translations/en.json; strings.json is where it is written."""
    assert load(INTEGRATION / "translations" / "en.json") == load(INTEGRATION / "strings.json")


def test_brand_images() -> None:
    """The icon, at the sizes Home Assistant asks for."""
    for name, size in (("icon.png", 256), ("icon@2x.png", 512)):
        data = (INTEGRATION / "brand" / name).read_bytes()
        assert data[:8] == b"\x89PNG\r\n\x1a\n"
        assert struct.unpack(">II", data[16:24]) == (size, size)


def test_the_cards_are_there() -> None:
    """The integration serves them from its own folder, so they are committed."""
    bundle = INTEGRATION / "frontend" / "host-pulse.js"
    assert bundle.stat().st_size > 50_000
