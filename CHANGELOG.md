# Änderungen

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
