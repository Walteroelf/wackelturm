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

// =====================================================================
// Version 2: Ziehen und Ablegen (spec.md, "Version 2"). Neue Funktionen in logic.js:
//   shapeAt(seed, i), shapeParts(name), blockTop(block), heightFromBlocks(blocks),
//   validateTower(msg, seed), register(room, id, name), startRound(room, now, minuten, seed),
//   updateTower(room, msg, now), towerOf(room, id), viewFor(blocks), worldToCell(view, cell, x, y)
// =====================================================================
const SEED = 4242;
const PLAT_TOP = 900;

// Stein Nummer i, so hingelegt, dass seine Unterkante genau auf der Bauplatte liegt (Mitte x = 400)
function aufPlatte(i, seed) {
  const s = L.shapeAt(seed === undefined ? SEED : seed, i);
  const unten = Math.max.apply(null, L.shapeParts(s).map(p => p.y + p.h / 2));
  return { i: i, s: s, x: 400, y: PLAT_TOP - unten, a: 0 };
}
function towerMsg(id, name, blocks, extra) {
  return Object.assign({ t: 'tower', id: id, name: name, blocks: blocks }, extra || {});
}
function rundeV2(minuten) {
  const s = L.newRoom();
  L.startRound(s, 0, minuten || 3, SEED);
  for (let k = 0; k < 15; k++) L.register(s, 'k' + k, 'Kind' + k);
  return s;
}

// --- Folge der Steine (für alle gleich) ---
test('V2 Folge: gleicher Samen und gleiche Nummer ergeben dieselbe Form', () => {
  for (let i = 0; i < 200; i++) assert.strictEqual(L.shapeAt(SEED, i), L.shapeAt(SEED, i));
});
test('V2 Folge: andere Samen ergeben eine andere Folge', () => {
  let verschieden = 0;
  for (let i = 0; i < 100; i++) if (L.shapeAt(1, i) !== L.shapeAt(2, i)) verschieden++;
  assert.ok(verschieden > 30, 'nur ' + verschieden + ' von 100 verschieden');
});
test('V2 Folge: nur die 6 erlaubten Formen, alle kommen vor', () => {
  const erlaubt = ['balken', 'quadrat', 'l', 't', 'kreuz', 'dach'];
  const zaehler = {};
  for (let i = 0; i < 600; i++) {
    const s = L.shapeAt(SEED, i);
    assert.ok(erlaubt.indexOf(s) >= 0, 'unbekannte Form ' + s);
    zaehler[s] = (zaehler[s] || 0) + 1;
  }
  erlaubt.forEach(f => assert.ok(zaehler[f] >= 50, f + ' kommt nur ' + (zaehler[f] || 0) + 'x vor'));
});
test('V2 Formen: jede Form hat Teile mit positiver Größe', () => {
  ['balken', 'quadrat', 'l', 't', 'kreuz', 'dach'].forEach(f => {
    const parts = L.shapeParts(f);
    assert.ok(parts.length >= 1);
    parts.forEach(p => assert.ok(p.w > 0 && p.h > 0));
  });
});

