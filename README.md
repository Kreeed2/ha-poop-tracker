# Poop Tracker for Home Assistant

[![hacs_badge](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://github.com/hacs/integration)

Eine datenschutzfreundliche **Home Assistant Custom Integration** (HACS-kompatibel) zum einfachen, persönlichen Tracken des Stuhlgangs für jeden Benutzer deiner Home-Assistant-Instanz.

## Features

- **1-Tap-Tracking**: Ein Klick speichert sofort den aktuellen Zeitpunkt und deinen automatisch erkannten Standort.
- **Automatische Standorterfassung + Orts-/Raumwahl**: Nutzt automatisch die aktuelle Zone bzw. Position der verknüpften `person.*`-Entität des angemeldeten HA-Benutzers und bietet zusätzlich schnelle Orts-Chips (z. B. *Hauptbad*, *Gäste-WC*, *Arbeit*, *Unterwegs*) sowie ein optionales Freitextfeld.
- **Optionale Gesundheitsdetails**:
  - **Bristol-Stuhlformen-Skala (Typ 1–7)** mit verständlicher Beschreibung.
  - **Farbpalette** (Braun, Dunkelbraun, Hellbraun, Gelblich, Grün, Rötlich, Sehr dunkel/Schwarz, Hell/Lehmfarben).
  - **Notizen & Rückdatierung**: Zeitpunkt frei anpassbar, Details können auch nachträglich ergänzt oder bearbeitet werden.
- **Multi-User & Datenschutz**: Jeder HA-Benutzer sieht, bearbeitet und löscht ausschließlich seine eigenen Einträge. Alle Detaildaten werden privat im `.storage`-Store gespeichert und per WebSocket strikt nach `user_id` isoliert.
- **Sidebar-Panel & Dashboard-Card**:
  - Eigenes **Sidebar-Panel** mit zwei Tabs: *Eintragen* (1-Tap, Bristol-Formen als Bilder) und *Rückblick* (Woche, Monat, Jahr, Konsistenz, Farben, Orte, Logbuch, CSV/JSON-Export).
  - Kompakte **Lovelace Dashboard-Card** (`custom:poop-tracker-card`), automatisch im HA Card-Picker verfügbar.
- **Automatisierungen & NFC-Tags**: Integrierter Service `poop_tracker.log`.
- **Deutsch & Englisch**: Passt sich automatisch an die Sprache und das Theme (Light/Dark) deines Home Assistant an.

## Installation

### Über HACS (Custom Repository)

1. Öffne **HACS** in Home Assistant.
2. Klicke oben rechts auf das Drei-Punkte-Menü (**⋮**) → **Benutzerdefinierte Repositories**.
3. Füge die URL `https://github.com/Kreeed2/ha-poop-tracker` hinzu und wähle als Kategorie **Integration**.
4. Suche nach **Poop Tracker**, installiere die Integration und starte Home Assistant neu.

### Manuelle Installation

1. Kopiere den Ordner `custom_components/poop_tracker` in dein Home-Assistant-Konfigurationsverzeichnis unter `/config/custom_components/poop_tracker`.
2. Starte Home Assistant neu.

## Einrichtung

1. Gehe zu **Einstellungen → Geräte & Dienste → Integration hinzufügen**.
2. Suche nach **Poop Tracker** und schließe die Einrichtung ab (kein YAML erforderlich).
3. Danach erscheint das neue **Stuhlgang**-Panel automatisch in der Seitenleiste.

### Optionen anpassen

Unter **Einstellungen → Geräte & Dienste → Poop Tracker → Konfigurieren** kannst du anpassen:
- Titel und Icon des Sidebar-Panels
- Sidebar-Panel ein- oder ausblenden
- Eigene Orts-/Raum-Presets (kommagetrennt, z. B. `Hauptbad, Gäste-WC, Arbeit, Unterwegs`)
- **Optionale Zähl-Sensoren** (`enable_sensors`, standardmäßig **aus**): Erstellt pro `person.*`-Entität mit `user_id` einen einfachen Tageszähler (`sensor.poop_tracker_<person>_today`), der nur die heutige Anzahl ohne Detaildaten anzeigt.

## Lovelace Dashboard-Card

Die Karte wird automatisch beim Start der Integration registriert. Du kannst sie über den visuellen Card-Picker (**Poop Tracker**) hinzufügen oder per YAML:

```yaml
type: custom:poop-tracker-card
title: Stuhlgang-Tracker
show_quick_rooms: true
```

## Service `poop_tracker.log` (z. B. für NFC-Tags oder Automationen)

```yaml
action: poop_tracker.log
data:
  room: Gäste-WC
  consistency: 4
  color: brown
  note: Optionaler Hinweis
```

Wenn der Service von einer Automation ohne angemeldeten Benutzer (z. B. physischer Button) ausgelöst wird, kannst du optional `person_entity_id: person.max` angeben.

## Datenschutzhinweis

Home-Assistant-Entitäten (`sensor.*`) sind für alle Benutzer einer Instanz einsehbar. Daher legt **Poop Tracker** sensible Daten (Konsistenz, Farbe, Notizen, exakter Ort) niemals in öffentlichen Entity-Attributen ab, sondern ausschließlich im internen Home-Assistant-Storage (`.storage/poop_tracker.entries`) mit strikter Benutzerprüfung (`connection.user.id`) auf jedem WebSocket-Befehl.
