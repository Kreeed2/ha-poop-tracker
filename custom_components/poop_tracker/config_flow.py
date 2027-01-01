"""Config flow and options flow for Poop Tracker."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigEntry, ConfigFlow, OptionsFlow
from homeassistant.core import callback
from homeassistant.data_entry_flow import FlowResult

from .const import (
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
    NAME,
)


def _presets_to_str(presets: list[str] | str | None) -> str:
    """Convert preset list to a comma-separated string for the UI."""
    if isinstance(presets, str):
        return presets
    if isinstance(presets, list):
        return ", ".join(p.strip() for p in presets if p and p.strip())
    return ", ".join(DEFAULT_LOCATION_PRESETS)


def _str_to_presets(raw: str | list[str] | None) -> list[str]:
    """Parse comma-separated preset input into a clean list."""
    if isinstance(raw, list):
        items = [str(p).strip() for p in raw if str(p).strip()]
        return items or list(DEFAULT_LOCATION_PRESETS)
    if not raw:
        return list(DEFAULT_LOCATION_PRESETS)
    items = [part.strip() for part in raw.split(",") if part.strip()]
    return items or list(DEFAULT_LOCATION_PRESETS)


class PoopTrackerConfigFlow(ConfigFlow, domain=DOMAIN):
    """Handle a config flow for Poop Tracker."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Handle the initial setup step."""
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()

        if user_input is not None:
            data = {
                CONF_PANEL_TITLE: user_input.get(CONF_PANEL_TITLE, DEFAULT_PANEL_TITLE).strip()
                or DEFAULT_PANEL_TITLE,
                CONF_PANEL_ICON: user_input.get(CONF_PANEL_ICON, DEFAULT_PANEL_ICON).strip()
                or DEFAULT_PANEL_ICON,
                CONF_SHOW_SIDEBAR: bool(user_input.get(CONF_SHOW_SIDEBAR, DEFAULT_SHOW_SIDEBAR)),
                CONF_LOCATION_PRESETS: _str_to_presets(user_input.get(CONF_LOCATION_PRESETS)),
                CONF_ENABLE_SENSORS: bool(user_input.get(CONF_ENABLE_SENSORS, DEFAULT_ENABLE_SENSORS)),
            }
            return self.async_create_entry(title=NAME, data=data)

        schema = vol.Schema(
            {
                vol.Optional(CONF_PANEL_TITLE, default=DEFAULT_PANEL_TITLE): str,
                vol.Optional(CONF_PANEL_ICON, default=DEFAULT_PANEL_ICON): str,
                vol.Optional(CONF_SHOW_SIDEBAR, default=DEFAULT_SHOW_SIDEBAR): bool,
                vol.Optional(
                    CONF_LOCATION_PRESETS,
                    default=_presets_to_str(DEFAULT_LOCATION_PRESETS),
                ): str,
                vol.Optional(CONF_ENABLE_SENSORS, default=DEFAULT_ENABLE_SENSORS): bool,
            }
        )
        return self.async_show_form(step_id="user", data_schema=schema)

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        """Return the options flow handler."""
        return PoopTrackerOptionsFlow(config_entry)


class PoopTrackerOptionsFlow(OptionsFlow):
    """Handle options flow for Poop Tracker."""

    def __init__(self, config_entry: ConfigEntry) -> None:
        """Initialize options flow."""
        self._config_entry = config_entry

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Manage integration options."""
        if user_input is not None:
            return self.async_create_entry(
                title="",
                data={
                    CONF_PANEL_TITLE: user_input.get(CONF_PANEL_TITLE, DEFAULT_PANEL_TITLE).strip()
                    or DEFAULT_PANEL_TITLE,
                    CONF_PANEL_ICON: user_input.get(CONF_PANEL_ICON, DEFAULT_PANEL_ICON).strip()
                    or DEFAULT_PANEL_ICON,
                    CONF_SHOW_SIDEBAR: bool(user_input.get(CONF_SHOW_SIDEBAR, DEFAULT_SHOW_SIDEBAR)),
                    CONF_LOCATION_PRESETS: _str_to_presets(user_input.get(CONF_LOCATION_PRESETS)),
                    CONF_ENABLE_SENSORS: bool(user_input.get(CONF_ENABLE_SENSORS, DEFAULT_ENABLE_SENSORS)),
                },
            )

        merged = {**self._config_entry.data, **self._config_entry.options}
        schema = vol.Schema(
            {
                vol.Optional(
                    CONF_PANEL_TITLE,
                    default=merged.get(CONF_PANEL_TITLE, DEFAULT_PANEL_TITLE),
                ): str,
                vol.Optional(
                    CONF_PANEL_ICON,
                    default=merged.get(CONF_PANEL_ICON, DEFAULT_PANEL_ICON),
                ): str,
                vol.Optional(
                    CONF_SHOW_SIDEBAR,
                    default=merged.get(CONF_SHOW_SIDEBAR, DEFAULT_SHOW_SIDEBAR),
                ): bool,
                vol.Optional(
                    CONF_LOCATION_PRESETS,
                    default=_presets_to_str(merged.get(CONF_LOCATION_PRESETS)),
                ): str,
                vol.Optional(
                    CONF_ENABLE_SENSORS,
                    default=merged.get(CONF_ENABLE_SENSORS, DEFAULT_ENABLE_SENSORS),
                ): bool,
            }
        )
        return self.async_show_form(step_id="init", data_schema=schema)
