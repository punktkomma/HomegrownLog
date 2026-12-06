# GrownLog

Privates Anbau- und Zuchttagebuch für Autoflowers. Läuft lokal auf dem PC oder einem Raspberry Pi, ohne Datenbank, ohne Abhängigkeiten und ohne Internetverbindung. Bedienbar am PC und am Handy.

## Funktionen

| Bereich | Inhalt |
|---|---|
| Tagebuch | Einträge als Karten oder Tabelle, Wochenübersicht, Erinnerungen und Regeln („nach 7 Tagen ohne Auffüllen pH prüfen“) |
| Eintrag | Ansatz mit Rezept und Dosis pro Liter, Nachdosieren, Gießen, Zulauf, Messung, Training, Problem, Wartung, Meilenstein, Notiz, Fotos, Rezeptvorlagen |
| Verlauf | Diagramme je Durchgang, Durchgangsvergleich, Fotogalerie mit Zeitraffer, Auswertung (Ertrag, g pro Tag, g pro Liter, g pro Watt, Noten) |
| Pflanzen | Übersicht und Detailseite, Umzüge zwischen Schränken, Ernte mit Nass- und Trockengewicht und Bewertung |
| Zucht | Sorten, Bestäubungen, Pollenlager, Saatgut, Selektion, Kreuzungsplaner mit Inzuchtkoeffizient, Linien mit Genanteilen, Stammbaum, Autoflower-Spaltung |
| Mehr | Aussehen (Name, Logo, Farben), Produkte, Schränke, Export, Sicherung, Datenprüfung |

## Schnellstart

1. Node.js 18 oder neuer installieren.
2. Im Projektordner `node server.js` starten.
3. Im Browser `http://localhost:8080` öffnen.

Beim ersten Start entstehen Beispieldaten. Unter „Mehr“ lässt sich leer starten.

Einstellungen per Umgebungsvariable:

| Variable | Bedeutung | Standard |
|---|---|---|
| `PORT` | Port des Servers | `8080` |
| `PASSWORT` | Passwortschutz (Benutzername beliebig) | aus |
| `DATA_DIR` | Ordner für alle Daten | `./data` |

Beispiele: `PASSWORT=geheim node server.js` (Linux/Pi), `$env:PASSWORT="geheim"; node server.js` (PowerShell).

## Zugriff mit dem Handy

Handy und PC im selben WLAN: `http://<IP-des-PCs>:8080`. Windows fragt beim ersten Start nach der Firewall, erlaube nur das private Netzwerk.

Die Verbindung ist unverschlüsselt (HTTP). Keine Portfreigabe ins Internet, unterwegs nur per VPN.

## Daten und Sicherung

Alles liegt im Ordner `data/` (oder in `DATA_DIR`):

| Pfad | Inhalt |
|---|---|
| `daten.json` | alle Einträge, Pflanzen, Zuchtdaten und Einstellungen |
| `fotos/` | Fotos, verkleinert auf höchstens 1600 px und ohne Metadaten wie GPS |
| `backups/` | ein Stand pro Tag mit Änderungen, ohne Fotos und auf demselben Datenträger |
| `papierkorb/` | aussortierte Fotos, Löschen von Hand |

Sicherung: Unter „Mehr“ gibt es eine ZIP-Datei mit Daten und allen Fotos. Wiederherstellen: Server stoppen, ZIP entpacken, `daten.json` und den Ordner `fotos` nach `data/` legen, Server starten. Alternativ den Ordner `data/` kopieren.

Zwei PCs oder Geräte gleichzeitig zu benutzen ist möglich. Der Server meldet einen Konflikt, statt Änderungen zu überschreiben.

Die Datenprüfung unter „Mehr“ findet und behebt kaputte Verweise und Zahlen, die als Text gespeichert sind. Unbenutzte Fotos lassen sich dort in den Papierkorb verschieben.

## Raspberry Pi (Autostart)

Ordner samt `data/` nach `/home/pi/grownlog` kopieren und `/etc/systemd/system/grownlog.service` anlegen (Benutzer und Pfade anpassen):

    [Unit]
    Description=GrownLog
    After=network.target

    [Service]
    User=pi
    WorkingDirectory=/home/pi/grownlog
    ExecStart=/usr/bin/node server.js
    Restart=always
    # Environment=PASSWORT=geheim
    # Environment=DATA_DIR=/home/pi/grownlog-daten

    [Install]
    WantedBy=multi-user.target

Aktivieren mit `sudo systemctl enable --now grownlog`.

## Update

1. Server stoppen.
2. Neuen Programmordner entpacken.
3. Den alten Ordner `data/` hineinkopieren (bei Git zusätzlich `.git/`).
4. Server starten.

Ältere Daten werden beim Laden automatisch angepasst. Die Versionsnummer steht in der Seitenleiste und unter „Mehr“, Änderungen in `CHANGELOG.md`.

## Aussehen anpassen

Unter „Mehr“ → Aussehen: Name der App, Hauptfarbe, Menüfarbe, sechs Pflanzenfarben und ein eigenes Logo. Sehr helle Farben werden für die Lesbarkeit automatisch abgedunkelt. Hell- und Dunkelmodus folgen dem Gerät.

## Git

Im Repository liegt nur der Programmcode. Die `.gitignore` ist eine Erlaubnisliste: Alles, was nicht ausdrücklich freigegeben ist, wird ignoriert, also `data/`, Fotos, Exporte, ZIP-Dateien, Systemdateien wie `.DS_Store` und Notizen. Neue Programmdateien müssen dort freigegeben werden.

    git init
    git add .
    git status     # vor dem ersten Commit prüfen: kein data/, keine Bilder
    git commit -m "Erste Version"

`beispiel.json` enthält erfundene Werte und darf nie mit eigenen Daten überschrieben werden. Noch sicherer liegen die Daten außerhalb des Projekts (`DATA_DIR`). Die `.gitignore` ersetzt kein Backup, und `git clean -x` löscht auch ignorierte Dateien wie `data/`.

## Projektstruktur

    server.js            Server: Daten, Fotos, Sicherung, Passwort
    beispiel.json        erfundene Beispieldaten
    package.json         Version (einzige Quelle) und Startbefehl
    public/
      index.html         Rahmen und Menü
      style.css          Struktur und Layout
      theme.css          Look und Effekte
      app.js             Grundfunktionen, Eintrag, Tagebuch, Verlauf, Stammdaten
      design.js          Name, Logo, Farben
      aufgaben.js        Erinnerungen und Regeln
      pflanzen.js        Pflanzen und Ernte
      zucht.js           Sorten, Bestäubungen, Pollen, Saatgut, Stammbaum
      zuchtplaner.js     Selektion, Planer, Linien
      sorten.js          Sortenverwaltung
      vergleich.js       Durchgangsvergleich
      auswertung.js      Ertrag und Kennzahlen
      fotos.js           Fotogalerie
      tabelle.js         Tagebuch als Tabelle
      export.js          CSV, Bericht, Sicherung, Import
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
