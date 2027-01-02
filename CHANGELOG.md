# Änderungen

## 3.27.0

- Tagebuch-Tabelle, Bequem und Kompakt unterscheiden sich jetzt deutlich. Vorher war der Unterschied kaum sichtbar, und mit „Tage ohne Eintrag anzeigen“ wirkte die Umschaltung gar nicht (die Leerzeilen hatten feste Höhe).
  - Bequem: bis zu drei Vorschaubilder je Eintrag (Antippen öffnet die Großansicht mit den Fotos dieses Eintrags), Notizen und Rezepte vollständig, luftige Zeilen.
  - Kompakt: eine Zeile je Eintrag (ca. 30 px statt bis zu 500 px), lange Texte mit Auslassung, keine Bilder, Leerzeilen nur 26 px hoch.
  - Die Spalte „Je Pflanze“ ist in Bequem breiter und damit deutlich niedriger (vorher bis 514 px hohe Zeilen). Pflanzen- und Notizspalte brechen um statt die Tabelle zu sprengen.
  - „Woche N“ bleibt beim seitlichen Scrollen sichtbar.
- Schnellknöpfe im Tagebuch: neu „Ansatz“ (Hauptknopf, springt ins Literfeld), daneben „Messung“ und „Foto“ (kurze Namen, damit sie am Handy einzeilig bleiben).
- Ansatz-Formular: „Rezept übernehmen“ (Letztes Rezept und Vorlagen) steht beschriftet vor dem Literfeld statt als loser Knopf daneben. Das Feld „Warum geändert?“ heißt bei Ansatz „Was ist anders als beim letzten Ansatz? (optional)“, bei Korrektur „Warum korrigiert? (optional)“.
- Neuer Test `test42` (dunkel).

## 3.26.2

Prüfung nach den Apple Human Interface Guidelines (Touch, Lesbarkeit, Sicherheitsränder), gemessen an allen Seiten am Handy.

- Eingabefelder hatten 14 px Schrift. iPhone-Safari zoomt dann beim Antippen eines Feldes die ganze Seite heran. Am Handy und an Touch-Geräten sind es jetzt 16 px.
- Tippflächen: Knöpfe waren 40–42 px hoch, Apple verlangt mindestens 44. Auf Touch-Geräten sind jetzt alle Knöpfe, Symbolknöpfe in Tabellenzeilen, Auswahlschalter und Kontrollkästchen mindestens 44 px. Mit der Maus bleibt es kompakt (42 px).
- Kürzel in Tabellenköpfen (Auswertung, Wochen usw.) haben eine 44 px hohe unsichtbare Tippfläche für die Erklärung.
- Querformat: Seitenrand und Tab-Leiste berücksichtigen den Sicherheitsbereich (Notch).
- Eintragstypen am Handy in 3 statt 4 Spalten („Meilenstein“ stieß an den Rand). Datum und Uhrzeit stehen nebeneinander.
- Pflanzenwahl: der farbige Streifen links hatte die falsche Farbe (grau) und erschien als Halbmond. Jetzt in Pflanzenfarbe, ausgewählt ganz gefüllt.
- Schwebende Speichern-Leiste: dahinterliegender Text schien durch, jetzt fast deckend.
- Neuer Test `test41` (dunkel, Touch).

## 3.26.1

Bugsuche. Geprüft wurden Server (Pfade, kaputte Daten, Foto-Upload), alle Seiten in Hell und Dunkel bei drei Breiten, eingeschleuster HTML-Text, lückenhafte Daten, Konflikt zwischen zwei Geräten und Exporte. Gefunden und behoben:

- Das Eintragsformular nahm unsinnige Werte an (Höhe −3 cm oder 99999 cm, pH 15, Runoff-pH 77). Jetzt gibt es eine Plausibilitätsprüfung mit Hinweis am Feld: Höhe über 0 bis 400 cm, pH 0–14, EC 0–10, Temperatur, Luftfeuchte, Liter und Mengen in sinnvollen Grenzen.
- Datumsangaben wie 01.01.0001 wurden angenommen. Erlaubt sind jetzt nur die Jahre 2000–2099 (Eintrag, Keimdatum, Saatgut, Erinnerungen und beim Import der Datenprüfung).
- Das Erntedatum konnte vor dem Keimdatum liegen. Das wird jetzt abgelehnt.
- Kein Fehler gefunden bei: HTML im Namen oder in Notizen (wird überall als Text angezeigt), fehlenden Feldern in alten Daten, Pfad-Tricks am Server, Foto-Upload mit falschem Inhalt, gleichzeitigem Speichern auf zwei Geräten (die Eingabe bleibt erhalten).
- Neuer Test `test40` (dunkel, Handy).

## 3.26.0

Bedienung am Handy und im Tagebuch.

- Schnelleintrag: Auf dem Tagebuch gibt es die Knöpfe „Höhe messen“ und „Foto hinzufügen“. Sie öffnen den Eintrag mit Datum, Uhrzeit und Pflanze schon gesetzt (die gewählte Pflanze, sonst alle aktiven) und springen ins Höhenfeld bzw. zur Fotoauswahl.
- Pflanzen-Kacheln zeigen, wann zuletzt gemessen wurde („gemessen vor 3 Tagen“). Sie zeigen auch Phase, Tag und Woche sowie die letzte Höhe, wie bisher.
- Diagramme: Ein Tipp (oder Mauszeiger) auf einen Punkt zeigt Pflanze, Tag und Wert in der Sprechblase. Vorher ging das nur mit dem Browser-Tooltip, der am Handy nie erscheint.
- Tagebuch-Tabelle: Zeilenabstand „Bequem/Kompakt“ (wird gemerkt) und die Datumsspalte bleibt beim seitlichen Scrollen stehen.
- Die Leerzustände (keine Pflanze, keine Sorte, kein Verlauf) waren schon vorhanden und sagen, was zu tun ist. Geprüft mit komplett leeren Daten, ohne Änderung.
- Neuer Test `test39` (dunkel, Computer und Handy mit Touch).

## 3.25.0

Vier Fehler aus der Praxis behoben.

- Lightbox: Klicks in die Mitte der Symbole (Weiter, Zurück, Schließen, Kopieren, Abspielen) taten nichts, nur der Knopfrand reagierte. Jetzt reagiert der ganze Knopf.
- Pflanzen-Kacheln im Tagebuch: Bei einer geernteten Pflanze (ohne Fortschrittsbalken) hing die Verlauflinie in der Mitte der Kachel, darunter blieb eine Lücke. Die Linie sitzt jetzt bei allen Kacheln unten.
- „Suchen und sortieren“ in den Fotos ist ein Knopf mit Symbol, gleich hoch wie die anderen (42 px). „aktiv“ erscheint sofort, sobald gesucht oder sortiert wird. Das aufgeklappte Feld steht unter dem Knopf.
- H₂O₂: am Handy wurde der Name in der Zutatenliste auseinandergerissen („H 2 O 2“), in der Tabellenspalte „Rezept“ fehlte die Tiefstellung. Beides korrigiert, die Tiefstellung ist etwas ruhiger.
- Neuer Test `test38` (dunkel, Computer und Handy).

