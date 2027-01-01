"""Persistent per-user storage for Poop Tracker."""

from __future__ import annotations

from collections import Counter
import csv
from datetime import datetime, timedelta, timezone
import io
import json
from typing import Any
from uuid import uuid4

from .const import (
    STORAGE_KEY,
    STORAGE_VERSION,
    VALID_BRISTOL_VALUES,
    VALID_COLORS,
)


def _parse_iso_datetime(value: str) -> datetime:
    """Parse an ISO-8601 datetime string into a timezone-aware datetime."""
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed


def _now_iso() -> str:
    """Return current UTC timestamp in ISO format."""
    return datetime.now(timezone.utc).isoformat()


def validate_consistency(value: Any) -> int | None:
    """Validate optional Bristol stool scale value (1-7)."""
    if value is None or value == "":
        return None
    try:
        ival = int(value)
    except (TypeError, ValueError) as err:
        raise ValueError("Consistency must be an integer between 1 and 7") from err
    if ival not in VALID_BRISTOL_VALUES:
        raise ValueError("Consistency must be between 1 and 7")
    return ival


def validate_color(value: Any) -> str | None:
    """Validate optional stool color key."""
    if value is None or value == "":
        return None
    sval = str(value).strip().lower()
    if sval not in VALID_COLORS:
        raise ValueError(f"Unsupported color '{value}'")
    return sval


