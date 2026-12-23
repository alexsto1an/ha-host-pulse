"""Names and timings shared across the integration."""

from __future__ import annotations

from datetime import timedelta

DOMAIN = "host_pulse"
URL_BASE = f"/{DOMAIN}"
MODULE_FILENAME = "host-pulse.js"

# Reading often is only worth it while somebody is looking.
WATCHED = timedelta(seconds=2)
# A card with a row per machine needs no more, and would otherwise hurry all of them.
GLANCED = timedelta(seconds=5)
UNWATCHED = timedelta(seconds=60)
OFFLINE = timedelta(seconds=15)
DETAILS_SECONDS = 4
# What the card's graphs reach back.
HISTORY_SECONDS = 130

# The chosen sensors, kept in the entry's options.
CONF_MACHINE = "machine"
CONF_DISKS = "disks"
CONF_DISK_READINGS = "disk_readings"
CONF_INTERFACES = "interfaces"
CONF_PROBES = "probes"
CONF_GPUS = "gpus"
CONF_CONTAINERS = "containers"
CONF_SHOW_ALL = "show_all"
# The UPS that feeds the machine: one of the NUT integration's devices
CONF_UPS = "ups"

# What the machine's readings come from; without it, Glances.
CONF_SOURCE = "source"

# The host as it was found when it was added, so a restart with it switched off still knows it.
CONF_OS = "os"