## 3.24.0

Aufräumen ohne sichtbare Änderung. Geprüft mit einem Pixelvergleich aller Seiten (dunkel und hell, Computer und Handy, Beispieldaten und große Daten) vor und nach dem Umbau: `tests/pixel.py`.

- `app.js` (823 Zeilen) ist in sechs Dateien geteilt: `app.js` (Grundfunktionen), `eintrag.js`, `tagebuch.js`, `diagramme.js`, `mehr.js` und `rahmen.js` (Seitenwechsel und alle Ereignisse, wird zuletzt geladen). Am Verhalten ändert sich nichts.
- CSS: überschriebene und doppelte Angaben entfernt, tote Regeln gelöscht, die Knopf-Regeln an einer Stelle gebündelt (vorher drei Blöcke), die Tricks mit doppelten Klassen (`.ik-nur.ik-nur`) entfallen, die Tabellen- und Kopfzeilen-Regeln sowie die Farbvariablen zusammengefasst.
- Neu: `tests/pixel.py` nimmt Bildschirmfotos aller Seiten auf und vergleicht zwei Läufe. Gehört nicht zu `npm test`, weil es nur vor und nach Umbauten am Aussehen nötig ist.

## 3.23.0

- Problemverlauf: Probleme haben einen Status (offen oder gelöst), ein Lösungsdatum und eine Notiz „Was hat geholfen?“. Im Tagebuch zeigt die Karte den Status und bei offenen Problemen den Knopf „Gelöst“ (öffnet das Formular mit Lösungsfeld). Gelöste lassen sich wieder öffnen.
- „Seitdem n Einträge“: Unter jedem Problem stehen die Einträge derselben Pflanzen danach, bis zur Lösung (offen: bis heute).
- Neue Karte „Offene Probleme“ in der Seitenspalte, mit einem Klick auf Gelöst. Die Tabelle zeigt den Status in der Spalte Art.
- Bisherige Probleme gelten nach der Umwandlung als gelöst (Datenversion 2), sonst stünden alle alten als offen da.
- Datenversion: `daten.json` trägt jetzt `schema`. Ältere Daten werden beim Start und beim Import automatisch umgewandelt, der alte Stand liegt vorher als `vor-migration-v…` in `backups/`. Daten einer neueren Version werden nie überschrieben (Server startet nicht, Import wird abgelehnt). Regeln in `migration.js`.
- Vergleich: „Höhe im Mittel“ läuft nach der letzten Messung gestrichelt weiter.
- Tests: `test37` (Problemverlauf), neue API-Tests für Migrationen.

## 3.22.0

- Tagebuch, Kopfzeile: Umschalter Karten/Liste und die Durchgang-Auswahl stehen auf einer Linie mit der Überschrift. Die Beschriftung „Durchgang“ über dem Feld entfällt (bleibt für Screenreader und als Tooltip).
- Tagebuch, Seitenspalte („Zu tun“) schmaler: 270 statt 330 px. Die Einträge links bekommen mehr Platz.
- Ansatz-Einträge: Die Zutaten stehen in einem festen Raster, Produkt links, Menge rechts ausgerichtet, statt in einer frei umbrechenden Zeile.
- Verlauf, Höhe: Keine neue Messung heißt „Höhe unverändert“. Im Diagramm läuft der letzte Wert gestrichelt weiter bis heute bzw. zum Erntetag, Punkte gibt es nur bei echten Messungen. In der Wochentabelle zeigt die Spalte „cm“ weiter die letzte bekannte Höhe. Der Zuwachs je Woche bleibt ohne Messung leer, weil er sich nicht belegen lässt.
- Spaltenköpfe gekürzt in Wochen, Phasen, Auswertung (Pfl., Ø g, Σ g, g/Tag, g/L …) und in der Tagebuch-Tabelle (Pfl., L, W-EC, Je Pfl. …).
- Tooltips repariert: eigene Sprechblase statt Browser-Tooltip. Sie erscheint bei Maus, Tastaturfokus und Antippen am Handy, bleibt im Fenster und schließt mit Escape oder Tippen daneben. Neue Hilfsfunktion `kopfTip` in `ui.js` für alle Tabellenköpfe (Test `test36`).
- Test `test36` (Kopfzeile, Spalte, Zutaten-Raster, Höhe, Tooltips mit Maus, Tastatur und Touch).

## 3.21.0

- Sorten, Saatgut und Entnahmen sind am Handy keine Breittabellen mehr, sondern Karten: Name oben, darunter die Werte mit Beschriftung (Test `test35`).
- „Zu tun“: Erledigt und Löschen sind Icon-Knöpfe im Knopfsystem (32 px, am Handy 40 px). Die alten Sonderknöpfe (Kästchen, ×) entfallen.
- Warnung bei ungespeicherten Änderungen: Wer in einem Formular etwas ändert und die Seite wechselt, zurückgeht oder das Fenster schließt, wird gefragt. Nach Speichern, Anlegen oder Löschen kommt keine Frage. Der Entwurf unter „Neuer Eintrag“ bleibt wie bisher erhalten und braucht keine Warnung.
- Das Formular „Entnahme“ heißt jetzt auch „Anlegen“ und steht in der Aktionsreihe.
- Tests: test33 und test34 prüfen jetzt wirklich eine Saatgut-Detailseite (vorher die Liste).

## 3.20.0

- Speichern-Knöpfe überall nach denselben Regeln (Test `test34`):
  - Beschriftung: „Speichern“ für Bestehendes, „Anlegen“ für Neues. Die bisherigen Varianten (Änderungen speichern, Ernte speichern, Sorte speichern, Aussehen speichern, Erinnerung speichern, Regel anlegen, Eintrag speichern, Pflanze anlegen …) entfallen. Der Abschnittstitel sagt, was gespeichert wird.
  - „Speichern“ ist grau und gesperrt, bis im Formular etwas geändert wurde. „Anlegen“ bleibt immer aktiv, damit Hinweise zu Pflichtfeldern erscheinen.
  - Ort: immer in einer Aktionsreihe am Ende des Formulars, links. Löschen steht abgesetzt rechts.
  - Listenzeilen unter Mehr → Stammdaten haben wieder „Speichern“ als Text (nicht als Icon), die vielen Knöpfe sind im Ruhezustand grau.
  - Der Eintrag-Formular-Knopf heißt jetzt „Speichern“.

## 3.19.0

