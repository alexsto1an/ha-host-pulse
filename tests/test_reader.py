"""Both versions read the same, and only real disks and networks come through."""

from __future__ import annotations

import pytest

from custom_components.host_pulse.catalog import offers, specs
from custom_components.host_pulse.filters import Mount, sort_interfaces, sort_mounts, whole_drives
from custom_components.host_pulse.model import Level, Reading
from custom_components.host_pulse.sources.glances.reader import Reader, processes, uptime

from .conftest import OVERLAYS, Server


def read(server: Server) -> Reading:
    answers = server.answers()
    return Reader(server.version, answers["all/limits"]).read(answers, 1000.0)


def test_both_versions_read_the_same(server: Server) -> None:
    r = read(server)
    assert r.cpu and (r.cpu.percent, r.cpu.warning, r.cpu.critical) == (23.5, 70, 95)
    assert r.cpu.cores == [0, 10, 20, 30]
    assert r.uptime == 3576960
    disks = {d.path: d for d in r.disks if not d.hidden}
    # /etc/hosts and the rest are the machine's own disk, under its own name
    assert set(disks) == {"/", "/srv/media"}
    assert disks["/"].percent == 41
    assert disks["/srv/media"].level is Level.CRITICAL
    # only the cable counts, not the same traffic again on bridges and tunnels
    assert r.traffic() == (2000, 500)
    assert [i.name for i in r.interfaces if not i.hidden] == ["enp3s0", "tailscale0"]
    # of the machine, not of one core
    assert r.containers and r.containers[0].cpu == 20
    assert not r.containers[1].running
    # what is only file cache isn't in use
    assert r.containers[0].memory == 6 * 10**8
    assert r.containers[0].image == "example/jellyfin"


def test_the_picker_starts_small(server: Server) -> None:
    found = offers(read(server))
    assert [v for v, _ in found["disks"].options] == ["/", "/srv/media"]
    assert found["disks"].hidden == OVERLAYS + 6
    assert found["interfaces"].default == []
    assert found["containers"].default == []
    assert found["probes"].default == ["temperature:Package id 0"]
    chosen = specs({key: offer.default for key, offer in found.items()})
    assert len(chosen) == 4 + 2 * 2 + 1 + 3
    assert all(s.value(read(server)) is not None for s in chosen)
    everything = offers(read(server), everything=True)
    assert len(everything["disks"].options) == OVERLAYS + 8


def m(path: str, device: str, fs: str = "ext4", size: int = 100, free: int = 50) -> Mount:
    return Mount(path, device, fs, size * 10**9, (size - free) * 10**9, free * 10**9)


@pytest.mark.parametrize(
    ("mounts", "shown"),
    [
        # two empty drives of one size are still two drives
        ([m("/mnt/a", "/dev/sdb1"), m("/mnt/b", "/dev/sdc1")], ["/mnt/a", "/mnt/b"]),
        # btrfs subvolumes
        ([m("/", "/dev/sda2", "btrfs"), m("/home", "/dev/sda2", "btrfs")], ["/"]),
        # Glances in a container with the whole machine mounted, as its docs suggest
        ([m("/rootfs", "/dev/sda2"), m("/etc/hosts", "/dev/sda2")], ["/rootfs"]),
        # only an overlay to go by
        ([m("/", "overlay", "overlay")], ["/"]),
        ([m("/", "overlay", "overlay"), m("/etc/hosts", "/dev/sda2")], ["/"]),
        # a Mac: many volumes, one space, and the root itself nearly empty
        (
            [
                m("/", "/dev/disk3s1", "apfs", 500, 200),
                m("/System/Volumes/Data", "/dev/disk3s5", "apfs", 500, 200),
                m("/System/Volumes/VM", "/dev/disk3s6", "apfs", 500, 200),
            ],
            ["/"],
        ),
        # a USB stick where desktops put them
        ([m("/", "/dev/sda2"), m("/run/media/kim/usb", "/dev/sdd1")], ["/", "/run/media/kim/usb"]),
        ([m("C:\\", "C:\\", "NTFS"), m("D:\\", "D:\\", "NTFS")], ["C:\\", "D:\\"]),
        ([], []),
    ],
)
def test_real_disks(mounts: list[Mount], shown: list[str]) -> None:
    real, rest = sort_mounts(mounts)
    assert [path for path, _ in real] == shown
    paths = [path for path, _ in real] + [x.path for x in rest]
    assert len(paths) == len(set(paths))


def test_networks() -> None:
    up = dict.fromkeys(["eth0", "br0", "wg0", "vethab12", "wlan0"], True)
    assert sort_interfaces({**up, "eth1": False}) == ({"vethab12", "eth1"}, {"eth0", "wlan0"})
    windows = ["Ethernet", "Wi-Fi", "Local Area Connection* 9", "VMware Network Adapter VMnet1"]
    assert sort_interfaces(dict.fromkeys(windows, True)) == (set(windows[2:]), set(windows[:2]))
    # no name it knows: everything left counts
    assert sort_interfaces({"net7": True, "lo": True}) == ({"lo"}, {"net7"})


