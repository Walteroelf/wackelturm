// Automatische Tests für die Wackelturm-Regeln (Spec: "Fertig, wenn").
// Start: Server im Projektordner (python3 -m http.server 8000), dann http://localhost:8000/tests/ öffnen.
const test = require('node:test');
const assert = require('node:assert');
const L = require('../js/logic.js');

function runde() { const s = L.newRoom(); L.start(s, 0); return s; }
function msg(id, name, height, fallen) { return { id: id, name: name, height: height, fallen: fallen || 0 }; }

// --- Namen ---
test('Name: zu langer Name wird auf 12 Zeichen gekürzt', () => {
  assert.strictEqual(L.sanitizeName('Abcdefghijklmnopqrst'), 'Abcdefghijkl');
});
test('Name: leerer Name oder nur Leerzeichen wird abgelehnt', () => {
  assert.strictEqual(L.sanitizeName(''), null);
  assert.strictEqual(L.sanitizeName('    '), null);
});
test('Name: falscher Typ wird abgelehnt', () => {
  assert.strictEqual(L.sanitizeName(42), null);
  assert.strictEqual(L.sanitizeName(null), null);
  assert.strictEqual(L.sanitizeName({}), null);
});
test('Name: <script> bleibt kein Code (keine spitzen Klammern)', () => {
  const n = L.sanitizeName('<script>x</script>');
  assert.ok(typeof n === 'string' && n.indexOf('<') < 0 && n.indexOf('>') < 0);
});

// --- Nachrichten prüfen ---
test('Nachricht: gültige Nachricht wird angenommen', () => {
  assert.strictEqual(L.validateMessage(msg('a1', 'Tom', 120, 0)).ok, true);
});
test('Nachricht: negative Höhe wird abgelehnt', () => {
  assert.strictEqual(L.validateMessage(msg('a1', 'Tom', -5)).ok, false);
});
test('Nachricht: Höhe über dem Höchstwert wird abgelehnt', () => {
  assert.strictEqual(L.validateMessage(msg('a1', 'Tom', L.MAX_HEIGHT + 1)).ok, false);
});
test('Nachricht: Höhe keine Zahl (Text, NaN, Unendlich, fehlt) wird abgelehnt', () => {
  assert.strictEqual(L.validateMessage(msg('a1', 'Tom', '100')).ok, false);
  assert.strictEqual(L.validateMessage(msg('a1', 'Tom', NaN)).ok, false);
  assert.strictEqual(L.validateMessage(msg('a1', 'Tom', Infinity)).ok, false);
  assert.strictEqual(L.validateMessage({ id: 'a1', name: 'Tom' }).ok, false);
});
test('Nachricht: fehlende oder falsche Kennung wird abgelehnt', () => {
  assert.strictEqual(L.validateMessage(msg('', 'Tom', 10)).ok, false);
  assert.strictEqual(L.validateMessage(msg(7, 'Tom', 10)).ok, false);
  assert.strictEqual(L.validateMessage(null).ok, false);
  assert.strictEqual(L.validateMessage('hallo').ok, false);
});
test('Nachricht: Name wird beim Prüfen bereinigt', () => {
  const r = L.validateMessage(msg('a1', 'Abcdefghijklmnopqrst', 10));
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.msg.name, 'Abcdefghijkl');
});