- Knopfsystem vereinheitlicht und mit einem Test abgesichert (`test33`: gleiche Höhe und Linie in jeder Reihe, auf allen Seiten, Desktop und Handy):
  - Alle Knöpfe sind 42 px hoch, Haupt unterscheidet sich nur durch die Farbe (vorher 46 px). 32 px nur für Zeilenaktionen in Tabellen und Karten.
  - Speichern und Anlegen eines Formulars: Haupt, Text. In Listenzeilen (Mehr → Stammdaten) Speichern und Löschen als Icons in gleicher Größe.
  - Löschen und Entfernen mit Text sind einheitlich rot umrandet (vorher teils ohne die Standardform und 2 px niedriger).
  - „Jetzt aufräumen“ nicht mehr als Sondergröße.
- Großansicht für Fotos neu aufgebaut: alle Bedienelemente 44 px hoch und auf einer Linie. Zurück, Abspielen und Weiter als verbundene Icon-Gruppe, Tempo als Auswahl daneben, Kopieren und Speichern als Icons.

## 3.18.2

- Icons überarbeitet: Satz von Lucide (ISC-Lizenz) statt selbst gezeichneter Icons, auch in der Navigation.
- Weniger Doppelungen: Bekannte Aktionen sind nur noch Icon mit Tooltip (Bearbeiten, Löschen, Umbenennen, Wiederherstellen, Wieder einblenden, Kopieren, Abspielen, Karten/Tabelle). Icon plus Text haben nur noch „Eintrag für diese Pflanze“, „Bericht als PDF“, „Drucken oder als PDF speichern“ und „Zurück“. Speichern, Anlegen und alle übrigen Knöpfe sind wieder reiner Text.

## 3.18.1

- Wochen- und Phasentabelle: Spaltenköpfe in Gruppen (Wasser, Nährlösung, Wachstum, Runoff) mit kurzen Namen und Einheiten. Die ganze Bezeichnung steht im Tooltip. Die Handy-Karten zeigen weiter die ausgeschriebenen Namen.

## 3.18.0

- Icons an den Aktionen: Hauptaktionen (Eintrag, Speichern, Bericht, Drucken, Zurück, Blüte beginnt heute …) mit Icon und Text. Aktionen in Tabellen und Listen (Bearbeiten, Löschen, Wiederherstellen, Foto entfernen, Eintrag anlegen) nur als Icon, mit Tooltip und Namen für Screenreader. Umschalter Karten/Tabelle mit Icon. Löschen-Icons sind rötlich.
- Tagebuch-Tabelle am Handy (bis 640 px Breite): Jeder Eintrag ist eine Karte mit Datum, Art, Pflanzen und Liter, EC, pH. Rezept, Je Pflanze, Notiz und Fotos klappen per Pfeil oder Antippen auf, der Zustand bleibt beim Neuzeichnen erhalten. Tage ohne Eintrag sind schmale Zeilen mit „+“. Am PC bleibt die volle Tabelle.
- Wochen- und Phasenauswertung am Handy als Wertekarten statt breiter Tabelle.
- Neu: `ui.js` (Icons, Beschriftung der Kartentabellen), Test `test32` und Tabellenansicht in der Barrierefreiheitsprüfung.

## 3.17.0

- Wochenauswertung (Verlauf → Wochen) rechnet jetzt unabhängig vom Rhythmus:
  - Zuwachs: cm je Tag zwischen den echten Messtagen, hochgerechnet auf die Woche. Eine Woche ohne Messung wird aus der Messung davor und danach berechnet und mit „≈“ markiert. Vor der ersten und nach der letzten Messung steht kein Wert.
  - Wasser: neue Spalte „Liter je Pflanze und Tag“. Ein Ansatz zählt bis zum nächsten Ansatz (höchstens 10 Tage), ein Ansatz für mehrere Pflanzen anteilig je Pflanze. Die Summe bleibt als Spalte „Liter gesamt“.
  - Ø EC und Ø pH sind nach Litern gewichtet.
  - Jüngere Pflanzen zählen erst ab ihrer eigenen Keimung.
  - Wochen mit weniger als 7 Tagen sind blass, zeigen „x von 7 Tagen“ und haben keinen Pfeil. Die Pfeile vergleichen mit der letzten vollständigen Woche.
- Neu: Auswertung nach Phase (Wuchs, Blüte, Spülung) über jede Pflanze mit ihren eigenen Daten: Blüte ab Blütedatum, Spülung ab Meilenstein „Spülen begonnen“.
- Die Rechenregeln stehen in `rechnen.js` und haben eigene Tests (`tests/rechnen.test.js`).

## 3.16.0

- Tabellenansicht: Der Text zu Prognosen („Ernte nach Soll: …“) steht jetzt in der Spalte Notiz. In „Art“ steht nur noch „Prognose“ oder „Heute“. Die Zeile bleibt einzeilig.
- Fotos: Suchen und Sortieren in der Galerie sind eingeklappt, ebenso das Feld „Dateiname im Archiv“ in der Fotoliste im Eintrag-Formular. Ist eine Suche oder Sortierung aktiv, bleibt das Suchfeld offen.
- Bericht je Pflanze (PDF): Auf der Pflanzenseite „Bericht als PDF“ oder unter Mehr → Export eine Pflanze wählen. Enthält Kennzahlen, Stammdaten, Höhenverlauf, EC und pH der Ansätze, alle Einträge dieser Pflanze und die Fotos (abschaltbar). Speichern über Drucken → „Als PDF speichern“.
- Zielwerte stehen nicht mehr unter „Mehr“, sondern im Verlauf bei den pH- und EC-Diagrammen. Die Karte zeigt, wie viele Werte im Bereich liegen, und lässt den Bereich ändern.

## 3.15.0

- „Mehr“ ist gegliedert: Aussehen, Erweiterungen, Zielwerte, Stammdaten, Export, Sicherung und Prüfung, Daten löschen. Oben eine Sprungleiste. Das Löschen steht jetzt ganz unten in einem eigenen Abschnitt.
- Lesbarkeit: Nichts mehr unter 13 px (Zählpunkt am Menü ausgenommen), Menübeschriftung am Handy 13 px, Nebentexte im Dark-Mode etwas heller.
- Keine Silbentrennung mehr in fetten Zeilen, Titeln, Aufgaben, Kennzahlen und Tabellenköpfen.

## 3.14.0

- Tests im Projekt: `npm test` (API-Tests nur mit Node, Browser-Tests mit Python und Playwright, Details im README). Jeder Test läuft mit frischem Server und eigenem Datenordner.
- Knopfsystem: drei Größen (Normal 42, Haupt 46, Klein 32 px) mit einer Schrift, überall gleich. Vorher gab es sieben Höhen und vier Schriftgrößen.
- Großansicht der Fotos neu aufgebaut: Titel und Schließen oben, darunter Zurück/Weiter als Paar und Zeitraffer mit Tempo als Gruppe, unten Dateiname mit Kopieren und Speichern. Am Handy zweispaltig und volle Breite.
- Fotos im Eintrag-Formular: Liste statt Kachelwand (Vorschau, Pflanze, Dateiname, Entfernen in einer Zeile), eigener Knopf „Fotos auswählen“.
- Tagebuch: Karten/Tabelle-Schalter im Kopf neben dem Durchgang.

