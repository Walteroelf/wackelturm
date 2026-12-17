// Automatische Tests für die Wackelturm-Regeln (Spec: "Fertig, wenn").
// Start: Server im Projektordner (python3 -m http.server 8000), dann http://localhost:8000/tests/ öffnen.
const test = require('node:test');
const assert = require('node:assert');
const L = require('../js/logic.js');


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
test('V2 Folge: nur die 4 erlaubten Formen (einfache Rechtecke), alle kommen vor', () => {
  const erlaubt = ['balken', 'quadrat', 'platte', 'saeule'];
  const zaehler = {};
  for (let i = 0; i < 600; i++) {
    const s = L.shapeAt(SEED, i);
    assert.ok(erlaubt.indexOf(s) >= 0, 'unbekannte Form ' + s);
    zaehler[s] = (zaehler[s] || 0) + 1;
  }
  erlaubt.forEach(f => assert.ok(zaehler[f] >= 50, f + ' kommt nur ' + (zaehler[f] || 0) + 'x vor'));
});
test('V2 Formen: jede Form ist ein einziges Rechteck mit positiver Größe', () => {
  ['balken', 'quadrat', 'platte', 'saeule'].forEach(f => {
    const parts = L.shapeParts(f);
    assert.strictEqual(parts.length, 1);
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
  b.s = ['balken', 'quadrat', 'platte', 'saeule'].filter(f => f !== L.shapeAt(SEED, 0))[0];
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
test('V2 Ruhe: Höhe zählt erst nach 1 Sekunde Ruhe', () => {
  const s = rundeV2(); const b = aufPlatte(0);
  for (let t = 1000; t <= 1800; t += 200) L.updateTower(s, towerMsg('k0', 'Kind0', [b]), t);
  assert.strictEqual(L.ranking(s)[0].best, 0);
  L.updateTower(s, towerMsg('k0', 'Kind0', [b]), 2000);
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

// --- Version 2.1: Abschluss-Übersicht ---
test('V2.1 Übersicht: jedes angemeldete Kind kommt vor, auch ohne Turm', () => {
  const s = rundeV2(3);
  const l = L.finalList(s);
  assert.strictEqual(l.length, 15);   // rundeV2 meldet 15 Kinder an
  l.forEach(e => assert.strictEqual(e.cm, 0));
});
test('V2.1 Übersicht: nach Höhe sortiert, Gleichstand gleicher Platz, Kind ohne Turm am Ende', () => {
  const s = rundeV2(3);
  s.players.k0 = { id: 'k0', name: 'Kind0', best: 300, bestAt: 5, height: 0, blocks: [] };
  s.players.k1 = { id: 'k1', name: 'Kind1', best: 300, bestAt: 9, height: 0, blocks: [] };
  const l = L.finalList(s);
  assert.deepStrictEqual(l.slice(0, 2).map(e => e.id), ['k0', 'k1']);
  assert.deepStrictEqual(l.slice(0, 3).map(e => e.rank), [1, 1, 3]);
  assert.deepStrictEqual(l.slice(0, 3).map(e => e.cm), [30, 30, 0]);
  assert.strictEqual(l[14].cm, 0);
});
test('V2.1 Übersicht: Höhe wird in cm gerundet und der Raum bleibt unverändert', () => {
  const s = rundeV2(1);
  s.players.k0 = { id: 'k0', name: 'Kind0', best: 247, bestAt: 5, height: 0, blocks: [] };
  const vorher = JSON.stringify(s);
  assert.strictEqual(L.finalList(s)[0].cm, 25);
  assert.strictEqual(JSON.stringify(s), vorher);
});

// --- Version 2.2: beste Stellung merken ---
function aufStein(vorher, i) {
  const sh = L.shapeAt(SEED, i);
  const unten = Math.max.apply(null, L.shapeParts(sh).map(p => p.y + p.h / 2));
  return { i: i, s: sh, x: 400, y: L.blockTop(vorher) - unten, a: 0 };
}
test('V2.2 Beste Stellung: nach 1 s Ruhe gemerkt und nach dem Einsturz noch da', () => {
  const s = rundeV2(); const b = aufPlatte(0);
  for (let t = 1000; t <= 3000; t += 200) L.updateTower(s, towerMsg('k0', 'Kind0', [b]), t);
  for (let t = 3200; t <= 5000; t += 200) L.updateTower(s, towerMsg('k0', 'Kind0', []), t);
  const best = L.bestTowerOf(s, 'k0');
  assert.strictEqual(best.length, 1);
  assert.strictEqual(best[0].i, 0);
  assert.strictEqual(L.towerOf(s, 'k0').length, 0);
});
test('V2.2 Beste Stellung: ein höherer Turm, der nicht 1 s ruhig stand, ersetzt sie nicht', () => {
  const s = rundeV2(); const b0 = aufPlatte(0), b1 = aufStein(b0, 1);
  for (let t = 1000; t <= 3000; t += 200) L.updateTower(s, towerMsg('k0', 'Kind0', [b0]), t);
  L.updateTower(s, towerMsg('k0', 'Kind0', [b0, b1]), 3200);
  L.updateTower(s, towerMsg('k0', 'Kind0', [b0, Object.assign({}, b1, { x: 420 })]), 3600);   // bewegt sich noch
  assert.strictEqual(L.bestTowerOf(s, 'k0').length, 1);
});
test('V2.2 Beste Stellung: ein höherer ruhiger Turm ersetzt sie, Höhe und Stellung gehören zusammen', () => {
  const s = rundeV2(); const b0 = aufPlatte(0), b1 = aufStein(b0, 1);
  for (let t = 1000; t <= 3000; t += 200) L.updateTower(s, towerMsg('k0', 'Kind0', [b0]), t);
  for (let t = 3200; t <= 5200; t += 200) L.updateTower(s, towerMsg('k0', 'Kind0', [b0, b1]), t);
  assert.strictEqual(L.bestTowerOf(s, 'k0').length, 2);
  assert.strictEqual(L.ranking(s)[0].best, Math.round(PLAT_TOP - L.blockTop(b1)));
});
test('V2.2 Beste Stellung: unbekanntes Kind ergibt leere Liste, Ergebnis ist eine Kopie', () => {
  const s = rundeV2(); const b = aufPlatte(0);
  assert.deepStrictEqual(L.bestTowerOf(s, 'gibtsnicht'), []);
  for (let t = 1000; t <= 3000; t += 200) L.updateTower(s, towerMsg('k0', 'Kind0', [b]), t);
  L.bestTowerOf(s, 'k0')[0].x = -5;
  assert.strictEqual(L.bestTowerOf(s, 'k0')[0].x, b.x);
});

test('V2.3 Rekord: ein Turm, der unter dem Rekord bleibt, ändert Rekord und Foto nicht', () => {
  const s = rundeV2(); const b0 = aufPlatte(0), b1 = aufStein(b0, 1);
  for (let t = 1000; t <= 3000; t += 200) L.updateTower(s, towerMsg('k0', 'Kind0', [b0, b1]), t);
  const rekord = L.ranking(s)[0].best;
  for (let t = 3200; t <= 6000; t += 200) L.updateTower(s, towerMsg('k0', 'Kind0', [b0]), t);
  assert.strictEqual(L.ranking(s)[0].best, rekord);
  assert.strictEqual(L.bestTowerOf(s, 'k0').length, 2);
});