def test_oddities() -> None:
    assert uptime("1 day, 0:33:56") == 88436
    assert uptime("2:03:04") == 7384
    assert uptime("soon") is None
    top = processes(
        [
            {"name": "a", "cpu_percent": 50, "memory_percent": 1},
            {"name": "b", "cpu_percent": 40, "memory_percent": 1},
            {"name": "b", "cpu_percent": 40, "memory_percent": None},
        ],
        4,
    )
    assert [(p["name"], p["count"], p["cpu"]) for p in top] == [("b", 2, 20), ("a", 1, 12.5)]


def test_samples_that_were_not_measured() -> None:
    reader = Reader(4)
    nothing = {"total": 0.0, "user": 0.0, "system": 0.0, "idle": 0.0}
    full = {"total": 100.0, "user": 0.0, "system": 0.0, "idle": 0.0}
    good = [
        {"total": 10.0, "user": 10.0, "idle": 90.0},
        {"total": 30.0, "user": 30.0, "idle": 70.0},
    ]
    # nothing to go by yet
    assert reader.cpu(nothing, [full, full]) is None
    # the cores know
    cpu = reader.cpu(nothing, good)
    assert cpu and (cpu.percent, cpu.cores) == (20, [10, 30])
    # nor do they: what it was before
    cpu = reader.cpu(nothing, [full, full])
    assert cpu and (cpu.percent, cpu.cores) == (20, [10, 30])
    # really busy, and really idle
    cpu = reader.cpu({"total": 100.0, "user": 100.0, "idle": 0.0}, [])
    assert cpu and cpu.percent == 100
    cpu = reader.cpu({"total": 0.0, "user": 0.0, "idle": 100.0}, [])
    assert cpu and cpu.percent == 0


def test_drives(server: Server) -> None:
    r = read(server)
    assert [d.name for d in r.drives] == ["sda", "sdb"]
    assert r.activity() == (1050, 300)


@pytest.mark.parametrize(
    ("names", "whole"),
    [
        (["nvme0n1", "nvme0n1p1", "nvme0n10", "nvme0n10p2"], ["nvme0n1", "nvme0n10"]),
        (["mmcblk0", "mmcblk0p1", "mmcblk0boot0", "zram0", "loop3"], ["mmcblk0"]),
        (["sda", "sda1", "sda12", "sdb", "md0", "nbd1", "sr0"], ["sda", "sdb"]),
        (["PhysicalDrive1", "PhysicalDrive10"], ["PhysicalDrive1", "PhysicalDrive10"]),
        (["disk0", "disk0s1", "disk4"], ["disk0", "disk4"]),
        # only partitions to go by
        (["sda1", "sda2"], ["sda1", "sda2"]),
    ],
)
def test_whole_drives(names: list[str], whole: list[str]) -> None:
    assert sorted(whole_drives(names)) == whole


def test_points(server: Server) -> None:
    values = read(server).point()["v"]
    assert values["processor"] == 23.5
    assert (values["read"], values["write"]) == (1050, 300)
    assert values["temperature:Package id 0"] == 47
    assert values["graphics:nvidia0"] == 12
    assert "temperature:fan1" not in values


def test_history() -> None:
    five = Reader(5).history(
        {
            "cpu": {"timestamps": [10.0, 12.0], "series": {"total": [5, 6]}},
            "mem": {"timestamps": [10.0, 12.0], "series": {"percent": [40, 41]}},
            "network": {
                "timestamps": [10.1, 12.1],
                "series": {"bytes_recv": {"eth0": [1, 2], "lo": [9, 9]}},
            },
            "diskio": {
                "timestamps": [10.1, 12.1],
                "series": {"read_bytes": {"sda": [3, 4], "sda1": [3, 4]}},
            },
        },
        1012.0,
    )
    assert five == [
        {"t": 1010.0, "v": {"processor": 5, "memory": 40, "rx": 1, "read": 3}},
        {"t": 1012.0, "v": {"processor": 6, "memory": 41, "rx": 2, "read": 4}},
    ]
    a, b = "2026-01-01T00:00:00+00:00", "2026-01-01T00:00:02+00:00"
    four = Reader(4).history(
        {
            "cpu": {"user": [[a, 3], [b, 4]], "system": [[a, 1], [b, 1]]},
            "mem": {"percent": [[a, 40], [b, 41]]},
            "network": {"eth0_bytes_sent_rate_per_sec": [[a, 7], [b, 8]]},
            "diskio": {"sda_write_bytes_rate_per_sec": [[a, 5], [b, 6]]},
        },
        1012.0,
    )
    assert four == [
        {"t": 1010.0, "v": {"processor": 4, "memory": 40, "tx": 7, "write": 5}},
        {"t": 1012.0, "v": {"processor": 5, "memory": 41, "tx": 8, "write": 6}},
    ]
    assert Reader(4).history({}, 1.0) == []
