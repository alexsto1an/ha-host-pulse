"""A machine's readings, the same whatever they came from.

Sizes are bytes, rates bytes per second, temperatures Celsius, times Unix seconds. None means
the machine didn't say.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import StrEnum
from typing import Any


class Level(StrEnum):
    """How far a number is past the limits set on the machine. The names are Glances'."""

    OK = "ok"
    CAREFUL = "careful"
    WARNING = "warning"
    CRITICAL = "critical"


@dataclass(frozen=True, slots=True)
class Cpu:
    percent: float
    level: Level
    warning: float
    critical: float
    cores: list[float]


@dataclass(frozen=True, slots=True)
class Usage:
    """Memory or swap."""

    percent: float
    used: int
    total: int
    level: Level


@dataclass(frozen=True, slots=True)
class Disk:
    path: str
    size: int
    used: int
    free: int
    percent: float
    level: Level
    # A second sight of another disk, or nothing anyone would call a disk
    hidden: bool = False


@dataclass(frozen=True, slots=True)
class Interface:
    name: str
    rx: float | None
    tx: float | None
    hidden: bool = False
    # Part of the machine's total: bridges and tunnels would count the same traffic twice
    counted: bool = True


@dataclass(frozen=True, slots=True)
class Drive:
    """A whole drive's activity. Windows names drives unlike disks, so the two can't be paired."""

    name: str
    read: float | None
    write: float | None


class ProbeKind(StrEnum):
    TEMPERATURE = "temperature"
    FAN = "fan"
    BATTERY = "battery"


@dataclass(frozen=True, slots=True)
class Probe:
    label: str
    kind: ProbeKind
    value: float
    level: Level


@dataclass(frozen=True, slots=True)
class Gpu:
    id: str
    name: str
    percent: float | None
    memory_percent: float | None
    temperature: float | None
    level: Level


STOPPED = frozenset({"created", "dead", "exited", "removing", "stopped"})


@dataclass(frozen=True, slots=True)
class Container:
    name: str
    status: str
    running: bool
    # Of the whole machine, not of one core
    cpu: float | None = None
    # Without the file cache, which is given back when needed
    memory: int | None = None
    # Its own limit when `limited`, or all the machine has
    memory_limit: int | None = None
    limited: bool = False
    # Bytes per second; None when not measured, as with the machine's own network
    rx: float | None = None
    tx: float | None = None
    read: float | None = None
    write: float | None = None
    image: str | None = None
    ports: str | None = None
    # When it started; version 4 only has words for how long ago, such as "3 days"
    started: int | None = None
    up: str | None = None
    # When it was last seen running, for one that was and isn't
    stopped: float | None = None

    @property
    def alive(self) -> bool:
        """Whether it is there at all: also while paused or starting again."""
        return self.status not in STOPPED


@dataclass(frozen=True, slots=True)
class Reading:
    """Everything read at one moment."""

    at: float
    cpu: Cpu | None = None
    memory: Usage | None = None
    swap: Usage | None = None
    load: tuple[float, float, float] | None = None
    uptime: int | None = None
    processes: int | None = None
    disks: list[Disk] = field(default_factory=list)
    drives: list[Drive] = field(default_factory=list)
    interfaces: list[Interface] = field(default_factory=list)
    probes: list[Probe] = field(default_factory=list)
    gpus: list[Gpu] = field(default_factory=list)
    containers: list[Container] | None = None
    # Whether the machine failed to answer since the reading before
    gap: bool = False
    # What was read anew for this one, of what isn't in every reading: "containers", "uptime"
    fresh: frozenset[str] = frozenset()
    # The processor's number stands in for a sample that wasn't measured
    rough: bool = False

    def traffic(self) -> tuple[float | None, float | None] | None:
        """Bytes per second down and up, over the interfaces that count."""
        counted = [i for i in self.interfaces if i.counted]
        if not counted:
            return None
        rx = [i.rx for i in counted if i.rx is not None]
        tx = [i.tx for i in counted if i.tx is not None]
        return (sum(rx) if rx else None, sum(tx) if tx else None)

    def activity(self) -> tuple[float | None, float | None] | None:
        """Bytes per second read and written, over all drives."""
        if not self.drives:
            return None
        read = [d.read for d in self.drives if d.read is not None]
        write = [d.write for d in self.drives if d.write is not None]
        return (sum(read) if read else None, sum(write) if write else None)

    def point(self) -> dict[str, Any]:
        """What the card's graphs draw: the time, and a value for each series that has one."""
        rx, tx = self.traffic() or (None, None)
        read, write = self.activity() or (None, None)
        series: dict[str, float | None] = {
            "processor": self.cpu and self.cpu.percent,
            "memory": self.memory and self.memory.percent,
            "swap": self.swap and self.swap.percent,
            "load": self.load and self.load[0],
            "rx": rx,
            "tx": tx,
            "read": read,
            "write": write,
        }
        for probe in self.probes:
            if probe.kind is ProbeKind.TEMPERATURE:
                series[f"temperature:{probe.label}"] = probe.value
        for gpu in self.gpus:
            series[f"graphics:{gpu.id}"] = gpu.percent
            series[f"graphics_memory:{gpu.id}"] = gpu.memory_percent
            series[f"graphics_temperature:{gpu.id}"] = gpu.temperature
        point: dict[str, Any] = {
            "t": self.at,
            "v": {k: v for k, v in series.items() if v is not None},
        }
        return point | {"gap": True} if self.gap else point

    def snapshot(self, interval: float) -> dict[str, Any]:
        """The message the card understands (src/data/types.ts)."""
        traffic, activity = self.traffic(), self.activity()
        return {
            "at": self.at,
            "interval": interval,
            "uptime": self.uptime,
            "cpu": self.cpu
            and {
                "percent": self.cpu.percent,
                "level": self.cpu.level,
                "limits": {"warning": self.cpu.warning, "critical": self.cpu.critical},
                "cores": self.cpu.cores,
            },
            "memory": self.memory
            and {
                "percent": self.memory.percent,
                "used": self.memory.used,
                "total": self.memory.total,
                "level": self.memory.level,
            },
            "swap": self.swap
            and {
                "percent": self.swap.percent,
                "used": self.swap.used,
                "total": self.swap.total,
                "level": self.swap.level,
            },
            "load": self.load and list(self.load),
            "disks": [
                {
                    "path": d.path,
                    "size": d.size,
                    "used": d.used,
                    "free": d.free,
                    "percent": d.percent,
                    "level": d.level,
                }
                for d in self.disks
                if not d.hidden
            ],
            "temperatures": [
                {"label": p.label, "value": p.value, "level": p.level}
                for p in self.probes
                if p.kind is ProbeKind.TEMPERATURE
            ],
            "gpus": [
                {
                    "id": g.id,
                    "name": g.name,
                    "percent": g.percent,
                    "memory_percent": g.memory_percent,
                    "temperature": g.temperature,
                    "level": g.level,
                }
                for g in self.gpus
            ],
            "network": traffic and {"rx": traffic[0], "tx": traffic[1]},
            "activity": activity and {"read": activity[0], "write": activity[1]},
            "drives": [{"name": d.name, "read": d.read, "write": d.write} for d in self.drives],
            "point": self.point(),
        }
