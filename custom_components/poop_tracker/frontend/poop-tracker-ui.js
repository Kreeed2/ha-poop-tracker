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

const NEUTRAL = "#8fa39b";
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
  `<svg viewBox="-72 -74 144 78" aria-hidden="true">${pile(type, { hex: "#7B4B2A" }, { size: 0 })}</svg>`;

/** `close` shows only the pile and the rim, for the low strip on the card. */
export const sceneSvg = (label, close = false) => `
<svg viewBox="${close ? "0 0 360 156" : "0 0 360 250"}" preserveAspectRatio="${close ? "xMidYMax meet" : "xMidYMax slice"}" role="img" aria-label="${label}">
  <rect x="-600" y="214" width="1560" height="60" fill="#5fae98"/><rect x="-600" y="214" width="1560" height="5" fill="#4b9883"/>
  <ellipse cx="186" cy="236" rx="92" ry="9" fill="#000" opacity=".16"/>
  <path d="M132 150h96l-14 50q4 20 14 34h-96q12 -14 14 -34Z" fill="#fff"/><path d="M196 150h32l-14 50q4 20 14 34h-26q-10 -40 -6 -84Z" fill="#d5e4ea"/>
  <path d="M92 134h176q0 44 -52 50h-72q-52 -6 -52 -50Z" fill="#fff"/><path d="M216 134h52q0 44 -52 50h-28q24 -14 28 -50Z" fill="#d5e4ea"/>
  <rect x="84" y="122" width="192" height="17" rx="8.5" fill="#fff"/><rect x="84" y="132" width="192" height="7" rx="3.5" fill="#bcd0d8"/>
  <g transform="translate(300 78)"><rect x="-4" y="-22" width="44" height="6" rx="3" fill="#8aa3ab"/><path d="M1 -2h34v46l-6 -4l-6 4l-5 -4l-6 4l-5 -4l-6 4Z" fill="#fff"/><path d="M26 -2h9v46l-6 -4l-3 2Z" fill="#dfeaee"/><circle cx="18" cy="-3" r="17" fill="#fff"/><circle cx="18" cy="-3" r="6" fill="#c9b79c"/></g>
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

/** Tokens and controls used by both the panel and the card. */
export const SHARED_CSS = `
:host {
  --bg: #c4eee0; --tile: #aee2d1; --surface: #f4fffb; --well: #daf3ea;
  --ink: #12332a; --soft: #3d6358; --line: rgba(18, 51, 42, .15);
  --hot: #d6336c; --warn: #ffe08a; --poop: #7B4B2A;
  color-scheme: light;
}
:host([dark]) {
  --bg: #0f2b24; --tile: #163a31; --surface: #1a4238; --well: #235347;
  --ink: #e9f9f2; --soft: #a9cfc2; --line: rgba(233, 249, 242, .17);
  --hot: #ff86ae; --warn: #5c4300; --poop: #b0713f;
  color-scheme: dark;
}
* { box-sizing: border-box; min-width: 0; }
[hidden] { display: none !important; }
button, input { font: inherit; color: inherit; }
button { border: 0; background: none; cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
:focus-visible { outline: 3px solid var(--hot); outline-offset: 2px; }
h1, h2, h3, p { margin: 0; }
small, .soft { color: var(--soft); font-size: 14px; }
.scene { overflow: hidden; background-color: var(--tile); background-image: linear-gradient(var(--bg) 3px, transparent 3px), linear-gradient(90deg, var(--bg) 3px, transparent 3px); background-size: 44px 44px; background-position: center 6px; }
.scene svg { display: block; width: 100%; height: 100%; }
fieldset { border: 0; margin: 0; padding: 0; }
legend { padding: 0 0 8px; font-weight: 600; font-size: 18px; line-height: 1.2; }
legend span { font-weight: 400; font-size: 14px; color: var(--soft); margin-left: 6px; }
.kinds { display: grid; gap: 8px; grid-template-columns: repeat(4, minmax(0, 1fr)); }
.kinds button { background: var(--surface); border: 3px solid transparent; border-radius: 16px; min-height: 64px; padding: 6px 2px; font-size: 14px; font-weight: 500; display: grid; justify-items: center; align-content: end; gap: 3px; }
.kinds svg { width: 52px; height: 30px; }
.kinds button[aria-pressed=true] { border-color: var(--hot); font-weight: 600; }
.swatches { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 2px; max-width: 480px; }
.swatches button { min-height: 46px; padding: 0; display: grid; place-items: center; }
.swatches i { width: 32px; height: 32px; border-radius: 50%; background: var(--c); box-shadow: inset 0 0 0 1px var(--line); }
.swatches button[aria-pressed=true] i { outline: 3px solid var(--hot); outline-offset: 3px; }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chips button { background: var(--surface); border: 3px solid transparent; border-radius: 99px; min-height: 44px; padding: 0 16px; font-size: 15px; font-weight: 500; }
.chips button[aria-pressed=true] { border-color: var(--hot); font-weight: 600; }
.main { background: var(--ink); color: var(--bg); border-radius: 99px; min-height: 54px; font-size: 18px; font-weight: 600; padding: 0 20px; }
.main:disabled { opacity: .5; cursor: default; }
.quiet { min-height: 44px; border-radius: 99px; padding: 0 16px; border: 2px solid var(--line); font-weight: 500; }
.warn { background: var(--warn); border-radius: 16px; padding: 12px 14px; font-size: 15px; }
/* Dark piles need an edge on the dark theme */
:host([dark]) :is(.week, .log) svg, :host([dark]) .scene #pile { filter: drop-shadow(0 0 1px rgba(233, 249, 242, .75)); }
#pile { transform-origin: 180px 128px; }
@media (prefers-reduced-motion: no-preference) {
  #pile.pop { animation: pop .32s cubic-bezier(.3, 1.7, .5, 1); }
  @keyframes pop { from { transform: scale(1.12, .84); } }
}`;
