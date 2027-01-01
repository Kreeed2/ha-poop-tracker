/**
 * Drawings, playful wording and shared styles for the Poop Tracker panel and card.
 * Everything is inline: no fonts, images or scripts are loaded from outside Home Assistant.
 */

export const TEXT = {
  de: {
    tabLog: "Eintragen",
    tabReview: "Rückblick",
    log: "Haufen melden",
    logShort: "Melden",
    howFirm: "Wie fest?",
    whatColor: "Welche Farbe?",
    where: "Wo?",
    optional: "freiwillig",
    selection: "Auswahl",
    quickLogShort: "Schnelleintrag",
    more: "Zeit, Ort und Notiz",
    when: "Zeitpunkt",
    timeHint: "Zeitpunkt (leer = jetzt)",
    customPlace: "Eigener Ort",
    throneFree: "Der Thron ist frei",
    silence: (n) => `${n} Tage Funkstille`,
    todayCount: (n) => `Heute: ${n} Haufen`,
    kinds: ["Murmeln", "Knubbel", "Rissig", "Ideal", "Nuggets", "Matsch", "Suppe"],
    quips: ["Hasenalarm!", "Harte Arbeit.", "Fast perfekt.", "Ein Meisterwerk!", "Weiche Landung.", "Vorsicht, Rutschgefahr.", "Oh je. Tsunami."],
    quip: "Und weg damit.",
    logged: "Eingetragen.",
    undo: "Rückgängig",
    removed: "Runtergespült.",
    changed: "Geändert.",
    future: "Das liegt in der Zukunft. Hellsehen geht hier leider nicht.",
    badTime: "Bitte gib eine gültige Zeit an.",
    editTitle: "Haufen ändern",
    sure: "Wirklich löschen?",
    alerts: {
      red: "Rote Bete oder rote Lebensmittel gegessen? Wenn nicht, kann es Blut sein: bitte ärztlich abklären lassen.",
      black: "Eisentabletten, Lakritz oder Blaubeeren? Wenn nicht, kann schwarzer Stuhl auf eine Blutung hinweisen: bitte zeitnah zum Arzt.",
      pale: "Sehr blass oder lehmfarben? Hält das an, lass es ärztlich abklären.",
    },
    week: "Woche", month: "Monat", year: "Jahr",
    thisWeek: "Diese Woche", lastWeek: "Letzte Woche", to: "bis",
    earlier: "Früher", later: "Später",
    piles: "Haufen", perDay: "pro Tag", longestBreak: "längste Pause", h: "h", d: "T",
    consistency: "Konsistenz", colors: "Farben", places: "Tatorte", logbook: "Logbuch",
    notGiven: "ohne Angabe",
    nothingYet: "Noch kein Haufen im Buch",
    nothingYetSub: "Nach der ersten Meldung siehst du hier Rhythmus, Konsistenz, Farben und Tatorte.",
    quiet: "Hier war nichts los",
    quietSub: "In diesem Zeitraum gibt es keinen Eintrag.",
    tapHint: "Tippe auf einen Eintrag, um ihn zu ändern oder zu löschen.",
    showMore: "Mehr anzeigen",
    quickLogged: "Nur die Uhrzeit",
    scene: "Dein Haufen auf dem Thron",
    details: "Details",
    retry: "Neu laden",
  },
  en: {
    tabLog: "Log",
    tabReview: "Review",
    log: "Report a pile",
    logShort: "Report",
    howFirm: "How firm?",
    whatColor: "What color?",
    where: "Where?",
    optional: "optional",
    selection: "Selection",
    quickLogShort: "Quick log",
    more: "Time, place and note",
    when: "Time",
    timeHint: "Time (empty = now)",
    customPlace: "Custom place",
    throneFree: "The throne is free",
    silence: (n) => `${n} days of silence`,
    todayCount: (n) => `Today: ${n} ${n === 1 ? "pile" : "piles"}`,
    kinds: ["Marbles", "Lumpy", "Cracked", "Ideal", "Nuggets", "Mush", "Soup"],
    quips: ["Rabbit alert!", "Hard work.", "Almost perfect.", "A masterpiece!", "Soft landing.", "Careful, slippery.", "Oh dear. Tsunami."],
    quip: "And gone.",
    logged: "Logged.",
    undo: "Undo",
    removed: "Flushed.",
    changed: "Changed.",
    future: "That is in the future. No clairvoyance here, sorry.",
    badTime: "Please enter a valid time.",
    editTitle: "Edit pile",
    sure: "Really delete?",
    alerts: {
      red: "Eaten beetroot or red food? If not, it can be blood: please have it checked by a doctor.",
      black: "Iron tablets, licorice or blueberries? If not, black stool can point to bleeding: please see a doctor soon.",
      pale: "Very pale or clay-colored? If it lasts, have it checked by a doctor.",
    },
    week: "Week", month: "Month", year: "Year",
    thisWeek: "This week", lastWeek: "Last week", to: "to",
    earlier: "Earlier", later: "Later",
    piles: "piles", perDay: "per day", longestBreak: "longest break", h: "h", d: "d",
    consistency: "Consistency", colors: "Colors", places: "Crime scenes", logbook: "Logbook",
    notGiven: "not given",
    nothingYet: "No piles in the book yet",
    nothingYetSub: "After your first report you will see rhythm, consistency, colors and places here.",
    quiet: "Nothing happened here",
    quietSub: "There is no entry in this period.",
    tapHint: "Tap an entry to edit or delete it.",
    showMore: "Show more",
    quickLogged: "Time only",
    scene: "Your pile on the throne",
    details: "Details",
    retry: "Reload",
  },
};

