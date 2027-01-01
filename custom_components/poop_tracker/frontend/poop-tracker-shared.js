/**
 * Shared constants, translations, and formatting helpers for Poop Tracker.
 */

export const BRISTOL_TYPES = [
  {
    value: 1,
    tone: "firm",
    de: { short: "Typ 1", label: "Sehr fest", desc: "Einzelne feste Kügelchen" },
    en: { short: "Type 1", label: "Very hard", desc: "Separate hard lumps" },
  },
  {
    value: 2,
    tone: "firm",
    de: { short: "Typ 2", label: "Klumpig", desc: "Wurstförmig, klumpig" },
    en: { short: "Type 2", label: "Lumpy", desc: "Lumpy and sausage-like" },
  },
  {
    value: 3,
    tone: "ideal",
    de: { short: "Typ 3", label: "Normal (fest)", desc: "Wurstförmig mit Rissen" },
    en: { short: "Type 3", label: "Normal (firm)", desc: "Sausage with cracks" },
  },
  {
    value: 4,
    tone: "ideal",
    de: { short: "Typ 4", label: "Optimal", desc: "Glatt und weich" },
    en: { short: "Type 4", label: "Ideal", desc: "Smooth and soft" },
  },
  {
    value: 5,
    tone: "soft",
    de: { short: "Typ 5", label: "Weich", desc: "Weiche Stückchen" },
    en: { short: "Type 5", label: "Soft", desc: "Soft blobs" },
  },
  {
    value: 6,
    tone: "loose",
    de: { short: "Typ 6", label: "Breiig", desc: "Breiig, zerfallend" },
    en: { short: "Type 6", label: "Mushy", desc: "Mushy consistency" },
  },
  {
    value: 7,
    tone: "loose",
    de: { short: "Typ 7", label: "Flüssig", desc: "Komplett flüssig" },
    en: { short: "Type 7", label: "Liquid", desc: "Entirely liquid" },
  },
];

export const COLOR_OPTIONS = [
  { key: "brown", hex: "#7B4B2A", de: "Braun", en: "Brown" },
  { key: "dark_brown", hex: "#4A2C18", de: "Dunkelbraun", en: "Dark brown" },
  { key: "light_brown", hex: "#A97449", de: "Hellbraun", en: "Light brown" },
  { key: "yellow", hex: "#C8A43C", de: "Gelblich", en: "Yellowish" },
  { key: "green", hex: "#547A46", de: "Grünlich", en: "Greenish" },
  { key: "red", hex: "#A63A3A", de: "Rötlich", en: "Reddish" },
  { key: "black", hex: "#2B2625", de: "Schwarz", en: "Black" },
  { key: "pale", hex: "#C6B89E", de: "Hell / Lehm", en: "Pale / Clay" },
];

