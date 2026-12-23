"""A made-up Glances server, as version 4 and as version 5."""

from __future__ import annotations

import asyncio
import time
from typing import Any
from unittest.mock import patch

import pytest

from custom_components.host_pulse.sources.glances.api import GlancesClient, GlancesError

GB = 1024**3
HOST = "atlas.test"


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations: None) -> None:
    """Let Home Assistant load custom_components/ in every test."""


def mount(path: str, device: str, fs: str, size: float, percent: float) -> dict[str, Any]:
    used = int(size * GB * percent / 100)
    total = int(size * GB)
    return {
        "mnt_point": path,
        "device_name": device,
        "fs_type": fs,
        "size": total,
        "used": used,
        "free": total - used,
        "percent": percent,
    }


OVERLAYS = 60
# A server with many containers and an NVIDIA card, as Glances sees it from its own container
MOUNTS = [
    mount("/etc/hosts", "/dev/sda2", "ext4", 500, 41),
    mount("/etc/hostname", "/dev/sda2", "ext4", 500, 41),
    mount("/etc/resolv.conf", "/dev/sda2", "ext4", 500, 41),
    mount("/etc/vulkan/implicit_layer.d/nvidia_layers.json", "/dev/sda2", "ext4", 500, 41),
    mount("/usr/bin/nvidia-smi", "/dev/sda2", "ext4", 500, 41),
    mount("/usr/lib/x86_64-linux-gnu/libcuda.so.580.1", "/dev/sda2", "ext4", 500, 41),
    mount("/srv/media", "/dev/sdb1", "ext4", 8000, 92),
    mount("/boot/efi", "/dev/sda1", "vfat", 0.5, 3),
    *(
        mount(f"/var/lib/docker/overlay2/{i:064x}/merged", "overlay", "overlay", 500, 41)
        for i in range(OVERLAYS)
    ),
]
# The partition and the volume show the drive's activity again
DRIVES = [("sda", 1000.0, 300.0), ("sda2", 1000.0, 300.0), ("sdb", 50.0, 0.0), ("dm-0", 50.0, 0.0)]
NETS = ["lo", "enp3s0", "docker0", "br-4f1c2d3e4f5a", "tailscale0"]
NETS += [f"veth{i:07x}" for i in range(OVERLAYS)]


