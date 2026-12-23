"""Turns Glances' answers, version 4 or 5, into one kind of reading."""

from __future__ import annotations

from collections.abc import Callable, Iterable, Mapping
from datetime import datetime
import re
from typing import Any

from ...filters import Mount, sort_interfaces, sort_mounts, whole_drives
from ...model import (
    Container,
    Cpu,
    Disk,
    Drive,
    Gpu,
    Interface,
    Level,
    Probe,
    ProbeKind,
    Reading,
    Usage,
)

RISING = (Level.CRITICAL, Level.WARNING, Level.CAREFUL)
RUNNING = frozenset({"running", "healthy", "unhealthy", "starting"})
KINDS = {
    "temperature_core": ProbeKind.TEMPERATURE,
    "temperature_hdd": ProbeKind.TEMPERATURE,
    "fan_speed": ProbeKind.FAN,
    "battery": ProbeKind.BATTERY,
}
# Glances' own defaults, for a server that doesn't publish its limits
CPU_WARNING = 75.0
CPU_CRITICAL = 85.0


def number(value: Any) -> float | None:
    """A number, or None for anything else Glances may put there."""
    if isinstance(value, bool) or not isinstance(value, int | float):
        return None
    return float(value) if value == value else None


def rows(answer: Any) -> list[dict[str, Any]]:
    """A list plugin's rows: bare in version 4, wrapped in version 5."""
    if isinstance(answer, Mapping):
        answer = answer.get("data")
    return [r for r in answer if isinstance(r, dict)] if isinstance(answer, list) else []