export const TRANSLATIONS = {
  de: {
    title: "Stuhlgang-Tracker",
    subtitle: "Privat & persönlich für",
    quickLog: "Jetzt eintragen",
    saving: "Speichert…",
    savedToast: "Eintrag gespeichert",
    updatedToast: "Eintrag aktualisiert",
    deletedToast: "Eintrag gelöscht",
    errorPrefix: "Fehler",
    detectedLocation: "Erkannter Ort",
    locationUnknown: "Kein Standort erkannt",
    roomOptional: "Raum / Ort (optional)",
    customLocationPlaceholder: "Eigener Ort (z. B. Büro 2. OG)…",
    detailsToggle: "Optionale Details (Konsistenz, Farbe, Notiz)",
    consistencyLabel: "Konsistenz (Bristol-Skala 1–7, optional)",
    colorLabel: "Farbe (optional)",
    timeLabel: "Zeitpunkt (optional, Standard: Jetzt)",
    noteLabel: "Notiz (optional)",
    notePlaceholder: "z. B. nach dem Kaffee…",
    clearSelection: "Zurücksetzen",
    statsToday: "Heute",
    stats7d: "7 Tage",
    stats30d: "30 Tage",
    statsAvgBristol: "Ø Bristol",
    chartTitle: "Verlauf (14 Tage)",
    historyTitle: "Dein Verlauf",
    emptyHistory: "Noch keine Einträge vorhanden. Nutze den Button oben für deinen ersten Eintrag.",
    exportCsv: "CSV Export",
    exportJson: "JSON Export",
    edit: "Bearbeiten",
    delete: "Löschen",
    confirmDelete: "Diesen Eintrag wirklich löschen?",
    saveChanges: "Speichern",
    cancel: "Abbrechen",
    editEntryTitle: "Eintrag bearbeiten",
    openPanel: "Verlauf öffnen",
    lastEntry: "Letzter Eintrag",
    noEntryYet: "Noch kein Eintrag",
    today: "Heute",
    yesterday: "Gestern",
    privacyBadge: "Nur für dich sichtbar",
  },
  en: {
    title: "Poop Tracker",
    subtitle: "Private & personal for",
    quickLog: "Log now",
    saving: "Saving…",
    savedToast: "Entry logged",
    updatedToast: "Entry updated",
    deletedToast: "Entry deleted",
    errorPrefix: "Error",
    detectedLocation: "Detected location",
    locationUnknown: "No location detected",
    roomOptional: "Room / place (optional)",
    customLocationPlaceholder: "Custom location (e.g. Office 2nd floor)…",
    detailsToggle: "Optional details (consistency, color, note)",
    consistencyLabel: "Consistency (Bristol scale 1–7, optional)",
    colorLabel: "Color (optional)",
    timeLabel: "Time (optional, default: Now)",
    noteLabel: "Note (optional)",
    notePlaceholder: "e.g. after morning coffee…",
    clearSelection: "Clear",
    statsToday: "Today",
    stats7d: "7 days",
    stats30d: "30 days",
    statsAvgBristol: "Avg Bristol",
    chartTitle: "Activity (14 days)",
    historyTitle: "Your History",
    emptyHistory: "No entries yet. Tap the button above to log your first entry.",
    exportCsv: "Export CSV",
    exportJson: "Export JSON",
    edit: "Edit",
    delete: "Delete",
    confirmDelete: "Delete this entry permanently?",
    saveChanges: "Save",
    cancel: "Cancel",
    editEntryTitle: "Edit entry",
    openPanel: "Open history",
    lastEntry: "Last entry",
    noEntryYet: "No entries yet",
    today: "Today",
    yesterday: "Yesterday",
    privacyBadge: "Visible only to you",
  },
};

export function getLang(hass) {
  const raw = hass?.language || hass?.locale?.language || navigator.language || "de";
  return String(raw).toLowerCase().startsWith("de") ? "de" : "en";
}

export function t(lang, key) {
  return (TRANSLATIONS[lang] || TRANSLATIONS.en)[key] || key;
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function getBristolInfo(value, lang) {
  const item = BRISTOL_TYPES.find((b) => b.value === Number(value));
  if (!item) return null;
  return { ...item, ...(item[lang] || item.en) };
}

export function getColorInfo(key, lang) {
  const item = COLOR_OPTIONS.find((c) => c.key === key);
  if (!item) return null;
  return { ...item, label: item[lang] || item.en };
}

export function formatTime(isoString, lang) {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return new Intl.DateTimeFormat(lang === "de" ? "de-DE" : "en-US", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatRelativeDateHeading(isoString, lang) {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((startOfToday - startOfTarget) / 86400000);

  if (diffDays === 0) return t(lang, "today");
  if (diffDays === 1) return t(lang, "yesterday");

  return new Intl.DateTimeFormat(lang === "de" ? "de-DE" : "en-US", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: d.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  }).format(d);
}

export function toLocalDatetimeInputValue(isoString) {
  const d = isoString ? new Date(isoString) : new Date();
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function localDatetimeInputToIso(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

export function triggerDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
