"""What can become a sensor, what is worth preselecting, and how the picker lists it."""

from __future__ import annotations

from collections.abc import Callable, Mapping
from dataclasses import dataclass, field
import re

from .const import (
    CONF_CONTAINERS,
    CONF_DISK_READINGS,
    CONF_DISKS,
    CONF_GPUS,
    CONF_INTERFACES,
    CONF_MACHINE,
    CONF_PROBES,
)
from .model import Container, Disk, Gpu, Interface, Probe, ProbeKind, Reading

type Value = float | int | None
type Choice = Mapping[str, list[str]]

MACHINE: dict[str, Callable[[Reading], Value]] = {
    "cpu": lambda r: r.cpu and r.cpu.percent,
    "memory": lambda r: r.memory and r.memory.percent,
    "memory_used": lambda r: r.memory and r.memory.used,
    "swap": lambda r: r.swap and r.swap.percent,
    "load_1": lambda r: r.load and r.load[0],
    "load_5": lambda r: r.load and r.load[1],
    "load_15": lambda r: r.load and r.load[2],
    "download": lambda r: (r.traffic() or (None, None))[0],
    "upload": lambda r: (r.traffic() or (None, None))[1],
    "disk_read": lambda r: (r.activity() or (None, None))[0],
    "disk_write": lambda r: (r.activity() or (None, None))[1],
    "started": lambda r: None if r.uptime is None else r.at - r.uptime,
    "processes": lambda r: r.processes,
    "containers_running": lambda r: (
        None if r.containers is None else sum(c.running for c in r.containers)
    ),
}
MACHINE_DEFAULT = ["cpu", "memory", "download", "upload"]

DISK: dict[str, Callable[[Disk], Value]] = {
    "percent": lambda d: d.percent,
    "free": lambda d: d.free,
    "used": lambda d: d.used,
    "size": lambda d: d.size,
}
DISK_DEFAULT = ["percent", "free"]

INTERFACE: dict[str, Callable[[Interface], Value]] = {
    "rx": lambda i: i.rx,
    "tx": lambda i: i.tx,
}
GPU: dict[str, Callable[[Gpu], Value]] = {
    "percent": lambda g: g.percent,
    "memory": lambda g: g.memory_percent,
    "temperature": lambda g: g.temperature,
}
CONTAINER: dict[str, Callable[[Container], Value]] = {
    "cpu": lambda c: c.cpu if c.running else 0,
    "memory": lambda c: c.memory if c.running else 0,
}

PROCESSOR = re.compile(r"package|tctl|tdie|^cpu", re.I)


@dataclass(frozen=True, slots=True)
class Spec:
    """One sensor to make."""

    # Stable for good: it is part of the entity's unique id
    key: str
    # Which description and name it uses
    kind: str
    value: Callable[[Reading], Value]
    placeholders: dict[str, str] = field(default_factory=dict)
    # For an amount of disk space: how large the disk is
    size: Callable[[Reading], Value] | None = None


def _find[T](
    pick: Callable[[Reading], list[T] | None],
    same: Callable[[T], bool],
    read: Callable[[T], Value],
) -> Callable[[Reading], Value]:
    def value(reading: Reading) -> Value:
        item = next((i for i in pick(reading) or [] if same(i)), None)
        return None if item is None else read(item)

    return value


def specs(choice: Choice) -> list[Spec]:
    """The sensors a choice asks for. It needs no reading, so a switched-off machine keeps its
    sensors."""
    out = [Spec(k, k, MACHINE[k]) for k in choice.get(CONF_MACHINE, []) if k in MACHINE]
    for path in choice.get(CONF_DISKS, []):
        for name in choice.get(CONF_DISK_READINGS, []):
            if name not in DISK:
                continue
            out.append(
                Spec(
                    f"disk:{path}:{name}",
                    f"system_disk_{name}" if path == "/" else f"disk_{name}",
                    _find(lambda r: r.disks, lambda d, p=path: d.path == p, DISK[name]),
                    {} if path == "/" else {"item": path},
                    None
                    if name == "percent"
                    else _find(lambda r: r.disks, lambda d, p=path: d.path == p, lambda d: d.size),
                )
            )
    for label in choice.get(CONF_INTERFACES, []):
        out.extend(
            Spec(
                f"interface:{label}:{name}",
                f"interface_{name}",
                _find(lambda r: r.interfaces, lambda i, n=label: i.name == n, read),
                {"item": label},
            )
            for name, read in INTERFACE.items()
        )
    for entry in choice.get(CONF_PROBES, []):
        kind, _, label = entry.partition(":")
        if kind in ProbeKind:
            out.append(
                Spec(
                    f"probe:{entry}",
                    f"probe_{kind}",
                    _find(lambda r: r.probes, lambda p, n=label: p.label == n, lambda p: p.value),
                    {"item": label},
                )
            )
    for entry in choice.get(CONF_GPUS, []):
        key, _, label = entry.partition(":")
        out.extend(
            Spec(
                f"gpu:{key}:{name}",
                f"gpu_{name}",
                _find(lambda r: r.gpus, lambda g, k=key: g.id == k, read),
                {"item": label or key},
            )
            for name, read in GPU.items()
        )
    for label in choice.get(CONF_CONTAINERS, []):
        out.extend(
            Spec(
                f"container:{label}:{name}",
                f"container_{name}",
                _find(lambda r: r.containers, lambda c, n=label: c.name == n, read),
                {"item": label},
            )
            for name, read in CONTAINER.items()
        )
    return out