class Reader:
    """Reads one server's answers; knows its version and limits."""

    def __init__(self, version: int, limits: Mapping[str, Any] | None = None) -> None:
        self.version = version
        self.limits = limits or {}
        # Stand in for samples that weren't measured
        self._load: float | None = None
        self._cores: list[float] = []

    # ── levels ──

    def limit(self, plugin: str, name: str, level: str) -> float | None:
        """A limit: {plugin: {field: {level: n}}} in 5, {plugin: {plugin_field_level: n}} in 4."""
        limits = self.limits.get(plugin)
        if not isinstance(limits, Mapping):
            return None
        if self.version >= 5:
            field = limits.get(name)
            return number(field.get(level)) if isinstance(field, Mapping) else None
        specific = number(limits.get(f"{plugin}_{name}_{level}"))
        return specific if specific is not None else number(limits.get(f"{plugin}_{level}"))

    def level(
        self,
        answer: Any,
        plugin: str,
        name: str,
        value: float | None,
        item: str | None = None,
    ) -> Level:
        """Version 5 says the level; for 4 it follows from the limits."""
        if isinstance(answer, Mapping) and isinstance(levels := answer.get("_levels"), Mapping):
            if item is not None:
                levels = levels.get(item) or {}
            said = levels.get(name)
            if isinstance(said, Mapping):
                try:
                    return Level(str(said.get("level")).lower())
                except ValueError:
                    pass
        if value is not None:
            for level in RISING:
                limit = self.limit(plugin, name, level)
                if limit is not None and value >= limit:
                    return level
        return Level.OK

    # ── readings ──

    def read(self, raw: Mapping[str, Any], at: float) -> Reading:
        """One reading from the plugins' answers; what is missing stays empty."""
        load = raw.get("load")
        load = load if isinstance(load, Mapping) else {}
        loads = [number(load.get(k)) for k in ("min1", "min5", "min15")]
        count = raw.get("processcount")
        processes = number(count.get("total")) if isinstance(count, Mapping) else None
        cpu = self.cpu(raw.get("cpu"), raw.get("percpu"))
        containers = None
        if "containers" in raw:
            containers = self.containers(raw["containers"], cores(raw), memory_size(raw))
        return Reading(
            at=at,
            cpu=cpu,
            memory=self.usage(raw.get("mem"), "mem"),
            swap=self.usage(raw.get("memswap"), "memswap"),
            load=(loads[0], loads[1], loads[2])
            if loads[0] is not None and loads[1] is not None and loads[2] is not None
            else None,
            uptime=uptime(raw.get("uptime")),
            processes=int(processes) if processes is not None else None,
            disks=self.disks(raw.get("fs")),
            drives=self.drives(raw.get("diskio")),
            interfaces=self.interfaces(raw.get("network")),
            probes=self.probes(raw.get("sensors")),
            gpus=self.gpus(raw.get("gpu")),
            containers=containers,
        )

    def cpu(self, answer: Any, per_core: Any) -> Cpu | None:
        if not isinstance(answer, Mapping) or number(answer.get("total")) is None:
            return None
        listed = rows(per_core)
        if listed and all(measured(row) for row in listed):
            self._cores = [number(row.get("total")) or 0.0 for row in listed]
            if not measured(answer):
                self._load = round(sum(self._cores) / len(self._cores), 1)
        if measured(answer):
            self._load = number(answer.get("total"))
        if self._load is None:
            return None
        total = self._load
        return Cpu(
            percent=total,
            level=self.level(answer, "cpu", "total", total),
            warning=self.limit("cpu", "total", "warning") or CPU_WARNING,
            critical=self.limit("cpu", "total", "critical") or CPU_CRITICAL,
            cores=self._cores,
        )

    def usage(self, answer: Any, plugin: str) -> Usage | None:
        if not isinstance(answer, Mapping):
            return None
        percent, used, total = (number(answer.get(k)) for k in ("percent", "used", "total"))
        if percent is None or used is None or not total:
            return None
        level = self.level(answer, plugin, "percent", percent)
        return Usage(percent, int(used), int(total), level)

    def disks(self, answer: Any) -> list[Disk]:
        percents: dict[str, float] = {}
        mounts: list[Mount] = []
        for row in rows(answer):
            size, used = number(row.get("size")), number(row.get("used"))
            percent = number(row.get("percent"))
            path = row.get("mnt_point")
            if not path or not size or used is None or percent is None:
                continue
            free = number(row.get("free"))
            percents[path] = percent
            mounts.append(
                Mount(
                    path=str(path),
                    device=str(row.get("device_name") or ""),
                    fs=str(row.get("fs_type") or ""),
                    size=int(size),
                    used=int(used),
                    free=int(size - used if free is None else free),
                )
            )
        real, rest = sort_mounts(mounts)

        def disk(path: str, mount: Mount, hidden: bool) -> Disk:
            percent = percents[mount.path]
            level = self.level(answer, "fs", "percent", percent, mount.path)
            return Disk(path, mount.size, mount.used, mount.free, percent, level, hidden)

        return [
            *(disk(path, mount, False) for path, mount in real),
            *(disk(mount.path, mount, True) for mount in rest),
        ]

    def drives(self, answer: Any) -> list[Drive]:
        tail = "" if self.version >= 5 else "_rate_per_sec"
        found = {
            str(row["disk_name"]): row
            for row in rows(answer)
            if row.get("disk_name") and not row.get("hidden")
        }
        return [
            Drive(
                name,
                number(found[name].get(f"read_bytes{tail}")),
                number(found[name].get(f"write_bytes{tail}")),
            )
            for name in sorted(whole_drives(found))
        ]

    def interfaces(self, answer: Any) -> list[Interface]:
        found = {
            str(row["interface_name"]): row for row in rows(answer) if row.get("interface_name")
        }
        hidden, counted = sort_interfaces(
            {
                name: row.get("is_up") is not False and not row.get("hidden")
                for name, row in found.items()
            }
        )
        down, up = (
            ("bytes_recv", "bytes_sent")
            if self.version >= 5
            else ("bytes_recv_rate_per_sec", "bytes_sent_rate_per_sec")
        )
        return [
            Interface(
                name=name,
                rx=number(row.get(down)),
                tx=number(row.get(up)),
                hidden=name in hidden,
                counted=name in counted,
            )
            for name, row in found.items()
        ]

    def probes(self, answer: Any) -> list[Probe]:
        found: dict[str, Probe] = {}
        for row in rows(answer):
            kind = KINDS.get(str(row.get("type")))
            value = number(row.get("value"))
            label = str(row.get("label") or "").strip()
            if kind is None or value is None or not label or label in found:
                continue
            if kind is ProbeKind.TEMPERATURE:
                if str(row.get("unit", "C")).upper().startswith("F"):
                    value = round((value - 32) / 1.8, 1)
                level = self.probe_level(answer, row, label, value)
            else:
                level = Level.OK
            found[label] = Probe(label, kind, value, level)
        return list(found.values())

    def probe_level(self, answer: Any, row: Mapping[str, Any], label: str, value: float) -> Level:
        if isinstance(answer, Mapping):
            return self.level(answer, "sensors", "value", value, label)
        # Version 4 trusts the hardware's own limits first
        for level in (Level.CRITICAL, Level.WARNING):
            limit = number(row.get(level))
            if limit and value >= limit:
                return level
        if number(row.get("critical")) or number(row.get("warning")):
            return Level.OK
        return self.level(answer, "sensors", str(row.get("type")), value)

    def gpus(self, answer: Any) -> list[Gpu]:
        found = []
        for index, row in enumerate(rows(answer)):
            key = str(row.get("gpu_id", index))
            percent = number(row.get("proc"))
            found.append(
                Gpu(
                    id=key,
                    name=str(row.get("name") or f"GPU {index + 1}"),
                    percent=percent,
                    memory_percent=number(row.get("mem")),
                    temperature=number(row.get("temperature")),
                    level=self.level(answer, "gpu", "proc", percent, key),
                )
            )
        return found

    def containers(
        self, answer: Any, machine_cores: int, memory_size: float | None = None
    ) -> list[Container]:
        found = []
        for row in rows(answer):
            if not row.get("name"):
                continue
            status = str(row.get("status") or "unknown").lower()
            cpu, memory = number(row.get("cpu_percent")), number(row.get("memory_usage"))
            if memory is not None:
                memory = max(0, memory - (number(row.get("memory_inactive_file")) or 0))
            limit, started = number(row.get("memory_limit")), number(row.get("started_at"))
            image = row.get("image")
            if isinstance(image, list):
                image = ", ".join(map(str, image))
            found.append(
                Container(
                    name=str(row["name"]),
                    status=status,
                    running=status in RUNNING,
                    cpu=None if cpu is None else cpu / machine_cores,
                    memory=None if memory is None else int(memory),
                    memory_limit=int(limit) if limit else None,
                    limited=bool(limit and memory_size and limit < memory_size * 0.98),
                    rx=number(row.get("network_rx")),
                    tx=number(row.get("network_tx")),
                    read=number(row.get("io_rx")),
                    write=number(row.get("io_wx")),
                    image=str(image) if image else None,
                    ports=str(row.get("ports") or "") or None,
                    started=None if started is None else int(started),
                    up=str(row.get("uptime") or "") or None,
                )
            )
        return found

    def history(self, answers: Mapping[str, Any], now: float) -> list[dict[str, Any]]:
        """The recent past Glances remembers, as the graphs' points.

        Its clock may be off from Home Assistant's. The last sample was only just taken, so the
        rest is placed by how long before it each one was.
        """
        loads = self.series(
            answers.get("cpu"), ("total",) if self.version >= 5 else ("user", "system")
        )
        if not loads:
            return []
        lines = {"memory": self.series(answers.get("mem"), ("percent",))}
        lines["rx"], lines["tx"] = self.totals(
            answers.get("network"),
            ("bytes_recv", "bytes_sent"),
            lambda names: sort_interfaces(dict.fromkeys(names, True))[1],
        )
        lines["read"], lines["write"] = self.totals(
            answers.get("diskio"), ("read_bytes", "write_bytes"), whole_drives
        )
        shift = now - max(loads)
        points = []
        for t, load in sorted(loads.items()):
            values = {"processor": load}
            for name, line in lines.items():
                if (value := nearest(line, t)) is not None:
                    values[name] = value
            points.append({"t": t + shift, "v": values})
        return points

    def series(self, answer: Any, names: tuple[str, ...]) -> dict[float, float]:
        """Time to value, the named series added up."""
        if not isinstance(answer, Mapping):
            return {}
        out: dict[float, float] = {}
        if self.version >= 5:
            times = answer.get("timestamps") or []
            values = (answer.get("series") or {}).get(names[0]) or []
            for t, v in zip(times, values, strict=False):
                if (value := number(v)) is not None:
                    out[float(t)] = value
            return out
        columns = [answer.get(name) or [] for name in names]
        for samples in zip(*columns, strict=False):
            values = [number(sample[1]) for sample in samples]
            # Nothing at all is a sample that wasn't measured
            if None not in values and any(values):
                out[seconds(samples[0][0])] = sum(v for v in values if v is not None)
        return out

    def totals(
        self, answer: Any, names: tuple[str, str], count: Callable[[Iterable[str]], set[str]]
    ) -> tuple[dict[float, float], dict[float, float]]:
        """Two rates over time, each added up over the interfaces or drives that count."""
        if not isinstance(answer, Mapping):
            return {}, {}
        totals: tuple[dict[float, float], dict[float, float]] = ({}, {})
        for total, name in zip(totals, names, strict=True):
            if self.version >= 5:
                by_name = (answer.get("series") or {}).get(name) or {}
                times = [float(t) for t in answer.get("timestamps") or []]
                lines = {k: list(zip(times, v, strict=False)) for k, v in by_name.items()}
            else:
                tail = f"_{name}_rate_per_sec"
                lines = {
                    k.removesuffix(tail): [(seconds(t), x) for t, x in v]
                    for k, v in answer.items()
                    if k.endswith(tail)
                }
            for line in (lines[k] for k in count(lines)):
                # Each is sampled a few microseconds after the last. One can also be there twice
                at = {round(t, 1): value for t, v in line if (value := number(v)) is not None}
                for key, value in at.items():
                    total[key] = total.get(key, 0) + value
        return totals


