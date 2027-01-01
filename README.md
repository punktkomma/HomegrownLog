# GrownLog

Privates Anbautagebuch für Autoflowers. Läuft lokal auf dem PC oder in Docker, ohne Datenbank, ohne Abhängigkeiten und ohne Internetverbindung. Bedienbar am PC und am Handy.

## Funktionen

| Bereich | Inhalt |
|---|---|
| Tagebuch | Einträge als Karten oder Tabelle, Wochenübersicht, Erinnerungen und Regeln („nach 7 Tagen ohne Auffüllen pH prüfen“) |
| Eintrag | Ansatz mit Rezept und Dosis pro Liter, Nachdosieren, Gießen, Zulauf, Messung, Training, Problem (mit Status offen/gelöst, Lösung und Verlauf seitdem), Wartung, Meilenstein, Notiz, Fotos, Rezeptvorlagen |
| Verlauf | Diagramme je Durchgang, Durchgangsvergleich, Fotogalerie mit Zeitraffer, Auswertung (Ertrag, g pro Tag, g pro Liter, g pro Watt, Noten) |
| Pflanzen | Übersicht und Detailseite, Umzüge zwischen Schränken, Ernte mit Nass- und Trockengewicht und Bewertung |
| Sorten | Sortenverwaltung mit Abstammung (Mutter, Vater, Generation), Züchter, Soll-Tagen und Herstellerangaben, Archiv |
| Saatgut | Chargen mit Samenart, Herkunft, Eltern, Generation, Menge, Keimtest, Entnahmen und berechnetem Bestand |
| Mehr | Aussehen (Name, Logo, Farben), Produkte, Schränke, Export und Pflanzenbericht, Sicherung, Datenprüfung |

## Schnellstart

1. Node.js 18 oder neuer installieren.
2. Im Projektordner `node server.js` starten.
3. Im Browser `http://localhost:3470` öffnen.

Beim ersten Start entstehen Beispieldaten. Unter „Mehr“ lässt sich leer starten.

Einstellungen per Umgebungsvariable:

| Variable | Bedeutung | Standard |
|---|---|---|
| `PORT` | Port des Servers | `3470` |
| `ERLAUBTE_HOSTS` | Zusätzliche Hostnamen, mit Komma getrennt. IPs, `localhost`, `*.local` und Namen ohne Punkt sind immer erlaubt | leer |
| `BACKUP_MAX_MB` | Obergrenze für alle Sicherungen zusammen in MB, danach fällt das Älteste weg | 200 |
| `PASSWORT` | Passwortschutz (Benutzername beliebig) | aus |
| `DATA_DIR` | Ordner für alle Daten | `./data` |

Beispiele: `PASSWORT=geheim node server.js` (Linux/macOS), `$env:PASSWORT="geheim"; node server.js` (PowerShell).

## Zugriff mit dem Handy

Handy und PC im selben WLAN: `http://<IP-des-PCs>:3470`. Windows fragt beim ersten Start nach der Firewall, erlaube nur das private Netzwerk.

Die Verbindung ist unverschlüsselt (HTTP). Keine Portfreigabe ins Internet, unterwegs nur per VPN.

## Daten und Sicherung

Alles liegt im Ordner `data/` (oder in `DATA_DIR`):

| Pfad | Inhalt |
|---|---|
| `daten.json` | alle Einträge, Pflanzen, Sorten, Saatgut und Einstellungen |
| `fotos/` | Fotos, verkleinert auf höchstens 1600 px und ohne Metadaten wie GPS. Sie heißen intern anders; der Originaldateiname steht in `daten.json` und in der App |
| `backups/` | Stände ohne Fotos, auf demselben Datenträger. Aufbewahrung gestaffelt: 14 Tage täglich, 8 Wochen wöchentlich, 12 Monate monatlich, dazu die letzten 10 eigenen Sicherungen und die letzten 5 Stände vor einer Wiederherstellung. Gesamtgrenze `BACKUP_MAX_MB` (Standard 200) |
| `papierkorb/` | aussortierte Fotos, Löschen von Hand |

