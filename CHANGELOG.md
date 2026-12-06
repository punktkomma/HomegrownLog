# Änderungen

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
