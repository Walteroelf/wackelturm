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
    onStatus: function (s) { $('status').textContent = s === 'open' ? 'bereit, die iPads können sich anmelden' : s === 'connecting' ? 'verbinde …' : 'Problem: ' + s; },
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
  var total = 0;
  function mode() {
    document.body.classList.toggle('lauf', room.phase !== 'wait'); $('codeKl').textContent = code;
    $('ende').hidden = room.phase !== 'run'; $('nochmal').hidden = room.phase !== 'end';
    showResult();
    fit();
  }
  function showResult() {       // Übersicht aller Türme, wenn die Zeit um ist
    var box = $('ergebnis'), ol = $('ergListe'); ol.textContent = '';
    box.hidden = room.phase !== 'end'; $('turm').style.visibility = room.phase === 'end' ? 'hidden' : '';
    if (room.phase !== 'end') return;
    var list = L.finalList(room), top = Math.max(1, list.length ? list[0].best : 1);
    list.forEach(function (e) {
      var li = document.createElement('li'), r = document.createElement('span'), n = document.createElement('span'), b = document.createElement('span'), i = document.createElement('i'), c = document.createElement('span');
      r.className = 'rang r' + Math.min(e.rank, 4); r.textContent = e.rank; n.className = 'nm'; n.textContent = e.name;
      b.className = 'bal'; i.style.width = Math.max(1, Math.round(e.best / top * 100)) + '%'; b.appendChild(i);
      c.className = 'cm'; c.textContent = e.cm + ' cm';
      li.appendChild(r); li.appendChild(n); li.appendChild(b); li.appendChild(c); ol.appendChild(li);
    });
  }
  function tick() {
    if (room.phase !== 'run') return;
    var left = Math.max(0, Math.round((room.endsAt - Date.now()) / 1000));
    $('timer').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    $('zb').style.transform = 'scaleX(' + Math.max(0, Math.min(1, left * 1000 / total)) + ')';
    $('zb').style.background = left <= 15 ? 'var(--orange)' : 'var(--gruen)';
    if (left <= 0) stop();
  }
  function stop() {
    if (room.phase !== 'run') return;
    L.end(room); clearInterval(timerId); sendAll(phaseMsg()); $('timer').textContent = 'Ende'; $('zb').style.transform = 'scaleX(0)'; mode();
  }
  $('start1').onclick = function () {
    var seed = Math.floor(Math.random() * 2000000000);
    if (!L.startRound(room, Date.now(), minutes, seed)) return;
    total = minutes * 60000; $('codeKl').textContent = code;
    clearInterval(timerId); timerId = setInterval(tick, 500); mode(); tick(); sendAll(phaseMsg());
  };
  $('ende').onclick = stop;
  $('nochmal').onclick = function () {
    room.phase = 'wait'; room.players = Object.create(null); room.seed = null;
    sendAll(phaseMsg()); mode();
  };
  $('minuten').addEventListener('click', function (e) {
    var m = parseInt(e.target.getAttribute && e.target.getAttribute('data-m'), 10);
    if (!(m >= 1 && m <= 5)) return;
    minutes = m;
    Array.prototype.forEach.call($('minuten').children, function (b) { b.className = 'knopf' + (+b.getAttribute('data-m') === m ? '' : ' leise'); });
  });
  function names() {
    var box = $('namen'), ids = Object.keys(room.roster), key = ids.map(function (i) { return room.roster[i]; }).join('|');
    if (box.getAttribute('data-k') === key) return;
    box.setAttribute('data-k', key); box.textContent = '';
    ids.forEach(function (i) { var sp = document.createElement('span'); sp.textContent = room.roster[i]; box.appendChild(sp); });
  }
  setInterval(names, 500);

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
    var r = window.devicePixelRatio || 1, box = cv.parentNode, w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
  }
  fit(); window.addEventListener('resize', fit);
  function rr(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r); ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r); ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r); ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
  }
  var FONT = 'Andika, system-ui, sans-serif';
  function rankOf() {
    var ids = Object.keys(room.roster), out = Object.create(null);
    ids.map(function (id) { return { id: id, best: room.players[id] ? room.players[id].best : 0 }; })
      .filter(function (p) { return p.best > 0; })
      .sort(function (a, b) { return b.best - a.best; })
      .forEach(function (p, i, arr) { out[p.id] = i > 0 && arr[i - 1].best === p.best ? out[arr[i - 1].id] : i + 1; });
    return out;
  }
  function drawCell(id, k, cell, rank, u) {
    var p = room.players[id], blocks = p ? p.blocks : [], view = L.viewFor(blocks);
    var head = Math.min(78 * u, cell.h * 0.15), body = { x: cell.x, y: cell.y + head, w: cell.w, h: cell.h - head };
    var o = L.worldToCell(view, body, 0, 0), s = o.scale, rad = 14 * u;
    ctx.save(); rr(cell.x, cell.y, cell.w, cell.h, rad); ctx.clip();
    // Turmfeld: Himmel, Wiese, Platte
    ctx.fillStyle = '#E3F3FC'; ctx.fillRect(body.x, body.y, body.w, body.h);
    ctx.save(); ctx.beginPath(); ctx.rect(body.x, body.y, body.w, body.h); ctx.clip();
    ctx.translate(o.x, o.y); ctx.scale(s, s);
    var P = L.PLATFORM, gy = P.top + P.h + 30, xl = -o.x / s + body.x / s, xr = xl + body.w / s;
    ctx.fillStyle = '#A6D27A'; ctx.fillRect(xl, gy, xr - xl, L.WORLD_H); ctx.fillStyle = '#46A84A'; ctx.fillRect(xl, gy, xr - xl, 8);
    ctx.fillStyle = '#0D2B4E'; ctx.fillRect(P.x1, P.top, P.x2 - P.x1, P.h);
    ctx.fillRect(P.x1 + 20, P.top + P.h, 16, gy - P.top - P.h + 4); ctx.fillRect(P.x2 - 36, P.top + P.h, 16, gy - P.top - P.h + 4);
    WT.drawBlocks(ctx, blocks, 3 / s * Math.max(0.35, Math.min(1, s * 2.2)));
    ctx.restore();
    // Kopf: Platz, Name, Höhe
    ctx.fillStyle = COLORS[k % COLORS.length]; ctx.fillRect(cell.x, cell.y, cell.w, head);
    ctx.fillStyle = '#0D2B4E'; ctx.fillRect(cell.x, cell.y + head - 2 * u, cell.w, 2 * u);
    var pad = 10 * u, bx = cell.x + pad, nameFs = Math.max(12 * u, Math.min(34 * u, cell.w / 6.5));
    if (rank) {
      var br = head * 0.3; ctx.fillStyle = rank === 1 ? '#FFD100' : rank === 2 ? '#FFFFFF' : rank === 3 ? '#F39200' : '#E3F3FC';
      ctx.beginPath(); ctx.arc(bx + br, cell.y + head / 2, br, 0, 7); ctx.fill(); ctx.strokeStyle = '#0D2B4E'; ctx.lineWidth = 2.5 * u; ctx.stroke();
      ctx.fillStyle = '#0D2B4E'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = (br * 1.2) + 'px ' + FONT; ctx.fillText(rank, bx + br, cell.y + head / 2 + 1 * u);
      bx += br * 2 + 8 * u;
    }
    ctx.fillStyle = '#0D2B4E'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = nameFs + 'px ' + FONT;
    var cmTxt = Math.round((p ? p.height : 0) / 10) + ' cm', cmFs = nameFs * 1.05;
    ctx.font = cmFs + 'px ' + FONT; var cmW = ctx.measureText(cmTxt).width;
    ctx.font = nameFs + 'px ' + FONT; ctx.fillText(room.roster[id], bx, cell.y + head / 2, Math.max(20, cell.x + cell.w - pad * 2 - cmW - bx));
    ctx.textAlign = 'right'; ctx.font = cmFs + 'px ' + FONT; ctx.fillText(cmTxt, cell.x + cell.w - pad, cell.y + head / 2);
    ctx.restore();
    ctx.strokeStyle = '#0D2B4E'; ctx.lineWidth = 3 * u; rr(cell.x, cell.y, cell.w, cell.h, rad); ctx.stroke();
  }
  function draw() {
    requestAnimationFrame(draw);
    if (room.phase === 'wait') return;
    var u = cv.width / cv.clientWidth, ids = Object.keys(room.roster), n = Math.max(1, ids.length);
    ctx.fillStyle = '#EEF5FA'; ctx.fillRect(0, 0, cv.width, cv.height);
    var cols = n <= 5 ? n : Math.ceil(n / 2), rows = n <= 5 ? 1 : 2;   // bis 5 in einer Reihe, sonst zwei Reihen
    var gap = 12 * u, cw = (cv.width - gap * (cols + 1)) / cols, ch = (cv.height - gap * (rows + 1)) / rows;
    // wenige Kinder: Spalten nicht zu breit, Gruppe mittig
    var maxW = Math.max(220 * u, ch * 0.55); if (cw > maxW) cw = maxW;
    var x0 = (cv.width - (cw * cols + gap * (cols - 1))) / 2, ranks = rankOf();
    ids.forEach(function (id, k) {
      var c = k % cols, r = Math.floor(k / cols);
      drawCell(id, k, { x: x0 + c * (cw + gap), y: gap + r * (ch + gap), w: cw, h: ch }, ranks[id], u);
    });
  }
  mode(); requestAnimationFrame(draw);
})();