## 3.13.1

- Defekte `daten.json` beim Start: GrownLog beendet sich nicht mehr, sondern legt die defekte Datei als `daten.defekt-<Zeit>.json` zur Seite und spielt den neuesten gültigen Stand aus den Sicherungen zurück. Ein Hinweis steht auf der Seite „Sicherung“. Gibt es keine gültige Sicherung, bleibt es bei der Fehlermeldung.
- Speichern schreibt die Datei vor dem Umbenennen auf den Datenträger (fsync), das schützt bei Stromausfall, vor allem auf SD-Karten.
- Beim Speichern werden doppelte IDs abgelehnt.

## 3.13.0

- Löschen ohne Rückfrage, dafür mit „Rückgängig“ (neun Sekunden lang): Einträge, Pflanzen samt Einträgen, Saatgut, Sorten, Regeln, Erinnerungen, Entnahmen, Stammdaten, Design zurücksetzen. Rückfragen bleiben nur dort, wo nichts rückgängig zu machen ist (Sicherung löschen, alle Daten löschen, Wiederherstellen, Zusammenlegen).
- Eintrag-Formular: Fehler erscheinen direkt am Feld (markiert, mit Text, Fokus springt hin), Enter in einem Zahlen- oder Datumsfeld speichert, Typ und Pflanzenauswahl des letzten Eintrags sind vorbelegt.
- Durchgang, Pflanzenfilter, Art-Filter und Verlauf-Reiter bleiben nach Neuladen erhalten.
- Leerzustände: Tagebuch, Verlauf, Bericht und Etiketten sagen jetzt, was als Nächstes zu tun ist. Ein Filter ohne Treffer hat „Filter zurücksetzen“.
- Keine Verbindung beim Start: eigene Seite mit „Erneut versuchen“. Beim Speichern ohne Verbindung bleiben die Eingaben stehen.

## 3.12.0

- Sicherungen wachsen nicht mehr unbegrenzt: 14 Tage täglich, 8 Wochen wöchentlich, 12 Monate monatlich (jeweils der älteste Stand der Woche/des Monats fällt weg, der neueste bleibt), eigene Sicherungen die letzten 10, Stände vor einer Wiederherstellung die letzten 5. Zusätzlich Obergrenze `BACKUP_MAX_MB` (Standard 200), dann fällt das Älteste weg. Aufgeräumt wird beim Start und nach jedem Speichern.
- Eigene Seite „Sicherung“ (Mehr → Sicherung): Status, „Jetzt sichern“, ZIP/JSON herunterladen, Stände nach Täglich/Wöchentlich/Monatlich/Eigene/Vor Wiederherstellung gruppiert, Wiederherstellen, Löschen eigener Stände, „Jetzt aufräumen“, Import aus Datei.

## 3.11.0

- Dunkel ist jetzt der Standard. Hell und „Automatisch“ bleiben unter „Mehr“ wählbar.
- Fotos merken den Originaldateinamen (neue Uploads). Der Name erscheint unter jeder Miniatur und in der Großansicht, lässt sich dort kopieren und beim Speichern wieder verwenden. Bei älteren Fotos trägst du ihn im Eintrag nach. Die Fotosuche filtert nach Dateiname, die CSV „Einträge“ enthält eine Spalte „Foto-Dateinamen“.
- Pflanzenseite: neue Foto-Galerie mit Tag und Datum, Suche und Sortierung, Großansicht mit Blättern, Zeitraffer und Wischen. Verlauf → Fotos nutzt dieselbe Galerie.
- Sorten-Seite: Abstände zwischen Tabellen, Stammdaten und Knöpfen, Kennzahlen in 3 × 2, lange Angaben (Aroma) kompakt.
- Etiketten: QR-Code ein- und ausschaltbar, ohne Anzahl Samen, Generation groß, dazu Monat und Jahr (aus dem Datum des Saatguts).

## 3.10.0

- Verlauf: senkrechte Marken für Blüte und Ernte (tatsächlich oder nach Soll) und „heute“, Runoff-Mittel in den EC- und pH-Diagrammen, Achsenbeschriftung mit passender Nachkommastellenzahl.
- Neu unter „Mehr“: Zielwerte für pH und EC, im Diagramm als grünes Band.
- Neuer Reiter Verlauf → Wochen: Tabelle je Woche seit Keimung (Phase, Einträge, Liter, Ø EC und pH mit Veränderung zur Vorwoche, Höhe, Zuwachs, Runoff) und Balkendiagramme für Liter, Zuwachs und EC.
- Sicherung: Liste der Tagessicherungen mit „Wiederherstellen“, ZIP mit Fotos hochladen und zurückspielen. Vor jeder Wiederherstellung wird der aktuelle Stand abgelegt (die letzten 10 bleiben).
- Vergleich: sinnvoller Standard-Stichtag, Zahlen rechtsbündig. Mehr-Seite: Zielwerte in einer Reihe, Lesbarkeit des Berichtsknopfs.

## 3.9.1

- Tabellen überarbeitet: Datum und Wochentag in einer Zeile, kompakte Leertage, feste schmale Aktionsspalte rechts (bleibt beim Scrollen sichtbar, „Eintrag“ erscheint beim Darüberfahren), kein Silbentrennen, Art-Spalte umbricht Meilensteine.
- Auswertung: Spaltenköpfe umbrechen statt abgeschnitten zu werden, erste Spalte beschriftet und fixiert, Spalten ohne Werte entfallen.

## 3.9.0

- Hell/Dunkel-Button aus der Seitenleiste entfernt (Einstellung bleibt unter „Mehr“).
- Tagebuch: gewählte Spalten der Tabelle werden pro Gerät gemerkt.
- Durchgang lässt sich unter „Pflanzen“ für alle Pflanzen auf einmal umbenennen (auch Zusammenlegen); im Pflanzenformular schlägt das Feld vorhandene Durchgänge vor.
- Tagebuch, Pflanzen-Übersicht neu: Karte mit Farbbalken, Phase, Höhe, Zuwachs, Fortschritt bis zur Soll-Ernte und Verlauf. Hover, Fokus, Auswahl und Druck-Zustand überarbeitet.

## 3.8.0

