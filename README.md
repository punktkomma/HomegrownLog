# GrownLog

Privates Anbautagebuch für Autoflowers. Läuft lokal auf dem PC oder einem Raspberry Pi, ohne Datenbank, ohne Abhängigkeiten und ohne Internetverbindung. Bedienbar am PC und am Handy.

## Funktionen

| Bereich | Inhalt |
|---|---|
| Tagebuch | Einträge als Karten oder Tabelle, Wochenübersicht, Erinnerungen und Regeln („nach 7 Tagen ohne Auffüllen pH prüfen“) |
| Eintrag | Ansatz mit Rezept und Dosis pro Liter, Nachdosieren, Gießen, Zulauf, Messung, Training, Problem, Wartung, Meilenstein, Notiz, Fotos, Rezeptvorlagen |
| Verlauf | Diagramme je Durchgang, Durchgangsvergleich, Fotogalerie mit Zeitraffer, Auswertung (Ertrag, g pro Tag, g pro Liter, g pro Watt, Noten) |
| Pflanzen | Übersicht und Detailseite, Umzüge zwischen Schränken, Ernte mit Nass- und Trockengewicht und Bewertung |
| Sorten | Sortenverwaltung mit Abstammung (Mutter, Vater, Generation), Züchter, Soll-Tagen und Herstellerangaben, Archiv |
| Saatgut | Chargen mit Samenart, Herkunft, Eltern, Generation, Menge, Keimtest, Entnahmen und berechnetem Bestand |
| Mehr | Aussehen (Name, Logo, Farben), Produkte, Schränke, Export, Sicherung, Datenprüfung |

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
| `PASSWORT` | Passwortschutz (Benutzername beliebig) | aus |
| `DATA_DIR` | Ordner für alle Daten | `./data` |

Beispiele: `PASSWORT=geheim node server.js` (Linux/Pi), `$env:PASSWORT="geheim"; node server.js` (PowerShell).

## Zugriff mit dem Handy

Handy und PC im selben WLAN: `http://<IP-des-PCs>:3470`. Windows fragt beim ersten Start nach der Firewall, erlaube nur das private Netzwerk.

Die Verbindung ist unverschlüsselt (HTTP). Keine Portfreigabe ins Internet, unterwegs nur per VPN.

## Daten und Sicherung

Alles liegt im Ordner `data/` (oder in `DATA_DIR`):

| Pfad | Inhalt |
|---|---|
| `daten.json` | alle Einträge, Pflanzen, Sorten, Saatgut und Einstellungen |
| `fotos/` | Fotos, verkleinert auf höchstens 1600 px und ohne Metadaten wie GPS |
| `backups/` | ein Stand pro Tag mit Änderungen, ohne Fotos und auf demselben Datenträger |
| `papierkorb/` | aussortierte Fotos, Löschen von Hand |

Sicherung: Unter „Mehr“ gibt es eine ZIP-Datei mit Daten und allen Fotos. Wiederherstellen: Server stoppen, ZIP entpacken, `daten.json` und den Ordner `fotos` nach `data/` legen, Server starten. Alternativ den Ordner `data/` kopieren.

Zwei PCs oder Geräte gleichzeitig zu benutzen ist möglich. Der Server meldet einen Konflikt, statt Änderungen zu überschreiben.

Die Datenprüfung unter „Mehr“ findet und behebt kaputte Verweise und Zahlen, die als Text gespeichert sind. Unbenutzte Fotos lassen sich dort in den Papierkorb verschieben.

## Raspberry Pi einrichten

Gedacht für Raspberry Pi OS (Lite reicht), auf echter Pi-Hardware noch nicht getestet. Der Server braucht nur Node.js 18 oder neuer. Standardport ist `3470`.

**1. Node.js installieren**

    sudo apt update
    sudo apt install -y nodejs
    node -v

Zeigt `node -v` weniger als Version 18, Node.js von nodejs.org oder per NodeSource installieren.

**2. Programm kopieren**

Den entpackten Ordner `grownlog` nach `/home/pi/grownlog` kopieren, zum Beispiel per `scp -r grownlog pi@raspberrypi.local:/home/pi/`. Die Daten bleiben in `/home/pi/grownlog/data/`. Wer sie getrennt halten will, setzt `DATA_DIR` (siehe unten).