// --- Geometrie und Höhe (rechnet die Tafel selbst) ---
test('V2 Geometrie: Oberkante eines nicht gedrehten Quadrats', () => {
  const p = L.shapeParts('quadrat');
  const erwartet = 500 + Math.min.apply(null, p.map(q => q.y - q.h / 2));
  assert.ok(Math.abs(L.blockTop({ s: 'quadrat', x: 400, y: 500, a: 0 }) - erwartet) < 1e-6);
});
test('V2 Geometrie: ein um 90° gedrehter Balken ist oben so hoch wie seine halbe Länge', () => {
  const p = L.shapeParts('balken')[0];
  const oben = L.blockTop({ s: 'balken', x: 400, y: 500, a: Math.PI / 2 });
  assert.ok(Math.abs(oben - (500 - p.w / 2)) < 1e-6, 'oben=' + oben);
});
test('V2 Höhe: ohne Steine 0', () => {
  assert.strictEqual(L.heightFromBlocks([]), 0);
});
test('V2 Höhe: ein Stein auf der Platte zählt', () => {
  const b = aufPlatte(0);
  assert.strictEqual(L.heightFromBlocks([b]), Math.round(PLAT_TOP - L.blockTop(b)));
});
test('V2 Höhe: Stein auf Stein zählt, ein schwebender Stein ohne Verbindung nicht', () => {
  const q = L.shapeParts('quadrat')[0];
  const b0 = { s: 'quadrat', x: 400, y: PLAT_TOP - (q.y + q.h / 2), a: 0 };   // Unterkante genau auf der Platte
  const b1 = { s: 'quadrat', x: 400, y: b0.y - q.h, a: 0 };        // genau darauf
  const b2 = { s: 'quadrat', x: 400, y: b1.y - q.h * 4, a: 0 };    // weit darüber, schwebt
  assert.strictEqual(L.heightFromBlocks([b0, b1, b2]), Math.round(PLAT_TOP - L.blockTop(b1)));
});
test('V2 Höhe: Stein unter der Plattenoberkante (abgestürzt) zählt nicht', () => {
  assert.strictEqual(L.heightFromBlocks([{ s: 'quadrat', x: 400, y: 1100, a: 0 }]), 0);
});
test('V2 Höhe: nie über dem Höchstwert, keine Nicht-Zahlen', () => {
  assert.ok(L.heightFromBlocks([{ s: 'quadrat', x: 400, y: NaN, a: 0 }]) === 0);
});

// --- Nachricht mit Steinen prüfen ---
test('V2 Nachricht: gültige Stein-Liste wird angenommen', () => {
  const r = L.validateTower(towerMsg('a1', 'Tom', [aufPlatte(0), aufPlatte(1)]), SEED);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.msg.blocks.length, 2);
});
test('V2 Nachricht: leere Liste ist erlaubt (Turm eingestürzt)', () => {
  assert.strictEqual(L.validateTower(towerMsg('a1', 'Tom', []), SEED).ok, true);
});
test('V2 Nachricht: unbekannte Form wird abgelehnt', () => {
  const b = aufPlatte(0); b.s = 'pyramide';
  assert.strictEqual(L.validateTower(towerMsg('a1', 'Tom', [b]), SEED).ok, false);
});
test('V2 Nachricht: Form passt nicht zur Nummer in der gemeinsamen Folge', () => {
  const b = aufPlatte(0);
  b.s = ['balken', 'quadrat', 'l', 't', 'kreuz', 'dach'].filter(f => f !== L.shapeAt(SEED, 0))[0];
  assert.strictEqual(L.validateTower(towerMsg('a1', 'Tom', [b]), SEED).ok, false);
});
test('V2 Nachricht: Zahlen außerhalb des Spielfelds, NaN, Unendlich, Text werden abgelehnt', () => {
  [{ x: -1 }, { x: 801 }, { y: 1301 }, { y: -3001 }, { x: NaN }, { y: Infinity }, { a: 'x' }, { a: 1000 }, { i: -1 }, { i: 1.5 }]
    .forEach(patch => {
      const b = Object.assign(aufPlatte(0), patch);
      assert.strictEqual(L.validateTower(towerMsg('a1', 'Tom', [b]), SEED).ok, false, JSON.stringify(patch));
    });
});
test('V2 Nachricht: doppelte Nummern werden abgelehnt', () => {
  const b = aufPlatte(0);
  assert.strictEqual(L.validateTower(towerMsg('a1', 'Tom', [b, Object.assign({}, b)]), SEED).ok, false);
});
test('V2 Nachricht: mehr als 60 Steine werden abgelehnt, genau 60 sind erlaubt', () => {
  const mk = n => Array.from({ length: n }, (_, i) => aufPlatte(i));
  assert.strictEqual(L.validateTower(towerMsg('a1', 'Tom', mk(60)), SEED).ok, true);
  assert.strictEqual(L.validateTower(towerMsg('a1', 'Tom', mk(61)), SEED).ok, false);
});
test('V2 Nachricht: Liste fehlt oder ist kein Feld', () => {
  assert.strictEqual(L.validateTower({ t: 'tower', id: 'a1', name: 'Tom' }, SEED).ok, false);
  assert.strictEqual(L.validateTower(towerMsg('a1', 'Tom', 'viele'), SEED).ok, false);
  assert.strictEqual(L.validateTower(null, SEED).ok, false);
});
test('V2 Nachricht: Name wird bereinigt, falsche Kennung abgelehnt', () => {
  assert.strictEqual(L.validateTower(towerMsg('a1', 'Abcdefghijklmnopqrst', []), SEED).msg.name, 'Abcdefghijkl');
  assert.strictEqual(L.validateTower(towerMsg('', 'Tom', []), SEED).ok, false);
});