- Seitenbreite auf maximal 1000 px begrenzt.
- „Neuer Eintrag“: Ansatz-Zeilen in sauberen Spalten (Name, Menge, Prozent, Liter), kompakte Felder für Datum, Uhrzeit, EC und pH.
- Tagebuch-Tabelle: kleinere Schrift, kein Fettdruck.
- Textdarstellung: Glättung, Kerning, Zeilenumbruch (balance/pretty), Schriften vorgeladen, im Dunkelmodus etwas kräftiger.
- Docker statt Raspberry-Pi-Anleitung: `Dockerfile`, `docker-compose.yml`, kurze README-Sektion.

## 3.7.0
- Diagramme füllen jetzt die ganze Kartenbreite. Vorher waren sie auf 760 px gedeckelt und standen links in der Karte. Die Zeichenfläche wird passend zur Seitenbreite berechnet, die Schrift bleibt überall gleich groß (14 px), die Tage stehen in sinnvollen Schritten unter der Achse (Tag 25, 30, 35 …) und es gibt vier statt drei Hilfslinien. Beim Drehen des Handys oder Ändern der Fensterbreite werden sie neu gezeichnet. Alle anderen Elemente wurden auf Breite geprüft, sie liegen alle bündig.
- Karten für Pflanzen und Sorten haben höchstens 3 Spalten (2 auf Tablets, 1 am Handy).
- Sorten: Die Generation (F1, BX1 …) sitzt als Plakette oben rechts im Bild, „archiviert“ oben links.
- Typografie überarbeitet: feste Schriftstufen (Seitentitel 1,9 bis 2,35 rem, Abschnitte 1,4 rem, Karten 1,15 rem, Nebentext 0,9 rem, Kleintext 0,81 rem), Zeilenabstand 1,55 im Fließtext, ein Abstandsraster 4/8/12/16/24/32 px, mehr Luft in Karten (20 × 22 px) und Tabellenzeilen, ruhigere Tabellenköpfe, einheitliche Abstände in Formularen, keine Silbentrennung in kleinen Meta-Zeilen.

## 3.6.0
- Einheitliche Seitenbreite: Alle Seiten (Tagebuch, Neuer Eintrag, Verlauf, Pflanzen, Sorten, Saatgut, Mehr, Etiketten, Bericht) sind jetzt gleich breit (1140 px). Vorher 900, 1100 und 1200 px. Die Produktzeilen im Ansatz-Formular bleiben schmal, damit Name und Eingabefeld nahe beieinander stehen.
- Pflanzenkarten: Der Status (aktiv, geerntet, abgebrochen) sitzt als Plakette oben im Bild, mit farbigem Punkt und lesbar auch auf hellen Fotos. Das Bild ist höher (210 statt 150 px). Das Medium steht nicht mehr bei den Fakten, sondern in der Zeile unter dem Namen (Sorte, Abstammung, Medium). Die Topfgröße bleibt bei den Fakten.
- Bericht zum Drucken: A4 mit Seitenzahl „Seite 1 von 2“, Kopfzeile mit Kennzahlen (Pflanzen, Zeitraum, Einträge, Liter, Ertrag), Pflanzentabelle mit Medium und Topf, Einträge nach Wochen gegliedert, Tabellenkopf auf jeder Seite wiederholt, Zeilen werden nicht zerschnitten, kleinere Diagrammschrift, ohne Schatten und Hintergrund. Immer hell, auch bei dunkler Darstellung. Der PDF-Dateiname enthält Durchgang und Datum.
- Dunkelmodus überarbeitet: Karten mit leichtem Verlauf und klareren Rändern, Eingabefelder besser erkennbar (Rand, Hover, Fokusring), hellerer Nebentext, gedämpfte Farbflächen im Tagebuch, tiefere statt pastellige Platzhalterbilder bei Pflanzen ohne Foto, Fotos leicht abgedunkelt, dezente Scrollleiste.
- Darstellungs-Knopf im Menü ohne Symbole (sie wurden nicht überall richtig angezeigt).

## 3.5.0
- Pflanze: neue Felder „Medium“ (Erde, Coco, Hydro, Living Soil, Steinwolle, Sonstiges) und „Topfgröße in Litern“ (Dezimalzahl, z. B. 7,5). Beides steht auf der Pflanzenkarte und im Formular, die Topfgröße wird geprüft (Zahl größer 0).
- Auswertung: neue Spalte „g pro L Topf“ (Trockengewicht geteilt durch Topfvolumen) sowie die Abschnitte „Nach Medium“ und „Nach Topfgröße“. Sie erscheinen, sobald mindestens eine geerntete Pflanze die Angabe hat.
- CSV-Export „Pflanzen und Ernte“ und „Auswertung“ enthalten Medium und Topf (L), die Auswertung zusätzlich „g pro L Topf“.
- Prüfung unter „Mehr“ meldet unbekannte Medien und ungültige Topfgrößen. Ältere Daten bleiben unverändert, die Felder sind dort leer.

## 3.4.0
- Hell/Dunkel lässt sich jetzt von Hand einstellen: Automatisch (wie das Gerät), Hell oder Dunkel. Umschalten per Knopf unten im Menü am Rechner oder unter „Mehr“, „Aussehen“, „Darstellung auf diesem Gerät“.
- Die Wahl gilt pro Gerät (Handy und PC können verschieden sein), wird im Browser gemerkt und nicht in `daten.json` gespeichert. Sie wird vor dem ersten Zeichnen gesetzt, es gibt kein Aufblitzen.
- Gedruckte Berichte sind immer hell, auch bei dunkler Darstellung. Die Farbe der Adressleiste am Handy folgt der Wahl.

## 3.3.0
Oberfläche nach den sieben UI-Prinzipien von Figma geprüft (Hierarchie, schrittweises Aufdecken, Konsistenz, Kontrast, Barrierefreiheit, Nähe, Ausrichtung), geprüft mit axe-core (0 Verstöße), Screenshots hell/dunkel am Rechner und Handy.
- Barrierefreiheit: Am Touchscreen sind alle Knöpfe, Filter, Eingabefelder und Aufklapp-Überschriften mindestens 44 px hoch. Die kleinen Haken und × bei „Zu tun“ haben eine größere Trefferfläche. Kennzahlen sind als saubere Listenstruktur ausgezeichnet. Mindestschrift 12 px (Menüleiste war 11,8 px).
- Kontrast: Die Textfarbe auf Akzent- und Menüfarbe wird jetzt nach dem tatsächlichen Kontrastverhältnis gewählt (bei selbst gewählten Farben mindestens 4,5:1 im Test mit gelb, blau, grau, grün).
- Schrittweises Aufdecken: „Angesetzte Liter pro Woche“ ist im Tagebuch am Handy eingeklappt, damit die Einträge schneller erreichbar sind. Am großen Bildschirm bleibt sie offen. Die Wahl wird gemerkt.
- Konsistenz: Filter, Umschalter und Aufklapp-Überschriften haben dieselbe Mindesthöhe. Unterhalb des Inhalts ist am Handy mehr Platz, damit nichts hinter Menü und Speichern-Leiste verschwindet.
- Fehler behoben: Wurde direkt nach dem Aufklappen von „Saatgut auswählen“ (Etiketten) neu gezeichnet, konnte die Auswahl wieder zuklappen. Der Zustand wird jetzt beim Zeichnen direkt gelesen.

