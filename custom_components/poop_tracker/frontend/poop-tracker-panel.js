import {
  BRISTOL_TYPES,
  COLOR_OPTIONS,
  escapeHtml,
  formatRelativeDateHeading,
  formatTime,
  getBristolInfo,
  getColorInfo,
  getLang,
  localDatetimeInputToIso,
  t,
  toLocalDatetimeInputValue,
  triggerDownload,
} from "./poop-tracker-shared.js";

class PoopTrackerPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._narrow = false;
    this._context = null;
    this._entries = [];
    this._loading = true;
    this._saving = false;
    this._toast = "";
    this._toastTimer = null;

    // Form state
    this._selectedRoom = "";
    this._customLocation = "";
    this._selectedConsistency = null;
    this._selectedColor = "";
    this._note = "";
    this._customTimestamp = "";
    this._detailsOpen = false;

    // Edit dialog state
    this._editingEntry = null;
  }

  set hass(hass) {
    const firstLoad = !this._hass && Boolean(hass);
    this._hass = hass;
    if (firstLoad) {
      this._loadData();
    }
  }

  set narrow(narrow) {
    this._narrow = Boolean(narrow);
    this._render();
  }

  connectedCallback() {
    if (this._hass && !this._context) {
      this._loadData();
    } else {
      this._render();
    }
  }

  async _loadData() {
    if (!this._hass) return;
    this._loading = true;
    this._render();
    const lang = getLang(this._hass);
    try {
      const [context, list] = await Promise.all([
        this._hass.callWS({ type: "poop_tracker/get_context", language: lang }),
        this._hass.callWS({ type: "poop_tracker/list_entries", limit: 100, offset: 0 }),
      ]);
      this._context = context;
      this._entries = list.entries || [];
      if (list.stats) {
        this._context.stats = list.stats;
      }
    } catch (err) {
      this._showToast(`${t(lang, "errorPrefix")}: ${err?.message || err}`);
    } finally {
      this._loading = false;
      this._render();
    }
  }

  _showToast(message) {
    this._toast = message;
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._renderToastOnly();
    this._toastTimer = setTimeout(() => {
      this._toast = "";
      this._renderToastOnly();
    }, 3000);
  }

  _renderToastOnly() {
    const el = this.shadowRoot?.querySelector(".toast");
    if (!el) return;
    el.textContent = this._toast;
    el.classList.toggle("visible", Boolean(this._toast));
  }

  async _handleQuickLog() {
    if (!this._hass || this._saving) return;
    const lang = getLang(this._hass);
    this._saving = true;
    this._render();

    try {
      const payload = {
        type: "poop_tracker/add_entry",
        language: lang,
      };
      if (this._selectedRoom) payload.room = this._selectedRoom;
      if (this._customLocation.trim()) payload.custom_location = this._customLocation.trim();
      if (this._selectedConsistency) payload.consistency = this._selectedConsistency;
      if (this._selectedColor) payload.color = this._selectedColor;
      if (this._note.trim()) payload.note = this._note.trim();
      if (this._customTimestamp) {
        const iso = localDatetimeInputToIso(this._customTimestamp);
        if (iso) payload.timestamp = iso;
      }

      const res = await this._hass.callWS(payload);
      if (res?.entry) {
        this._entries = [res.entry, ...this._entries].sort(
          (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
        );
      }
      if (res?.stats && this._context) {
        this._context.stats = res.stats;
      }

      // Reset optional details for next 1-tap log
      this._selectedConsistency = null;
      this._selectedColor = "";
      this._note = "";
      this._customTimestamp = "";
      this._customLocation = "";
      this._showToast(t(lang, "savedToast"));
    } catch (err) {
      this._showToast(`${t(lang, "errorPrefix")}: ${err?.message || err}`);
    } finally {
      this._saving = false;
      this._render();
    }
  }

  async _handleDelete(entryId) {
    if (!this._hass) return;
    const lang = getLang(this._hass);
    if (!window.confirm(t(lang, "confirmDelete"))) return;
    try {
      const res = await this._hass.callWS({
        type: "poop_tracker/delete_entry",
        entry_id: entryId,
      });
      this._entries = this._entries.filter((e) => e.id !== entryId);
      if (res?.stats && this._context) {
        this._context.stats = res.stats;
      }
      this._showToast(t(lang, "deletedToast"));
      this._render();
    } catch (err) {
      this._showToast(`${t(lang, "errorPrefix")}: ${err?.message || err}`);
    }
  }

  _openEditDialog(entryId) {
    const entry = this._entries.find((e) => e.id === entryId);
    if (!entry) return;
    this._editingEntry = {
      id: entry.id,
      timestamp: toLocalDatetimeInputValue(entry.timestamp),
      custom_location: entry.location?.label || "",
      consistency: entry.consistency ?? null,
      color: entry.color || "",
      note: entry.note || "",
    };
    this._render();
    const dialog = this.shadowRoot?.querySelector("dialog#edit-dialog");
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }

  _closeEditDialog() {
    const dialog = this.shadowRoot?.querySelector("dialog#edit-dialog");
    if (dialog?.open) {
      dialog.close();
    }
    this._editingEntry = null;
  }

  async _saveEditDialog(e) {
    e.preventDefault();
    if (!this._hass || !this._editingEntry) return;
    const lang = getLang(this._hass);
    const form = e.currentTarget;
    const tsVal = form.querySelector("#edit-timestamp")?.value;
    const locVal = form.querySelector("#edit-location")?.value?.trim();
    const noteVal = form.querySelector("#edit-note")?.value ?? "";

    try {
      const payload = {
        type: "poop_tracker/update_entry",
        entry_id: this._editingEntry.id,
        consistency: this._editingEntry.consistency,
        color: this._editingEntry.color || null,
        note: noteVal,
        language: lang,
      };
      const iso = localDatetimeInputToIso(tsVal);
      if (iso) payload.timestamp = iso;
      if (locVal) payload.custom_location = locVal;

      const res = await this._hass.callWS(payload);
      if (res?.entry) {
        this._entries = this._entries
          .map((item) => (item.id === res.entry.id ? res.entry : item))
          .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      }
      if (res?.stats && this._context) {
        this._context.stats = res.stats;
      }
      this._closeEditDialog();
      this._showToast(t(lang, "updatedToast"));
      this._render();
    } catch (err) {
      this._showToast(`${t(lang, "errorPrefix")}: ${err?.message || err}`);
    }
  }

  async _handleExport(fmt) {
    if (!this._hass) return;
    const lang = getLang(this._hass);
    try {
      const res = await this._hass.callWS({
        type: "poop_tracker/export_entries",
        format: fmt,
      });
      triggerDownload(
        res.filename || `poop-tracker-export.${fmt}`,
        res.content || "",
        fmt === "json" ? "application/json;charset=utf-8" : "text/csv;charset=utf-8"
      );
    } catch (err) {
      this._showToast(`${t(lang, "errorPrefix")}: ${err?.message || err}`);
    }
  }

  _groupEntriesByDate(entries, lang) {
    const groups = new Map();
    for (const entry of entries) {
      const heading = formatRelativeDateHeading(entry.timestamp, lang);
      if (!groups.has(heading)) groups.set(heading, []);
      groups.get(heading).push(entry);
    }
    return groups;
  }

  _renderChart(daily14d, lang) {
    if (!Array.isArray(daily14d) || daily14d.length === 0) return "";
    const maxVal = Math.max(1, ...daily14d.map((d) => d.count));
    const bars = daily14d
      .map((item) => {
        const pct = Math.round((item.count / maxVal) * 100);
        const dayNum = item.date.slice(8, 10);
        return `
          <div class="bar-col" title="${escapeHtml(item.date)}: ${item.count}">
            <div class="bar-count">${item.count > 0 ? item.count : ""}</div>
            <div class="bar-track">
              <div class="bar-fill" style="height:${item.count > 0 ? Math.max(14, pct) : 4}%"></div>
            </div>
            <div class="bar-label">${escapeHtml(dayNum)}</div>
          </div>
        `;
      })
      .join("");
    return `
      <section class="card chart-card">
        <h2>${escapeHtml(t(lang, "chartTitle"))}</h2>
        <div class="bar-chart" role="img" aria-label="${escapeHtml(t(lang, "chartTitle"))}">
          ${bars}
        </div>
      </section>
    `;
  }

  _renderBristolPicker(selectedValue, lang, dataAttr = "data-bristol") {
    return `
      <div class="bristol-grid" role="radiogroup" aria-label="${escapeHtml(t(lang, "consistencyLabel"))}">
        ${BRISTOL_TYPES.map((b) => {
          const info = b[lang] || b.en;
          const active = Number(selectedValue) === b.value;
          return `
            <button
              type="button"
              class="bristol-btn tone-${b.tone} ${active ? "active" : ""}"
              ${dataAttr}="${b.value}"
              aria-pressed="${active ? "true" : "false"}"
            >
              <span class="bristol-num">${b.value}</span>
              <span class="bristol-label">${escapeHtml(info.label)}</span>
              <span class="bristol-desc">${escapeHtml(info.desc)}</span>
            </button>
          `;
        }).join("")}
      </div>
    `;
  }

  _renderColorPicker(selectedKey, lang, dataAttr = "data-color") {
    return `
      <div class="color-grid" role="radiogroup" aria-label="${escapeHtml(t(lang, "colorLabel"))}">
        ${COLOR_OPTIONS.map((c) => {
          const label = c[lang] || c.en;
          const active = selectedKey === c.key;
          return `
            <button
              type="button"
              class="color-btn ${active ? "active" : ""}"
              ${dataAttr}="${c.key}"
              aria-pressed="${active ? "true" : "false"}"
            >
              <span class="color-dot" style="background:${c.hex}"></span>
              <span>${escapeHtml(label)}</span>
            </button>
          `;
        }).join("")}
      </div>
    `;
  }

  _render() {
    const lang = getLang(this._hass);
    const ctx = this._context;
    const stats = ctx?.stats || {
      today: 0,
      last_7_days: 0,
      last_30_days: 0,
      avg_consistency_30d: null,
      daily_14d: [],
    };
    const presets = ctx?.location_presets || [];
    const liveZone = ctx?.live_location?.zone || t(lang, "locationUnknown");
    const userName = ctx?.user_name || this._hass?.user?.name || "";
    const grouped = this._groupEntriesByDate(this._entries, lang);

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          min-height: 100vh;
          background: var(--primary-background-color, #fafafa);
          color: var(--primary-text-color, #212121);
          font-family: var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif);
        }
        * { box-sizing: border-box; }
        .topbar {
          position: sticky;
          top: 0;
          z-index: 10;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 20px;
          background: var(--app-header-background-color, var(--primary-color, #03a9f4));
          color: var(--app-header-text-color, #fff);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.14);
        }
        .menu-btn {
          background: transparent;
          border: none;
          color: inherit;
          cursor: pointer;
          padding: 8px;
          border-radius: 50%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .topbar-title {
          flex: 1;
          min-width: 0;
        }
        .topbar-title h1 {
          margin: 0;
          font-size: 1.2rem;
          font-weight: 600;
        }
        .topbar-sub {
          font-size: 0.8rem;
          opacity: 0.9;
        }
        .privacy-pill {
          font-size: 0.75rem;
          padding: 4px 10px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.18);
          white-space: nowrap;
        }
        .container {
          max-width: 880px;
          margin: 0 auto;
          padding: 16px;
          display: grid;
          gap: 16px;
        }
        .card {
          background: var(--card-background-color, #fff);
          border-radius: var(--ha-card-border-radius, 12px);
          border: 1px solid var(--ha-card-border-color, var(--divider-color, rgba(0,0,0,0.12)));
          box-shadow: var(--ha-card-box-shadow, 0 1px 3px rgba(0,0,0,0.08));
          padding: 18px;
        }
        .card h2 {
          margin: 0 0 12px;
          font-size: 1rem;
          font-weight: 600;
        }
        .location-banner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
          padding: 10px 14px;
          border-radius: 10px;
          background: var(--secondary-background-color, rgba(0,0,0,0.04));
          margin-bottom: 12px;
          font-size: 0.9rem;
        }
        .location-badge {
          font-weight: 600;
          color: var(--primary-color, #03a9f4);
        }
        .chip-row {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 12px;
        }
        .chip {
          border: 1px solid var(--divider-color, rgba(0,0,0,0.18));
          background: transparent;
          color: var(--primary-text-color);
          border-radius: 999px;
          padding: 8px 14px;
          font-size: 0.85rem;
          cursor: pointer;
          min-height: 38px;
          transition: background 0.15s, border-color 0.15s, color 0.15s;
        }
        .chip.active {
          background: var(--primary-color, #03a9f4);
          border-color: var(--primary-color, #03a9f4);
          color: var(--text-primary-color, #fff);
          font-weight: 600;
        }
        .text-input {
          width: 100%;
          padding: 10px 12px;
          border-radius: 8px;
          border: 1px solid var(--divider-color, rgba(0,0,0,0.22));
          background: var(--primary-background-color, transparent);
          color: var(--primary-text-color);
          font: inherit;
          font-size: 0.92rem;
        }
        .primary-btn {
          width: 100%;
          min-height: 52px;
          border: none;
          border-radius: 12px;
          background: var(--primary-color, #03a9f4);
          color: var(--text-primary-color, #fff);
          font: inherit;
          font-size: 1.05rem;
          font-weight: 600;
          cursor: pointer;
          margin-top: 12px;
          transition: filter 0.15s, transform 0.1s;
        }
        .primary-btn:hover { filter: brightness(1.06); }
        .primary-btn:active { transform: scale(0.99); }
        .primary-btn:disabled { opacity: 0.6; cursor: wait; }
        details.optional-box {
          margin-top: 14px;
          border-top: 1px solid var(--divider-color, rgba(0,0,0,0.1));
          padding-top: 12px;
        }
        details.optional-box summary {
          cursor: pointer;
          font-weight: 500;
          font-size: 0.92rem;
          color: var(--secondary-text-color);
          user-select: none;
          padding: 4px 0;
        }
        .field-group {
          margin-top: 14px;
        }
        .field-label {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.85rem;
          font-weight: 600;
          margin-bottom: 8px;
          color: var(--secondary-text-color);
        }
        .link-btn {
          background: none;
          border: none;
          color: var(--primary-color, #03a9f4);
          cursor: pointer;
          font-size: 0.8rem;
          padding: 2px 4px;
        }
        .bristol-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
          gap: 8px;
        }
        .bristol-btn {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 2px;
          padding: 8px 10px;
          border-radius: 10px;
          border: 1px solid var(--divider-color, rgba(0,0,0,0.18));
          background: transparent;
          color: var(--primary-text-color);
          text-align: left;
          cursor: pointer;
          font: inherit;
        }
        .bristol-btn.active {
          border-width: 2px;
          border-color: var(--primary-color, #03a9f4);
          background: color-mix(in srgb, var(--primary-color, #03a9f4) 12%, transparent);
        }
        .bristol-num {
          font-weight: 700;
          font-size: 0.95rem;
        }
        .bristol-label {
          font-size: 0.82rem;
          font-weight: 600;
        }
        .bristol-desc {
          font-size: 0.72rem;
          color: var(--secondary-text-color);
          line-height: 1.25;
        }
        .color-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .color-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 7px 12px;
          border-radius: 999px;
          border: 1px solid var(--divider-color, rgba(0,0,0,0.18));
          background: transparent;
          color: var(--primary-text-color);
          cursor: pointer;
          font: inherit;
          font-size: 0.84rem;
        }
        .color-btn.active {
          border-color: var(--primary-color, #03a9f4);
          background: color-mix(in srgb, var(--primary-color, #03a9f4) 14%, transparent);
          font-weight: 600;
        }
        .color-dot {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 1px solid rgba(0, 0, 0, 0.25);
          flex-shrink: 0;
        }
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
        }
        @media (max-width: 600px) {
          .stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        .stat-box {
          padding: 12px;
          border-radius: 10px;
          background: var(--secondary-background-color, rgba(0,0,0,0.04));
          text-align: center;
        }
        .stat-val {
          font-size: 1.5rem;
          font-weight: 700;
          line-height: 1.2;
        }
        .stat-lbl {
          font-size: 0.78rem;
          color: var(--secondary-text-color);
          margin-top: 4px;
        }
        .bar-chart {
          display: grid;
          grid-template-columns: repeat(14, minmax(0, 1fr));
          gap: 4px;
          align-items: end;
          height: 110px;
          padding-top: 8px;
        }
        .bar-col {
          display: flex;
          flex-direction: column;
          align-items: center;
          height: 100%;
          gap: 4px;
        }
        .bar-count {
          font-size: 0.7rem;
          height: 14px;
          color: var(--secondary-text-color);
        }
        .bar-track {
          flex: 1;
          width: 100%;
          max-width: 24px;
          display: flex;
          align-items: flex-end;
          background: var(--secondary-background-color, rgba(0,0,0,0.04));
          border-radius: 6px;
          overflow: hidden;
        }
        .bar-fill {
          width: 100%;
          background: var(--primary-color, #03a9f4);
          border-radius: 6px 6px 0 0;
          transition: height 0.2s ease;
        }
        .bar-label {
          font-size: 0.68rem;
          color: var(--secondary-text-color);
        }
        .history-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 12px;
        }
        .history-header h2 { margin: 0; }
        .export-btns {
          display: flex;
          gap: 8px;
        }
        .secondary-btn {
          border: 1px solid var(--divider-color, rgba(0,0,0,0.22));
          background: transparent;
          color: var(--primary-text-color);
          border-radius: 8px;
          padding: 6px 12px;
          font: inherit;
          font-size: 0.82rem;
          cursor: pointer;
        }
        .day-heading {
          font-size: 0.82rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--secondary-text-color);
          margin: 14px 0 8px;
        }
        .entry-row {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          padding: 12px;
          border-radius: 10px;
          border: 1px solid var(--divider-color, rgba(0,0,0,0.1));
          margin-bottom: 8px;
        }
        .entry-main {
          min-width: 0;
          flex: 1;
        }
        .entry-top {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
          font-weight: 600;
        }
        .entry-time {
          font-variant-numeric: tabular-nums;
        }
        .entry-loc {
          color: var(--secondary-text-color);
          font-weight: 500;
        }
        .entry-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 6px;
        }
        .badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 0.78rem;
          padding: 3px 9px;
          border-radius: 999px;
          background: var(--secondary-background-color, rgba(0,0,0,0.06));
        }
        .badge.tone-ideal { background: rgba(76, 175, 80, 0.16); }
        .badge.tone-firm { background: rgba(255, 152, 0, 0.18); }
        .badge.tone-soft { background: rgba(3, 169, 244, 0.16); }
        .badge.tone-loose { background: rgba(244, 67, 54, 0.16); }
        .entry-note {
          margin-top: 6px;
          font-size: 0.85rem;
          color: var(--secondary-text-color);
        }
        .entry-actions {
          display: flex;
          gap: 4px;
          flex-shrink: 0;
        }
        .icon-btn {
          border: none;
          background: transparent;
          color: var(--secondary-text-color);
          cursor: pointer;
          padding: 6px 8px;
          border-radius: 8px;
          font-size: 0.82rem;
        }
        .icon-btn:hover {
          background: var(--secondary-background-color, rgba(0,0,0,0.06));
          color: var(--primary-text-color);
        }
        .icon-btn.danger:hover { color: var(--error-color, #db4437); }
        .empty-state {
          text-align: center;
          padding: 28px 12px;
          color: var(--secondary-text-color);
        }
        dialog#edit-dialog {
          border: none;
          border-radius: 14px;
          padding: 0;
          max-width: 540px;
          width: calc(100% - 32px);
          background: var(--card-background-color, #fff);
          color: var(--primary-text-color);
          box-shadow: 0 12px 36px rgba(0,0,0,0.28);
        }
        dialog#edit-dialog::backdrop {
          background: rgba(0, 0, 0, 0.5);
        }
        .dialog-inner {
          padding: 20px;
          display: grid;
          gap: 12px;
        }
        .dialog-actions {
          display: flex;
          justify-content: flex-end;
          gap: 8px;
          margin-top: 8px;
        }
        .toast {
          position: fixed;
          bottom: 20px;
          left: 50%;
          transform: translateX(-50%) translateY(16px);
          background: #323232;
          color: #fff;
          padding: 10px 18px;
          border-radius: 999px;
          font-size: 0.88rem;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.2s, transform 0.2s;
          z-index: 100;
        }
        .toast.visible {
          opacity: 1;
          transform: translateX(-50%) translateY(0);
        }
      </style>

      <header class="topbar">
        ${
          this._narrow
            ? `<button class="menu-btn" id="menu-toggle" aria-label="Menu">☰</button>`
            : ""
        }
        <div class="topbar-title">
          <h1>${escapeHtml(t(lang, "title"))}</h1>
          ${
            userName
              ? `<div class="topbar-sub">${escapeHtml(t(lang, "subtitle"))} ${escapeHtml(userName)}</div>`
              : ""
          }
        </div>
        <span class="privacy-pill">🔒 ${escapeHtml(t(lang, "privacyBadge"))}</span>
      </header>

      <main class="container">
        <section class="card">
          <div class="location-banner">
            <span>📍 ${escapeHtml(t(lang, "detectedLocation"))}</span>
            <span class="location-badge">${escapeHtml(liveZone)}</span>
          </div>

          ${
            presets.length > 0
              ? `
                <div class="field-label"><span>${escapeHtml(t(lang, "roomOptional"))}</span></div>
                <div class="chip-row">
                  ${presets
                    .map(
                      (p) => `
                        <button
                          type="button"
                          class="chip ${this._selectedRoom === p ? "active" : ""}"
                          data-room="${escapeHtml(p)}"
                        >${escapeHtml(p)}</button>
                      `
                    )
                    .join("")}
                </div>
              `
              : ""
          }

          <input
            type="text"
            class="text-input"
            id="custom-location"
            placeholder="${escapeHtml(t(lang, "customLocationPlaceholder"))}"
            value="${escapeHtml(this._customLocation)}"
          />

          <button type="button" class="primary-btn" id="log-now-btn" ${
            this._saving ? "disabled" : ""
          }>
            ${escapeHtml(this._saving ? t(lang, "saving") : t(lang, "quickLog"))}
          </button>

          <details class="optional-box" id="optional-details" ${
            this._detailsOpen ? "open" : ""
          }>
            <summary>${escapeHtml(t(lang, "detailsToggle"))}</summary>

            <div class="field-group">
              <div class="field-label">
                <span>${escapeHtml(t(lang, "consistencyLabel"))}</span>
                ${
                  this._selectedConsistency
                    ? `<button type="button" class="link-btn" id="clear-bristol">${escapeHtml(
                        t(lang, "clearSelection")
                      )}</button>`
                    : ""
                }
              </div>
              ${this._renderBristolPicker(this._selectedConsistency, lang, "data-bristol")}
            </div>

            <div class="field-group">
              <div class="field-label">
                <span>${escapeHtml(t(lang, "colorLabel"))}</span>
                ${
                  this._selectedColor
                    ? `<button type="button" class="link-btn" id="clear-color">${escapeHtml(
                        t(lang, "clearSelection")
                      )}</button>`
                    : ""
                }
              </div>
              ${this._renderColorPicker(this._selectedColor, lang, "data-color")}
            </div>

            <div class="field-group">
              <label class="field-label" for="custom-timestamp">${escapeHtml(
                t(lang, "timeLabel")
              )}</label>
              <input
                type="datetime-local"
                class="text-input"
                id="custom-timestamp"
                value="${escapeHtml(this._customTimestamp)}"
              />
            </div>

            <div class="field-group">
              <label class="field-label" for="entry-note">${escapeHtml(
                t(lang, "noteLabel")
              )}</label>
              <input
                type="text"
                class="text-input"
                id="entry-note"
                maxlength="500"
                placeholder="${escapeHtml(t(lang, "notePlaceholder"))}"
                value="${escapeHtml(this._note)}"
              />
            </div>
          </details>
        </section>

        <section class="card">
          <div class="stats-grid">
            <div class="stat-box">
              <div class="stat-val">${stats.today ?? 0}</div>
              <div class="stat-lbl">${escapeHtml(t(lang, "statsToday"))}</div>
            </div>
            <div class="stat-box">
              <div class="stat-val">${stats.last_7_days ?? 0}</div>
              <div class="stat-lbl">${escapeHtml(t(lang, "stats7d"))}</div>
            </div>
            <div class="stat-box">
              <div class="stat-val">${stats.last_30_days ?? 0}</div>
              <div class="stat-lbl">${escapeHtml(t(lang, "stats30d"))}</div>
            </div>
            <div class="stat-box">
              <div class="stat-val">${stats.avg_consistency_30d ?? "–"}</div>
              <div class="stat-lbl">${escapeHtml(t(lang, "statsAvgBristol"))}</div>
            </div>
          </div>
        </section>

        ${this._renderChart(stats.daily_14d, lang)}

        <section class="card">
          <div class="history-header">
            <h2>${escapeHtml(t(lang, "historyTitle"))}</h2>
            <div class="export-btns">
              <button type="button" class="secondary-btn" id="export-csv">${escapeHtml(
                t(lang, "exportCsv")
              )}</button>
              <button type="button" class="secondary-btn" id="export-json">${escapeHtml(
                t(lang, "exportJson")
              )}</button>
            </div>
          </div>

          ${
            this._loading
              ? `<div class="empty-state">…</div>`
              : this._entries.length === 0
              ? `<div class="empty-state">${escapeHtml(t(lang, "emptyHistory"))}</div>`
              : Array.from(grouped.entries())
                  .map(
                    ([dayLabel, items]) => `
                      <div class="day-heading">${escapeHtml(dayLabel)}</div>
                      ${items
                        .map((entry) => {
                          const bristol = getBristolInfo(entry.consistency, lang);
                          const color = getColorInfo(entry.color, lang);
                          return `
                            <article class="entry-row">
                              <div class="entry-main">
                                <div class="entry-top">
                                  <span class="entry-time">${escapeHtml(
                                    formatTime(entry.timestamp, lang)
                                  )}</span>
                                  <span class="entry-loc">📍 ${escapeHtml(
                                    entry.location?.label || "–"
                                  )}</span>
                                </div>
                                ${
                                  bristol || color
                                    ? `
                                      <div class="entry-meta">
                                        ${
                                          bristol
                                            ? `<span class="badge tone-${bristol.tone}">${escapeHtml(
                                                bristol.short
                                              )} · ${escapeHtml(bristol.label)}</span>`
                                            : ""
                                        }
                                        ${
                                          color
                                            ? `<span class="badge"><span class="color-dot" style="background:${color.hex}"></span>${escapeHtml(
                                                color.label
                                              )}</span>`
                                            : ""
                                        }
                                      </div>
                                    `
                                    : ""
                                }
                                ${
                                  entry.note
                                    ? `<div class="entry-note">${escapeHtml(entry.note)}</div>`
                                    : ""
                                }
                              </div>
                              <div class="entry-actions">
                                <button type="button" class="icon-btn" data-edit="${escapeHtml(
                                  entry.id
                                )}">${escapeHtml(t(lang, "edit"))}</button>
                                <button type="button" class="icon-btn danger" data-delete="${escapeHtml(
                                  entry.id
                                )}">${escapeHtml(t(lang, "delete"))}</button>
                              </div>
                            </article>
                          `;
                        })
                        .join("")}
                    `
                  )
                  .join("")
          }
        </section>
      </main>

      <dialog id="edit-dialog">
        ${
          this._editingEntry
            ? `
              <form class="dialog-inner" id="edit-form">
                <h2>${escapeHtml(t(lang, "editEntryTitle"))}</h2>
                <div>
                  <label class="field-label" for="edit-timestamp">${escapeHtml(
                    t(lang, "timeLabel")
                  )}</label>
                  <input type="datetime-local" class="text-input" id="edit-timestamp" value="${escapeHtml(
                    this._editingEntry.timestamp
                  )}" />
                </div>
                <div>
                  <label class="field-label" for="edit-location">${escapeHtml(
                    t(lang, "roomOptional")
                  )}</label>
                  <input type="text" class="text-input" id="edit-location" value="${escapeHtml(
                    this._editingEntry.custom_location
                  )}" />
                </div>
                <div>
                  <div class="field-label"><span>${escapeHtml(
                    t(lang, "consistencyLabel")
                  )}</span></div>
                  ${this._renderBristolPicker(
                    this._editingEntry.consistency,
                    lang,
                    "data-edit-bristol"
                  )}
                </div>
                <div>
                  <div class="field-label"><span>${escapeHtml(
                    t(lang, "colorLabel")
                  )}</span></div>
                  ${this._renderColorPicker(
                    this._editingEntry.color,
                    lang,
                    "data-edit-color"
                  )}
                </div>
                <div>
                  <label class="field-label" for="edit-note">${escapeHtml(
                    t(lang, "noteLabel")
                  )}</label>
                  <input type="text" class="text-input" id="edit-note" maxlength="500" value="${escapeHtml(
                    this._editingEntry.note
                  )}" />
                </div>
                <div class="dialog-actions">
                  <button type="button" class="secondary-btn" id="edit-cancel">${escapeHtml(
                    t(lang, "cancel")
                  )}</button>
                  <button type="submit" class="secondary-btn" style="background:var(--primary-color,#03a9f4);color:#fff;border-color:transparent;">
                    ${escapeHtml(t(lang, "saveChanges"))}
                  </button>
                </div>
              </form>
            `
            : ""
        }
      </dialog>

      <div class="toast ${this._toast ? "visible" : ""}" role="status" aria-live="polite">
        ${escapeHtml(this._toast)}
      </div>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    const root = this.shadowRoot;
    root.querySelector("#menu-toggle")?.addEventListener("click", () => {
      this.dispatchEvent(
        new CustomEvent("hass-toggle-menu", { bubbles: true, composed: true })
      );
    });

    root.querySelector("#log-now-btn")?.addEventListener("click", () => {
      this._handleQuickLog();
    });

    root.querySelector("#optional-details")?.addEventListener("toggle", (e) => {
      this._detailsOpen = e.currentTarget.open;
    });

    root.querySelector("#custom-location")?.addEventListener("input", (e) => {
      this._customLocation = e.target.value;
    });

    root.querySelector("#custom-timestamp")?.addEventListener("change", (e) => {
      this._customTimestamp = e.target.value;
    });

    root.querySelector("#entry-note")?.addEventListener("input", (e) => {
      this._note = e.target.value;
    });

    root.querySelectorAll("[data-room]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const room = btn.getAttribute("data-room");
        this._selectedRoom = this._selectedRoom === room ? "" : room;
        this._render();
      });
    });

    root.querySelectorAll("[data-bristol]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = Number(btn.getAttribute("data-bristol"));
        this._selectedConsistency = this._selectedConsistency === val ? null : val;
        this._render();
      });
    });

    root.querySelector("#clear-bristol")?.addEventListener("click", () => {
      this._selectedConsistency = null;
      this._render();
    });

    root.querySelectorAll("[data-color]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.getAttribute("data-color");
        this._selectedColor = this._selectedColor === val ? "" : val;
        this._render();
      });
    });

    root.querySelector("#clear-color")?.addEventListener("click", () => {
      this._selectedColor = "";
      this._render();
    });

    root.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._openEditDialog(btn.getAttribute("data-edit"));
      });
    });

    root.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._handleDelete(btn.getAttribute("data-delete"));
      });
    });

    root.querySelector("#export-csv")?.addEventListener("click", () => {
      this._handleExport("csv");
    });

    root.querySelector("#export-json")?.addEventListener("click", () => {
      this._handleExport("json");
    });

    const dialog = root.querySelector("dialog#edit-dialog");
    if (dialog) {
      dialog.addEventListener("click", (e) => {
        if (e.target === dialog) this._closeEditDialog();
      });
      root.querySelector("#edit-cancel")?.addEventListener("click", () => {
        this._closeEditDialog();
      });
      root.querySelector("#edit-form")?.addEventListener("submit", (e) => {
        this._saveEditDialog(e);
      });
      root.querySelectorAll("[data-edit-bristol]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = Number(btn.getAttribute("data-edit-bristol"));
          if (this._editingEntry) {
            this._editingEntry.consistency =
              this._editingEntry.consistency === val ? null : val;
            this._render();
            const reopened = this.shadowRoot?.querySelector("dialog#edit-dialog");
            if (reopened && !reopened.open) reopened.showModal();
          }
        });
      });
      root.querySelectorAll("[data-edit-color]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = btn.getAttribute("data-edit-color");
          if (this._editingEntry) {
            this._editingEntry.color = this._editingEntry.color === val ? "" : val;
            this._render();
            const reopened = this.shadowRoot?.querySelector("dialog#edit-dialog");
            if (reopened && !reopened.open) reopened.showModal();
          }
        });
      });
    }
  }
}

if (!customElements.get("poop-tracker-panel")) {
  customElements.define("poop-tracker-panel", PoopTrackerPanel);
}
