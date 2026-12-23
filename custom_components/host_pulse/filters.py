"""Tells a machine's real disks and networks from what containers and systems add to the list.

Glances reports every mount and every interface. On a machine with containers that is hundreds of
lines: each container's overlay, each file bound into Glances' own container, each virtual cable.
"""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass
import re

VIRTUAL_FS = frozenset(
    {
        *("autofs", "binfmt_misc", "bpf", "cgroup", "cgroup2", "configfs", "debugfs", "devfs"),
        *("devtmpfs", "efivarfs", "erofs", "fusectl", "iso9660", "mqueue", "nsfs", "nullfs"),
        *("overlay", "overlayfs", "proc", "ramfs", "rootfs", "securityfs", "shm", "squashfs"),
        *("sysfs", "tmpfs", "tracefs", "udf"),
        *("fuse.gvfsd-fuse", "fuse.lxcfs", "fuse.portal", "fuse.snapfuse"),
    }
)
# Places where a mount is a file or folder lent to a container, not somewhere people keep things.
SYSTEM_PLACE = re.compile(
    r"^/(etc|usr|lib\w*|bin|sbin|opt/nvidia|proc|sys|dev|run(?!/media/)|var/run)(/|$)"
)
CONTAINER_STORE = re.compile(r"/(docker|containerd|containers/storage|kubelet|lxcfs|snap)/")
BOOT = re.compile(r"^/(boot|efi|recovery)(/|$)")
SMALL = 4 * 1024**3


@dataclass(frozen=True, slots=True)
class Mount:
    path: str
    device: str
    fs: str
    size: int
    used: int
    free: int


def sort_mounts(mounts: Iterable[Mount]) -> tuple[list[tuple[str, Mount]], list[Mount]]:
    """Real disks, each once under the name to show, and everything left over."""
    groups: dict[tuple[object, ...], list[Mount]] = {}
    rest: list[Mount] = []
    for mount in mounts:
        if mount.size <= 0:
            continue
        if (
            mount.fs.lower() in VIRTUAL_FS
            or CONTAINER_STORE.search(mount.path)
            or (BOOT.match(mount.path) and mount.size < SMALL)
        ):
            rest.append(mount)
        elif mount.fs == "apfs":
            # One container, many volumes, all reporting the same space
            groups.setdefault(("apfs", mount.size, round(mount.free, -9)), []).append(mount)
        else:
            groups.setdefault((mount.device, mount.size), []).append(mount)

    real: list[tuple[str, Mount]] = []
    lent: list[Mount] = []
    for group in groups.values():
        if group[0].fs == "apfs":
            best = max(group, key=lambda m: m.used)
            named = any(m.path == "/" for m in group)
            real.append(("/" if named else best.path, best))
        else:
            best = min(group, key=lambda m: (bool(SYSTEM_PLACE.match(m.path)), len(m.path), m.path))
            if SYSTEM_PLACE.match(best.path):
                lent.append(best)
            else:
                real.append((best.path, best))
        rest.extend(m for m in group if m is not best)

    # Glances in a container may see the machine's disk only through files lent to it, such as
    # /etc/hosts. The numbers are right; only the name isn't.
    lent.sort(key=lambda m: (-m.size, m.path))
    if lent and not any(path == "/" for path, _ in real):
        real.append(("/", lent.pop(0)))
        rest = [m for m in rest if m.path != "/"]
    rest.extend(lent)

    if not real:
        # Nothing but overlays: the machine's own disk is behind the root
        root = next((m for m in rest if m.path == "/"), None)
        if root:
            rest.remove(root)
            real.append(("/", root))
    return sorted(real, key=lambda r: r[0]), sorted(rest, key=lambda m: m.path)


PHYSICAL = re.compile(r"^(en[a-z]*\d|eth|wl|ww|wi-?fi|usb\d|ib\d|local area)[^.@:]*$", re.I)
VIRTUAL = re.compile(
    r"^(lo\d*$|loopback|veth|br-|docker|podman|nerdctl|cni|flannel|cali|cilium|kube|lxc|lxdbr|"
    r"virbr|vnet|vmnet|tap|fw(br|pr|ln)|hassio|dummy|ifb|sit\d|tunl|gre|erspan|ip6|ip_vti|teql|"
    r"awdl|llw|anpi|ap\d|utun|gif|stf|bridge\d|isatap|teredo|"
    r"vmware|virtualbox|bluetooth|local area connection\*)",
    re.I,
)


def sort_interfaces(names: dict[str, bool]) -> tuple[set[str], set[str]]:
    """From names and whether each is up: those to hide, and those that add up to the total."""
    hidden = {name for name, up in names.items() if not up or VIRTUAL.match(name)}
    shown = set(names) - hidden
    physical = {name for name in shown if PHYSICAL.match(name)}
    return hidden, physical or shown


NO_DRIVE = re.compile(
    r"^(loop|ram|zram|dm-|md\d|nbd|sr\d|fd\d|zd\d|drbd|rbd|bcache|cd\d|pass\d)", re.I
)
PARTITION = re.compile(r"^(.+?)(?:(?<=\d)(?:p|s)\d+|(?<=\D)\d+|boot\d+|rpmb)$")


def whole_drives(names: Iterable[str]) -> set[str]:
    """The drives themselves: their partitions, and volumes made of them, show the same activity."""
    found = {name for name in names if not NO_DRIVE.match(name)}
    return {
        name
        for name in found
        if not ((part := PARTITION.match(name)) and part.group(1) in found - {name})
    }