// --- Raum: Beitritt, Zeit ---
test('V2 Raum: 15 Kinder dürfen beitreten, das 16. wird abgelehnt', () => {
  const s = L.newRoom();
  for (let k = 0; k < 15; k++) assert.strictEqual(L.register(s, 'k' + k, 'Kind' + k).ok, true);
  const r = L.register(s, 'k15', 'Kind15');
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.reason, 'voll');
});
test('V2 Raum: dasselbe Kind darf sich erneut anmelden (Verbindung weg und wieder da)', () => {
  const s = L.newRoom();
  for (let k = 0; k < 15; k++) L.register(s, 'k' + k, 'Kind' + k);
  assert.strictEqual(L.register(s, 'k3', 'Kind3').ok, true);
});
test('V2 Raum: leerer Name wird beim Beitritt abgelehnt', () => {
  assert.strictEqual(L.register(L.newRoom(), 'a1', '   ').ok, false);
});
test('V2 Zeit: 1 bis 5 Minuten gehen, andere Werte werden abgelehnt', () => {
  [1, 2, 3, 4, 5].forEach(m => {
    const s = L.newRoom();
    assert.strictEqual(L.startRound(s, 0, m, SEED), true, 'Minuten ' + m);
    assert.strictEqual(s.endsAt, m * 60000);
  });
  [0, 6, 2.5, -1, '3', null, NaN].forEach(m => {
    const s = L.newRoom();
    assert.strictEqual(L.startRound(s, 0, m, SEED), false, 'Minuten ' + String(m));
    assert.strictEqual(s.phase, 'wait');
  });
});
test('V2 Zeit: nach Ablauf ändern Meldungen die Rangliste nicht mehr', () => {
  const s = rundeV2(1);
  const b = aufPlatte(0);
  for (let t = 1000; t <= 59000; t += 200) L.updateTower(s, towerMsg('k0', 'Kind0', [b]), t);
  const vorher = L.ranking(s)[0].best;
  assert.ok(vorher > 0);
  L.updateTower(s, towerMsg('k1', 'Kind1', [b]), 61000);
  assert.strictEqual(L.ranking(s).filter(p => p.id === 'k1').length, 0);
});
test('V2 Zeit: Meldungen vor dem Start oder von nicht angemeldeten Geräten zählen nicht', () => {
  const s = L.newRoom(); L.register(s, 'k0', 'Kind0');
  L.updateTower(s, towerMsg('k0', 'Kind0', [aufPlatte(0)]), 1000);
  assert.strictEqual(L.ranking(s).length, 0);
  const r = rundeV2(3);
  L.updateTower(r, towerMsg('fremd', 'Fremd', [aufPlatte(0)]), 1000);
  assert.strictEqual(L.ranking(r).filter(p => p.id === 'fremd').length, 0);
});

