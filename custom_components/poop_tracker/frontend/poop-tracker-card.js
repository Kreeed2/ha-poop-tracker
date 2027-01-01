import {
  BRISTOL_TYPES,
  COLOR_OPTIONS,
  escapeHtml as esc,
  formatRelativeDateHeading,
  formatTime,
  getBristolInfo,
  getColorInfo,
  getLang,
  t,
} from "./poop-tracker-shared.js?v=1.2.1";
import { SHARED_CSS, bounce, isDark, kindIcon, scenePile, sceneSvg, tx } from "./poop-tracker-ui.js?v=1.2.1";

const REFRESH_MS = 60000;

const CSS = `
:host { display: block; }
ha-card {
  overflow: hidden;
  background: var(--surface);
  color: var(--ink);
  font: 400 14px/1.45 var(--ha-font-family-body, var(--paper-font-body1_-_font-family, Roboto, system-ui, -apple-system, sans-serif));
}
.scene-wrap { padding: 8px 8px 0; }
.scene { height: 146px; border-radius: calc(var(--card-radius) - 6px); }
.body { padding: 14px 16px 16px; display: grid; gap: 12px; }
.head { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
h3 { font-size: 17px; font-weight: 700; line-height: 1.2; color: var(--ink); }
.row { display: flex; gap: 8px; }
.row .main { flex: 1; min-height: 44px; font-size: 15px; }
.row .quiet { min-height: 44px; }
.chips { gap: 6px; }
.chips button { min-height: 36px; padding: 0 12px; font-size: 13px; }
.details { display: grid; gap: 14px; padding-top: 4px; }
legend { font-size: 15px; padding-bottom: 8px; }
.kinds { gap: 6px; }
.kinds button { font-size: 12px; min-height: 56px; border-radius: 10px; }
.kinds svg { width: 40px; height: 24px; }
.swatches i { width: 28px; height: 28px; }
.warn { font-size: 13px; }
.foot { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding-top: 2px; border-top: 1px solid var(--line); }
#open { min-height: 38px; font-size: 13px; font-weight: 600; color: var(--accent); flex: none; padding: 0; }
#open:hover { text-decoration: underline; text-underline-offset: 3px; }`;

class PoopTrackerCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._config = PoopTrackerCard.getStubConfig();
    this._context = null;
    this._form = { type: null, color: "", room: "" };
    this._details = false;
    this._saving = false;
    this._message = "";
    this._loadedAt = 0;
  }

  static getStubConfig() {
    return { title: "", show_quick_rooms: true };
  }

  setConfig(config) {
    this._config = { ...PoopTrackerCard.getStubConfig(), ...(config || {}) };
    if (this._hass) this._build();
  }

  set hass(hass) {
    const rebuild = !this._hass || getLang(this._hass) !== getLang(hass);
    this._hass = hass;
    this.toggleAttribute("dark", isDark(hass));
    if (rebuild) this._build();
    // Entries can also come from the panel, a service call or an NFC tag
    if (Date.now() - this._loadedAt > REFRESH_MS) this._load();
  }

  connectedCallback() { if (this._hass) this._load(); }

  getCardSize() { return this._details ? 9 : 5; }

  get _lang() { return getLang(this._hass); }
  _$(id) { return this.shadowRoot.getElementById(id); }

  async _load() {
    this._loadedAt = Date.now();
    try {
      this._context = await this._hass.callWS({ type: "poop_tracker/get_context", language: this._lang });
      this._rooms();
    } catch { /* integration not ready yet: the next refresh tries again */ }
    this._draw();
  }

  _build() {
    const L = tx(this._lang);
    const lang = this._lang;
    this.shadowRoot.innerHTML = `
      <style>${SHARED_CSS}${CSS}</style>
      <ha-card>
        <div class="scene-wrap"><div class="scene">${sceneSvg(esc(L.scene), true)}</div></div>
        <div class="body" id="body">
          <div class="head"><h3>${esc(this._config.title || t(lang, "title"))}</h3><span class="status-pill" id="status"></span></div>
          <div class="chips" id="rooms" hidden></div>
          <div class="details" id="details" hidden>
            <fieldset><legend>${esc(L.howFirm)}<span id="kindhint"></span></legend><div class="kinds">${BRISTOL_TYPES.map((b) =>
              `<button type="button" data-type="${b.value}" aria-label="${esc(`${L.kinds[b.value - 1]}, ${b[lang].short}, ${b[lang].desc}`)}">${kindIcon(b.value)}${esc(L.kinds[b.value - 1])}</button>`).join("")}</div></fieldset>
            <fieldset><legend>${esc(L.whatColor)}<span id="colorhint"></span></legend><div class="swatches">${COLOR_OPTIONS.map((c) =>
              `<button type="button" data-color="${c.key}" aria-label="${esc(c[lang])}"><i style="--c:${c.hex}"></i></button>`).join("")}</div></fieldset>
            <p class="warn" id="warn" hidden></p>
          </div>
          <div class="row"><button type="button" class="main" id="save"></button><button type="button" class="quiet" id="toggle">${esc(L.details)}</button></div>
          <div class="foot"><small id="last" role="status"></small><button type="button" id="open">${esc(L.tabReview)}</button></div>
        </div>
      </ha-card>`;
    this._$("body").addEventListener("click", (ev) => {
      const b = ev.target.closest("button");
      if (!b) return;
      const f = this._form;
      if (b.id === "save") { this._save(); return; }
      if (b.id === "open") { this._openPanel(); return; }
      if (b.id === "toggle") this._details = !this._details;
      else if (b.dataset.room) f.room = f.room === b.dataset.room ? "" : b.dataset.room;
      else if (b.dataset.type) f.type = f.type === Number(b.dataset.type) ? null : Number(b.dataset.type);
      else if (b.dataset.color) f.color = f.color === b.dataset.color ? "" : b.dataset.color;
      this._message = "";
      this._draw();
      if (b.dataset.type || b.dataset.color) bounce(this._$("pile"));
    });
    this._rooms();
    this._draw();
  }

  _rooms() {
    const presets = this._context?.location_presets || [];
    const el = this._$("rooms");
    el.hidden = !this._config.show_quick_rooms || !presets.length;
    el.innerHTML = presets.map((r) => `<button type="button" data-room="${esc(r)}">${esc(r)}</button>`).join("");
  }

  _draw() {
    if (!this._$("body")) return;
    const L = tx(this._lang);
    const f = this._form;
    const stats = this._context?.stats;
    const last = stats?.last_entry;
    const kind = getBristolInfo(f.type, this._lang);
    const color = getColorInfo(f.color, this._lang);
    const press = (sel, key, value) => this.shadowRoot.querySelectorAll(sel).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset[key]) === String(value)));
    press("[data-type]", "type", f.type);
    press("[data-color]", "color", f.color);
    press("[data-room]", "room", f.room);
    this._$("details").hidden = !this._details;
    this._$("toggle").setAttribute("aria-expanded", this._details);
    this._$("kindhint").textContent = kind ? `${kind.short}: ${kind.desc}` : L.optional;
    this._$("colorhint").textContent = color ? color.label : L.optional;
    this._$("warn").hidden = !L.alerts[f.color];
    this._$("warn").textContent = L.alerts[f.color] || "";
    this._$("pile").innerHTML = scenePile(f.type, color);
    this._$("save").disabled = this._saving || !this._context;
    this._$("save").textContent = this._saving ? t(this._lang, "saving") : L.log;
    this._$("status").textContent = !stats ? "" : stats.today ? L.todayCount(stats.today) : L.throneFree;
    // Dashboards are often on a wall: show when and where, never consistency or color
    this._$("last").textContent = this._message || (last
      ? `${t(this._lang, "lastEntry")}: ${formatRelativeDateHeading(last.timestamp, this._lang)}, ${formatTime(last.timestamp, this._lang)}${last.location?.label ? ` · ${last.location.label}` : ""}`
      : t(this._lang, "noEntryYet"));
  }

  async _save() {
    if (this._saving || !this._context) return;
    const L = tx(this._lang);
    const f = this._form;
    const msg = { type: "poop_tracker/add_entry", language: this._lang };
    if (f.room) msg.room = f.room;
    if (f.type) msg.consistency = f.type;
    if (f.color) msg.color = f.color;
    this._saving = true;
    this._message = "";
    this._draw();
    try {
      const res = await this._hass.callWS(msg);
      this._context.stats = res.stats;
      this._message = `${f.type ? L.quips[f.type - 1] : L.quip} ${L.logged}`;
      this._form = { type: null, color: "", room: f.room };
      this._details = false;
    } catch (err) {
      this._message = `${t(this._lang, "errorPrefix")}: ${err?.message || err}`;
    } finally {
      this._saving = false;
      this._draw();
    }
  }

  _openPanel() {
    window.history.pushState(null, "", "/poop-tracker");
    window.dispatchEvent(new CustomEvent("location-changed"));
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
