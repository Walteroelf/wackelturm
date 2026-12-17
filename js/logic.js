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
    return { phase: 'wait', startedAt: null, players: Object.create(null) };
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

  var api = {
    MAX_HEIGHT: MAX_HEIGHT, MAX_NAME: MAX_NAME, MIN_GAP_MS: MIN_GAP_MS,
    sanitizeName: sanitizeName, validateMessage: validateMessage,
    towerHeight: towerHeight, hasCollapsed: hasCollapsed,
    newRoom: newRoom, start: start, end: end, update: update, ranking: ranking
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Wackel = api;
})(typeof window !== 'undefined' ? window : globalThis);