Sicherung: Unter „Mehr“ → Sicherung gibt es „Jetzt sichern“, eine ZIP-Datei mit Daten und allen Fotos und die Liste aller Stände. Älteres räumt GrownLog selbst auf („Jetzt aufräumen“ macht es sofort). Wiederherstellen geht dort ebenfalls: einen Stand aus der Liste zurückspielen oder eine ZIP-Datei hochladen (ersetzt die Daten, fehlende Fotos werden ergänzt). Vorher legt GrownLog den aktuellen Stand als Sicherung ab. Notfalls von Hand: Server stoppen, `daten.json` und `fotos` nach `data/` kopieren, Server starten.

Zwei PCs oder Geräte gleichzeitig zu benutzen ist möglich. Der Server meldet einen Konflikt, statt Änderungen zu überschreiben.

Die Datenprüfung unter „Mehr“ findet und behebt kaputte Verweise und Zahlen, die als Text gespeichert sind. Unbenutzte Fotos lassen sich dort in den Papierkorb verschieben.

## Docker

Voraussetzung: Docker mit Compose. Die Dateien `Dockerfile` und `docker-compose.yml` liegen im Projektordner.

    docker compose up -d --build

Danach läuft GrownLog auf `http://localhost:3470`. Die Daten liegen im Ordner `data/` neben der Compose-Datei (Daten und Fotos, bleiben beim Neubauen erhalten).

- Passwort und erlaubte Hostnamen: `PASSWORT` und `ERLAUBTE_HOSTS` als Umgebungsvariablen setzen, z. B. `PASSWORT=geheim docker compose up -d`.
- Port ändern: in `docker-compose.yml` links bei `ports` (z. B. `"8080:3470"`).
- Update: neue Dateien in den Ordner legen (`data/` behalten), dann `docker compose up -d --build`.
- Sicherung: den Ordner `data/` kopieren.
- Logs: `docker compose logs -f`. Beenden: `docker compose down`.
- Auf einem Raspberry Pi oder Server genauso. Nicht ins Internet freigeben, unterwegs nur per VPN.
- Läuft der Container als Nutzer `node` (UID 1000). Gehört `data/` einem anderen Nutzer, einmal `sudo chown -R 1000:1000 data` ausführen.

## Addons (Mehr → Erweiterungen)

- **Photoperiodische Sorten:** schaltet den Typ „Photoperiodisch“ bei der Sorte frei.
- **Saatgut-Etiketten mit QR-Code:** druckt Etiketten (50 × 25, 70 × 35 oder 90 × 45 mm) mit Sorte, Generation (groß), Monat und Jahr, Eltern, Charge und Lagerort. Der QR-Code öffnet die Saatgutseite und lässt sich ausschalten. Dafür GrownLog über die Adresse im Heimnetz öffnen (nicht `localhost`), sonst zeigt der QR-Code auf `localhost`. Knöpfe erscheinen unter Saatgut, wenn das Addon an ist. Pro Saatgut stellst du ein, wie viele Etiketten gedruckt werden (1 bis 99). Auswahl und Anzahl werden nicht gespeichert.

## Knopfsystem

