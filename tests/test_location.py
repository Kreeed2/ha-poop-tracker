"""Unit tests for automatic HA person/zone location resolution."""

from __future__ import annotations

from types import SimpleNamespace

from poop_tracker_pkg.location import resolve_user_location


class FakeStates:
    """Minimal mock of hass.states."""

    def __init__(self, states: list[SimpleNamespace]) -> None:
        self._states = states

    def async_all(self, domain: str | None = None):
        if domain == "person":
            return list(self._states)
        return []


def _make_hass(person_states: list[SimpleNamespace]) -> SimpleNamespace:
    return SimpleNamespace(states=FakeStates(person_states))


def test_resolve_home_zone_and_room() -> None:
    """Combines HA home zone with selected room."""
    hass = _make_hass(
        [
            SimpleNamespace(
                state="home",
                attributes={
                    "user_id": "u1",
                    "friendly_name": "Tim",
                    "latitude": 52.52,
                    "longitude": 13.405,
                },
            )
        ]
    )

    loc = resolve_user_location(hass, "u1", room="Gäste-WC", language="de")
    assert loc["label"] == "Zuhause · Gäste-WC"
    assert loc["zone"] == "Zuhause"
    assert loc["room"] == "Gäste-WC"
    assert loc["latitude"] == 52.52
    assert loc["source"] == "person+room"


def test_resolve_named_zone_only() -> None:
    """Uses custom HA zone directly when no room is selected."""
    hass = _make_hass(
        [
            SimpleNamespace(
                state="Büro",
                attributes={"user_id": "u1", "friendly_name": "Tim"},
            )
        ]
    )

    loc = resolve_user_location(hass, "u1", language="de")
    assert loc["label"] == "Büro"
    assert loc["source"] == "person"


def test_resolve_custom_location_overrides_label() -> None:
    """Manual free-text location overrides label while preserving zone metadata."""
    hass = _make_hass(
        [
            SimpleNamespace(
                state="not_home",
                attributes={"user_id": "u1"},
            )
        ]
    )

    loc = resolve_user_location(
        hass, "u1", custom_location="Raststätte A2", language="de"
    )
    assert loc["label"] == "Raststätte A2"
    assert loc["zone"] == "Unterwegs"
    assert loc["source"] == "person+manual"


def test_resolve_fallback_without_person_entity() -> None:
    """Falls back gracefully when user has no linked person.* entity."""
    hass = _make_hass([])
    loc = resolve_user_location(hass, "u_missing", language="de")
    assert loc["label"] == "Unbekannt"
    assert loc["source"] == "fallback"
