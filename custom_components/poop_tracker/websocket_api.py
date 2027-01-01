"""WebSocket API for Poop Tracker with strict per-user privacy isolation."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.util import dt as dt_util

from .const import (
    BRISTOL_SCALE,
    CONF_LOCATION_PRESETS,
    DEFAULT_LOCATION_PRESETS,
    DOMAIN,
    SIGNAL_ENTRIES_UPDATED,
    STOOL_COLORS,
)
from .location import resolve_user_location
from .storage import PoopTrackerStore


def _get_store(hass: HomeAssistant) -> PoopTrackerStore:
    """Return the active PoopTrackerStore instance."""
    return hass.data[DOMAIN]["store"]


def _get_presets(hass: HomeAssistant) -> list[str]:
    """Return configured location presets."""
    presets = hass.data[DOMAIN].get(CONF_LOCATION_PRESETS)
    if isinstance(presets, list) and presets:
        return presets
    return list(DEFAULT_LOCATION_PRESETS)


def _get_language(hass: HomeAssistant, msg: dict[str, Any]) -> str:
    """Determine preferred language for location formatting."""
    lang = msg.get("language") or getattr(hass.config, "language", "de") or "de"
    return str(lang)


def async_register_websocket_commands(hass: HomeAssistant) -> None:
    """Register all Poop Tracker WebSocket commands."""
    websocket_api.async_register_command(hass, ws_get_context)
    websocket_api.async_register_command(hass, ws_list_entries)
    websocket_api.async_register_command(hass, ws_add_entry)
    websocket_api.async_register_command(hass, ws_update_entry)
    websocket_api.async_register_command(hass, ws_delete_entry)
    websocket_api.async_register_command(hass, ws_export_entries)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/get_context",
        vol.Optional("language"): str,
    }
)
@websocket_api.async_response
async def ws_get_context(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return live location, presets, metadata, and stats for the current user."""
    if connection.user is None:
        connection.send_error(msg["id"], "unauthorized", "Authentication required")
        return

    user_id = connection.user.id
    language = _get_language(hass, msg)
    store = _get_store(hass)
    live_location = resolve_user_location(hass, user_id, language=language)
    stats = store.get_stats(user_id, now=dt_util.now())

    connection.send_result(
        msg["id"],
        {
            "user_id": user_id,
            "user_name": connection.user.name,
            "live_location": live_location,
            "location_presets": _get_presets(hass),
            "bristol_scale": BRISTOL_SCALE,
            "colors": STOOL_COLORS,
            "stats": stats,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/list_entries",
        vol.Optional("limit", default=50): vol.All(vol.Coerce(int), vol.Range(min=1, max=500)),
        vol.Optional("offset", default=0): vol.All(vol.Coerce(int), vol.Range(min=0)),
        vol.Optional("start"): str,
        vol.Optional("end"): str,
    }
)
@websocket_api.async_response
async def ws_list_entries(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return only entries owned by the authenticated user."""
    if connection.user is None:
        connection.send_error(msg["id"], "unauthorized", "Authentication required")
        return

    user_id = connection.user.id
    store = _get_store(hass)
    entries, total = store.get_entries(
        user_id=user_id,
        limit=msg["limit"],
        offset=msg["offset"],
        start=msg.get("start"),
        end=msg.get("end"),
    )
    stats = store.get_stats(user_id, now=dt_util.now())

    connection.send_result(
        msg["id"],
        {
            "entries": entries,
            "total": total,
            "stats": stats,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/add_entry",
        vol.Optional("timestamp"): vol.Any(None, str),
        vol.Optional("room"): vol.Any(None, str),
        vol.Optional("custom_location"): vol.Any(None, str),
        vol.Optional("consistency"): vol.Any(None, int, str),
        vol.Optional("color"): vol.Any(None, str),
        vol.Optional("note"): vol.Any(None, str),
        vol.Optional("language"): str,
    }
)
@websocket_api.async_response
async def ws_add_entry(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Add a new bowel movement entry for the authenticated user."""
    if connection.user is None:
        connection.send_error(msg["id"], "unauthorized", "Authentication required")
        return

    user_id = connection.user.id
    language = _get_language(hass, msg)
    store = _get_store(hass)

    location = resolve_user_location(
        hass,
        user_id,
        room=msg.get("room"),
        custom_location=msg.get("custom_location"),
        language=language,
    )
    timestamp = msg.get("timestamp") or dt_util.now().isoformat()

    try:
        entry = await store.async_add_entry(
            user_id=user_id,
            location=location,
            timestamp=timestamp,
            consistency=msg.get("consistency"),
            color=msg.get("color"),
            note=msg.get("note"),
        )
    except ValueError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return

    async_dispatcher_send(hass, SIGNAL_ENTRIES_UPDATED, user_id)
    stats = store.get_stats(user_id, now=dt_util.now())

    connection.send_result(
        msg["id"],
        {
            "entry": entry,
            "stats": stats,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/update_entry",
        vol.Required("entry_id"): str,
        vol.Optional("timestamp"): str,
        vol.Optional("room"): vol.Any(None, str),
        vol.Optional("custom_location"): vol.Any(None, str),
        vol.Optional("consistency"): vol.Any(None, int, str),
        vol.Optional("color"): vol.Any(None, str),
        vol.Optional("note"): vol.Any(None, str),
        vol.Optional("language"): str,
    }
)
@websocket_api.async_response
async def ws_update_entry(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Update an existing entry owned by the authenticated user."""
    if connection.user is None:
        connection.send_error(msg["id"], "unauthorized", "Authentication required")
        return

    user_id = connection.user.id
    store = _get_store(hass)

    location = None
    if "room" in msg or "custom_location" in msg:
        language = _get_language(hass, msg)
        location = resolve_user_location(
            hass,
            user_id,
            room=msg.get("room"),
            custom_location=msg.get("custom_location"),
            language=language,
        )

    try:
        updated = await store.async_update_entry(
            user_id=user_id,
            entry_id=msg["entry_id"],
            timestamp=msg.get("timestamp"),
            location=location,
            consistency=msg["consistency"] if "consistency" in msg else ...,
            color=msg["color"] if "color" in msg else ...,
            note=msg["note"] if "note" in msg else ...,
        )
    except ValueError as err:
        connection.send_error(msg["id"], "invalid_input", str(err))
        return

    if updated is None:
        connection.send_error(msg["id"], "not_found", "Entry not found")
        return

    async_dispatcher_send(hass, SIGNAL_ENTRIES_UPDATED, user_id)
    stats = store.get_stats(user_id, now=dt_util.now())

    connection.send_result(
        msg["id"],
        {
            "entry": updated,
            "stats": stats,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/delete_entry",
        vol.Required("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_delete_entry(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Delete an entry owned by the authenticated user."""
    if connection.user is None:
        connection.send_error(msg["id"], "unauthorized", "Authentication required")
        return

    user_id = connection.user.id
    store = _get_store(hass)
    deleted = await store.async_delete_entry(user_id=user_id, entry_id=msg["entry_id"])
    if not deleted:
        connection.send_error(msg["id"], "not_found", "Entry not found")
        return

    async_dispatcher_send(hass, SIGNAL_ENTRIES_UPDATED, user_id)
    stats = store.get_stats(user_id, now=dt_util.now())

    connection.send_result(
        msg["id"],
        {
            "deleted": True,
            "stats": stats,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/export_entries",
        vol.Optional("format", default="csv"): vol.In(["csv", "json"]),
    }
)
@websocket_api.async_response
async def ws_export_entries(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Export all entries owned by the authenticated user as CSV or JSON."""
    if connection.user is None:
        connection.send_error(msg["id"], "unauthorized", "Authentication required")
        return

    user_id = connection.user.id
    store = _get_store(hass)
    fmt = msg["format"]
    content = store.export_entries(user_id=user_id, fmt=fmt)

    connection.send_result(
        msg["id"],
        {
            "format": fmt,
            "content": content,
            "filename": f"poop-tracker-export.{fmt}",
        },
    )