// --- Höhe zählt erst nach Ruhe, Tafel rechnet selbst ---
test('V2 Ruhe: Höhe zählt erst nach 1,5 Sekunden Ruhe', () => {
  const s = rundeV2(); const b = aufPlatte(0);
  for (let t = 1000; t <= 2400; t += 200) L.updateTower(s, towerMsg('k0', 'Kind0', [b]), t);
  assert.strictEqual(L.ranking(s)[0].best, 0);
  L.updateTower(s, towerMsg('k0', 'Kind0', [b]), 2600);
  assert.strictEqual(L.ranking(s)[0].best, Math.round(PLAT_TOP - L.blockTop(b)));
});
test('V2 Ruhe: ein Turm, der ständig wackelt, bringt keine Höhe', () => {
  const s = rundeV2(); const b = aufPlatte(0);
  for (let k = 0; k < 20; k++) {
    L.updateTower(s, towerMsg('k0', 'Kind0', [Object.assign({}, b, { x: 400 + (k % 2) * 6 })]), 1000 + k * 200);
  }
  assert.strictEqual(L.ranking(s)[0].best, 0);
});
test('V2 Höhe: eine mitgeschickte Höhenzahl wird ignoriert', () => {
  const s = rundeV2(); const b = aufPlatte(0);
  for (let t = 1000; t <= 3000; t += 200) L.updateTower(s, towerMsg('k0', 'Kind0', [b], { height: 1999, best: 1999 }), t);
  assert.strictEqual(L.ranking(s)[0].best, Math.round(PLAT_TOP - L.blockTop(b)));
});
test('V2 Einsturz: beste Höhe bleibt, aktuelle Höhe ist 0', () => {
  const s = rundeV2(); const b = aufPlatte(0);
  for (let t = 1000; t <= 3000; t += 200) L.updateTower(s, towerMsg('k0', 'Kind0', [b]), t);
  const h = L.ranking(s)[0].best; assert.ok(h > 0);
  for (let t = 3200; t <= 5000; t += 200) L.updateTower(s, towerMsg('k0', 'Kind0', []), t);
  const p = L.ranking(s)[0];
  assert.strictEqual(p.best, h);
  assert.strictEqual(p.height, 0);
});
test('V2 Rate: eine zweite Meldung innerhalb von 100 ms wird ignoriert', () => {
  const s = rundeV2();
  assert.strictEqual(L.updateTower(s, towerMsg('k0', 'Kind0', [aufPlatte(0)]), 1000), true);
  assert.strictEqual(L.updateTower(s, towerMsg('k0', 'Kind0', [aufPlatte(0)]), 1050), false);
  assert.strictEqual(L.updateTower(s, towerMsg('k0', 'Kind0', [aufPlatte(0)]), 1200), true);
});
test('V2 Ungültig: eine ungültige Stein-Liste verändert nichts', () => {
  const s = rundeV2(); const b = aufPlatte(0);
  for (let t = 1000; t <= 3000; t += 200) L.updateTower(s, towerMsg('k0', 'Kind0', [b]), t);
  const vorher = JSON.stringify(L.ranking(s));
  const schlecht = Object.assign({}, b, { x: 99999 });
  assert.strictEqual(L.updateTower(s, towerMsg('k0', 'Kind0', [schlecht]), 3400), false);
  assert.strictEqual(JSON.stringify(L.ranking(s)), vorher);
});
test('V2 Tafel: die Steine eines Kindes sind für die Anzeige abrufbar (genau wie gemeldet)', () => {
  const s = rundeV2(); const b = aufPlatte(0);
  L.updateTower(s, towerMsg('k0', 'Kind0', [b]), 1000);
  const t = L.towerOf(s, 'k0');
  assert.strictEqual(t.length, 1);
  assert.deepStrictEqual([t[0].i, t[0].s, t[0].x, t[0].y, t[0].a], [b.i, b.s, b.x, b.y, b.a]);
  assert.deepStrictEqual(L.towerOf(s, 'unbekannt'), []);
});
test('V2 15 Kinder gleichzeitig: alle 15 erscheinen, jedes mit eigenem Turm', () => {
  const s = rundeV2();
  for (let k = 0; k < 15; k++) {
    const blocks = [aufPlatte(0)];
    if (k % 2) blocks.push({ i: 1, s: L.shapeAt(SEED, 1), x: 400, y: -2000, a: 0 });   // schwebend, zählt nicht
    for (let t = 1000; t <= 3000; t += 200) L.updateTower(s, towerMsg('k' + k, 'Kind' + k, blocks), t);
  }
  const r = L.ranking(s);
  assert.strictEqual(r.length, 15);
  r.forEach(p => assert.strictEqual(p.best, Math.round(PLAT_TOP - L.blockTop(aufPlatte(0)))));
});