- Höhe 42 px für alle Knöpfe in einer Reihe, 32 px nur für Zeilenaktionen in Tabellen und Karten (am Handy 40 px).
- Haupt (Akzentfarbe): die eine Speichern- oder Anlegen-Aktion eines Formulars, immer mit Text und immer am Ende des Formulars links (`.formaktionen`). „Speichern“ für Bestehendes, „Anlegen“ für Neues. Löschen steht abgesetzt rechts.
- „Speichern“ ist erst aktiv, wenn im Formular etwas geändert wurde (`ui.js`). `tests/browser/test34.py` prüft Beschriftung, Platz und dieses Verhalten.
- Bekannte Aktionen (Bearbeiten, Löschen, Umbenennen, Wiederherstellen, Speichern in Listenzeilen) sind nur Icons mit Tooltip. Die Regeln dafür stehen in `public/ui.js` (`IKON_REGELN`), die Icons stammen von Lucide (ISC-Lizenz).
- Löschen und Entfernen mit Text sind rot umrandet.
- Spaltenköpfe in Tabellen: kurzer Name, die volle Bezeichnung als Tooltip. Immer `kopfTip(kurz, voll)` aus `ui.js` verwenden, nie `title`.
- Ungespeicherte Änderungen in einem Formular lösen beim Seitenwechsel oder Schließen eine Rückfrage aus (`ui.js`, `hashSperre`).
- Einfache Listen (Sorten, Saatgut, Entnahmen) werden am Handy zu Karten: Tabelle mit Klassen `kartentabelle einfach` in einem `.kartenliste`.
- `tests/browser/test33.py` prüft Höhe und Ausrichtung auf allen Seiten.

## Tests

Zwei Teile, beide starten ihren eigenen Server mit eigenem Datenordner. Deine echten Daten werden nie angefasst.

- `npm run test:api` (nur Node, keine Pakete): Speichern und Revisionen, Ablehnen ungültiger Daten, Auslieferung der Dateien, Start mit defekter `daten.json`, Aufbewahrung und Größenlimit der Sicherungen, Wiederherstellen aus Sicherung und ZIP, Schutz vor fremden Dateinamen.
- `npm run test:browser` (Python): Abläufe im Browser, Dark-Mode (der Standard), große Datenmenge (30 Pflanzen, 186 Einträge, 276 Fotos), Barrierefreiheit. Einmalig: `pip install playwright pillow`, `playwright install chromium`. Optional: `pip install opencv-python-headless` (QR-Test) und `npm install --no-save axe-core` (Barrierefreiheitsprüfung).
- `npm test` führt beides aus. Einzelne Tests: `python3 tests/run.py test29`. Vor dem Lauf darf kein GrownLog auf Port 8099 oder 3470 laufen.

Ein Test gilt als fehlgeschlagen bei Exit-Code ≠ 0, Traceback oder einer Zeile, die mit `FEHL` oder `FAIL` beginnt. Die Tests brauchen Linux oder macOS (Pfad `/tmp/grownlog-test`), unter Windows also WSL.

## Update

1. Server stoppen.
2. Neuen Programmordner entpacken.
3. Den alten Ordner `data/` hineinkopieren (bei Git zusätzlich `.git/`).
4. Server starten.

Ältere Daten werden beim Start automatisch auf den neuen Aufbau umgewandelt (Datenversion `schema` in `daten.json`, Regeln in `migration.js`). Vorher liegt der alte Stand als `vor-migration-v…` in `backups/`. Daten aus einer neueren Version lehnt der Server ab und lässt sie unverändert. Die Darstellung (Standard dunkel) stellst du unter „Mehr“ ein (pro Gerät). Die Versionsnummer steht in der Seitenleiste und unter „Mehr“ (nach einem Update den Server neu starten, sonst erscheint eine Warnung), Änderungen in `CHANGELOG.md`.

## Aussehen anpassen

Unter „Mehr“ → Aussehen: Name der App, Hauptfarbe, Menüfarbe, sechs Pflanzenfarben und ein eigenes Logo. Sehr helle Farben werden für die Lesbarkeit automatisch abgedunkelt. Standard ist der Dunkelmodus, Hell oder „Automatisch“ stellst du unter „Mehr“ ein.

## Git

Im Repository liegt nur der Programmcode. Die `.gitignore` ist eine Erlaubnisliste: Alles, was nicht ausdrücklich freigegeben ist, wird ignoriert, also `data/`, Fotos, Exporte, ZIP-Dateien, Systemdateien wie `.DS_Store` und Notizen. Neue Programmdateien müssen dort freigegeben werden.

    git init
    git add .
    git status     # vor dem ersten Commit prüfen: kein data/, keine Bilder
    git commit -m "Erste Version"

