"""The Poop Tracker integration for Home Assistant."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from homeassistant.components import frontend, panel_custom
from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant

from .const import (
    CARD_MODULE_URL,
    CONF_ENABLE_SENSORS,
    CONF_LOCATION_PRESETS,
    CONF_PANEL_ICON,
    CONF_PANEL_TITLE,
    CONF_SHOW_SIDEBAR,
    DEFAULT_ENABLE_SENSORS,
    DEFAULT_LOCATION_PRESETS,
    DEFAULT_PANEL_ICON,
    DEFAULT_PANEL_TITLE,
    DEFAULT_SHOW_SIDEBAR,
    DOMAIN,
    PANEL_MODULE_URL,
    PANEL_URL_PATH,
    STATIC_URL_BASE,
)
from .services import async_register_services
from .storage import PoopTrackerStore
from .websocket_api import async_register_websocket_commands

PLATFORMS: list[Platform] = [Platform.SENSOR]


async def _async_register_static_frontend(hass: HomeAssistant) -> None:
    """Serve frontend JS assets and register Lovelace card module once."""
    domain_data: dict[str, Any] = hass.data.setdefault(DOMAIN, {})
    if domain_data.get("static_registered"):
        return

    frontend_dir = Path(__file__).parent / "frontend"
    if hasattr(hass.http, "async_register_static_paths"):
        await hass.http.async_register_static_paths(
            [
                StaticPathConfig(
                    STATIC_URL_BASE,
                    str(frontend_dir),
                    cache_headers=False,
                )
            ]
        )
    else:  # pragma: no cover - legacy HA < 2024.7 fallback
        hass.http.register_static_path(STATIC_URL_BASE, str(frontend_dir), False)

    add_extra_js_url(hass, CARD_MODULE_URL)
    domain_data["static_registered"] = True


async def _async_setup_panel(hass: HomeAssistant, config: dict[str, Any]) -> None:
    """Register or remove the sidebar panel based on options."""
    show_sidebar = config.get(CONF_SHOW_SIDEBAR, DEFAULT_SHOW_SIDEBAR)
    domain_data = hass.data[DOMAIN]

    if domain_data.get("panel_registered"):
        frontend.async_remove_panel(hass, PANEL_URL_PATH)
        domain_data["panel_registered"] = False

    if not show_sidebar:
        return

    await panel_custom.async_register_panel(
        hass,
        webcomponent_name="poop-tracker-panel",
        frontend_url_path=PANEL_URL_PATH,
        module_url=PANEL_MODULE_URL,
        sidebar_title=config.get(CONF_PANEL_TITLE, DEFAULT_PANEL_TITLE),
        sidebar_icon=config.get(CONF_PANEL_ICON, DEFAULT_PANEL_ICON),
        require_admin=False,
        config={"domain": DOMAIN},
    )
    domain_data["panel_registered"] = True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Poop Tracker from a config entry."""
    domain_data: dict[str, Any] = hass.data.setdefault(DOMAIN, {})

    if "store" not in domain_data:
        store = PoopTrackerStore.create_for_hass(hass)
        await store.async_load()
        domain_data["store"] = store

    merged = {**entry.data, **entry.options}
    domain_data[CONF_LOCATION_PRESETS] = merged.get(
        CONF_LOCATION_PRESETS, DEFAULT_LOCATION_PRESETS
    )

    if not domain_data.get("ws_registered"):
        async_register_websocket_commands(hass)
        domain_data["ws_registered"] = True

    async_register_services(hass)
    await _async_register_static_frontend(hass)
    await _async_setup_panel(hass, merged)

    if merged.get(CONF_ENABLE_SENSORS, DEFAULT_ENABLE_SENSORS):
        await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)

    entry.async_on_unload(entry.add_update_listener(_async_update_listener))
    return True


async def _async_update_listener(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Reload integration when options change."""
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload Poop Tracker config entry."""
    merged = {**entry.data, **entry.options}
    unload_ok = True
    if merged.get(CONF_ENABLE_SENSORS, DEFAULT_ENABLE_SENSORS):
        unload_ok = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)

    domain_data = hass.data.get(DOMAIN, {})
    if domain_data.get("panel_registered"):
        frontend.async_remove_panel(hass, PANEL_URL_PATH)
        domain_data["panel_registered"] = False

    return unload_ok