// --- Ausschnitt (Zoom) und Umrechnung auf die Tafel ---
test('V2 Ausschnitt: ohne Steine ist der Ausschnitt das Spielfeld', () => {
  const v = L.viewFor([]);
  assert.strictEqual(v.bottom, 1000);
  assert.strictEqual(v.top, 0);
});
test('V2 Ausschnitt: der ganze Turm bleibt im Bild, mit Rand oben', () => {
  const blocks = [{ s: 'quadrat', x: 400, y: -500, a: 0 }, aufPlatte(0)];
  const v = L.viewFor(blocks);
  assert.ok(v.top <= L.blockTop(blocks[0]) - 100, 'top=' + v.top);
  assert.strictEqual(v.bottom, 1000);
});
test('V2 Ausschnitt: abgestürzte Steine vergrößern den Ausschnitt nicht', () => {
  assert.deepStrictEqual(L.viewFor([{ s: 'quadrat', x: 400, y: 1200, a: 0 }]), L.viewFor([]));
});
test('V2 Ausschnitt: dieselben Steine ergeben dasselbe Ergebnis (iPad und Tafel)', () => {
  const blocks = [aufPlatte(0), aufPlatte(1)];
  assert.deepStrictEqual(L.viewFor(blocks), L.viewFor(blocks.slice()));
});
test('V2 Umrechnung: Boden-Mitte des Spielfelds liegt in der Mitte der Tafel-Unterkante', () => {
  const v = L.viewFor([]);
  const cell = { x: 100, y: 50, w: 120, h: 300 };
  const p = L.worldToCell(v, cell, 400, 1000);
  assert.ok(Math.abs(p.x - (cell.x + cell.w / 2)) < 1e-6);
  assert.ok(Math.abs(p.y - (cell.y + cell.h)) < 1e-6);
});
test('V2 Umrechnung: gleicher Maßstab in x und y (keine Verzerrung)', () => {
  const v = L.viewFor([{ s: 'quadrat', x: 400, y: -800, a: 0 }]);
  const cell = { x: 0, y: 0, w: 120, h: 300 };
  const a = L.worldToCell(v, cell, 400, 900), b = L.worldToCell(v, cell, 500, 900), c = L.worldToCell(v, cell, 400, 800);
  assert.ok(Math.abs((b.x - a.x) - (a.y - c.y)) < 1e-6);
});
test('V2 Umrechnung: der Ausschnitt passt immer ganz in die Tafel-Zelle', () => {
  const v = L.viewFor([{ s: 'quadrat', x: 400, y: -2000, a: 0 }]);
  const cell = { x: 10, y: 20, w: 120, h: 300 };
  const links = L.worldToCell(v, cell, 0, v.top), rechts = L.worldToCell(v, cell, 800, v.bottom);
  [links.x, rechts.x].forEach(x => assert.ok(x >= cell.x - 1e-6 && x <= cell.x + cell.w + 1e-6));
  [links.y, rechts.y].forEach(y => assert.ok(y >= cell.y - 1e-6 && y <= cell.y + cell.h + 1e-6));
});
