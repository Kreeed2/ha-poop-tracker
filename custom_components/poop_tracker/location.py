"""Automatic location resolution using Home Assistant person entities."""

from __future__ import annotations

from typing import Any


def _friendly_zone_name(zone_state: str | None, language: str = "de") -> str | None:
    """Convert raw Home Assistant person state into a readable zone label."""
    if not zone_state:
        return None
    cleaned = str(zone_state).strip()
    lower = cleaned.lower()
    if lower in ("unknown", "unavailable", "none", ""):
        return None
    if lower == "home":
        return "Zuhause" if language.startswith("de") else "Home"
    if lower == "not_home":
        return "Unterwegs" if language.startswith("de") else "Away"
    return cleaned


def find_person_state_for_user(hass: Any, user_id: str) -> Any | None:
    """Find the person.* state object associated with a Home Assistant user_id."""
    if not user_id or hass is None or not hasattr(hass, "states"):
        return None

    for state in hass.states.async_all("person"):
        if state.attributes.get("user_id") == user_id:
            return state
    return None


def resolve_user_location(
    hass: Any,
    user_id: str,
    *,
    room: str | None = None,
    custom_location: str | None = None,
    language: str = "de",
) -> dict[str, Any]:
    """Resolve the user's location from their person.* entity plus optional overrides.

    Priority:
    1. If custom_location is provided, use it as the primary label while still
       attaching zone/coordinates metadata when available.
    2. Otherwise combine the detected HA zone with an optional room/place chip
       (e.g. "Zuhause · Gäste-WC").
    3. Fall back cleanly if no person entity is linked to the user.
    """
    person_state = find_person_state_for_user(hass, user_id)

    raw_zone: str | None = None
    friendly_zone: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    person_name: str | None = None

    if person_state is not None:
        raw_zone = person_state.state
        friendly_zone = _friendly_zone_name(raw_zone, language=language)
        latitude = person_state.attributes.get("latitude")
        longitude = person_state.attributes.get("longitude")
        person_name = person_state.attributes.get("friendly_name")

    clean_room = (room or "").strip() or None
    clean_custom = (custom_location or "").strip() or None

    if clean_custom:
        label = clean_custom
        source = "person+manual" if friendly_zone else "manual"
    elif friendly_zone and clean_room:
        if friendly_zone.lower() == clean_room.lower():
            label = friendly_zone
        else:
            label = f"{friendly_zone} · {clean_room}"
        source = "person+room"
    elif clean_room:
        label = clean_room
        source = "room"
    elif friendly_zone:
        label = friendly_zone
        source = "person"
    else:
        label = "Unbekannt" if language.startswith("de") else "Unknown"
        source = "fallback"

    return {
        "label": label,
        "zone": friendly_zone,
        "raw_zone": raw_zone,
        "room": clean_room or clean_custom,
        "latitude": latitude,
        "longitude": longitude,
        "person_name": person_name,
        "source": source,
    }