## 3.2.2
- Fotos, Großansicht: „Zurück“ und „Weiter“ liegen jetzt direkt nebeneinander, größer (44 px hoch) und am Handy über die volle Breite. Abspielen, Tempo und Schließen stehen daneben.
- Blättern per Pfeiltasten, Home/Ende und Leertaste (Abspielen), am Handy per Wischen nach links/rechts.
- Zeitraffer mit wählbarem Tempo (langsam, normal, schnell), das auch während des Abspielens wirkt.
- Die Nachbarfotos werden vorgeladen, damit das Blättern ohne Wartezeit läuft.

## 3.2.1
- „Zu heute springen“ tat nichts, wenn heute nicht in der Tabelle stand (z. B. Ernte nach Soll schon überschritten). Heute wird jetzt angezeigt, solange noch Pflanzen aktiv sind und die Ernte nach Soll höchstens 3 Wochen zurückliegt. Sonst erscheint der Knopf nicht.
- Die Spalte „Art“ in leeren Zeilen ist mehrzeilig und gruppiert: „Ernte nach Soll: alle Pflanzen“ bzw. mit den Namen, wenn nur einige betroffen sind.
- Der Schalter „Tage ohne Eintrag anzeigen“ steht jetzt sichtbar über der Tabelle statt unter „Spalten“.

## 3.2.0
- Tagebuch als Tabelle: Es erscheinen jetzt alle Tage von der Keimung bis zum prognostizierten Ende (Ernte nach Soll der Sorte, sonst Standard Tag 77), nicht nur Tage mit Einträgen. Leere Tage sind gedämpft, Tage in der Zukunft blasser, „heute“ ist markiert. Tag und Wochentag stehen in jeder Zeile.
- Blüte und Ernte nach Soll stehen als Hinweis in der passenden Zeile (nur solange die Blüte noch nicht eingetragen bzw. nicht geerntet ist).
- „Eintrag“ in einer leeren Zeile öffnet einen neuen Eintrag mit genau diesem Datum.
- „Zu heute springen“ und eine Option unter „Spalten“, um Tage ohne Eintrag wieder auszublenden (wird gemerkt).
- Die Prognose gilt für die gewählte Pflanze, ohne Auswahl für alle Pflanzen des Durchgangs. Photoperiodische Pflanzen ohne Soll und bereits beendete Pflanzen bekommen keine Prognose.

## 3.1.5
- Version: Die Programmdateien tragen jetzt selbst ihre Version (`public/version.js`, im Menü und unter Mehr sichtbar). Läuft noch ein älterer Server, erscheint oben die Warnung „Server neu starten“. Vorher zeigte die Seite die Version des laufenden Servers und blieb nach einem Update ohne Neustart auf der alten Zahl.
- Geschwindigkeit bei sehr vielen Einträgen (Test mit 1.800 Einträgen und 73 Pflanzen): Tagebuch 760 ms auf 60 ms, Bericht 330 ms auf 80 ms, Pflanzenübersicht 160 ms auf 15 ms. Ursachen waren die mehrfache Sortierung der Einträge und das Neuaufbauen der Zahlen- und Datumsformate bei jedem Aufruf.
- Das Tagebuch zeichnet zuerst die neuesten 150 Einträge (ganze Wochen). „Ältere Einträge anzeigen“ lädt weitere, ein Klick auf eine Woche in der Leiste öffnet alles bis dorthin.
- Server: Programmdateien werden komprimiert (gzip, etwa ein Drittel der Größe) und mit ETag ausgeliefert, sodass der Browser bei unveränderten Dateien nur „nicht geändert“ erhält. Fotos werden eine Woche im Browser zwischengespeichert. Das beschleunigt das Laden besonders auf dem Raspberry Pi.
- Aufräumen: Das Datumsmuster steht nur noch an einer Stelle.

## 3.1.4
- Test mit einer echten daten.json (13 Saatgutchargen, 12 Sorten, 13 Pflanzen, 25 Einträge): alle Seiten, alle CSV-Exporte und die Datenprüfung laufen ohne Fehler.
- Saatgut-Tabelle: Der Lagerort steht jetzt unter dem Namen, dadurch passt die Tabelle auch auf kleineren Bildschirmen in die Breite.
- Pflanzenseite: Die Kopfzeile benennt Sorte und Saatgut ausdrücklich ("Sorte …, Saatgut …").
- Fotos bei Einträgen mit nur einer Pflanze tragen deren Namen statt "Übersicht".

## 3.1.3
- Neuer Eintrag: Das Datumsfeld nahm nur eine Ziffer an, weil jede gültige Zwischeneingabe die Seite neu gezeichnet hat. Jetzt bleibt das Feld stehen, nur die Tagesangaben in den Pflanzenknöpfen werden nachgeführt.
- Fotos im Eintrag: Mehrere Fotos werden bis zu drei gleichzeitig geladen, mit Fortschrittsanzeige ("Lade Foto 2 von 5"). Fotos, die nicht geladen werden können, werden gezählt und gemeldet, die übrigen bleiben erhalten. Jedes Foto hat eine Vorschau mit eigener Pflanzenauswahl, dazu der Knopf "Reihum auf die Pflanzen verteilen". Zur Auswahl stehen nur die Pflanzen des Eintrags. Wird eine Pflanze abgewählt, wandern ihre Fotos in die Übersicht.

## 3.1.2
- Etiketten: Die Anzahl der Etiketten ist je Saatgut frei wählbar (1 bis 99). Die Summe steht in der Überschrift der Auswahl, die Vorschau und der Druck zeigen jedes Etikett entsprechend oft.