class Server:
    """Answers like Glances; tests change its attributes to break it."""

    def __init__(self, version: int) -> None:
        self.version = version
        self.error: type[GlancesError] | None = None
        self.asked: list[str] = []
        self.load = 23.5
        self.measured = True
        self.missing: set[str] = set()
        # Containers that only just started
        self.young: set[str] = set()
        self.containers = [("jellyfin", "running", 80.0), ("backup", "exited", None)]
        # Paths that don't answer until the event is set, and paths that fail
        self.stuck: dict[str, asyncio.Event] = {}
        self.broken: set[str] = set()

    def rows(self, key: str, data: list[dict[str, Any]], levels: dict | None = None) -> Any:
        return data if self.version == 4 else {"_key": key, "_levels": levels or {}, "data": data}

    def answers(self) -> dict[str, Any]:
        v4 = self.version == 4
        rx, tx = (
            ("bytes_recv_rate_per_sec", "bytes_sent_rate_per_sec")
            if v4
            else ("bytes_recv", "bytes_sent")
        )
        levels = {m["mnt_point"]: {"percent": {"level": "ok"}} for m in MOUNTS}
        levels["/srv/media"]["percent"]["level"] = "critical"
        return {
            "system": {"hostname": "atlas", "linux_distro": "Debian 13", "os_name": "Linux"},
            "cpu": {
                "total": self.load,
                "user": self.load,
                "idle": 100 - self.load,
                "cpucore": 4,
            }
            if self.measured
            else {"total": 0.0, "user": 0.0, "idle": 0.0, "cpucore": 4},
            "percpu": self.rows(
                "cpu_number",
                [
                    {"cpu_number": i, "total": t, "user": t, "idle": 100 - t}
                    if self.measured
                    else {"cpu_number": i, "total": 100.0, "user": 0.0, "idle": 0.0}
                    for i, t in enumerate((0.0, 10.0, 20.0, 30.0))
                ],
            ),
            "mem": {"percent": 58.0, "used": 18 * 1024**3, "total": 31 * 1024**3},
            "memswap": {"percent": 1.0, "used": 10**7, "total": 10**9},
            "load": {"min1": 1.5, "min5": 1.25, "min15": 1.0, "cpucore": 4},
            "uptime": "41 days, 9:36:00" if v4 else {"seconds": 3576960},
            "processcount": {"total": 311},
            "fs": self.rows("mnt_point", MOUNTS, levels),
            "network": self.rows(
                "interface_name", [{"interface_name": n, rx: 2000.0, tx: 500.0} for n in NETS]
            ),
            "diskio": self.rows(
                "disk_name",
                [
                    {
                        "disk_name": name,
                        f"read_bytes{'_rate_per_sec' if v4 else ''}": read,
                        f"write_bytes{'_rate_per_sec' if v4 else ''}": write,
                    }
                    for name, read, write in DRIVES
                ],
            ),
            "sensors": self.rows(
                "label",
                [
                    {"label": "Core 0", "type": "temperature_core", "unit": "C", "value": 44},
                    {"label": "Package id 0", "type": "temperature_core", "unit": "C", "value": 47},
                    {"label": "fan1", "type": "fan_speed", "unit": "R", "value": 900},
                ],
            ),
            "gpu": self.rows(
                "gpu_id",
                [
                    {
                        "gpu_id": "nvidia0",
                        "name": "RTX 4060",
                        "proc": 12,
                        "mem": 30,
                        "temperature": 51,
                    }
                ],
            ),
            "containers": self.rows(
                "name",
                [
                    {
                        "name": n,
                        "status": s,
                        "cpu_percent": c,
                        "memory_usage": 10**9,
                        "memory_inactive_file": 4 * 10**8,
                        "image": ["example/" + n],
                        **(
                            {"uptime": "2 mins" if n in self.young else "3 days"}
                            if v4
                            else {"started_at": time.time() if n in self.young else 1000}
                        ),
                    }
                    for n, s, c in self.containers
                ],
            ),
            "processlist/top/40": [
                {"name": "ffmpeg", "cpu_percent": 200.0, "memory_percent": 2.0},
                {"name": "python3", "cpu_percent": 20.0, "memory_percent": 1.0},
                {"name": "python3", "cpu_percent": 10.0, "memory_percent": 3.0},
            ],
            "all/limits": {
                "cpu": {"cpu_total_warning": 70.0, "cpu_total_critical": 95.0},
                "fs": {"fs_careful": 50.0, "fs_warning": 70.0, "fs_critical": 90.0},
            }
            if v4
            else {"cpu": {"total": {"warning": 70.0, "critical": 95.0}}},
        }

    async def fetch(self, _client: GlancesClient, version: int, path: str) -> Any:
        self.asked.append(path)
        if path in self.stuck:
            await self.stuck[path].wait()
        if self.error or path in self.broken:
            raise (self.error or GlancesError)("broken")
        if version != self.version or path in self.missing:
            return None
        answers = self.answers()
        if path == "pluginslist":
            return [*(k for k in answers if "/" not in k), "processlist"]
        return answers.get(path)


@pytest.fixture(params=[4, 5], ids=["glances4", "glances5"])
def server(request: pytest.FixtureRequest) -> Any:
    fake = Server(request.param)

    def fetch(client: GlancesClient, version: int, path: str, timeout: float = 0) -> Any:
        return fake.fetch(client, version, path)

    with patch.object(GlancesClient, "_fetch", fetch):
        yield fake