// --- Runde und Rangliste ---
test('Runde: Nachrichten vor dem Start ändern die Rangliste nicht', () => {
  const s = L.newRoom();
  L.update(s, msg('a1', 'Tom', 50), 1000);
  assert.strictEqual(L.ranking(s).length, 0);
});
test('Runde: Nachrichten nach dem Ende ändern die Rangliste nicht', () => {
  const s = runde();
  L.update(s, msg('a1', 'Tom', 50), 1000);
  L.end(s);
  L.update(s, msg('a1', 'Tom', 90), 2000);
  assert.strictEqual(L.ranking(s)[0].best, 50);
});
test('Rangliste: nach bester Höhe sortiert', () => {
  const s = runde();
  L.update(s, msg('a1', 'Tom', 40), 1000);
  L.update(s, msg('b2', 'Ida', 90), 1000);
  L.update(s, msg('c3', 'Max', 60), 1000);
  assert.deepStrictEqual(L.ranking(s).map(p => p.name), ['Ida', 'Max', 'Tom']);
});
test('Rangliste: bei Gleichstand steht der früher erreichte Wert vorn', () => {
  const s = runde();
  L.update(s, msg('a1', 'Tom', 70), 5000);
  L.update(s, msg('b2', 'Ida', 70), 2000);
  assert.deepStrictEqual(L.ranking(s).map(p => p.name), ['Ida', 'Tom']);
});
test('Einsturz: aktuelle Höhe 0, beste Höhe bleibt', () => {
  const s = runde();
  L.update(s, msg('a1', 'Tom', 80), 1000);
  L.update(s, msg('a1', 'Tom', 0, 1), 2000);
  const p = L.ranking(s)[0];
  assert.strictEqual(p.height, 0);
  assert.strictEqual(p.best, 80);
  assert.strictEqual(p.fallen, 1);
});
test('Gleicher Name auf zwei Geräten: zwei getrennte Einträge', () => {
  const s = runde();
  L.update(s, msg('a1', 'Tom', 30), 1000);
  L.update(s, msg('b2', 'Tom', 50), 1000);
  assert.strictEqual(L.ranking(s).length, 2);
});
test('Zu viele Nachrichten: zweite Nachricht innerhalb von 50 ms wird ignoriert', () => {
  const s = runde();
  L.update(s, msg('a1', 'Tom', 30), 1000);
  L.update(s, msg('a1', 'Tom', 90), 1050);
  assert.strictEqual(L.ranking(s)[0].best, 30);
  L.update(s, msg('a1', 'Tom', 90), 1300);
  assert.strictEqual(L.ranking(s)[0].best, 90);
});
test('Ungültige Nachricht verändert nichts', () => {
  const s = runde();
  L.update(s, msg('a1', 'Tom', 30), 1000);
  L.update(s, msg('a1', 'Tom', -1), 2000);
  L.update(s, msg('a1', 'Tom', 1e9), 3000);
  assert.strictEqual(L.ranking(s)[0].best, 30);
});
test('30 Geräte gleichzeitig: Rangliste vollständig und richtig sortiert', () => {
  const s = runde();
  for (let i = 0; i < 30; i++) L.update(s, msg('g' + i, 'Kind' + i, i * 10), 1000);
  const r = L.ranking(s);
  assert.strictEqual(r.length, 30);
  assert.strictEqual(r[0].best, 290);
  assert.strictEqual(r[29].best, 0);
});
test('Gerät mit Höhe 0 erscheint in der Rangliste (ist verbunden)', () => {
  const s = runde();
  L.update(s, msg('a1', 'Tom', 0), 1000);
  assert.strictEqual(L.ranking(s).length, 1);
});

// --- Turmhöhe und Einsturz (Turmspiel) ---
// Blöcke: { top: oberer Rand (y, nach unten wachsend), speed: Geschwindigkeit }. Plattform-Oberkante bei y = 900.
test('Höhe: ohne Blöcke ist die Höhe 0', () => {
  assert.strictEqual(L.towerHeight([], 900), 0);
});
test('Höhe: höchster ruhender Block zählt', () => {
  assert.strictEqual(L.towerHeight([{ top: 860, speed: 0 }, { top: 700, speed: 0.1 }], 900), 200);
});
test('Höhe: fallender (schneller) Block zählt noch nicht', () => {
  assert.strictEqual(L.towerHeight([{ top: 860, speed: 0 }, { top: 300, speed: 8 }], 900), 40);
});
test('Höhe: Block unter der Plattform (abgestürzt) zählt nicht', () => {
  assert.strictEqual(L.towerHeight([{ top: 950, speed: 0 }], 900), 0);
});
test('Höhe: nie negativ, nie über dem Höchstwert, keine Nicht-Zahlen', () => {
  assert.strictEqual(L.towerHeight([{ top: -5000, speed: 0 }], 900), L.MAX_HEIGHT);
  assert.strictEqual(L.towerHeight([{ top: NaN, speed: 0 }], 900), 0);
});
test('Einsturz: Höhe unter der Hälfte der Spitze (ab Spitze 150) ist Einsturz', () => {
  assert.strictEqual(L.hasCollapsed(400, 150), true);
  assert.strictEqual(L.hasCollapsed(400, 250), false);
});
test('Einsturz: bei kleinem Turm (Spitze unter 150) kein Einsturz', () => {
  assert.strictEqual(L.hasCollapsed(100, 0), false);
});