def processes(answer: Any, machine_cores: int, limit: int = 8) -> list[dict[str, Any]]:
    """The busiest programs, their processes added up, as a share of the whole machine."""
    groups: dict[str, dict[str, Any]] = {}
    for row in rows(answer):
        name = str(row.get("name") or "").strip()
        if not name:
            continue
        group = groups.setdefault(name, {"name": name, "count": 0, "cpu": 0, "memory_percent": 0})
        group["count"] += 1
        group["cpu"] += (number(row.get("cpu_percent")) or 0) / machine_cores
        group["memory_percent"] += number(row.get("memory_percent")) or 0
    ranked = sorted(groups.values(), key=lambda g: (-g["cpu"], -g["memory_percent"]))
    return ranked[:limit]


def cores(raw: Mapping[str, Any]) -> int:
    """How many cores the machine has; processes and containers count each as 100%."""
    for plugin in ("cpu", "load"):
        answer = raw.get(plugin)
        if isinstance(answer, Mapping) and (count := number(answer.get("cpucore"))):
            return max(1, int(count))
    return len(rows(raw.get("percpu"))) or 1


def memory_size(raw: Mapping[str, Any]) -> float | None:
    """All the memory the machine has, which a container without a limit of its own may use."""
    mem = raw.get("mem")
    return number(mem.get("total")) if isinstance(mem, Mapping) else None


