'use strict';
/* Tafel (Version 2): Raum öffnen, QR-Code zeigen, Steine der iPads über logic.js prüfen und jeden Turm 1:1 zeichnen.
   Die Höhe rechnet die Tafel selbst aus den Steinen. */
(function () {
  var L = window.Wackel, room = L.newRoom();
  var code = WT.genCode(4);
  var conns = [], minutes = 3, timerId = null;
  var $ = function (id) { return document.getElementById(id); };
  var COLORS = ['#4DB2E6', '#FFD100', '#46A84A', '#F39200', '#A6D27A', '#B9C1C8'];

  var url = new URL('play.html' + WT.netQuery + '#' + code, location.href).href;
  var qr = WT.makeQR(url); if (qr) $('qrBox').appendChild(qr);
  $('code').textContent = code;

  function phaseMsg() {
    return { t: 'phase', phase: room.phase, left: room.phase === 'run' ? Math.max(0, room.endsAt - Date.now()) : 0, seed: room.seed || 0 };
  }
  function sendAll(o) { conns.forEach(function (c) { try { c.send(o); } catch (e) { /* Verbindung weg */ } }); }

  WT.hostRoom(code, {
    onStatus: function (s) { $('status').textContent = s === 'open' ? 'bereit' : s === 'connecting' ? 'verbinde …' : 'Problem: ' + s; },
    onTaken: function () { location.reload(); },
    onConn: function (c) {
      conns.push(c);
      c.on('data', function (d) { handle(d, c); });
      c.on('close', function () { conns = conns.filter(function (x) { return x !== c; }); });
    }
  });

  function handle(d, c) {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'hi') {                       // Anmeldung: nur Kennung und Name, höchstens 15 Kinder
      var r = L.register(room, d.id, d.name);
      if (!r.ok) { if (r.reason === 'voll') c.send({ t: 'full' }); return; }
      c.send(phaseMsg());
    } else if (d.t === 'tower') {
      L.updateTower(room, d, Date.now());     // ignoriert alles, was nicht stimmt; eine mitgeschickte Höhe zählt nie
    }
  }

  // ---- Runde ----
  function tick() {
    if (room.phase !== 'run') return;
    var left = Math.max(0, Math.round((room.endsAt - Date.now()) / 1000));
    $('timer').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    if (left <= 0) stop();
  }
  function stop() {
    if (room.phase !== 'run') return;
    L.end(room); clearInterval(timerId); sendAll(phaseMsg()); $('timer').textContent = 'Ende';
  }
  $('start').onclick = function () {
    var seed = Math.floor(Math.random() * 2000000000);
    if (!L.startRound(room, Date.now(), minutes, seed)) return;
    clearInterval(timerId); timerId = setInterval(tick, 500); tick(); sendAll(phaseMsg());
  };
  $('ende').onclick = stop;
  $('minuten').addEventListener('click', function (e) {
    var m = parseInt(e.target.getAttribute && e.target.getAttribute('data-m'), 10);
    if (!(m >= 1 && m <= 5)) return;
    minutes = m;
    Array.prototype.forEach.call($('minuten').children, function (b) { b.className = 'knopf' + (+b.getAttribute('data-m') === m ? '' : ' leise'); });
  });


  // ?demo: 15 erfundene Kinder mit Türmen, nur zum Anschauen der Tafel (keine Verbindung nötig)
  if (WT.qs.get('demo') !== null) {
    var nm = ['Anna', 'Ben', 'Clara', 'David', 'Emma', 'Finn', 'Greta', 'Hanna', 'Ida', 'Jan', 'Kim', 'Lea', 'Max', 'Nele', 'Ole'];
    L.startRound(room, Date.now(), 5, 5);
    nm.forEach(function (n, k) {
      L.register(room, 'demo' + k, n);
      var bl = [], cnt = 2 + (k * 7) % 11;
      for (var i = 0; i < cnt; i++) bl.push({ i: i, s: L.shapeAt(5, i), x: 400 + ((i * 37 + k * 11) % 40) - 20, y: 880 - i * 62, a: ((i + k) % 5 - 2) * 0.04 });
      L.updateTower(room, { id: 'demo' + k, name: n, blocks: bl }, Date.now());
    });
  }

  // ---- Zeichnen: eine Spalte je Kind, jeder Turm im selben Maßstab wie auf dem iPad ----
  var cv = $('turm'), ctx = cv.getContext('2d');
  function fit() {
    var r = window.devicePixelRatio || 1, top = cv.getBoundingClientRect().top + window.scrollY;
    var w = window.innerWidth - 40, h = Math.max(300, window.innerHeight - top - 40);
    cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(w * r); cv.height = Math.round(h * r);
  }
  fit(); window.addEventListener('resize', fit);

  function rankOf() {
    var ids = Object.keys(room.roster), out = Object.create(null);
    ids.map(function (id) { return { id: id, best: room.players[id] ? room.players[id].best : 0 }; })
      .filter(function (p) { return p.best > 0; })
      .sort(function (a, b) { return b.best - a.best; })
      .forEach(function (p, i, arr) { out[p.id] = i > 0 && arr[i - 1].best === p.best ? out[arr[i - 1].id] : i + 1; });
    return out;
  }
  function drawCell(id, k, cell, rank) {
    var p = room.players[id], blocks = p ? p.blocks : [], view = L.viewFor(blocks);
    var u = cv.width / cv.clientWidth, head = Math.min(80 * u, cell.h * 0.14), body = { x: cell.x, y: cell.y + head, w: cell.w, h: cell.h - head };
    var o = L.worldToCell(view, body, 0, 0), s = o.scale, outline = Math.max(1.2, 2.5 / s * (s > 0.3 ? 0.5 : 1));
    // Kopf: Name, Höhe
    ctx.fillStyle = COLORS[k % COLORS.length]; ctx.fillRect(cell.x, cell.y, cell.w, head);
    ctx.strokeStyle = '#0D2B4E'; ctx.lineWidth = 3 * u; ctx.strokeRect(cell.x, cell.y, cell.w, cell.h);
    ctx.fillStyle = '#0D2B4E'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    var fs = Math.max(11 * u, Math.min(34 * u, cell.w / 7)); ctx.font = '700 ' + fs + 'px Andika, system-ui, sans-serif';
    ctx.fillText((rank ? rank + '. ' : '') + room.roster[id], cell.x + 8, cell.y + head * 0.33, cell.w - 12);
    ctx.font = '700 ' + fs * 0.9 + 'px Andika, system-ui, sans-serif';
    ctx.fillText(Math.round((p ? p.height : 0) / 10) + ' cm', cell.x + 8, cell.y + head * 0.72, cell.w * 0.5);
    ctx.textAlign = 'right'; ctx.fillText('★ ' + Math.round((p ? p.best : 0) / 10), cell.x + cell.w - 8, cell.y + head * 0.72, cell.w * 0.5);
    // Turm
    ctx.save(); ctx.beginPath(); ctx.rect(body.x, body.y, body.w, body.h); ctx.clip();
    ctx.fillStyle = '#EEF5FA'; ctx.fillRect(body.x, body.y, body.w, body.h);
    ctx.translate(o.x, o.y); ctx.scale(s, s);
    var P = L.PLATFORM;
    ctx.fillStyle = '#A6D27A'; ctx.fillRect(0, P.top + P.h + 30, L.WORLD_W, L.WORLD_H);
    ctx.fillStyle = '#0D2B4E'; ctx.fillRect(P.x1, P.top, P.x2 - P.x1, P.h);
    WT.drawBlocks(ctx, blocks, 3 / s * Math.max(0.35, Math.min(1, s * 2.2)));
    ctx.restore();
  }
  function draw() {
    var ids = Object.keys(room.roster), n = Math.max(1, ids.length);
    ctx.fillStyle = '#DCE7F0'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (!ids.length) {
      ctx.fillStyle = '#0D2B4E'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '700 ' + cv.height / 12 + 'px Andika, system-ui, sans-serif';
      ctx.fillText('Warte auf die iPads …', cv.width / 2, cv.height / 2);
    }
    var cols = n <= 5 ? n : Math.ceil(n / 2), rows = n <= 5 ? 1 : 2;   // bis 5 in einer Reihe, sonst zwei Reihen
    var gap = 8, cw = (cv.width - gap * (cols + 1)) / cols, ch = (cv.height - gap * (rows + 1)) / rows;
    var ranks = rankOf();
    ids.forEach(function (id, k) {
      var c = k % cols, r = Math.floor(k / cols);
      drawCell(id, k, { x: gap + c * (cw + gap), y: gap + r * (ch + gap), w: cw, h: ch }, ranks[id]);
    });
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();
