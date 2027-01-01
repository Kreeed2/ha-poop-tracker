"""Constants for the Poop Tracker integration."""

from __future__ import annotations

DOMAIN = "poop_tracker"
NAME = "Poop Tracker"
VERSION = "1.1.0"

STORAGE_KEY = f"{DOMAIN}.entries"
STORAGE_VERSION = 1

SIGNAL_ENTRIES_UPDATED = f"{DOMAIN}_entries_updated"

STATIC_URL_BASE = f"/{DOMAIN}_static"
PANEL_URL_PATH = "poop-tracker"
PANEL_MODULE_URL = f"{STATIC_URL_BASE}/poop-tracker-panel.js?v={VERSION}"
CARD_MODULE_URL = f"{STATIC_URL_BASE}/poop-tracker-card.js?v={VERSION}"

CONF_PANEL_TITLE = "panel_title"
CONF_PANEL_ICON = "panel_icon"
CONF_SHOW_SIDEBAR = "show_sidebar"
CONF_LOCATION_PRESETS = "location_presets"
CONF_ENABLE_SENSORS = "enable_sensors"

DEFAULT_PANEL_TITLE = "Stuhlgang"
DEFAULT_PANEL_ICON = "mdi:toilet"
DEFAULT_SHOW_SIDEBAR = True
DEFAULT_ENABLE_SENSORS = False
DEFAULT_LOCATION_PRESETS: list[str] = [
    "Hauptbad",
    "Gäste-WC",
    "Arbeit",
    "Unterwegs",
]

BRISTOL_SCALE: dict[int, dict[str, str]] = {
    1: {
        "de": "Typ 1 – Einzelne feste Kügelchen",
        "en": "Type 1 – Separate hard lumps",
        "short_de": "Sehr fest",
        "short_en": "Very hard",
    },
    2: {
        "de": "Typ 2 – Wurstförmig, klumpig",
        "en": "Type 2 – Lumpy and sausage-like",
        "short_de": "Klumpig",
        "short_en": "Lumpy",
    },
    3: {
        "de": "Typ 3 – Wurstförmig mit Rissen",
        "en": "Type 3 – Sausage with cracks",
        "short_de": "Normal (fest)",
        "short_en": "Normal (firm)",
    },
    4: {
        "de": "Typ 4 – Glatt und weich (optimal)",
        "en": "Type 4 – Smooth and soft (ideal)",
        "short_de": "Optimal",
        "short_en": "Ideal",
    },
    5: {
        "de": "Typ 5 – Weiche Stückchen",
        "en": "Type 5 – Soft blobs",
        "short_de": "Weich",
        "short_en": "Soft",
    },
    6: {
        "de": "Typ 6 – Breiig, zerfallend",
        "en": "Type 6 – Mushy consistency",
        "short_de": "Breiig",
        "short_en": "Mushy",
    },
    7: {
        "de": "Typ 7 – Flüssig, keine festen Bestandteile",
        "en": "Type 7 – Entirely liquid",
        "short_de": "Flüssig",
        "short_en": "Liquid",
    },
}

STOOL_COLORS: dict[str, dict[str, str]] = {
    "brown": {
        "de": "Braun (Normal)",
        "en": "Brown (Normal)",
        "hex": "#7B4B2A",
    },
    "dark_brown": {
        "de": "Dunkelbraun",
        "en": "Dark brown",
        "hex": "#4A2C18",
    },
    "light_brown": {
        "de": "Hellbraun",
        "en": "Light brown",
        "hex": "#A97449",
    },
    "yellow": {
        "de": "Gelblich",
        "en": "Yellowish",
        "hex": "#C8A43C",
    },
    "green": {
        "de": "Grünlich",
        "en": "Greenish",
        "hex": "#547A46",
    },
    "red": {
        "de": "Rötlich",
        "en": "Reddish",
        "hex": "#A63A3A",
    },
    "black": {
        "de": "Sehr dunkel / Schwarz",
        "en": "Very dark / Black",
        "hex": "#2B2625",
    },
    "pale": {
        "de": "Hell / Lehmfarben",
        "en": "Pale / Clay-colored",
        "hex": "#C6B89E",
    },
}

VALID_BRISTOL_VALUES = tuple(BRISTOL_SCALE.keys())
VALID_COLORS = tuple(STOOL_COLORS.keys())

SERVICE_LOG = "log"
