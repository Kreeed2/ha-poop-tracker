import {
  BRISTOL_TYPES,
  COLOR_OPTIONS,
  escapeHtml,
  formatRelativeDateHeading,
  formatTime,
  getLang,
  t,
} from "./poop-tracker-shared.js";

class PoopTrackerCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._config = {};
    this._context = null;
    this._selectedRoom = "";
    this._selectedConsistency = null;
    this._selectedColor = "";
    this._showDetails = false;
    this._saving = false;
    this._statusMsg = "";
  }

  static getStubConfig() {
    return {
      title: "",
      show_quick_rooms: true,
    };
  }

  setConfig(config) {
    this._config = {
      title: "",
      show_quick_rooms: true,
      ...(config || {}),
    };
    this._render();
  }

  set hass(hass) {
    const first = !this._hass && Boolean(hass);
    this._hass = hass;
    if (first) {
      this._loadContext();
    }
  }

  getCardSize() {
    return this._showDetails ? 6 : 3;
  }

  async _loadContext() {
    if (!this._hass) return;
    try {
      this._context = await this._hass.callWS({
        type: "poop_tracker/get_context",
        language: getLang(this._hass),
      });
    } catch {
      // Ignore transient errors before integration is ready
    }
    this._render();
  }

  async _logNow() {
    if (!this._hass || this._saving) return;
    const lang = getLang(this._hass);
    this._saving = true;
    this._statusMsg = "";
    this._render();

    try {
      const payload = {
        type: "poop_tracker/add_entry",
        language: lang,
      };
      if (this._selectedRoom) payload.room = this._selectedRoom;
      if (this._selectedConsistency) payload.consistency = this._selectedConsistency;
      if (this._selectedColor) payload.color = this._selectedColor;

      const res = await this._hass.callWS(payload);
      if (res?.stats && this._context) {
        this._context.stats = res.stats;
      }
      this._selectedConsistency = null;
      this._selectedColor = "";
      this._showDetails = false;
      this._statusMsg = `✓ ${t(lang, "savedToast")}`;
    } catch (err) {
      this._statusMsg = `${t(lang, "errorPrefix")}: ${err?.message || err}`;
    } finally {
      this._saving = false;
      this._render();
    }
  }

  _openPanel() {
    window.history.pushState(null, "", "/poop-tracker");
    window.dispatchEvent(new CustomEvent("location-changed"));
  }

  _render() {
    const lang = getLang(this._hass);
    const title = this._config.title || t(lang, "title");
    const liveZone = this._context?.live_location?.zone || t(lang, "locationUnknown");
    const presets = this._context?.location_presets || [];
    const stats = this._context?.stats;
    const lastEntry = stats?.last_entry;

    const lastSummary = lastEntry
      ? `${formatRelativeDateHeading(lastEntry.timestamp, lang)}, ${formatTime(
          lastEntry.timestamp,
          lang
        )} · ${lastEntry.location?.label || ""}`
      : t(lang, "noEntryYet");

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        ha-card {
          padding: 16px;
          display: grid;
          gap: 12px;
        }
        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .title {
          font-size: 1.05rem;
          font-weight: 600;
          margin: 0;
        }
        .today-pill {
          font-size: 0.78rem;
          font-weight: 600;
          padding: 4px 10px;
          border-radius: 999px;
          background: var(--secondary-background-color, rgba(0,0,0,0.06));
        }
        .meta {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 6px;
          font-size: 0.84rem;
          color: var(--secondary-text-color);
        }
        .chips {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
        .chip {
          border: 1px solid var(--divider-color, rgba(0,0,0,0.18));
          background: transparent;
          color: var(--primary-text-color);
          border-radius: 999px;
          padding: 6px 11px;
          font-size: 0.8rem;
          cursor: pointer;
        }
        .chip.active {
          background: var(--primary-color, #03a9f4);
          border-color: var(--primary-color, #03a9f4);
          color: var(--text-primary-color, #fff);
          font-weight: 600;
        }
        .actions {
          display: flex;
          gap: 8px;
          align-items: center;
        }
        .primary-btn {
          flex: 1;
          min-height: 44px;
          border: none;
          border-radius: 10px;
          background: var(--primary-color, #03a9f4);
          color: var(--text-primary-color, #fff);
          font: inherit;
          font-weight: 600;
          cursor: pointer;
        }
        .primary-btn:disabled { opacity: 0.6; }
        .secondary-btn {
          min-height: 44px;
          padding: 0 12px;
          border-radius: 10px;
          border: 1px solid var(--divider-color, rgba(0,0,0,0.2));
          background: transparent;
          color: var(--primary-text-color);
          font: inherit;
          font-size: 0.84rem;
          cursor: pointer;
        }
        .details {
          display: grid;
          gap: 10px;
          padding-top: 8px;
          border-top: 1px solid var(--divider-color, rgba(0,0,0,0.1));
        }
        .section-lbl {
          font-size: 0.78rem;
          font-weight: 600;
          color: var(--secondary-text-color);
          margin-bottom: 4px;
        }
        .bristol-row {
          display: grid;
          grid-template-columns: repeat(7, minmax(0, 1fr));
          gap: 4px;
        }
        .b-btn {
          min-height: 36px;
          border-radius: 8px;
          border: 1px solid var(--divider-color, rgba(0,0,0,0.18));
          background: transparent;
          color: var(--primary-text-color);
          font-weight: 700;
          cursor: pointer;
        }
        .b-btn.active {
          background: var(--primary-color, #03a9f4);
          border-color: var(--primary-color, #03a9f4);
          color: #fff;
        }
        .color-row {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
        .c-btn {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          border: 2px solid transparent;
          cursor: pointer;
          padding: 0;
        }
        .c-btn.active {
          border-color: var(--primary-color, #03a9f4);
          transform: scale(1.12);
        }
        .footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.8rem;
          color: var(--secondary-text-color);
        }
        .link-btn {
          background: none;
          border: none;
          color: var(--primary-color, #03a9f4);
          cursor: pointer;
          font: inherit;
          font-weight: 600;
          padding: 0;
        }
      </style>

      <ha-card>
        <div class="header">
          <h3 class="title">${escapeHtml(title)}</h3>
          <span class="today-pill">${escapeHtml(t(lang, "statsToday"))}: ${
      stats?.today ?? 0
    }</span>
        </div>

        <div class="meta">
          <span>📍 ${escapeHtml(liveZone)}</span>
          <span>${escapeHtml(t(lang, "lastEntry"))}: ${escapeHtml(lastSummary)}</span>
        </div>

        ${
          this._config.show_quick_rooms && presets.length > 0
            ? `
              <div class="chips">
                ${presets
                  .map(
                    (room) => `
                      <button
                        type="button"
                        class="chip ${this._selectedRoom === room ? "active" : ""}"
                        data-room="${escapeHtml(room)}"
                      >${escapeHtml(room)}</button>
                    `
                  )
                  .join("")}
              </div>
            `
            : ""
        }

        <div class="actions">
          <button type="button" class="primary-btn" id="card-log-btn" ${
            this._saving ? "disabled" : ""
          }>
            ${escapeHtml(this._saving ? t(lang, "saving") : t(lang, "quickLog"))}
          </button>
          <button type="button" class="secondary-btn" id="card-details-btn">
            ${this._showDetails ? "▲" : "▼"}
          </button>
        </div>

        ${
          this._showDetails
            ? `
              <div class="details">
                <div>
                  <div class="section-lbl">${escapeHtml(t(lang, "consistencyLabel"))}</div>
                  <div class="bristol-row">
                    ${BRISTOL_TYPES.map((b) => {
                      const active = this._selectedConsistency === b.value;
                      return `<button type="button" class="b-btn ${
                        active ? "active" : ""
                      }" data-bristol="${b.value}" title="${escapeHtml(
                        (b[lang] || b.en).desc
                      )}">${b.value}</button>`;
                    }).join("")}
                  </div>
                </div>
                <div>
                  <div class="section-lbl">${escapeHtml(t(lang, "colorLabel"))}</div>
                  <div class="color-row">
                    ${COLOR_OPTIONS.map((c) => {
                      const active = this._selectedColor === c.key;
                      const label = c[lang] || c.en;
                      return `<button type="button" class="c-btn ${
                        active ? "active" : ""
                      }" data-color="${c.key}" style="background:${
                        c.hex
                      }" title="${escapeHtml(label)}" aria-label="${escapeHtml(
                        label
                      )}"></button>`;
                    }).join("")}
                  </div>
                </div>
              </div>
            `
            : ""
        }

        <div class="footer">
          <span>${escapeHtml(this._statusMsg)}</span>
          <button type="button" class="link-btn" id="open-panel-btn">
            ${escapeHtml(t(lang, "openPanel"))} →
          </button>
        </div>
      </ha-card>
    `;

    this.shadowRoot.querySelector("#card-log-btn")?.addEventListener("click", () => {
      this._logNow();
    });
    this.shadowRoot.querySelector("#card-details-btn")?.addEventListener("click", () => {
      this._showDetails = !this._showDetails;
      this._render();
    });
    this.shadowRoot.querySelector("#open-panel-btn")?.addEventListener("click", () => {
      this._openPanel();
    });
    this.shadowRoot.querySelectorAll("[data-room]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const room = btn.getAttribute("data-room");
        this._selectedRoom = this._selectedRoom === room ? "" : room;
        this._render();
      });
    });
    this.shadowRoot.querySelectorAll("[data-bristol]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = Number(btn.getAttribute("data-bristol"));
        this._selectedConsistency = this._selectedConsistency === val ? null : val;
        this._render();
      });
    });
    this.shadowRoot.querySelectorAll("[data-color]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.getAttribute("data-color");
        this._selectedColor = this._selectedColor === val ? "" : val;
        this._render();
      });
    });
  }
}

if (!customElements.get("poop-tracker-card")) {
  customElements.define("poop-tracker-card", PoopTrackerCard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((card) => card.type === "poop-tracker-card")) {
  window.customCards.push({
    type: "poop-tracker-card",
    name: "Poop Tracker",
    description: "1-Tap Stuhlgang-Tracker mit automatischer Standorterfassung, Bristol-Skala und Farbauswahl.",
    preview: true,
  });
}
