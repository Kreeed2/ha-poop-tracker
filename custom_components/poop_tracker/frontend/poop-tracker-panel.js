import {
  BRISTOL_TYPES,
  COLOR_OPTIONS,
  escapeHtml as esc,
  formatRelativeDateHeading,
  formatTime,
  getBristolInfo,
  getColorInfo,
  getLang,
  localDatetimeInputToIso,
  t,
  toLocalDatetimeInputValue,
  triggerDownload,
} from "./poop-tracker-shared.js?v=1.1.0";
import { SHARED_CSS, bounce, isDark, kindIcon, miniPile, scenePile, sceneSvg, tx } from "./poop-tracker-ui.js?v=1.1.0";

const PAGE = 500;
const MODE_KEY = "poop-tracker-range";
const colorOf = (key) => COLOR_OPTIONS.find((c) => c.key === key) || null;

// Calendar days in the browser's time zone
const midnight = (v) => { const d = new Date(v); d.setHours(0, 0, 0, 0); return d; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dayNumber = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
const dayKey = (v) => dayNumber(new Date(v));

const CSS = `
:host {
  display: flex;
  flex-direction: column;
  height: 100vh;
  height: 100dvh;
  position: relative;
  background: var(--bg);
  color: var(--ink);
  font: 400 14px/1.45 var(--ha-font-family-body, var(--paper-font-body1_-_font-family, Roboto, system-ui, -apple-system, sans-serif));
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: calc(12px + var(--safe-area-inset-top, 0px)) 20px 12px;
}
.title-wrap { display: flex; align-items: center; gap: 8px; min-width: 0; }
#menu {
  width: 38px;
  height: 38px;
  margin-left: -4px;
  border-radius: 50%;
  background: var(--surface);
  border: 1px solid var(--line);
  color: var(--ink);
  display: grid;
  place-items: center;
  flex: none;
}
#menu svg, nav svg, .card-head svg {
  width: 20px;
  height: 20px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
h1 { font-size: clamp(20px, 3vw, 24px); line-height: 1.2; font-weight: 700; letter-spacing: -0.01em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
h2 { font-size: 16px; font-weight: 700; line-height: 1.3; color: var(--ink); }
nav {
  display: flex;
  justify-content: center;
  padding: 0 20px 16px;
}
nav div {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
nav button {
  min-height: 40px;
  padding: 0 18px;
  border-radius: 9999px;
  font-size: 14px;
  font-weight: 600;
  color: var(--soft);
  border: 1px solid transparent;
  display: inline-flex;
  gap: 6px;
  align-items: center;
  justify-content: center;
  transition: background-color 120ms ease-out, border-color 120ms ease-out, color 120ms ease-out;
}
nav button:hover { background: color-mix(in srgb, var(--surface) 70%, transparent); color: var(--ink); }
nav button[aria-selected=true] {
  background: var(--surface);
  color: var(--ink);
  border-color: var(--line);
  box-shadow: var(--card-shadow);
}
nav button[aria-selected=true] svg { color: var(--accent); }
main {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 0 20px calc(32px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)));
}
main > section {
  max-width: 980px;
  margin: 0 auto;
  display: grid;
  gap: 20px;
}
#logview {
  max-width: 680px;
}
.card {
  background: var(--surface);
  border: 1px solid var(--card-border);
  border-radius: var(--card-radius);
  box-shadow: var(--card-shadow);
  padding: 20px;
  display: grid;
  gap: 16px;
  align-content: start;
}
.hero-card {
  padding: 8px;
  gap: 8px;
}
.hero-card .scene {
  border-radius: calc(var(--card-radius) - 4px);
  height: clamp(190px, 28vh, 256px);
}
.hero-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 4px 10px 6px;
}
.hero-foot span:first-child { font-size: 12px; color: var(--soft); }
#preview-summary {
  font-size: 12px;
  font-weight: 600;
  color: var(--accent);
  text-align: right;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.form { display: grid; gap: 20px; }
details {
  border-top: 1px solid var(--line);
  padding-top: 16px;
}
summary {
  min-height: 36px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 600;
  font-size: 14px;
  color: var(--ink);
  cursor: pointer;
  list-style: none;
  gap: 8px;
}
summary::-webkit-details-marker { display: none; }
summary::after {
  content: "";
  width: 8px;
  height: 8px;
  border: solid var(--soft);
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
  margin-right: 4px;
  transition: transform 120ms ease-out;
}
details[open] summary::after { transform: rotate(225deg); }
.extra {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  padding-top: 14px;
}
label { display: grid; gap: 6px; font-size: 12px; font-weight: 600; color: var(--soft); align-content: start; }
input {
  background: var(--surface);
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 10px;
  min-height: 42px;
  padding: 0 12px;
  width: 100%;
  font-size: 14px;
  font-weight: 400;
  transition: border-color 120ms ease-out;
}
input:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-tint); }
.actions { display: flex; gap: 8px; align-items: center; }
.actions .main { flex: 1; }
.toast {
  position: absolute;
  left: 16px;
  right: 16px;
  top: calc(12px + var(--safe-area-inset-top, 0px));
  max-width: 480px;
  margin: auto;
  background: var(--ink);
  color: var(--surface);
  border-radius: 14px;
  padding: 10px 12px 10px 16px;
  min-height: 52px;
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 6px 20px rgba(0, 0, 0, .2);
  z-index: 6;
}
.toast button {
  background: var(--accent);
  color: var(--accent-text);
  border-radius: 9999px;
  min-height: 36px;
  padding: 0 14px;
  font-size: 13px;
  font-weight: 600;
  flex: none;
}
.review-controls {
  max-width: 680px;
  width: 100%;
  margin: 0 auto;
  display: grid;
  gap: 16px;
}
.seg {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  background: var(--well);
  border-radius: 9999px;
  padding: 4px;
}
.seg button {
  min-height: 38px;
  border-radius: 9999px;
  font-size: 14px;
  font-weight: 600;
  color: var(--soft);
  transition: background-color 120ms ease-out, color 120ms ease-out;
}
.seg button:hover { color: var(--ink); }
.seg [aria-pressed=true] {
  background: var(--surface);
  color: var(--ink);
  box-shadow: 0 1px 3px rgba(0, 0, 0, .08);
}
.step {
  display: grid;
  grid-template-columns: 38px 1fr 38px;
  align-items: center;
  text-align: center;
}
.step button {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--well);
  color: var(--ink);
  font-size: 20px;
  line-height: 1;
  display: grid;
  place-items: center;
  transition: background-color 120ms ease-out;
}
.step button:hover:not(:disabled) { background: var(--surface); box-shadow: 0 1px 3px rgba(0, 0, 0, .08); }
.step button:disabled { opacity: .35; cursor: default; }
.cols { display: grid; gap: 20px; align-items: start; }
.week { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; text-align: center; font-size: 12px; }
.week div { display: flex; flex-direction: column; justify-content: flex-end; align-items: center; min-height: 112px; gap: 4px; }
.week svg { width: 100%; max-width: 44px; height: 22px; }
.week b, .cal b { font-weight: 600; color: var(--soft); }
.week .now b {
  background: var(--accent-tint);
  color: var(--accent);
  padding: 2px 10px;
  border-radius: 9999px;
}
.cal .now b { color: var(--accent); font-weight: 700; }
.week u { width: 5px; height: 5px; border-radius: 50%; background: var(--line); margin-bottom: 6px; }
.cal { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; font-size: 12px; text-align: center; }
.cal div { background: var(--well); border-radius: 10px; min-height: 46px; padding: 4px 3px 5px; display: flex; flex-direction: column; justify-content: space-between; align-items: center; }
.cal div.off { background: none; }
.cal p { display: flex; flex-wrap: wrap; gap: 2px; justify-content: center; }
.dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: var(--c); box-shadow: inset 0 0 0 1px var(--line); }
.year { display: grid; grid-template-columns: repeat(12, 1fr); gap: 4px; height: 170px; font-size: 12px; text-align: center; font-variant-numeric: tabular-nums; }
.year div { display: flex; flex-direction: column; justify-content: flex-end; gap: 3px; }
.year i { background: var(--poop); border-radius: 6px 6px 2px 2px; }
.year i.zero { background: var(--line); }
.figs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--line);
}
.figs b { display: block; font-size: 22px; line-height: 1.2; font-weight: 700; font-variant-numeric: tabular-nums; color: var(--ink); }
.stat-group { display: grid; gap: 8px; }
.bar {
  display: grid;
  grid-template-columns: 82px 1fr 28px;
  gap: 10px;
  align-items: center;
  font-size: 13px;
}
.bar.wide { grid-template-columns: minmax(0, 44%) 1fr 28px; }
.bar span { overflow-wrap: anywhere; line-height: 1.25; color: var(--ink); }
.bar.empty span { color: var(--soft); }
.bar i { display: block; height: 10px; border-radius: 9999px; background: var(--poop); }
.bar.empty i { background: transparent; }
.bar b { text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--ink); }
.mix { display: flex; gap: 3px; height: 16px; border-radius: 6px; overflow: hidden; }
.mix i { background: var(--c); border-radius: 4px; box-shadow: inset 0 0 0 1px var(--line); }
.key { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 12px; font-variant-numeric: tabular-nums; }
.key span { display: inline-flex; align-items: center; gap: 6px; color: var(--ink); }
.card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.card-head svg { color: var(--accent); flex: none; margin-top: 2px; }
.log { display: grid; }
.log h3 { margin: 10px 0 4px; font-size: 12px; font-weight: 600; color: var(--soft); }
.log h3:first-child { margin-top: 0; }
.log button {
  display: grid;
  grid-template-columns: 44px 1fr auto;
  gap: 12px;
  align-items: center;
  text-align: left;
  min-height: 54px;
  padding: 8px 4px;
  border-top: 1px solid var(--line);
  width: 100%;
  border-radius: 8px;
  transition: background-color 120ms ease-out;
}
.log button:hover { background: var(--well); }
.log svg { width: 44px; height: 24px; }
.log b { font-size: 14px; font-weight: 600; display: block; color: var(--ink); }
.log small { display: block; overflow-wrap: anywhere; line-height: 1.35; font-size: 12px; }
.log .time { font-variant-numeric: tabular-nums; font-weight: 500; color: var(--soft); }
.review-foot {
  display: grid;
  justify-items: center;
  gap: 8px;
  padding-top: 4px;
}
.exports { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
@media (max-width: 380px) {
  .kinds { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (min-width: 900px) {
  header { padding: 16px 28px 12px; }
  main { padding: 0 28px 40px; }
  .cols { grid-template-columns: 1fr 1fr; }
  .cols:has(#logbook[hidden]) { grid-template-columns: 1fr; }
}`;

class PoopTrackerPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._narrow = false;
    this._entries = [];
    this._context = null;
    this._ready = false;
    this._loading = false;
    this._saving = false;
    this._tab = 0;
    this._offset = 0;
    this._shown = 30;
    this._editing = null;
    this._confirmDelete = false;
    this._form = this._blank();
    this._mode = "week";
    try {
      const m = localStorage.getItem(MODE_KEY);
      if (["week", "month", "year"].includes(m)) this._mode = m;
    } catch { /* storage may be blocked */ }
    this._onVisible = () => { if (!document.hidden) this._load(); };
  }

  set hass(hass) {
    const first = !this._hass && Boolean(hass);
    const langChanged = this._hass && getLang(this._hass) !== getLang(hass);
    this._hass = hass;
    this.toggleAttribute("dark", isDark(hass));
    if (first || langChanged) {
      this._build();
      if (first) this._load();
    }
  }

  set narrow(narrow) {
    this._narrow = Boolean(narrow);
    const menu = this._$("menu");
    if (menu) menu.hidden = !this._narrow;
  }

  connectedCallback() {
    document.addEventListener("visibilitychange", this._onVisible);
    if (this._hass) this._load();
  }

  disconnectedCallback() {
    document.removeEventListener("visibilitychange", this._onVisible);
    clearTimeout(this._toastTimer);
  }

  _blank() { return { type: null, color: "", room: "" }; }
  _$(id) { return this.shadowRoot.getElementById(id); }
  get _lang() { return getLang(this._hass); }
  get _locale() { return this._lang === "de" ? "de-DE" : "en-US"; }
  _fmt(v, options) { return new Intl.DateTimeFormat(this._locale, options).format(v); }

  // ---------- Data ----------
  async _load() {
    if (!this._hass || this._loading) return;
    this._loading = true;
    try {
      const context = await this._hass.callWS({ type: "poop_tracker/get_context", language: this._lang });
      const entries = [];
      for (let offset = 0; ; offset += PAGE) {
        const page = await this._hass.callWS({ type: "poop_tracker/list_entries", limit: PAGE, offset });
        entries.push(...page.entries);
        if (!page.entries.length || entries.length >= page.total) break;
      }
      this._context = context;
      this._entries = entries;
      this._ready = true;
      this._rooms();
    } catch (err) {
      this._error(err, () => this._load());
    } finally {
      this._loading = false;
      this._refresh();
    }
  }

  _put(entry) {
    this._entries = [entry, ...this._entries.filter((e) => e.id !== entry.id)]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }

  async _remove(id) {
    await this._hass.callWS({ type: "poop_tracker/delete_entry", entry_id: id });
    this._entries = this._entries.filter((e) => e.id !== id);
  }

  _error(err, retry) {
    this._toast(`${t(this._lang, "errorPrefix")}: ${err?.message || err}`, retry, tx(this._lang).retry);
  }

  _toast(text, action, label) {
    clearTimeout(this._toastTimer);
    const el = this._$("toast");
    if (!el) return;
    el.hidden = false;
    el.firstElementChild.textContent = text;
    const button = el.lastElementChild;
    button.hidden = !action;
    button.textContent = label || "";
    button.onclick = async () => {
      el.hidden = true;
      try { await action(); this._refresh(); } catch (err) { this._error(err); }
    };
    this._toastTimer = setTimeout(() => { el.hidden = true; }, 7000);
  }

  // ---------- Frame: built once, so typing is never interrupted ----------
  _build() {
    const L = tx(this._lang);
    const lang = this._lang;
    this.shadowRoot.innerHTML = `
      <style>${SHARED_CSS}${CSS}</style>
      <header>
        <div class="title-wrap">
          <button id="menu" aria-label="Menu" ${this._narrow ? "" : "hidden"}><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
          <h1 id="title"></h1>
        </div>
        <span class="status-pill" id="status" aria-live="polite"></span>
      </header>
      <nav><div role="tablist">
        <button role="tab" id="tab0" aria-controls="logview"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>${esc(L.tabLog)}</button>
        <button role="tab" id="tab1" aria-controls="review"><svg viewBox="0 0 24 24"><path d="M5 20v-7M12 20V5M19 20v-10"/></svg>${esc(L.tabReview)}</button>
      </div></nav>
      <main>
        <section id="logview" role="tabpanel" aria-labelledby="tab0">
          <article class="card hero-card">
            <div class="scene">${sceneSvg(esc(L.scene))}</div>
            <div class="hero-foot">
              <span>${esc(L.selection)}</span>
              <span id="preview-summary"></span>
            </div>
          </article>
          <article class="card">
            <form class="form" id="form">
              <fieldset><legend>${esc(L.howFirm)}<span id="kindhint"></span></legend><div class="kinds">${BRISTOL_TYPES.map((b) =>
                `<button type="button" data-type="${b.value}" aria-label="${esc(`${L.kinds[b.value - 1]}, ${b[lang].short}, ${b[lang].desc}`)}">${kindIcon(b.value)}${esc(L.kinds[b.value - 1])}</button>`).join("")}</div></fieldset>
              <fieldset><legend>${esc(L.whatColor)}<span id="colorhint"></span></legend><div class="swatches">${COLOR_OPTIONS.map((c) =>
                `<button type="button" data-color="${c.key}" aria-label="${esc(c[lang])}"><i style="--c:${c.hex}"></i></button>`).join("")}</div></fieldset>
              <p class="warn" id="warn" hidden></p>
              <fieldset id="roomset"><legend>${esc(L.where)}<span id="roomhint"></span></legend><div class="chips" id="rooms"></div></fieldset>
              <details id="more"><summary>${esc(L.more)}</summary><div class="extra">
                <label for="time"><span id="timelabel"></span><input type="datetime-local" id="time"></label>
                <label for="place">${esc(L.customPlace)}<input id="place" maxlength="120" autocomplete="off" placeholder="${esc(t(lang, "customLocationPlaceholder"))}"></label>
                <label for="note">${esc(t(lang, "noteLabel"))}<input id="note" maxlength="500" autocomplete="off" placeholder="${esc(t(lang, "notePlaceholder"))}"></label>
              </div></details>
              <div class="actions"><button type="button" class="quiet" id="cancel" hidden>${esc(t(lang, "cancel"))}</button><button type="button" class="quiet" id="delete" hidden></button><button class="main" id="save"></button></div>
            </form>
          </article>
        </section>
        <section id="review" role="tabpanel" aria-labelledby="tab1" hidden>
          <div class="review-controls">
            <div class="seg" id="seg" role="group"></div>
            <div class="step"><button id="prev" aria-label="${esc(L.earlier)}">‹</button><h2 id="span"></h2><button id="next" aria-label="${esc(L.later)}">›</button></div>
          </div>
          <article class="card" id="chart"></article>
          <div class="cols">
            <article class="card" id="stats"></article>
            <article class="card" id="logbook"></article>
          </div>
          <footer class="review-foot">
            <div class="exports" id="exports"><button class="quiet" data-export="csv">${esc(t(lang, "exportCsv"))}</button><button class="quiet" data-export="json">${esc(t(lang, "exportJson"))}</button></div>
            <small>${esc(t(lang, "privacyBadge"))}</small>
          </footer>
        </section>
      </main>
      <div class="toast" id="toast" role="status" hidden><span></span><button></button></div>`;
    this._bind();
    this._rooms();
    this._refresh();
  }

  _bind() {
    const on = (id, type, fn) => this._$(id).addEventListener(type, fn);
    on("menu", "click", () => this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true })));
    on("tab0", "click", () => { if (this._editing) this._reset(); this._show(0); });
    on("tab1", "click", () => { if (this._editing) this._reset(); this._show(1); });
    on("form", "click", (ev) => {
      const b = ev.target.closest("button");
      if (!b) return;
      const f = this._form;
      if (b.dataset.type) f.type = f.type === Number(b.dataset.type) ? null : Number(b.dataset.type);
      else if (b.dataset.color) f.color = f.color === b.dataset.color ? "" : b.dataset.color;
      else if (b.dataset.room) f.room = f.room === b.dataset.room ? "" : b.dataset.room;
      else return;
      this._drawForm();
      bounce(this._$("pile"));
    });
    on("form", "submit", (ev) => { ev.preventDefault(); this._save(); });
    on("cancel", "click", () => { this._reset(); this._show(1); });
    on("delete", "click", async () => {
      if (!this._confirmDelete) { this._confirmDelete = true; this._drawForm(); return; }
      try {
        await this._remove(this._editing.id);
        this._reset();
        this._show(1);
        this._toast(tx(this._lang).removed);
      } catch (err) { this._error(err); }
    });
    on("seg", "click", (ev) => {
      const b = ev.target.closest("[data-mode]");
      if (!b) return;
      this._mode = b.dataset.mode;
      this._offset = 0;
      this._shown = 30;
      try { localStorage.setItem(MODE_KEY, this._mode); } catch { /* optional */ }
      this._drawReview();
    });
    const step = (n) => () => { this._offset += n; this._shown = 30; this._drawReview(); };
    on("prev", "click", step(-1));
    on("next", "click", step(1));
    on("logbook", "click", (ev) => {
      if (ev.target.closest("#showmore")) { this._shown += 60; this._drawReview(); return; }
      const b = ev.target.closest("[data-id]");
      const entry = b && this._entries.find((e) => e.id === b.dataset.id);
      if (entry) this._edit(entry);
    });
    on("exports", "click", async (ev) => {
      const format = ev.target.closest("[data-export]")?.dataset.export;
      if (!format) return;
      try {
        const res = await this._hass.callWS({ type: "poop_tracker/export_entries", format });
        // The BOM makes Excel read umlauts correctly
        triggerDownload(res.filename, (format === "csv" ? "\ufeff" : "") + res.content, format === "json" ? "application/json;charset=utf-8" : "text/csv;charset=utf-8");
      } catch (err) { this._error(err); }
    });
  }

  _show(tab) {
    this._tab = tab;
    this._$("logview").hidden = tab !== 0;
    this._$("review").hidden = tab !== 1;
    this.shadowRoot.querySelector("main").scrollTop = 0;
    this._refresh();
  }

  _refresh() {
    if (!this._$("form")) return;
    this._$("tab0").setAttribute("aria-selected", this._tab === 0);
    this._$("tab1").setAttribute("aria-selected", this._tab === 1);
    this._drawForm();
    if (this._tab === 1) this._drawReview();
  }

  // ---------- Log ----------
  _rooms() {
    const el = this._$("rooms");
    if (!el) return;
    el.innerHTML = (this._context?.location_presets || []).map((r) => `<button type="button" data-room="${esc(r)}">${esc(r)}</button>`).join("");
  }

  _drawForm() {
    const L = tx(this._lang);
    const f = this._form;
    const kind = getBristolInfo(f.type, this._lang);
    const color = getColorInfo(f.color, this._lang);
    const press = (sel, key, value) => this.shadowRoot.querySelectorAll(sel).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset[key]) === String(value)));
    press("[data-type]", "type", f.type);
    press("[data-color]", "color", f.color);
    press("[data-room]", "room", f.room);
    this._$("kindhint").textContent = kind ? `${kind.short}: ${kind.desc}` : L.optional;
    this._$("colorhint").textContent = color ? color.label : L.optional;
    this._$("roomhint").textContent = this._context?.live_location?.zone || "";
    this._$("roomset").hidden = Boolean(this._editing) || !this._context?.location_presets?.length;
    this._$("pile").innerHTML = scenePile(f.type, color);
    const summaryParts = [
      f.type ? L.kinds[f.type - 1] : null,
      color?.label || null,
      !this._editing ? (f.room || this._context?.live_location?.zone || null) : null,
    ].filter(Boolean);
    this._$("preview-summary").textContent = summaryParts.length ? summaryParts.join(" · ") : L.quickLogShort;
    this._$("timelabel").textContent = this._editing ? L.when : L.timeHint;
    const alert = L.alerts[f.color];
    this._$("warn").hidden = !alert;
    this._$("warn").textContent = alert || "";
    this._$("title").textContent = this._editing ? L.editTitle : t(this._lang, "title");
    this._$("cancel").hidden = this._$("delete").hidden = !this._editing;
    this._$("cancel").hidden ||= this._confirmDelete;
    this._$("delete").textContent = this._confirmDelete ? L.sure : t(this._lang, "delete");
    this._$("save").disabled = !this._ready || this._saving;
    this._$("save").textContent = !this._ready ? "…" : this._saving ? t(this._lang, "saving") : this._editing ? t(this._lang, "saveChanges") : L.log;

    const today = dayKey(Date.now());
    const n = this._entries.filter((e) => dayKey(e.timestamp) === today).length;
    const gap = this._entries.length ? today - dayKey(this._entries[0].timestamp) : 0;
    this._$("status").textContent = !this._ready ? "" : n ? L.todayCount(n) : gap > 1 ? L.silence(gap) : L.throneFree;
  }

  _reset() {
    this._editing = null;
    this._confirmDelete = false;
    this._form = { ...this._blank(), room: this._form.room };
    for (const id of ["time", "place", "note"]) this._$(id).value = "";
    this._$("more").open = false;
  }

  _edit(entry) {
    this._editing = entry;
    this._confirmDelete = false;
    this._form = { type: entry.consistency ?? null, color: entry.color || "", room: this._form.room };
    this._$("time").value = toLocalDatetimeInputValue(entry.timestamp);
    this._$("place").value = entry.location?.label || "";
    this._$("note").value = entry.note || "";
    this._$("more").open = true;
    this._show(0);
  }

  async _save() {
    if (this._saving || !this._ready) return;
    const L = tx(this._lang);
    const f = this._form;
    const old = this._editing;
    const time = this._$("time").value;
    const place = this._$("place").value.trim();
    const iso = time ? localDatetimeInputToIso(time) : null;
    if ((time || old) && !iso) { this._toast(L.badTime); return; }
    if (iso && new Date(iso) > Date.now() + 6e4) { this._toast(L.future); return; }

    const msg = { consistency: f.type, color: f.color || null, note: this._$("note").value.trim(), language: this._lang };
    if (old) {
      // Only send what changed: a new place would also replace the stored zone and coordinates.
      if (time !== toLocalDatetimeInputValue(old.timestamp)) msg.timestamp = iso;
      if (place && place !== (old.location?.label || "")) msg.custom_location = place;
    } else {
      if (iso) msg.timestamp = iso;
      if (f.room) msg.room = f.room;
      if (place) msg.custom_location = place;
    }

    this._saving = true;
    this._drawForm();
    try {
      const res = await this._hass.callWS(old
        ? { type: "poop_tracker/update_entry", entry_id: old.id, ...msg }
        : { type: "poop_tracker/add_entry", ...msg });
      this._put(res.entry);
      this._reset();
      if (old) { this._show(1); this._toast(L.changed); }
      else this._toast(`${f.type ? L.quips[f.type - 1] : L.quip} ${L.logged}`, () => this._remove(res.entry.id), L.undo);
    } catch (err) {
      this._error(err);
    } finally {
      this._saving = false;
      this._refresh();
    }
  }

  // ---------- Review ----------
  _range() {
    const now = midnight(Date.now());
    const o = this._offset;
    if (this._mode === "week") { const s = addDays(now, -((now.getDay() + 6) % 7) + o * 7); return [s, addDays(s, 7)]; }
    if (this._mode === "month") return [new Date(now.getFullYear(), now.getMonth() + o, 1), new Date(now.getFullYear(), now.getMonth() + o + 1, 1)];
    return [new Date(now.getFullYear() + o, 0, 1), new Date(now.getFullYear() + o + 1, 0, 1)];
  }

  _drawReview() {
    const L = tx(this._lang);
    const o = this._offset;
    const [start, end] = this._range();
    const all = this._entries;
    const list = all.filter((e) => { const d = new Date(e.timestamp); return d >= start && d < end; });
    const today = dayKey(Date.now());
    const byDay = new Map();
    for (const e of list) { const k = dayKey(e.timestamp); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(e); }
    const oldest = all.length ? new Date(all[all.length - 1].timestamp) : null;
    const num = (v, digits = 1) => v.toLocaleString(this._locale, { maximumFractionDigits: digits });

    this._$("seg").innerHTML = ["week", "month", "year"].map((m) => `<button data-mode="${m}" aria-pressed="${m === this._mode}">${esc(L[m])}</button>`).join("");
    this._$("span").textContent = this._mode === "year" ? start.getFullYear()
      : this._mode === "month" ? this._fmt(start, { month: "long", year: "numeric" })
      : o === 0 ? L.thisWeek : o === -1 ? L.lastWeek
      : `${this._fmt(start, { day: "numeric", month: "short" })} ${L.to} ${this._fmt(addDays(end, -1), { day: "numeric", month: "short", year: "numeric" })}`;
    this._$("next").disabled = o >= 0;
    this._$("prev").disabled = !oldest || oldest >= start;
    this._$("exports").hidden = !all.length;

    const dot = (key) => `<i class="dot" style="--c:${colorOf(key)?.hex || "#8e9ba3"}"></i>`;
    const mini = (e) => miniPile(e.consistency, colorOf(e.color));
    let chart = "";
    if (this._mode === "week") {
      for (let d = start; d < end; d = addDays(d, 1)) {
        const x = byDay.get(dayNumber(d)) || [];
        chart += `<div class="${dayNumber(d) === today ? "now" : ""}" role="img" aria-label="${esc(this._fmt(d, { weekday: "long" }))}: ${x.length}">${x.length > 4 ? `<small>+${x.length - 4}</small>` : ""}${x.slice(-4).map(mini).join("") || "<u></u>"}<b>${esc(this._fmt(d, { weekday: "short" }))}</b></div>`;
      }
      chart = `<div class="week">${chart}</div>`;
    } else if (this._mode === "month") {
      for (let i = 0; i < 7; i++) chart += `<b>${esc(this._fmt(new Date(2024, 0, 1 + i), { weekday: "short" }))}</b>`;
      chart += '<div class="off"></div>'.repeat((start.getDay() + 6) % 7);
      for (let d = start; d < end; d = addDays(d, 1)) {
        const x = byDay.get(dayNumber(d)) || [];
        chart += `<div class="${dayNumber(d) === today ? "now" : ""}" role="img" aria-label="${esc(this._fmt(d, { day: "numeric", month: "long" }))}: ${x.length}"><b>${d.getDate()}</b><p>${x.length > 4 ? `<small>${x.length}×</small>` : x.slice().reverse().map((e) => dot(e.color)).join("")}</p></div>`;
      }
      chart = `<div class="cal">${chart}</div>`;
    } else {
      const months = Array(12).fill(0);
      for (const e of list) months[new Date(e.timestamp).getMonth()]++;
      const max = Math.max(1, ...months);
      chart = `<div class="year">${months.map((v, i) => `<div role="img" aria-label="${esc(this._fmt(new Date(2024, i, 1), { month: "long" }))}: ${v}"><small>${v || ""}</small><i class="${v ? "" : "zero"}" style="height:${v ? Math.max(3, (v / max) * 72) : 2}%"></i>${esc(this._fmt(new Date(2024, i, 1), { month: "narrow" }))}</div>`).join("")}</div>`;
    }
    this._$("chart").innerHTML = chart;

    this._$("logbook").hidden = !list.length;
    if (!list.length) {
      this._$("stats").innerHTML = `<h2>${esc(all.length ? L.quiet : L.nothingYet)}</h2><p class="soft">${esc(all.length ? L.quietSub : L.nothingYetSub)}</p>`;
      return;
    }

    // Average over the days that were actually tracked, up to today
    const first = Math.max(dayNumber(start), dayNumber(oldest));
    const last = Math.min(dayNumber(addDays(end, -1)), today);
    const days = Math.max(1, last - first + 1);
    let pause = 0;
    for (let i = 1; i < list.length; i++) pause = Math.max(pause, new Date(list[i - 1].timestamp) - new Date(list[i].timestamp));
    const hours = pause / 36e5;
    const count = (fn) => list.reduce((m, e) => { const k = fn(e); return m.set(k, (m.get(k) || 0) + 1); }, new Map());
    const kinds = count((e) => e.consistency ?? 0);
    const colors = count((e) => e.color || "");
    const places = [...count((e) => e.location?.label || "–")].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const bar = (name, v, max, cls = "") => `<div class="bar ${cls}${v ? "" : " empty"}"><span>${esc(name)}</span><i style="width:${v ? (v / max) * 100 : 0}%"></i><b>${v || ""}</b></div>`;
    const kindMax = Math.max(...kinds.values());
    const colorList = [...COLOR_OPTIONS.map((c) => [c.key, c[this._lang], c.hex]), ["", L.notGiven, "#8e9ba3"]].filter(([k]) => colors.get(k));
    this._$("stats").innerHTML = `
      <div class="figs"><div><b>${list.length}</b><small>${esc(L.piles)}</small></div><div><b>${num(list.length / days)}</b><small>${esc(L.perDay)}</small></div><div><b>${list.length < 2 ? "–" : hours < 48 ? `${num(hours, 0)} ${L.h}` : `${num(hours / 24)} ${L.d}`}</b><small>${esc(L.longestBreak)}</small></div></div>
      <div class="stat-group"><h2>${esc(L.consistency)}</h2>${L.kinds.map((k, i) => bar(k, kinds.get(i + 1) || 0, kindMax)).join("")}${kinds.get(0) ? bar(L.notGiven, kinds.get(0), kindMax) : ""}</div>
      <div class="stat-group"><h2>${esc(L.colors)}</h2><div class="mix">${colorList.map(([k, , hex]) => `<i style="--c:${hex};flex:${colors.get(k)}"></i>`).join("")}</div><div class="key">${colorList.map(([k, name]) => `<span>${dot(k)}${esc(name)} ${colors.get(k)}</span>`).join("")}</div></div>
      <div class="stat-group"><h2>${esc(L.places)}</h2>${places.map(([p, v]) => bar(p, v, places[0][1], "wide")).join("")}</div>`;

    let heading = "";
    let rows = "";
    for (const e of list.slice(0, this._shown)) {
      const h = formatRelativeDateHeading(e.timestamp, this._lang);
      if (h !== heading) { heading = h; rows += `<h3>${esc(h)}</h3>`; }
      const meta = [getColorInfo(e.color, this._lang)?.label, e.location?.label, e.note].filter(Boolean).join(" · ");
      rows += `<button data-id="${esc(e.id)}">${mini(e)}<span><b>${esc(e.consistency ? L.kinds[e.consistency - 1] : L.quickLogged)}</b><small>${esc(meta)}</small></span><small class="time">${esc(formatTime(e.timestamp, this._lang))}</small></button>`;
    }
    this._$("logbook").innerHTML = `
      <div class="card-head">
        <h2>${esc(L.logbook)}</h2>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>
      </div>
      <div class="log">${rows}</div>
      ${list.length > this._shown ? `<button class="quiet" id="showmore">${esc(L.showMore)}</button>` : ""}
      <small>${esc(L.tapHint)}</small>`;
  }
}

if (!customElements.get("poop-tracker-panel")) {
  customElements.define("poop-tracker-panel", PoopTrackerPanel);
}
