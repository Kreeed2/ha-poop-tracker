"""Unit tests for PoopTrackerStore and strict per-user privacy isolation."""

from __future__ import annotations

from datetime import datetime, timezone
import json

import pytest

from poop_tracker_pkg.storage import PoopTrackerStore


class MemoryStore:
    """In-memory mock matching Home Assistant's Store interface."""

    def __init__(self) -> None:
        self.data = None

    async def async_load(self):
        return self.data

    async def async_save(self, data):
        self.data = json.loads(json.dumps(data))


@pytest.mark.asyncio
async def test_add_list_update_delete_and_privacy_isolation() -> None:
    """Users can only read, edit, and delete their own entries."""
    backend = MemoryStore()
    store = PoopTrackerStore(backend)
    await store.async_load()

    alice_entry = await store.async_add_entry(
        user_id="user_alice",
        location={"label": "Zuhause · Hauptbad", "zone": "Zuhause", "room": "Hauptbad", "source": "person+room"},
        timestamp="2027-01-01T08:30:00+00:00",
        consistency=4,
        color="brown",
        note="Alles gut",
    )
    bob_entry = await store.async_add_entry(
        user_id="user_bob",
        location={"label": "Arbeit", "zone": "Arbeit", "room": None, "source": "person"},
        timestamp="2027-01-01T09:15:00+00:00",
    )

    alice_entries, alice_total = store.get_entries(user_id="user_alice")
    bob_entries, bob_total = store.get_entries(user_id="user_bob")

    assert alice_total == 1
    assert alice_entries[0]["id"] == alice_entry["id"]
    assert alice_entries[0]["consistency"] == 4
    assert alice_entries[0]["color"] == "brown"

    assert bob_total == 1
    assert bob_entries[0]["id"] == bob_entry["id"]
    assert bob_entries[0]["consistency"] is None
    assert bob_entries[0]["color"] is None

    # Bob cannot update or delete Alice's entry
    assert await store.async_update_entry(
        user_id="user_bob",
        entry_id=alice_entry["id"],
        consistency=2,
    ) is None
    assert await store.async_delete_entry(
        user_id="user_bob",
        entry_id=alice_entry["id"],
    ) is False

    # Alice can update and delete her own entry
    updated = await store.async_update_entry(
        user_id="user_alice",
        entry_id=alice_entry["id"],
        consistency=3,
        color="dark_brown",
        note="Aktualisiert",
    )
    assert updated is not None
    assert updated["consistency"] == 3
    assert updated["color"] == "dark_brown"
    assert updated["note"] == "Aktualisiert"

    assert await store.async_delete_entry(
        user_id="user_alice",
        entry_id=alice_entry["id"],
    ) is True
    assert store.get_entries(user_id="user_alice")[1] == 0
    assert store.get_entries(user_id="user_bob")[1] == 1


@pytest.mark.asyncio
async def test_validation_rejects_invalid_consistency_and_color() -> None:
    """Invalid Bristol values or colors raise ValueError."""
    store = PoopTrackerStore(MemoryStore())
    await store.async_load()

    with pytest.raises(ValueError):
        await store.async_add_entry(
            user_id="user_alice",
            location={"label": "Zuhause"},
            consistency=9,
        )

    with pytest.raises(ValueError):
        await store.async_add_entry(
            user_id="user_alice",
            location={"label": "Zuhause"},
            color="purple",
        )


@pytest.mark.asyncio
async def test_stats_and_export() -> None:
    """Statistics and CSV/JSON export only include the requesting user's entries."""
    store = PoopTrackerStore(MemoryStore())
    await store.async_load()

    await store.async_add_entry(
        user_id="user_alice",
        location={"label": "Zuhause"},
        timestamp="2027-01-01T08:00:00+00:00",
        consistency=4,
        color="brown",
    )
    await store.async_add_entry(
        user_id="user_alice",
        location={"label": "Zuhause · Gäste-WC"},
        timestamp="2026-12-31T18:00:00+00:00",
        consistency=2,
        color="dark_brown",
    )
    await store.async_add_entry(
        user_id="user_bob",
        location={"label": "Arbeit"},
        timestamp="2027-01-01T10:00:00+00:00",
        consistency=7,
    )

    ref_now = datetime(2027, 1, 1, 12, 0, tzinfo=timezone.utc)
    stats = store.get_stats("user_alice", now=ref_now)
    assert stats["today"] == 1
    assert stats["last_7_days"] == 2
    assert stats["avg_consistency_30d"] == 3.0
    assert len(stats["daily_14d"]) == 14

    csv_out = store.export_entries(user_id="user_alice", fmt="csv")
    assert "Zuhause · Gäste-WC" in csv_out
    assert "Arbeit" not in csv_out

    json_out = json.loads(store.export_entries(user_id="user_alice", fmt="json"))
    assert len(json_out) == 2