`beispiel.json` enthält erfundene Werte und darf nie mit eigenen Daten überschrieben werden. Noch sicherer liegen die Daten außerhalb des Projekts (`DATA_DIR`). Die `.gitignore` ersetzt kein Backup, und `git clean -x` löscht auch ignorierte Dateien wie `data/`.

## Projektstruktur

    server.js            Server: Daten, Fotos, Sicherung, Passwort
    migration.js         Datenversion und Umwandlung älterer daten.json (neue Version: Eintrag in MIGRATIONEN, Test in tests/api.test.js)
    Dockerfile           Container-Image
    docker-compose.yml   Start mit Docker, Daten in ./data
    beispiel.json        erfundene Beispieldaten
    package.json         Version des Servers, Start- und Testbefehle
    tests/api.test.js    API-Tests (nur Node)
    tests/run.py         Runner für die Browser-Tests in tests/browser/
    public/version.js    Version der Programmdateien (bei Updates beide gleich halten)
    public/
      index.html         Rahmen und Menü
      style.css          Struktur und Layout
      theme.css          Look und Effekte
      app.js             Grundfunktionen: Daten laden und speichern, Hilfsfunktionen, Formate
      eintrag.js         Formular für einen Eintrag und Speichern
      tagebuch.js        Karten, Kennzahlen und Seite Tagebuch
      diagramme.js       Zeichenfläche und Liniendiagramm
      mehr.js            Stammdaten und Einstellungen unter „Mehr“
      rahmen.js          Seitenwechsel, Neuzeichnen, alle Ereignisse (wird zuletzt geladen)
      probleme.js        Problemverlauf (Status, Lösung, Verlauf seitdem)
      design.js          Name, Logo, Farben
      aufgaben.js        Erinnerungen und Regeln
      pflanzen.js        Pflanzen und Ernte
      etiketten.js       Addon Etiketten
      qr.js              QR-Code-Erzeugung
      saatgut.js         Saatgutverwaltung, Entnahmen, Bestand
      sorten.js          Sortenverwaltung
      vergleich.js       Durchgangsvergleich
      wochen.js          Verlauf: Marken, Zielbänder, Wochen- und Phasenauswertung
      ui.js              Icons an Knöpfen, Beschriftung der Kartentabellen am Handy
      rechnen.js         Rechenregeln der Auswertung (Raten je Tag, ohne Oberfläche, mit Node getestet)
      sicherung.js       Seite Sicherung: Stände, Aufräumen, Wiederherstellen
      modus.js           Dunkel/Hell/Automatisch (pro Gerät)
      auswertung.js      Ertrag und Kennzahlen
      fotos.js           Fotogalerie
      tabelle.js         Tagebuch als Tabelle
      export.js          CSV, Bericht, Import
      pflanzenbericht.js Bericht je Pflanze als druckbare Seite (PDF)
      daten.js           Datenprüfung
      logo.svg           Hanfblatt-Logo
      icon.png           Symbol für den Startbildschirm
      fonts/             Source Sans 3 und Bricolage Grotesque

## Technik und Grenzen

- Server in Node.js ohne Pakete, Oberfläche in HTML, CSS und JavaScript ohne Framework.
- Alle Daten stehen in einer JSON-Datei. Das reicht für ein privates Tagebuch, nicht für viele Nutzer.
- Das Passwort schützt nur vor Zufallszugriffen im Heimnetz, die Übertragung ist nicht verschlüsselt.
- Entfernte oder ersetzte Fotos bleiben in `data/fotos/`, bis du sie über die Datenprüfung aufräumst.
- Getestet in Chromium (PC und Handy-Ansicht). Safari und Firefox sollten funktionieren, wurden aber nicht geprüft.

## Lizenzen

Schriften: Source Sans 3 und Bricolage Grotesque unter SIL Open Font License (Lizenztexte in `public/fonts/`).
