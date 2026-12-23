"""The sensors chosen in the picker, and no others."""

from __future__ import annotations

from datetime import datetime
from typing import override

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorEntityDescription,
    SensorStateClass,
)
from homeassistant.const import (
    PERCENTAGE,
    REVOLUTIONS_PER_MINUTE,
    UnitOfDataRate,
    UnitOfInformation,
    UnitOfTemperature,
)
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from homeassistant.util import dt as dt_util

from .catalog import Spec, specs
from .const import CONF_OS, DOMAIN
from .coordinator import HostConfigEntry, HostCoordinator

PARALLEL_UPDATES = 0

MEASUREMENT = SensorStateClass.MEASUREMENT


def _percent(key: str, icon: str | None = None) -> SensorEntityDescription:
    return SensorEntityDescription(
        key=key,
        translation_key=key,
        icon=icon,
        native_unit_of_measurement=PERCENTAGE,
        state_class=MEASUREMENT,
        suggested_display_precision=0,
    )


def _size(
    key: str, unit: UnitOfInformation = UnitOfInformation.GIBIBYTES
) -> SensorEntityDescription:
    return SensorEntityDescription(
        key=key,
        translation_key=key,
        device_class=SensorDeviceClass.DATA_SIZE,
        native_unit_of_measurement=UnitOfInformation.BYTES,
        suggested_unit_of_measurement=unit,
        state_class=MEASUREMENT,
        suggested_display_precision=1,
    )


def _rate(key: str, icon: str) -> SensorEntityDescription:
    return SensorEntityDescription(
        key=key,
        translation_key=key,
        icon=icon,
        device_class=SensorDeviceClass.DATA_RATE,
        native_unit_of_measurement=UnitOfDataRate.BYTES_PER_SECOND,
        suggested_unit_of_measurement=UnitOfDataRate.MEGABYTES_PER_SECOND,
        state_class=MEASUREMENT,
        suggested_display_precision=2,
    )


def _temperature(key: str) -> SensorEntityDescription:
    return SensorEntityDescription(
        key=key,
        translation_key=key,
        device_class=SensorDeviceClass.TEMPERATURE,
        native_unit_of_measurement=UnitOfTemperature.CELSIUS,
        state_class=MEASUREMENT,
        suggested_display_precision=0,
    )


def _count(key: str, icon: str, precision: int = 0) -> SensorEntityDescription:
    return SensorEntityDescription(
        key=key,
        translation_key=key,
        icon=icon,
        state_class=MEASUREMENT,
        suggested_display_precision=precision,
    )


DISK_ICON = "mdi:harddisk"
LARGE = 1024**4

DESCRIPTIONS = {
    d.key: d
    for d in (
        _percent("cpu", "mdi:cpu-64-bit"),
        _percent("memory", "mdi:memory"),
        _size("memory_used"),
        _percent("swap", "mdi:memory"),
        _count("load_1", "mdi:gauge", 2),
        _count("load_5", "mdi:gauge", 2),
        _count("load_15", "mdi:gauge", 2),
        _rate("download", "mdi:download-network"),
        _rate("upload", "mdi:upload-network"),
        _rate("disk_read", "mdi:harddisk"),
        _rate("disk_write", "mdi:harddisk"),
        SensorEntityDescription(
            key="started", translation_key="started", device_class=SensorDeviceClass.TIMESTAMP
        ),
        _count("processes", "mdi:application-cog"),
        _count("containers_running", "mdi:docker"),
        _percent("system_disk_percent", DISK_ICON),
        _size("system_disk_free"),
        _size("system_disk_used"),
        _size("system_disk_size"),
        _percent("disk_percent", DISK_ICON),
        _size("disk_free"),
        _size("disk_used"),
        _size("disk_size"),
        _rate("interface_rx", "mdi:download-network"),
        _rate("interface_tx", "mdi:upload-network"),
        _temperature("probe_temperature"),
        SensorEntityDescription(
            key="probe_fan",
            translation_key="probe_fan",
            icon="mdi:fan",
            native_unit_of_measurement=REVOLUTIONS_PER_MINUTE,
            state_class=MEASUREMENT,
        ),
        SensorEntityDescription(
            key="probe_battery",
            translation_key="probe_battery",
            device_class=SensorDeviceClass.BATTERY,
            native_unit_of_measurement=PERCENTAGE,
            state_class=MEASUREMENT,
        ),
        _percent("gpu_percent", "mdi:expansion-card"),
        _percent("gpu_memory", "mdi:expansion-card"),
        _temperature("gpu_temperature"),
        _percent("container_cpu", "mdi:docker"),
        _size("container_memory", UnitOfInformation.MEBIBYTES),
    )
}


async def async_setup_entry(
    hass: HomeAssistant,
    entry: HostConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Make the chosen sensors, and take away those no longer chosen."""
    chosen = [HostSensor(entry, spec) for spec in specs(entry.options)]
    wanted = {sensor.unique_id for sensor in chosen}
    registry = er.async_get(hass)
    for known in er.async_entries_for_config_entry(registry, entry.entry_id):
        if known.unique_id not in wanted:
            registry.async_remove(known.entity_id)
    async_add_entities(chosen)


class HostSensor(CoordinatorEntity[HostCoordinator], SensorEntity):
    """One reading of one machine."""

    _attr_has_entity_name = True

    def __init__(self, entry: HostConfigEntry, spec: Spec) -> None:
        super().__init__(entry.runtime_data)
        self.entity_description = DESCRIPTIONS[spec.kind]
        self._spec = spec
        self._attr_unique_id = f"{entry.entry_id}_{spec.key}"
        self._attr_translation_placeholders = spec.placeholders
        source = entry.runtime_data.source
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)},
            name=entry.title,
            model=entry.data.get(CONF_OS),
            sw_version=source.software,
            configuration_url=source.url,
        )
        reading = self.coordinator.data
        if spec.size and reading is not None and (size := spec.size(reading)) is not None:
            large = size >= LARGE
            self._attr_suggested_unit_of_measurement = (
                UnitOfInformation.TEBIBYTES if large else UnitOfInformation.GIBIBYTES
            )
            if large:
                self._attr_suggested_display_precision = 2
        self._read()

    def _read(self) -> None:
        reading = self.coordinator.data
        value = None if reading is None else self._spec.value(reading)
        if self.entity_description.device_class is not SensorDeviceClass.TIMESTAMP:
            self._attr_native_value = None if value is None else round(value, 2)
            return
        # Worked out from the uptime each time, so it wobbles by a second or two: keep the first
        if value is not None:
            started = dt_util.utc_from_timestamp(round(value))
            before = self._attr_native_value
            if not isinstance(before, datetime) or abs((started - before).total_seconds()) > 60:
                self._attr_native_value = started

    @property
    @override
    def available(self) -> bool:
        return super().available and self.coordinator.data is not None

    @callback
    @override
    def _handle_coordinator_update(self) -> None:
        if not self.coordinator.last_update_success:
            self.async_write_ha_state()
        elif self.coordinator.sensors_due:
            self._read()
            self.async_write_ha_state()