class PoopTrackerStore:
    """Manage private per-user bowel movement entries."""

    def __init__(self, store: Any) -> None:
        """Initialize with a Home Assistant Store (or compatible mock)."""
        self._store = store
        self._data: dict[str, Any] = {"entries": []}

    @classmethod
    def create_for_hass(cls, hass: Any) -> PoopTrackerStore:
        """Create a PoopTrackerStore backed by HA's Storage helper."""
        from homeassistant.helpers.storage import Store

        store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        return cls(store)

    async def async_load(self) -> None:
        """Load persisted entries from disk."""
        stored = await self._store.async_load()
        if isinstance(stored, dict) and isinstance(stored.get("entries"), list):
            self._data = {"entries": list(stored["entries"])}
        else:
            self._data = {"entries": []}

    async def _async_save(self) -> None:
        """Persist current entries to disk."""
        await self._store.async_save(self._data)

    async def async_add_entry(
        self,
        *,
        user_id: str,
        location: dict[str, Any],
        timestamp: str | None = None,
        consistency: int | None = None,
        color: str | None = None,
        note: str | None = None,
    ) -> dict[str, Any]:
        """Add a new entry owned by user_id."""
        if not user_id:
            raise ValueError("user_id is required")

        ts = timestamp or _now_iso()
        # Validate ISO timestamp
        _parse_iso_datetime(ts)

        entry: dict[str, Any] = {
            "id": str(uuid4()),
            "user_id": user_id,
            "timestamp": ts,
            "location": {
                "label": str(location.get("label") or "Unbekannt"),
                "zone": location.get("zone"),
                "room": location.get("room"),
                "latitude": location.get("latitude"),
                "longitude": location.get("longitude"),
                "source": str(location.get("source") or "manual"),
            },
            "consistency": validate_consistency(consistency),
            "color": validate_color(color),
            "note": (note or "").strip()[:500],
            "created_at": _now_iso(),
        }

        self._data["entries"].append(entry)
        self._data["entries"].sort(
            key=lambda item: _parse_iso_datetime(item["timestamp"]),
            reverse=True,
        )
        await self._async_save()
        return dict(entry)

    async def async_update_entry(
        self,
        *,
        user_id: str,
        entry_id: str,
        timestamp: str | None = None,
        location: dict[str, Any] | None = None,
        consistency: Any = ...,
        color: Any = ...,
        note: Any = ...,
    ) -> dict[str, Any] | None:
        """Update an entry only if it belongs to user_id."""
        for entry in self._data["entries"]:
            if entry["id"] == entry_id and entry["user_id"] == user_id:
                if timestamp is not None:
                    _parse_iso_datetime(timestamp)
                    entry["timestamp"] = timestamp
                if location is not None:
                    entry["location"] = {
                        "label": str(location.get("label") or "Unbekannt"),
                        "zone": location.get("zone"),
                        "room": location.get("room"),
                        "latitude": location.get("latitude"),
                        "longitude": location.get("longitude"),
                        "source": str(location.get("source") or "manual"),
                    }
                if consistency is not ...:
                    entry["consistency"] = validate_consistency(consistency)
                if color is not ...:
                    entry["color"] = validate_color(color)
                if note is not ...:
                    entry["note"] = (note or "").strip()[:500]
                entry["updated_at"] = _now_iso()

                self._data["entries"].sort(
                    key=lambda item: _parse_iso_datetime(item["timestamp"]),
                    reverse=True,
                )
                await self._async_save()
                return dict(entry)
        return None

    async def async_delete_entry(self, *, user_id: str, entry_id: str) -> bool:
        """Delete an entry only if it belongs to user_id."""
        before = len(self._data["entries"])
        self._data["entries"] = [
            entry
            for entry in self._data["entries"]
            if not (entry["id"] == entry_id and entry["user_id"] == user_id)
        ]
        if len(self._data["entries"]) == before:
            return False
        await self._async_save()
        return True

    def get_entries(
        self,
        *,
        user_id: str,
        limit: int = 50,
        offset: int = 0,
        start: str | None = None,
        end: str | None = None,
    ) -> tuple[list[dict[str, Any]], int]:
        """Return paginated entries strictly belonging to user_id."""
        user_entries = [
            entry for entry in self._data["entries"] if entry["user_id"] == user_id
        ]

        if start:
            start_dt = _parse_iso_datetime(start)
            user_entries = [
                e for e in user_entries if _parse_iso_datetime(e["timestamp"]) >= start_dt
            ]
        if end:
            end_dt = _parse_iso_datetime(end)
            user_entries = [
                e for e in user_entries if _parse_iso_datetime(e["timestamp"]) <= end_dt
            ]

        total = len(user_entries)
        sliced = [dict(e) for e in user_entries[offset : offset + limit]]
        return sliced, total

    def get_today_count(self, user_id: str, now: datetime | None = None) -> int:
        """Return count of entries logged today for user_id."""
        ref = now or datetime.now(timezone.utc)
        today_date = ref.date()
        count = 0
        for entry in self._data["entries"]:
            if entry["user_id"] != user_id:
                continue
            dt = _parse_iso_datetime(entry["timestamp"]).astimezone(ref.tzinfo)
            if dt.date() == today_date:
                count += 1
        return count

    def get_stats(
        self, user_id: str, now: datetime | None = None
    ) -> dict[str, Any]:
        """Compute personal summary statistics for user_id."""
        ref = now or datetime.now(timezone.utc)
        tz = ref.tzinfo or timezone.utc
        today = ref.date()
        day_7 = today - timedelta(days=6)
        day_30 = today - timedelta(days=29)
        day_14_start = today - timedelta(days=13)

        user_entries = [
            e for e in self._data["entries"] if e["user_id"] == user_id
        ]

        today_count = 0
        last_7_days = 0
        last_30_days = 0
        bristol_values: list[int] = []
        location_counter: Counter[str] = Counter()
        color_counter: Counter[str] = Counter()
        daily_counts: dict[str, int] = {
            (day_14_start + timedelta(days=i)).isoformat(): 0 for i in range(14)
        }

        for entry in user_entries:
            dt = _parse_iso_datetime(entry["timestamp"]).astimezone(tz)
            entry_date = dt.date()
            if entry_date == today:
                today_count += 1
            if entry_date >= day_7:
                last_7_days += 1
            if entry_date >= day_30:
                last_30_days += 1
                if entry.get("consistency") is not None:
                    bristol_values.append(int(entry["consistency"]))
                label = (entry.get("location") or {}).get("label")
                if label:
                    location_counter[label] += 1
                if entry.get("color"):
                    color_counter[entry["color"]] += 1

            iso_day = entry_date.isoformat()
            if iso_day in daily_counts:
                daily_counts[iso_day] += 1

        avg_consistency = (
            round(sum(bristol_values) / len(bristol_values), 1)
            if bristol_values
            else None
        )
        top_location = (
            location_counter.most_common(1)[0][0] if location_counter else None
        )
        last_entry = dict(user_entries[0]) if user_entries else None

        return {
            "total": len(user_entries),
            "today": today_count,
            "last_7_days": last_7_days,
            "last_30_days": last_30_days,
            "avg_consistency_30d": avg_consistency,
            "top_location_30d": top_location,
            "color_breakdown_30d": dict(color_counter),
            "daily_14d": [
                {"date": day, "count": count} for day, count in daily_counts.items()
            ],
            "last_entry": last_entry,
        }

    def export_entries(self, *, user_id: str, fmt: str = "csv") -> str:
        """Export all entries belonging to user_id as CSV or JSON."""
        entries, _ = self.get_entries(user_id=user_id, limit=100000, offset=0)
        if fmt == "json":
            return json.dumps(entries, ensure_ascii=False, indent=2)

        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(
            [
                "id",
                "timestamp",
                "location",
                "zone",
                "room",
                "latitude",
                "longitude",
                "consistency",
                "color",
                "note",
            ]
        )
        for entry in entries:
            loc = entry.get("location") or {}
            writer.writerow(
                [
                    entry.get("id", ""),
                    entry.get("timestamp", ""),
                    loc.get("label", ""),
                    loc.get("zone") or "",
                    loc.get("room") or "",
                    loc.get("latitude") if loc.get("latitude") is not None else "",
                    loc.get("longitude") if loc.get("longitude") is not None else "",
                    entry.get("consistency") if entry.get("consistency") is not None else "",
                    entry.get("color") or "",
                    entry.get("note") or "",
                ]
            )
        return output.getvalue()