# ── the picker ──


@dataclass(frozen=True, slots=True)
class Offer:
    """One group of the picker: what can be chosen, and what it starts with."""

    options: list[tuple[str, str]]
    default: list[str]
    # Left out until asked for
    hidden: int = 0


def storage(size: float) -> str:
    """In steps of 1024, as the machines themselves count."""
    for unit in ("B", "KB", "MB", "GB"):
        if size < 1023.5:
            return f"{size:.0f} {unit}"
        size /= 1024
    return f"{size:.1f} TB"


def disk_label(disk: Disk) -> str:
    name = "System disk" if disk.path == "/" else disk.path
    return f"{name} ({storage(disk.size)}, {disk.percent:.0f}% full)"


def probe_entry(probe: Probe) -> str:
    return f"{probe.kind}:{probe.label}"


def probe_label(probe: Probe) -> str:
    unit = {ProbeKind.TEMPERATURE: " °C", ProbeKind.FAN: " rpm", ProbeKind.BATTERY: "%"}
    return f"{probe.label} ({probe.value:.0f}{unit[probe.kind]})"


def best_temperatures(probes: list[Probe]) -> list[str]:
    """The processor's own temperature, or the first there is: not one per core."""
    heat = [p for p in probes if p.kind is ProbeKind.TEMPERATURE]
    found = next((p for p in heat if PROCESSOR.search(p.label)), heat[0] if heat else None)
    return [probe_entry(found)] if found else []


def offers(reading: Reading, everything: bool = False) -> dict[str, Offer]:
    """What this machine can offer. Groups it has nothing for are left out."""
    machine = [k for k, read in MACHINE.items() if read(reading) is not None]
    # Rates need two samples; whether there is a network is known from the first
    if reading.traffic() is not None:
        machine = [k for k in MACHINE if k in machine or k in ("download", "upload")]
    if reading.drives:
        machine = [k for k in MACHINE if k in machine or k in ("disk_read", "disk_write")]
    out = {
        CONF_MACHINE: Offer([(k, k) for k in machine], [k for k in MACHINE_DEFAULT if k in machine])
    }

    shown = [d for d in reading.disks if everything or not d.hidden]
    if reading.disks:
        out[CONF_DISKS] = Offer(
            [(d.path, disk_label(d)) for d in shown],
            [d.path for d in reading.disks if not d.hidden],
            len(reading.disks) - len(shown),
        )
        out[CONF_DISK_READINGS] = Offer([(k, k) for k in DISK], DISK_DEFAULT)
    if reading.probes:
        out[CONF_PROBES] = Offer(
            [(probe_entry(p), probe_label(p)) for p in reading.probes],
            best_temperatures(reading.probes),
        )
    if reading.gpus:
        gpus = [(f"{g.id}:{g.name}", g.name) for g in reading.gpus]
        out[CONF_GPUS] = Offer(gpus, [value for value, _ in gpus])
    cables = [i for i in reading.interfaces if everything or not i.hidden]
    if reading.interfaces:
        out[CONF_INTERFACES] = Offer(
            [(i.name, i.name) for i in cables], [], len(reading.interfaces) - len(cables)
        )
    if reading.containers:
        names = sorted((c.name for c in reading.containers), key=str.lower)
        out[CONF_CONTAINERS] = Offer([(n, n) for n in names], [])
    return out