## 3.1.1
Prüfung des gesamten Codes auf Fehler und Logiklücken.
- Server: Anfragen mit fremdem Hostnamen werden abgewiesen (Schutz vor DNS-Rebinding, Freigabe eigener Namen mit `ERLAUBTE_HOSTS`). Fotos werden am Dateikopf als JPEG oder PNG geprüft. Passwortvergleich zeitkonstant. Kaputtes JSON liefert 400 statt 500, zu große Uploads 413. Fehlt `rev` in der Datei, entsteht keine ungültige Revision mehr. Es bleiben die letzten 60 Tagessicherungen. Der Server startet nicht mit einer beschädigten `daten.json`, sondern nennt den Fehler und den Backup-Ordner. Zusätzliche Sicherheits-Header.
- „Aussehen zurücksetzen“ löschte die Einstellung für das Etiketten-Addon. Behoben.
- Pflanzen: Name, Durchgang und Keimdatum werden geprüft (keine Leerzeichen-Namen). Blütebeginn vor dem Keimdatum, Trockengewicht über Nassgewicht und Bewertungen außerhalb 1 bis 10 werden abgewiesen.
- Saatgut: Die Menge darf nicht unter die bereits gepflanzten und entnommenen Samen sinken. Entnahmen brauchen ein gültiges Datum. Wechselt die Sorte eines Saatguts, folgen die zugehörigen Pflanzen. Eltern einer neu angelegten Sorte werden von Leerzeichen befreit.
- Erinnerungen und Regeln: leere Texte, ungültige Fälligkeitsdaten und unbekannte Auslöser werden abgefangen.
- Absturzschutz: Ein defekter Datensatz zeigt eine Fehlermeldung statt einer leeren Seite. Fehlende Listen in importierten Daten werden ergänzt. Ein Formular bleibt nach einem Fehler nicht mehr gesperrt. Der Sprung zu einer Woche in der Tabellenansicht wirft keinen Fehler mehr. Beim Zurückkehren in den Tab wird erst fertig gespeichert, dann neu geladen.
- Datenprüfung erkennt zusätzlich ungültige Datumsangaben bei Einträgen und Erinnerungen sowie unbekannte Regel-Auslöser.
- CSV-Export schützt auch vor Zellen, die mit Tabulator oder Zeilenumbruch beginnen.

## 3.1.0
- Neues Addon „Saatgut-Etiketten mit QR-Code“, einschaltbar unter Mehr → Erweiterungen. Etiketten in drei Größen (50 × 25, 70 × 35, 90 × 45 mm) mit Sorte, Generation, Eltern, Charge, Menge und Lagerort. Der QR-Code öffnet die Saatgutseite. Auswahl einzeln oder „alle vorrätigen“, Druck oder PDF.
- Der QR-Code wird ohne externe Bibliothek im Programm erzeugt (Version 1 bis 10, Fehlerkorrektur M) und wurde mit einem unabhängigen Decoder geprüft.
- Neuer Standardport: 3470 statt 8080 (mit `PORT` änderbar). Wer bisher 8080 genutzt hat, setzt `PORT=8080` oder passt Lesezeichen an.
- README: ausführliche Anleitung für Raspberry Pi (Node, Kopieren, Testlauf, systemd, Hinweise) und Beschreibung der Addons.
- Der Beispiel-Hinweis erscheint nicht mehr im Druck.

## 3.0.1
- Entnahmen aus dem Saatgut dürfen den Bestand nicht mehr übersteigen.
- Aufräumen: ungenutzte Funktion und CSS-Regeln aus der Zucht-Zeit entfernt, Code mit ESLint auf undefinierte und doppelte Namen geprüft (keine Fehler).
- Regressionstests an 3.0 angepasst, neue Tests für Sorten, Saatgut, Lebenszyklus, Migration und Altdaten-Import.

## 3.0.0
- Das Zuchtfeature ist entfernt: Bestäubungen, Pollenlager, Selektion, Kreuzungsplaner, Linien, Stammbaum und Autoflower-Spaltung.
- Neu: Sortenverwaltung (Menü „Sorten“). Suche, Filter aktiv/archiviert, Karten mit Saatgut- und Pflanzenzahl, Detailseite. Felder: Name, Kürzel, Züchter, Typ, Mutter, Vater, Generation, Blüte- und Ernte-Soll, Höhe, Ertrag, THC, CBD, Aroma, Beschreibung, Notiz, Bild. Archivieren statt Löschen, Löschen ist bei verwendeten Sorten gesperrt. Umbenennen zieht Mutter/Vater anderer Sorten und Saatgut nach.
- Neu: Saatgutverwaltung. Pro Charge Sorte, Samenart (feminisiert/regulär), Herkunft (gekauft/eigene Zucht/Tausch/Geschenk), Bezugsquelle, Chargennummer, Datum, Mutter, Vater, Generation, Menge, Preis, Lagerort, Keimtest und Notiz. Der Bestand rechnet sich aus Menge minus gepflanzte Samen minus Entnahmen (Keimtest, verschenkt, getauscht, verloren). Keimrate, Alter, Bestandsbalken und „Pflanze aus diesem Saatgut anlegen“.
- Migration: Alte Saatgutchargen übernehmen Eltern aus Bestäubung/Pollen und die Generation der Sorte. Alte Zuchtdaten bleiben unverändert in der daten.json, werden aber nicht mehr angezeigt.
- Datenprüfung, CSV-Export (Saatgut, Sorten, Pflanzen) und Beispieldaten angepasst.
- Autoflower bleibt Standard, photoperiodisch wird bei der Sorte als Typ gewählt (nur mit aktivem Schalter unter „Mehr“).

## 2.0.1
- Autoflower ist jetzt der Standard: Neue Pflanzen gelten als Autoflower, die Auswahl „Blüht automatisch“, die Spaltungsanzeige und die photoperiodischen Hinweise erscheinen nicht mehr.
- Unter „Mehr“ gibt es den Schalter „Photoperiodische Sorten aktivieren“. Erst damit sind die Optionen photoperiodisch und Träger sowie die Spaltungsrechnung sichtbar. Der Schalter bleibt beim Speichern von Aussehen erhalten.

## 2.0.0
- Autoflower-Lebenszyklus an jeder Pflanze: Blütebeginn, Zeitstrahl mit Soll und Ist (Vegetation, Blüte, Ernte), Abweichung in Tagen. Der Knopf „Blüte beginnt heute“ trägt das Datum ein.
- Soll-Tage für Blüte und Ernte pro Sorte (Standard: Blüte ab Tag 28, Ernte Tag 77).
- Neue Pflanzenmerkmale: „Blüht automatisch“ (ja, nein, Träger) und Wuchs, auch in der Selektion.
- Zucht: Autoflower wird als rezessives Merkmal gerechnet. Der Planer zeigt den erwarteten Anteil Autoflower und Träger, Hinweise zu Autoflower × photoperiodisch und die nötige Pflanzenzahl. In „Linien“ steht je Saatgut die gezählte Spaltung gegen die Erwartung.
- Auswertung und CSV-Export um den Blütebeginn erweitert, Datenprüfung kennt die neuen Felder.