**3. Testlauf**

    cd /home/pi/grownlog
    PASSWORT=meinpasswort node server.js

Am PC im selben WLAN `http://raspberrypi.local:3470` öffnen, oder `http://<IP-des-Pi>:3470`. Die IP zeigt `hostname -I`. Mit Strg+C beenden.

**4. Autostart (systemd)**

`/etc/systemd/system/grownlog.service` anlegen (Benutzer und Pfade anpassen):

    [Unit]
    Description=GrownLog
    After=network-online.target
    Wants=network-online.target

    [Service]
    User=pi
    WorkingDirectory=/home/pi/grownlog
    ExecStart=/usr/bin/node server.js
    Environment=PORT=3470
    Environment=PASSWORT=meinpasswort
    # Environment=DATA_DIR=/home/pi/grownlog-daten
    Restart=always
    RestartSec=3

    [Install]
    WantedBy=multi-user.target

Dann:

    sudo systemctl daemon-reload
    sudo systemctl enable --now grownlog
    systemctl status grownlog
    journalctl -u grownlog -f

Den Pfad von Node zeigt `which node`. Passt er nicht zu `/usr/bin/node`, `ExecStart` anpassen.

**Hinweise**

- Nur im Heimnetz nutzen und den Port nicht im Router nach außen freigeben. Das Passwort schützt vor Mitbenutzern im WLAN, ersetzt aber keine Verschlüsselung.
- Eine feste IP oder Reservierung im Router sorgt dafür, dass Handy-Lesezeichen und QR-Codes der Etiketten gültig bleiben.
- Sicherung: unter „Mehr“ die ZIP-Datei laden oder `data/` per `scp` kopieren.
- Update: `sudo systemctl stop grownlog`, neuen Programmordner kopieren, `data/` behalten, `sudo systemctl start grownlog`.
- Port ändern: `PORT` in der Service-Datei setzen und neu starten.

## Addons (Mehr → Erweiterungen)

- **Photoperiodische Sorten:** schaltet den Typ „Photoperiodisch“ bei der Sorte frei.
- **Saatgut-Etiketten mit QR-Code:** druckt Etiketten (50 × 25, 70 × 35 oder 90 × 45 mm) mit Sorte, Generation, Eltern, Charge, Menge und Lagerort. Der QR-Code öffnet die Saatgutseite. Dafür GrownLog über die Adresse im Heimnetz öffnen (nicht `localhost`), sonst zeigt der QR-Code auf `localhost`. Knöpfe erscheinen unter Saatgut, wenn das Addon an ist. Pro Saatgut stellst du ein, wie viele Etiketten gedruckt werden (1 bis 99). Auswahl und Anzahl werden nicht gespeichert.

## Update

1. Server stoppen.
2. Neuen Programmordner entpacken.
3. Den alten Ordner `data/` hineinkopieren (bei Git zusätzlich `.git/`).
4. Server starten.

Ältere Daten werden beim Laden automatisch angepasst. Hell/Dunkel stellst du unten im Menü oder unter „Mehr“ ein (pro Gerät). Die Versionsnummer steht in der Seitenleiste und unter „Mehr“ (nach einem Update den Server neu starten, sonst erscheint eine Warnung), Änderungen in `CHANGELOG.md`.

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
    package.json         Version des Servers und Startbefehl
    public/version.js    Version der Programmdateien (bei Updates beide gleich halten)
    public/modus.js      Hell/Dunkel-Umschaltung (pro Gerät)
    public/
      index.html         Rahmen und Menü
      style.css          Struktur und Layout
      theme.css          Look und Effekte
      app.js             Grundfunktionen, Eintrag, Tagebuch, Verlauf, Stammdaten
      design.js          Name, Logo, Farben
      aufgaben.js        Erinnerungen und Regeln
      pflanzen.js        Pflanzen und Ernte
      sorten.js          Sortenverwaltung
      etiketten.js       Addon Etiketten
      qr.js              QR-Code-Erzeugung
      saatgut.js         Saatgutverwaltung, Entnahmen, Bestand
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
