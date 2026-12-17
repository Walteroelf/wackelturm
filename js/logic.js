// Wackelturm – Regeln als reine Logik (ohne Oberfläche, ohne Netz). Getestet in tests/.
// Läuft im Browser (window.Wackel) und in Node (module.exports).
(function (root) {
  'use strict';

  var MAX_HEIGHT = 2000;     // größte erlaubte Höhe (Spiel-Einheiten)
  var MAX_NAME = 12;         // Zeichen
  var MAX_ID = 40;           // Zeichen
  var MAX_FALLEN = 1000;
  var SETTLED_SPEED = 0.5;   // darunter gilt ein Block als ruhend
  var COLLAPSE_MIN_PEAK = 150;
  var MIN_GAP_MS = 50;       // pro Gerät: Nachrichten näher beieinander werden ignoriert

  // Version 2 (Ziehen und Ablegen)
  var WORLD_W = 800, WORLD_H = 1000;                      // Spielfeld in Spiel-Einheiten (10 Einheiten = 1 cm)
  var PLATFORM = { x1: 290, x2: 510, top: 900, h: 30 };   // Bauplatte
  var MAX_BLOCKS = 60;       // Steine pro Nachricht
  var MAX_KIDS = 15;         // Kinder pro Raum
  var TOWER_MIN_GAP_MS = 100;
  var STILL_MS = 1500;       // so lange muss der Turm ruhig stehen, damit die Höhe zählt
  var MOVE_POS = 2, MOVE_ANG = 0.02;   // kleiner als das gilt als ruhig
  var TOUCH_EPS = 4;         // Abstand, bis zu dem sich Steine noch "berühren"
  var VIEW_MARGIN = 150;     // Luft über dem höchsten Stein
  var DURATIONS = [1, 2, 3, 4, 5];     // Minuten
  var SHAPES = ['balken', 'quadrat', 'l', 't', 'kreuz', 'dach'];
  // Teile je Form als Rechtecke, Mitte relativ zur Mitte des Steins
  var PARTS = {
    balken:  [{ x: 0, y: 0, w: 160, h: 40 }],
    quadrat: [{ x: 0, y: 0, w: 80, h: 80 }],
    l:       [{ x: -20, y: 0, w: 40, h: 120 }, { x: 20, y: 40, w: 40, h: 40 }],
    t:       [{ x: 0, y: -40, w: 120, h: 40 }, { x: 0, y: 20, w: 40, h: 80 }],
    kreuz:   [{ x: 0, y: 0, w: 120, h: 40 }, { x: 0, y: 0, w: 40, h: 120 }],
    dach:    [{ x: 0, y: 20, w: 120, h: 40 }, { x: 0, y: -20, w: 60, h: 40 }]
  };

  // Name: nur Text, höchstens 12 Zeichen, keine spitzen Klammern, keine Steuerzeichen.
  function sanitizeName(s) {
    if (typeof s !== 'string') return null;
    var t = s.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim();
    t = Array.from(t).slice(0, MAX_NAME).join('').trim();
    return t === '' ? null : t;
  }

  function isCount(n) {
    return typeof n === 'number' && isFinite(n) && Math.floor(n) === n && n >= 0 && n <= MAX_FALLEN;
  }

  // Prüft eine Nachricht { id, name, height, fallen } von einem iPad. Glaubt dem Absender nichts.
  function validateMessage(m) {
    if (!m || typeof m !== 'object' || Array.isArray(m)) return { ok: false };
    if (typeof m.id !== 'string' || m.id.length < 1 || m.id.length > MAX_ID) return { ok: false };
    var name = sanitizeName(m.name);
    if (name === null) return { ok: false };
    var h = m.height;
    if (typeof h !== 'number' || !isFinite(h) || h < 0 || h > MAX_HEIGHT) return { ok: false };
    var fallen = m.fallen === undefined ? 0 : m.fallen;
    if (!isCount(fallen)) return { ok: false };
    return { ok: true, msg: { id: m.id, name: name, height: h, fallen: fallen } };
  }

  function newRoom() {
    return { phase: 'wait', startedAt: null, endsAt: null, seed: null, roster: Object.create(null), players: Object.create(null) };
  }

  // Start einer Runde: alle Einträge beginnen neu.
  function start(room, now) {
    room.phase = 'run';
    room.startedAt = now;
    room.players = Object.create(null);
    return room;
  }

  function end(room) {
    room.phase = 'end';
    return room;
  }

  // Nimmt eine Nachricht an. Nur während der Runde, nur gültige, nicht zu häufige.
  function update(room, raw, now) {
    if (room.phase !== 'run') return false;
    var v = validateMessage(raw);
    if (!v.ok) return false;
    var m = v.msg;
    var p = room.players[m.id];
    if (p && now - p.lastAt <= MIN_GAP_MS) return false;
    if (!p) {
      p = room.players[m.id] = { id: m.id, name: m.name, height: 0, best: 0, bestAt: now, fallen: 0, lastAt: now };
    }
    p.name = m.name;
    p.height = m.height;
    p.fallen = m.fallen;
    p.lastAt = now;
    if (m.height > p.best) { p.best = m.height; p.bestAt = now; }
    return true;
  }

  // Rangliste: beste Höhe zuerst, bei Gleichstand der früher erreichte Wert.
  function ranking(room) {
    return Object.keys(room.players).map(function (k) {
      var p = room.players[k];
      return { id: p.id, name: p.name, height: p.height, best: p.best, bestAt: p.bestAt, fallen: p.fallen };
    }).sort(function (a, b) {
      return (b.best - a.best) || (a.bestAt - b.bestAt);
    });
  }

  // Höhe des Turms: Abstand der Plattform-Oberkante zum höchsten ruhenden Block.
  // blocks: [{ top, speed }], y wächst nach unten. Fallende Blöcke (schnell) und abgestürzte zählen nicht.
  function towerHeight(blocks, platformTop) {
    var best = 0;
    (blocks || []).forEach(function (b) {
      if (!b || typeof b.top !== 'number' || !isFinite(b.top)) return;
      if (typeof b.speed !== 'number' || !isFinite(b.speed) || b.speed >= SETTLED_SPEED) return;
      if (b.top >= platformTop) return;
      var h = platformTop - b.top;
      if (h > best) best = h;
    });
    return Math.min(MAX_HEIGHT, Math.round(best));
  }

  // Einsturz: ein Turm mit Spitze ab 150, der unter die Hälfte seiner Spitze sinkt.
  function hasCollapsed(peak, height) {
    return peak >= COLLAPSE_MIN_PEAK && height < peak * 0.5;
  }

  // ======================= Version 2 =======================

  function isNum(n) { return typeof n === 'number' && isFinite(n); }

  // Form des Steins Nummer i: für alle Geräte mit gleichem Samen gleich.
  function shapeAt(seed, i) {
    var h = Math.imul(seed | 0, 0x9E3779B1) ^ Math.imul((i | 0) + 0x7F4A7C15, 0x85EBCA6B);
    h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D);
    h ^= h >>> 12; h = Math.imul(h, 0x297A2D39);
    h ^= h >>> 15;
    return SHAPES[(h >>> 0) % SHAPES.length];
  }

  function shapeParts(name) {
    return (PARTS[name] || []).map(function (p) { return { x: p.x, y: p.y, w: p.w, h: p.h }; });
  }

  // Die Eckpunkte aller Teile eines Steins im Spielfeld (mit Drehung a in Bogenmaß, y nach unten).
  function blockPolys(b) {
    var parts = PARTS[b.s]; if (!parts) return [];
    var c = Math.cos(b.a), sn = Math.sin(b.a);
    return parts.map(function (p) {
      return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (k) {
        var px = p.x + k[0] * p.w / 2, py = p.y + k[1] * p.h / 2;
        return { x: b.x + px * c - py * sn, y: b.y + px * sn + py * c };
      });
    });
  }

  function blockTop(b) {
    var top = Infinity;
    blockPolys(b).forEach(function (poly) { poly.forEach(function (pt) { if (pt.y < top) top = pt.y; }); });
    return top;
  }

  function projectPoly(poly, ax, ay) {
    var min = Infinity, max = -Infinity;
    poly.forEach(function (pt) { var d = pt.x * ax + pt.y * ay; if (d < min) min = d; if (d > max) max = d; });
    return [min, max];
  }

  // Berühren sich zwei (konvexe) Vierecke, mit Spielraum eps? (Trenn-Achsen-Verfahren)
  function polysTouch(p, q, eps) {
    var polys = [p, q];
    for (var k = 0; k < 2; k++) {
      var poly = polys[k];
      for (var i = 0; i < poly.length; i++) {
        var a = poly[i], b = poly[(i + 1) % poly.length];
        var ax = a.y - b.y, ay = b.x - a.x, len = Math.sqrt(ax * ax + ay * ay);
        if (len === 0) continue;
        ax /= len; ay /= len;
        var r1 = projectPoly(p, ax, ay), r2 = projectPoly(q, ax, ay);
        if (r1[1] + eps < r2[0] || r2[1] + eps < r1[0]) return false;
      }
    }
    return true;
  }

  // Höhe des Turms: höchster Punkt der Steine, die über Berührung mit der Bauplatte verbunden sind.
  function heightFromBlocks(blocks) {
    var plat = [{ x: PLATFORM.x1, y: PLATFORM.top }, { x: PLATFORM.x2, y: PLATFORM.top },
                { x: PLATFORM.x2, y: PLATFORM.top + PLATFORM.h }, { x: PLATFORM.x1, y: PLATFORM.top + PLATFORM.h }];
    var items = [];
    (blocks || []).forEach(function (b) {
      if (!b || !isNum(b.x) || !isNum(b.y) || !isNum(b.a)) return;
      var polys = blockPolys(b); if (!polys.length) return;
      var top = blockTop(b);
      if (!isNum(top) || top >= PLATFORM.top) return;       // abgestürzt oder unter der Platte
      items.push({ polys: polys, top: top });
    });
    var inTower = items.map(function () { return false; });
    var queue = [];
    items.forEach(function (it, idx) {
      if (it.polys.some(function (pl) { return polysTouch(pl, plat, TOUCH_EPS); })) { inTower[idx] = true; queue.push(idx); }
    });
    while (queue.length) {
      var cur = queue.pop();
      items.forEach(function (other, idx) {
        if (inTower[idx]) return;
        var hit = items[cur].polys.some(function (p1) { return other.polys.some(function (p2) { return polysTouch(p1, p2, TOUCH_EPS); }); });
        if (hit) { inTower[idx] = true; queue.push(idx); }
      });
    }
    var best = 0;
    items.forEach(function (it, idx) { if (inTower[idx] && PLATFORM.top - it.top > best) best = PLATFORM.top - it.top; });
    return Math.min(MAX_HEIGHT, Math.max(0, Math.round(best)));
  }

  // Prüft eine Nachricht { id, name, blocks:[{ i, s, x, y, a }] }. Glaubt dem Absender nichts.
  function validateTower(m, seed) {
    if (!m || typeof m !== 'object' || Array.isArray(m)) return { ok: false };
    if (typeof m.id !== 'string' || m.id.length < 1 || m.id.length > MAX_ID) return { ok: false };
    var name = sanitizeName(m.name); if (name === null) return { ok: false };
    if (typeof seed !== 'number' || !isFinite(seed) || Math.floor(seed) !== seed) return { ok: false };
    if (!Array.isArray(m.blocks) || m.blocks.length > MAX_BLOCKS) return { ok: false };
    var seen = Object.create(null), out = [];
    for (var k = 0; k < m.blocks.length; k++) {
      var b = m.blocks[k];
      if (!b || typeof b !== 'object') return { ok: false };
      if (typeof b.i !== 'number' || Math.floor(b.i) !== b.i || b.i < 0 || b.i > 1000000) return { ok: false };
      if (seen[b.i]) return { ok: false };
      seen[b.i] = true;
      if (typeof b.s !== 'string' || b.s !== shapeAt(seed, b.i)) return { ok: false };
      if (!isNum(b.x) || b.x < 0 || b.x > WORLD_W) return { ok: false };
      if (!isNum(b.y) || b.y < -3000 || b.y > WORLD_H + 300) return { ok: false };
      if (!isNum(b.a) || b.a < -100 || b.a > 100) return { ok: false };
      out.push({ i: b.i, s: b.s, x: b.x, y: b.y, a: b.a });
    }
    return { ok: true, msg: { id: m.id, name: name, blocks: out } };
  }

  // Beitritt: höchstens 15 Kinder. Dasselbe Kind darf sich erneut anmelden.
  function register(room, id, name) {
    if (typeof id !== 'string' || id.length < 1 || id.length > MAX_ID) return { ok: false, reason: 'id' };
    var n = sanitizeName(name); if (n === null) return { ok: false, reason: 'name' };
    if (!(id in room.roster) && Object.keys(room.roster).length >= MAX_KIDS) return { ok: false, reason: 'voll' };
    room.roster[id] = n;
    return { ok: true, name: n };
  }

  // Rundenstart mit 1 bis 5 Minuten und dem Samen für die Steinfolge.
  function startRound(room, now, minutes, seed) {
    if (typeof minutes !== 'number' || DURATIONS.indexOf(minutes) < 0) return false;
    if (typeof seed !== 'number' || !isFinite(seed) || Math.floor(seed) !== seed) return false;
    room.phase = 'run'; room.startedAt = now; room.endsAt = now + minutes * 60000; room.seed = seed;
    room.players = Object.create(null);
    return true;
  }

  function moved(prev, cur) {
    if (prev.length !== cur.length) return true;
    var byI = Object.create(null);
    prev.forEach(function (b) { byI[b.i] = b; });
    return cur.some(function (b) {
      var o = byI[b.i];
      return !o || Math.abs(o.x - b.x) > MOVE_POS || Math.abs(o.y - b.y) > MOVE_POS || Math.abs(o.a - b.a) > MOVE_ANG;
    });
  }

  // Nimmt die Steine eines Kindes an. Die Höhe rechnet die Tafel selbst, sie zählt erst nach 1,5 s Ruhe.
  function updateTower(room, raw, now) {
    if (room.phase !== 'run') return false;
    if (typeof room.endsAt === 'number' && now > room.endsAt) return false;
    var v = validateTower(raw, room.seed);
    if (!v.ok || !(v.msg.id in room.roster)) return false;
    var m = v.msg, p = room.players[m.id];
    if (p && now - p.lastAt < TOWER_MIN_GAP_MS) return false;
    if (!p) {
      p = room.players[m.id] = { id: m.id, name: m.name, height: 0, best: 0, bestAt: now, fallen: 0, lastAt: now, blocks: [], stillSince: now };
    } else if (moved(p.blocks, m.blocks)) {
      p.stillSince = now;
    }
    p.name = m.name; p.blocks = m.blocks; p.lastAt = now;
    p.height = heightFromBlocks(m.blocks);
    if (now - p.stillSince >= STILL_MS && p.height > p.best) { p.best = p.height; p.bestAt = now; }
    return true;
  }

  function towerOf(room, id) {
    var p = room.players[id];
    return p ? p.blocks.map(function (b) { return { i: b.i, s: b.s, x: b.x, y: b.y, a: b.a }; }) : [];
  }

  // Ausschnitt des Spielfelds: unten immer die Bauplatte, oben genug Platz über dem höchsten Stein.
  // Dieselbe Funktion für iPad und Tafel, damit beide gleich aussehen.
  function viewFor(blocks) {
    var minTop = Infinity;
    (blocks || []).forEach(function (b) {
      if (!b || !isNum(b.x) || !isNum(b.y) || !isNum(b.a)) return;
      var t = blockTop(b);
      if (isNum(t) && t < WORLD_H && t < minTop) minTop = t;
    });
    return { top: Math.min(0, minTop - VIEW_MARGIN), bottom: WORLD_H };
  }

  // Punkt im Spielfeld -> Punkt in einer Zelle { x, y, w, h } (z. B. Spalte auf der Tafel). Gleicher Maßstab in x und y.
  function worldToCell(view, cell, x, y) {
    var scale = Math.min(cell.w / WORLD_W, cell.h / (view.bottom - view.top));
    return { x: cell.x + cell.w / 2 + (x - WORLD_W / 2) * scale, y: cell.y + cell.h - (view.bottom - y) * scale, scale: scale };
  }

  var api = {
    MAX_HEIGHT: MAX_HEIGHT, MAX_NAME: MAX_NAME, MIN_GAP_MS: MIN_GAP_MS,
    sanitizeName: sanitizeName, validateMessage: validateMessage,
    towerHeight: towerHeight, hasCollapsed: hasCollapsed,
    newRoom: newRoom, start: start, end: end, update: update, ranking: ranking,
    WORLD_W: WORLD_W, WORLD_H: WORLD_H, PLATFORM: PLATFORM, SHAPES: SHAPES, DURATIONS: DURATIONS, MAX_BLOCKS: MAX_BLOCKS, MAX_KIDS: MAX_KIDS,
    shapeAt: shapeAt, shapeParts: shapeParts, blockPolys: blockPolys, blockTop: blockTop, heightFromBlocks: heightFromBlocks,
    validateTower: validateTower, register: register, startRound: startRound, updateTower: updateTower, towerOf: towerOf,
    viewFor: viewFor, worldToCell: worldToCell
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Wackel = api;
})(typeof window !== 'undefined' ? window : globalThis);