export const tx = (lang) => TEXT[lang] || TEXT.en;

const NEUTRAL = "#8e9ba3";
const LIGHT_COLORS = new Set(["yellow", "pale"]);

/**
 * Draw a pile centered on x=0 and standing on y=0.
 * @param {number|null} type Bristol type 1-7 or null when not given
 * @param {{key:string,hex:string}|null} color entry of COLOR_OPTIONS or null when not given
 */
export function pile(type, color, { face = false, size = 1 } = {}) {
  const k = type ? Number(type) - 1 : 3;
  const col = color?.hex || NEUTRAL;
  const w = [92, 122, 152][size];
  const n = size + 1;
  const out = [];
  const hi = 'fill="#fff" opacity=".2"';
  const sh = 'fill="#000" opacity=".14"';
  const P = (d) => `<path d="${d}" fill="${col}"/>`;
  const E = (x, y, a, b, f = `fill="${col}"`) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" ${f}/>`;
  let fy = -17;
  let top;

  if (k === 0) {
    for (let r = 0; r < n + 1; r++) {
      const m = n + 2 - r;
      for (let i = 0; i < m; i++) {
        const x = (i - (m - 1) / 2) * 29;
        const y = -15 - r * 24;
        out.push(E(x, y, 15.5, 15), E(x + 3, y + 7, 9, 5, sh), E(x - 5, y - 6, 4, 3, hi));
      }
    }
    top = -30 - n * 24;
    fy = -16;
  } else if (k === 6) {
    out.push(E(0, -11, w * 0.72, 13), E(0, -7, w * 0.6, 7, sh), E(-w * 0.3, -16, w * 0.16, 3, hi));
    for (let i = 0; i <= n; i++) {
      const r = 5 + (i % 2) * 2;
      out.push(E((i - n / 2) * 34, -30 - (i % 2) * 13, r, r));
    }
    top = -52;
    fy = -12;
  } else if (k === 5) {
    const h = 36 + size * 20;
    const b = w * 0.6;
    out.push(
      P(`M${-b} 0C${-b - 8} -22 ${-b * 0.75} -26 ${-b * 0.68} -24C${-b * 0.6} ${-h} ${-b * 0.2} ${-h - 6} 0 ${-h}C${b * 0.3} ${-h - 12} ${b * 0.62} ${-h * 0.8} ${b * 0.66} -26C${b} -30 ${b + 8} -14 ${b} 0Z`),
      E(-b * 0.3, -h * 0.78, b * 0.16, 4, hi),
      E(b * 0.35, -6, b * 0.5, 5, sh)
    );
    top = -h - 6;
    fy = -20;
  } else {
    for (let i = 0; i < n; i++) {
      const t = w * (1 - i * 0.25);
      const y = -i * 29;
      if (k === 1) {
        const m = Math.round(t / 24);
        for (let j = 0; j < m; j++) {
          out.push(E(((j - (m - 1) / 2) * (t - 26)) / (m - 1 || 1), y - 16 + (j % 2 ? 2 : -1), 17, 16));
        }
      } else if (k === 4) {
        const g = t / 2;
        out.push(E(-g * 0.42, y - 15, g * 0.56, 16), E(g * 0.48, y - 14, g * 0.5, 14));
      } else {
        out.push(`<rect x="${-t / 2}" y="${y - 32}" width="${t}" height="32" rx="16" fill="${col}"/>`);
      }
      out.push(E(6, y - 5, t * 0.38, 4, sh), E(-t * 0.26, y - 25, t * 0.12, 3, hi));
      if (k === 2) {
        out.push(`<path d="M${-t * 0.3} ${y - 31}l5 9l-5 7M${t * 0.3} ${y - 30}l-5 8l6 8" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="2.5" stroke-linecap="round"/>`);
      }
    }
    const y = -n * 29;
    out.push(P(`M-19 ${y}C-16 ${y - 15} 11 ${y - 9} 4 ${y - 27}C20 ${y - 20} 21 ${y - 8} 19 ${y}Z`));
    top = y - 27;
  }

  if (face) {
    const ink = LIGHT_COLORS.has(color?.key) ? "#241a12" : "#fff";
    const pupil = ink === "#fff" ? "#1b1310" : "#fff";
    const line = (d) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`;
    if (!type && !color) {
      // Nothing chosen yet: it sleeps.
      out.push(line(`M-21 ${fy - 3}q6 5 12 0M9 ${fy - 3}q6 5 12 0M-4 ${fy + 7}h8`));
    } else {
      const mood = !type ? 7 : k === 3 ? 12 : k === 2 ? 7 : k === 1 || k === 4 ? 0 : -8;
      const my = fy + (mood < 0 ? 10 : 4);
      for (const x of [-15, 15]) {
        out.push(E(x, fy - 3, 7, 7.5, `fill="${ink}"`), E(x + 1, fy - 2, 3.2, 3.8, `fill="${pupil}"`));
      }
      out.push(line(`M-7 ${my}Q0 ${my + mood} 7 ${my}`));
      if (type && k === 3) {
        out.push(`<path d="M-17 ${top + 9}l-4 -21l11 9l10 -14l10 14l11 -9l-4 21Z" fill="#ffc933" stroke="#b97f00" stroke-width="2" stroke-linejoin="round"/>`);
      }
      if (type && k < 2) {
        out.push(`<path d="M31 ${fy - 14}c5 7 7 10 3 13c-5 3 -9 -3 -3 -13Z" fill="#6cc7f2"/>`);
      }
    }
  }
  return out.join("");
}

export const miniPile = (type, color) =>
  `<svg viewBox="-92 -90 184 92" aria-hidden="true">${pile(type, color)}</svg>`;

export const kindIcon = (type) =>
  `<svg viewBox="-72 -74 144 78" aria-hidden="true">${pile(type, { hex: "#7D5236" }, { size: 0 })}</svg>`;

/** `close` shows only the pile and the rim, for the low strip on the card. */
export const sceneSvg = (label, close = false) => `
<svg viewBox="${close ? "0 0 360 156" : "0 0 360 250"}" preserveAspectRatio="${close ? "xMidYMax meet" : "xMidYMax slice"}" role="img" aria-label="${label}">
  <rect x="-600" y="214" width="1560" height="60" fill="var(--scene-floor)"/><rect x="-600" y="214" width="1560" height="4" fill="var(--scene-floor-line)"/>
  <ellipse cx="186" cy="236" rx="92" ry="9" fill="#000" opacity=".14"/>
  <path d="M132 150h96l-14 50q4 20 14 34h-96q12 -14 14 -34Z" fill="var(--toilet-body)"/><path d="M196 150h32l-14 50q4 20 14 34h-26q-10 -40 -6 -84Z" fill="var(--toilet-shade)"/>
  <path d="M92 134h176q0 44 -52 50h-72q-52 -6 -52 -50Z" fill="var(--toilet-body)"/><path d="M216 134h52q0 44 -52 50h-28q24 -14 28 -50Z" fill="var(--toilet-shade)"/>
  <rect x="84" y="122" width="192" height="17" rx="8.5" fill="var(--toilet-body)"/><rect x="84" y="132" width="192" height="7" rx="3.5" fill="var(--toilet-rim)"/>
  <g transform="translate(300 78)"><rect x="-4" y="-22" width="44" height="6" rx="3" fill="var(--tp-bar)"/><path d="M1 -2h34v46l-6 -4l-6 4l-5 -4l-6 4l-5 -4l-6 4Z" fill="var(--toilet-body)"/><path d="M26 -2h9v46l-6 -4l-3 2Z" fill="var(--toilet-shade)"/><circle cx="18" cy="-3" r="17" fill="var(--toilet-body)"/><circle cx="18" cy="-3" r="6" fill="#c9b79c"/></g>
  <g id="pile"></g>
</svg>`;

export const scenePile = (type, color) =>
  `<g transform="translate(180 126) scale(.94)">${pile(type, color, { face: true })}</g>`;

/** Restart the little bounce after a choice. */
export function bounce(el) {
  if (!el) return;
  el.classList.remove("pop");
  el.getBoundingClientRect();
  el.classList.add("pop");
}

export const isDark = (hass) => Boolean(hass?.themes?.darkMode);

/** Tokens and controls aligned with Home Assistant's native theme and accent colors. */
export const SHARED_CSS = `
:host {
  --bg: var(--primary-background-color, #fafafa);
  --surface: var(--ha-card-background, var(--card-background-color, #ffffff));
  --well: var(--secondary-background-color, #f0f2f5);
  --ink: var(--primary-text-color, #1c1e21);
  --soft: var(--secondary-text-color, #5f666d);
  --line: var(--divider-color, rgba(0, 0, 0, .12));
  --card-border: var(--ha-card-border-color, var(--divider-color, rgba(0, 0, 0, .12)));
  --card-radius: var(--ha-card-border-radius, 16px);
  --card-shadow: var(--ha-card-box-shadow, 0 2px 8px rgba(0, 0, 0, .05));
  --accent: var(--primary-color, #03a9f4);
  --accent-text: var(--text-primary-color, #ffffff);
  --accent-tint: color-mix(in srgb, var(--accent) 13%, transparent);
  --accent-tint-hover: color-mix(in srgb, var(--accent) 20%, transparent);
  --warn-bg: color-mix(in srgb, var(--warning-color, #ffa600) 16%, var(--surface));
  --warn-border: color-mix(in srgb, var(--warning-color, #ffa600) 45%, transparent);
  --poop: #7d5236;
  --scene-wall: #eef3f7;
  --scene-grid: #e3ebf0;
  --scene-floor: #d9e4ec;
  --scene-floor-line: #c7d6e1;
  --toilet-body: #ffffff;
  --toilet-shade: #dde6ec;
  --toilet-rim: #c4d3dd;
  --tp-bar: #94a7b3;
  color-scheme: light;
}
:host([dark]) {
  --bg: var(--primary-background-color, #111111);
  --surface: var(--ha-card-background, var(--card-background-color, #1c1c1c));
  --well: var(--secondary-background-color, #282828);
  --ink: var(--primary-text-color, #e1e1e1);
  --soft: var(--secondary-text-color, #9b9b9b);
  --line: var(--divider-color, rgba(255, 255, 255, .12));
  --card-border: var(--ha-card-border-color, var(--divider-color, rgba(255, 255, 255, .12)));
  --card-shadow: var(--ha-card-box-shadow, 0 2px 10px rgba(0, 0, 0, .28));
  --accent-tint: color-mix(in srgb, var(--accent) 20%, transparent);
  --accent-tint-hover: color-mix(in srgb, var(--accent) 28%, transparent);
  --poop: #b9825c;
  --scene-wall: #222930;
  --scene-grid: #2a333c;
  --scene-floor: #1a2026;
  --scene-floor-line: #2f3943;
  --toilet-body: #eef3f7;
  --toilet-shade: #cbd6de;
  --toilet-rim: #b2c1cc;
  --tp-bar: #7c909c;
  color-scheme: dark;
}
* { box-sizing: border-box; min-width: 0; }
[hidden] { display: none !important; }
button, input { font: inherit; color: inherit; }
button { border: 0; background: none; cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
h1, h2, h3, p { margin: 0; }
small, .soft { color: var(--soft); font-size: 13px; }
.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 9999px;
  background: var(--surface);
  border: 1px solid var(--line);
  color: var(--ink);
  font-size: 12px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.status-pill::before {
  content: "";
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--accent);
  flex: none;
}
.status-pill:empty { display: none; }
.scene {
  overflow: hidden;
  background-color: var(--scene-wall);
  background-image: linear-gradient(var(--scene-grid) 2px, transparent 2px), linear-gradient(90deg, var(--scene-grid) 2px, transparent 2px);
  background-size: 40px 40px;
  background-position: center 6px;
}
.scene svg { display: block; width: 100%; height: 100%; }
fieldset { border: 0; margin: 0; padding: 0; }
legend { padding: 0 0 10px; font-weight: 600; font-size: 16px; line-height: 1.25; color: var(--ink); display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px; width: 100%; }
legend span { font-weight: 400; font-size: 13px; color: var(--soft); }
.kinds { display: grid; gap: 8px; grid-template-columns: repeat(4, minmax(0, 1fr)); }
.kinds button {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 12px;
  min-height: 64px;
  padding: 8px 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--ink);
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 4px;
  transition: background-color 120ms ease-out, border-color 120ms ease-out;
}
.kinds button:hover { border-color: var(--accent); }
.kinds svg { width: 46px; height: 28px; }
.kinds button[aria-pressed=true] {
  background: var(--accent-tint);
  border: 2px solid var(--accent);
  padding: 7px 3px;
}
.swatches { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.swatches button {
  width: 38px;
  height: 38px;
  padding: 0;
  border-radius: 50%;
  display: grid;
  place-items: center;
  transition: transform 120ms ease-out;
}
.swatches button:hover { transform: scale(1.08); }
.swatches i {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--c);
  box-shadow: inset 0 0 0 1px var(--line);
}
.swatches button[aria-pressed=true] i {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chips button {
  background: var(--surface);
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 9999px;
  min-height: 38px;
  padding: 0 14px;
  font-size: 13px;
  font-weight: 500;
  transition: background-color 120ms ease-out, border-color 120ms ease-out, color 120ms ease-out;
}
.chips button:hover { border-color: var(--accent); }
.chips button[aria-pressed=true] {
  background: var(--accent-tint);
  border-color: var(--accent);
  color: var(--accent);
  font-weight: 600;
}
.main {
  background: var(--accent);
  color: var(--accent-text);
  border-radius: 9999px;
  min-height: 48px;
  font-size: 15px;
  font-weight: 600;
  padding: 0 22px;
  transition: filter 120ms ease-out, opacity 120ms ease-out;
}
.main:hover:not(:disabled) { filter: brightness(0.94); }
.main:disabled { opacity: .5; cursor: default; }
.quiet {
  min-height: 40px;
  border-radius: 9999px;
  padding: 0 16px;
  background: var(--surface);
  color: var(--ink);
  border: 1px solid var(--line);
  font-size: 13px;
  font-weight: 600;
  transition: background-color 120ms ease-out, border-color 120ms ease-out;
}
.quiet:hover { background: var(--well); border-color: var(--accent); }
.warn {
  background: var(--warn-bg);
  border: 1px solid var(--warn-border);
  border-radius: 12px;
  padding: 12px 14px;
  font-size: 13px;
  line-height: 1.45;
  color: var(--ink);
}
/* Dark piles need a subtle edge on dark themes */
:host([dark]) :is(.week, .log) svg, :host([dark]) .scene #pile { filter: drop-shadow(0 0 1px rgba(255, 255, 255, .45)); }
#pile { transform-origin: 180px 128px; }
@media (prefers-reduced-motion: no-preference) {
  #pile.pop { animation: pop .32s cubic-bezier(.3, 1.7, .5, 1); }
  @keyframes pop { from { transform: scale(1.12, .84); } }
}`;
