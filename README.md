# GrownLog

## Start (PC)
1. Node.js installieren (Version 18 oder neuer)
2. Im Ordner: `node server.js`
3. Browser: http://localhost:8080

Handy im selben WLAN: `http://<IP-des-PCs>:8080` (Windows fragt ggf. nach der Firewall: nur "privates Netzwerk" erlauben).

Optional mit Passwort (Benutzername beliebig):
- Linux/Pi: `PASSWORT=geheim node server.js`
- PowerShell: `$env:PASSWORT="geheim"; node server.js`

Die Verbindung ist unverschlüsselt (HTTP). Keine Portfreigabe ins Internet, unterwegs nur per VPN.

## Daten
- `data/daten.json`  alle Einträge
- `data/fotos/`      Fotos (verkleinert auf max. 1600 px, ohne Metadaten)
- `data/papierkorb/` aussortierte Fotos (über „Mehr“ → Datenprüfung)
- `data/backups/`    ein Stand pro Tag mit Änderungen (ohne Fotos, liegt auf demselben Datenträger!)

Backup: Ordner `data/` auf ein anderes Medium kopieren.
Entfernte oder gelöschte Fotos bleiben in `data/fotos/` liegen.

## Raspberry Pi (Autostart)
Ordner samt `data/` nach `/home/pi/grownlog` kopieren, dann `/etc/systemd/system/grownlog.service`
(Benutzer und Pfade anpassen):

    [Unit]
    Description=GrownLog
    After=network.target

    [Service]
    User=pi
    WorkingDirectory=/home/pi/grownlog
    ExecStart=/usr/bin/node server.js
    Restart=always

    [Install]
    WantedBy=multi-user.target

Aktivieren: `sudo systemctl enable --now grownlog`

Schriften: Source Sans 3 und Bricolage Grotesque (SIL Open Font License), liegen lokal in `public/fonts/`.

## Git
Im Repository liegt nur der Programmcode. `.gitignore` ist eine Erlaubnisliste: alles, was nicht ausdrücklich
freigegeben ist (also `data/`, Fotos, Exporte, ZIPs, Notizen ...), wird ignoriert. Neue Programmdateien müssen dort ergänzt werden. `beispiel.json` enthält erfundene Werte: nie mit eigenen Daten überschreiben.

    git init
    git add .
    git status        # vor dem ersten Commit prüfen: kein data/, keine Bilder
    git commit -m "Erste Version"

Noch sicherer liegen die Daten außerhalb des Projekts:
`DATA_DIR=/home/pi/grownlog-daten node server.js` (im systemd-Dienst: `Environment=DATA_DIR=...`).
`.gitignore` ersetzt kein Backup, und `git clean -x` löscht auch ignorierte Dateien wie `data/`.

## Update von einer älteren Version
Server stoppen, den neuen Ordner `grownlog/` anlegen, den alten Ordner `data/` hineinkopieren (bei Git zusätzlich `.git/`), Server starten.
Alte Daten werden beim Laden automatisch angepasst: „Fill“-Einträge werden zu „Zulauf“, der alte Standardname verschwindet.

## Sicherung und Export
Unter „Mehr“: komplette Sicherung als ZIP (Daten und alle Fotos), CSV-Dateien, druckbarer Bericht. Die automatischen Tagessicherungen in `data/backups/` enthalten keine Fotos.