def measured(row: Mapping[str, Any]) -> bool:
    """Whether a processor sample is real. Now and then version 4 answers with an empty one: all
    zeros, or every core at 100%, and no parts that add up to it."""
    if "idle" not in row:
        return True
    parts = ("user", "system", "idle", "nice", "iowait", "irq", "softirq", "steal")
    return sum(number(row.get(k)) or 0 for k in parts) > 50


def unmeasured(raw: Mapping[str, Any]) -> bool:
    """Whether asking for the processor again is worth it."""
    cpu = raw.get("cpu")
    return (isinstance(cpu, Mapping) and not measured(cpu)) or not all(
        measured(row) for row in rows(raw.get("percpu"))
    )


def uptime(answer: Any) -> int | None:
    """Seconds since boot: a number in version 5, "7 days, 2:43:38" in version 4."""
    if isinstance(answer, Mapping):
        value = number(answer.get("seconds"))
        return None if value is None else int(value)
    if not isinstance(answer, str):
        return None
    match = re.fullmatch(r"(?:(\d+) days?, )?(\d+):(\d+):(\d+)(?:\.\d+)?", answer.strip())
    if not match:
        return None
    days, hours, minutes, secs = (int(g or 0) for g in match.groups())
    return ((days * 24 + hours) * 60 + minutes) * 60 + secs


def seconds(stamp: Any) -> float:
    return datetime.fromisoformat(stamp).timestamp() if isinstance(stamp, str) else float(stamp)


def nearest(line: Mapping[float, float], t: float) -> float | None:
    if not line:
        return None
    key = min(line, key=lambda k: abs(k - t))
    return line[key] if abs(key - t) <= 1.5 else None