## 1.9.0
- Zuchtplaner rechnet jetzt mit der Abstammung der Sorten, nicht nur mit Pflanzen. Beispiel: Hidden Berry Freak (Frosty's Auto Freak × Granite Haze) × Granite Haze ergibt 12,5 % Inzucht (mit derselben Pflanze oder einem Klon 25 %) und 25 % / 75 % Genanteile. Vorher stand dort 0 %.
- Mutter und Vater im Planer lassen sich auch aus Sorten wählen.
- Neu bei der Sorte: Einheitlichkeit (bestimmt die Verwandtschaft zweier Pflanzen derselben Sorte) und der Knopf „Folgegeneration anlegen“ (F2 oder S1) für mehrere Generationen derselben Sorte.
- Linien und Stammbaum zeigen auch die Abstammung, die bei der Sorte steht.
- Umbenannte Sorten ziehen ihre Namen in Mutter und Vater anderer Sorten nach.
- Neuer Bereich „So wird gerechnet, und Tipps“ im Planer.

## 1.8.0
- Design vereinheitlicht: gleiche Radien, Tab-Leisten überall als Segment, alle Seitentitel mit gleicher Linie, „Neue Pflanze“ als Hauptknopf.
- Fehler behoben: aktiver Tab wurde beim Darüberfahren leer dargestellt.
- Weiche Übergänge: Hover ohne Verlaufssprung, aufklappende Bereiche, Seitenwechsel und Hinweis blenden ein und aus; mit „Bewegung reduzieren“ abgeschaltet.

## 1.7.0
- Neues Design: Farbverläufe und Glanz auf den Pflanzentafeln, Glas-Navigation (am Handy als schwebende Leiste), weiche Schatten, Leuchten bei Hover und Fokus, feines Punktraster im Hintergrund. Alles folgt den einstellbaren Farben, bei „reduzierte Bewegung“ entfallen die Animationen.
- Look und Struktur getrennt: `theme.css` enthält die Effekte, `style.css` das Layout.
- Hanfblatt-Logo als SVG (`logo.svg`) mit Verlauf und Blattadern, auch als Favicon. Neues Startbildschirm-Symbol.
- README neu geordnet: Funktionen, Schnellstart, Daten, Pi, Update, Git, Projektstruktur.

## 1.6.0
- Selektion überarbeitet: ein Formular für den ganzen Durchgang mit einem Speichern-Knopf. Neu sind Merkmalsnoten von 1 bis 10 (Vitalität, Struktur, Harz, Aroma, Resistenz), die Note der Pflanze und ihre eigene Inzucht. Reihenfolge nach Name oder Note.
- Planer: Sortierung der möglichen Väter nach Inzucht, Note oder ausgewogen, Alter des Pollens und der Knopf „Bestäubung daraus anlegen“, der Mutter, Pollen und Bezeichnung vorbelegt.
- Linien: Keimrate und Geschlechterverhältnis je Saatgut, dazu ein Rückkreuzungs-Rechner (Anteil der Zielsorte und Inzucht von BX1 bis BX6).
- Datenprüfung kennt Geschlecht, Entscheidung und Selektionsnoten. CSV „Pflanzen und Ernte“ enthält die Selektionsnote.
- `.gitignore`: `data/` auch verschachtelt, `.DS_Store`, `Thumbs.db`, Editor- und Logdateien ausdrücklich ausgeschlossen.

## 1.5.0
- Zucht-Werkzeuge, drei neue Reiter unter Zucht:
  - **Selektion:** Geschlecht (weiblich, männlich, reversiert), Entscheidung (offen, behalten, aussortiert) und Merkmalsnotiz je Pflanze, mit Übersicht pro Durchgang.
  - **Planer:** Mutter und Vater wählen, dann erscheinen Inzuchtkoeffizient der Nachkommen mit Einstufung, erwartete Generation, gemeinsame Vorfahren und erwartete Genanteile. Dazu eine Liste möglicher Väter, sortiert nach der geringsten Inzucht.
  - **Linien:** Saatgut mit Generation, Eltern, Inzucht und Genanteilen der Gründersorten.
- Rückkreuzungen werden jetzt hochgezählt (BX1, BX2, ...), wenn wiederholt auf denselben Elternteil gekreuzt wird.
- CSV „Pflanzen und Ernte“ enthält Geschlecht und Selektion.

## 1.4.0
- Neu: Auswertung unter Verlauf → Auswertung. Kennzahlen über alle Durchgänge: Ertrag gesamt, Ø je Pflanze, beste Pflanze, Rangfolge nach Trockengewicht, Gramm pro Tag, Gramm pro Liter oder Note, dazu Tabellen nach Sorte und Durchgang mit hervorgehobenem Bestwert.
- Ertrag je Schrank und Watt. Die Leistung des Lichts trägst du unter „Mehr“ → Schränke ein, sonst zählen die Wattwerte aus den Einträgen.
- Neuer CSV-Export „Auswertung“.

## 1.3.0
- Tagebuch als Tabelle: Umschalter Karten/Tabelle (die Wahl wird gemerkt). Eine Zeile pro Eintrag mit Wochen-Trennzeilen, Datum auf- und absteigend sortierbar, Spalten ein- und ausblendbar, Gruppenfilter und Pflanzenfilter wirken auch hier. Mit „Bearbeiten“ geht es direkt ins Formular.

## 1.2.0
- Datenprüfung unter „Mehr“: findet Verweise auf gelöschte Pflanzen, Sorten, Produkte und Schränke, Zahlen als Text, doppelte IDs und Einträge ohne Pflanze. „Korrigieren“ behebt das und speichert. Unplausible Werte (zum Beispiel Trocken- größer als Nassgewicht) werden nur gemeldet.
- Beim JSON-Import werden solche Fehler automatisch behoben. Der Server lehnt Daten ohne gültige IDs ab.
- Unbenutzte Fotos (älter als ein Tag) lassen sich in `data/papierkorb/` verschieben. Der Server rührt nie ein Foto an, das in `daten.json` vorkommt.
- Beim Löschen einer Pflanze verlieren Fotos in gemeinsamen Einträgen die Zuordnung, statt ins Leere zu zeigen.
- Neu: Fotogalerie unter Verlauf → Fotos, nach Woche gruppiert, mit Pflanzenfilter, Großansicht und Zeitraffer („Abspielen“).

## 1.1.0
- Neuer Name GrownLog mit Hanfblatt-Icon (auch als Startbildschirm-Symbol am Handy).
- Versionsnummer in der Seitenleiste und unter „Mehr“.
- Eintragsarten überarbeitet: „Fill“ entfernt (alte Einträge werden zu „Zulauf“), neu sind Problem, Wartung und Meilenstein. Neue Felder: Wassertemperatur und Ausgangs-EC des Wassers.
- Export: Auswahl nach Durchgang und Zeitraum, getrennte CSV-Dateien (Einträge, je Pflanze, Pflanzen und Ernte, Bestäubungen, Sorten), druckbarer Bericht, komplette Sicherung als ZIP mit Fotos.
- Rezeptvorlagen: Ansätze als Vorlage speichern und auf beliebige Literzahl umrechnen.
- `.gitignore` als Erlaubnisliste: nur Programmcode und Beispieldaten werden eingecheckt.

## 1.0.0
- Erste Version als HomegrownData.
