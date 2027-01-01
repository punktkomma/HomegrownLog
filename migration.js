'use strict';
// Datenversion von daten.json. Jede Änderung am Aufbau der Daten bekommt eine neue Nummer und eine Umwandlung der alten Daten.
// Regeln: Umwandlungen sind eigenständig und dürfen Daten nie löschen. Die alten Daten liegen vorher als Sicherung im Ordner backups.
// MIGRATIONEN[n] wandelt Daten der Version n-1 in Version n um. Neue Version: eintragen, SCHEMA erhöhen, Test in tests/api.test.js ergänzen.
const MIGRATIONEN = {
  1: d => d, // Ausgangsstand: bisherige Dateien hatten keine Nummer. Nur die Nummer kommt dazu.
  // Problemverlauf: Probleme haben jetzt einen Status. Bisherige Einträge gelten als gelöst, sonst stünden alle alten Probleme als offen da.
  // Wieder öffnen geht im Tagebuch mit einem Klick.
  2: d => { for (const e of d.ereignisse || []) if (e.typ === 'problem' && !e.status) Object.assign(e, { status: 'geloest', geloestAm: '', loesung: '' }); return d; },
};
const SCHEMA = Math.max(...Object.keys(MIGRATIONEN).map(Number));

// Gibt { daten, von, bis } zurück (daten ist eine Kopie). Wirft bei Daten aus einer neueren Version.
function migrieren(eingang) {
  const von = Number.isInteger(eingang?.schema) && eingang.schema >= 0 ? eingang.schema : 0;
  if (von > SCHEMA) { const e = new Error('Daten aus einer neueren GrownLog-Version'); e.neuer = true; throw e; }
  let daten = structuredClone(eingang);
  for (let n = von + 1; n <= SCHEMA; n++) { daten = MIGRATIONEN[n](daten); daten.schema = n; }
  daten.schema = SCHEMA;
  return { daten, von, bis: SCHEMA };
}
module.exports = { SCHEMA, migrieren };
