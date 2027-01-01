"""Home Assistant services for Poop Tracker."""

from __future__ import annotations

import voluptuous as vol

from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.util import dt as dt_util

from .const import (
    DOMAIN,
    SERVICE_LOG,
    SIGNAL_ENTRIES_UPDATED,
    VALID_BRISTOL_VALUES,
    VALID_COLORS,
)
from .location import resolve_user_location
from .storage import PoopTrackerStore

SERVICE_LOG_SCHEMA = vol.Schema(
    {
        vol.Optional("person_entity_id"): cv.entity_id,
        vol.Optional("room"): cv.string,
        vol.Optional("custom_location"): cv.string,
        vol.Optional("consistency"): vol.All(vol.Coerce(int), vol.In(VALID_BRISTOL_VALUES)),
        vol.Optional("color"): vol.In(VALID_COLORS),
        vol.Optional("note"): cv.string,
        vol.Optional("timestamp"): cv.string,
    }
)


def async_register_services(hass: HomeAssistant) -> None:
    """Register Poop Tracker services."""
    if hass.services.has_service(DOMAIN, SERVICE_LOG):
        return

    async def handle_log(call: ServiceCall) -> None:
        """Handle poop_tracker.log service call."""
        user_id: str | None = call.context.user_id

        person_entity_id = call.data.get("person_entity_id")
        if person_entity_id:
            person_state = hass.states.get(person_entity_id)
            if person_state is None:
                raise HomeAssistantError(
                    f"Person entity '{person_entity_id}' was not found"
                )
            person_user_id = person_state.attributes.get("user_id")
            if not person_user_id:
                raise HomeAssistantError(
                    f"Person entity '{person_entity_id}' is not linked to a Home Assistant user"
                )
            user_id = person_user_id

        if not user_id:
            raise HomeAssistantError(
                "Could not determine user_id. Call this service as an authenticated user or provide person_entity_id."
            )

        store: PoopTrackerStore = hass.data[DOMAIN]["store"]
        language = getattr(hass.config, "language", "de") or "de"
        location = resolve_user_location(
            hass,
            user_id,
            room=call.data.get("room"),
            custom_location=call.data.get("custom_location"),
            language=language,
        )
        timestamp = call.data.get("timestamp") or dt_util.now().isoformat()

        await store.async_add_entry(
            user_id=user_id,
            location=location,
            timestamp=timestamp,
            consistency=call.data.get("consistency"),
            color=call.data.get("color"),
            note=call.data.get("note"),
        )
        async_dispatcher_send(hass, SIGNAL_ENTRIES_UPDATED, user_id)

    hass.services.async_register(
        DOMAIN,
        SERVICE_LOG,
        handle_log,
        schema=SERVICE_LOG_SCHEMA,
    )
