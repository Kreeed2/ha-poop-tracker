"""Optional privacy-safe daily count sensors for Poop Tracker."""

from __future__ import annotations

from homeassistant.components.sensor import SensorEntity, SensorStateClass
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.util import dt as dt_util

from .const import (
    CONF_ENABLE_SENSORS,
    DEFAULT_ENABLE_SENSORS,
    DOMAIN,
    SIGNAL_ENTRIES_UPDATED,
)
from .storage import PoopTrackerStore


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up optional per-person daily count sensors if enabled."""
    merged = {**entry.data, **entry.options}
    if not merged.get(CONF_ENABLE_SENSORS, DEFAULT_ENABLE_SENSORS):
        return

    store: PoopTrackerStore = hass.data[DOMAIN]["store"]
    entities: list[PoopTrackerDailyCountSensor] = []
    seen_users: set[str] = set()

    for state in hass.states.async_all("person"):
        user_id = state.attributes.get("user_id")
        if not user_id or user_id in seen_users:
            continue
        seen_users.add(user_id)
        person_name = state.attributes.get("friendly_name") or state.object_id
        entities.append(
            PoopTrackerDailyCountSensor(
                store=store,
                user_id=user_id,
                person_name=person_name,
            )
        )

    if entities:
        async_add_entities(entities)


class PoopTrackerDailyCountSensor(SensorEntity):
    """Lightweight daily count sensor (never exposes consistency, color, or notes)."""

    _attr_icon = "mdi:toilet"
    _attr_state_class = SensorStateClass.TOTAL
    _attr_should_poll = False

    def __init__(
        self,
        *,
        store: PoopTrackerStore,
        user_id: str,
        person_name: str,
    ) -> None:
        """Initialize the sensor."""
        self._store = store
        self._user_id = user_id
        self._attr_unique_id = f"{DOMAIN}_{user_id}_today"
        self._attr_name = f"Poop Tracker {person_name} Today"

    @property
    def native_value(self) -> int:
        """Return number of entries logged today for this user."""
        return self._store.get_today_count(self._user_id, now=dt_util.now())

    async def async_added_to_hass(self) -> None:
        """Subscribe to entry update notifications."""

        @callback
        def _handle_update(updated_user_id: str) -> None:
            if updated_user_id == self._user_id:
                self.async_write_ha_state()

        self.async_on_remove(
            async_dispatcher_connect(self.hass, SIGNAL_ENTRIES_UPDATED, _handle_update)
        )
