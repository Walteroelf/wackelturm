'use strict';
/* Tafel: Raum öffnen, QR-Code zeigen, Nachrichten der iPads über logic.js annehmen, Rangliste zeigen. */
(function () {
  var L = window.Wackel, room = L.newRoom();
  var code = WT.genCode(4);
  var conns = [], names = Object.create(null), endsAt = 0, timerId = null;
  var $ = function (id) { return document.getElementById(id); };

  var url = new URL('play.html' + WT.netQuery + '#' + code, location.href).href;
  var qr = WT.makeQR(url); if (qr) $('qrBox').appendChild(qr);
  $('code').textContent = code;

  function sendAll(o) { conns.forEach(function (c) { c.send(o); }); }
  function phaseMsg() { return { t: 'phase', phase: room.phase, endsAt: endsAt }; }

  WT.hostRoom(code, {
    onStatus: function (s) { $('status').textContent = s === 'open' ? 'bereit' : s === 'connecting' ? 'verbinde …' : 'Problem: ' + s; },
    onTaken: function () { location.reload(); },
    onConn: function (c) {
      conns.push(c);
      c.send(phaseMsg());
      c.on('data', function (d) { handle(d); });
      c.on('close', function () { conns = conns.filter(function (x) { return x !== c; }); });
    }
  });

  function handle(d) {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'hi') {               // Anmeldung: nur Kennung und Name
      var v = L.validateMessage({ id: d.id, name: d.name, height: 0, fallen: 0 });
      if (v.ok) { names[v.msg.id] = v.msg.name; draw(); }
    } else if (d.t === 'state') {
      L.update(room, d, Date.now());
    }
  }

  function draw() {
    var ids = Object.keys(names);
    $('verbunden').textContent = 'Verbunden: ' + (ids.length ? ids.map(function (i) { return names[i]; }).join(', ') : 'noch niemand');
    var r = L.ranking(room), box = $('rang');
    box.textContent = '';
    r.forEach(function (p) {
      var row = document.createElement('div'); row.className = 'reihe';
      var n = document.createElement('span'); n.className = 'name'; n.textContent = p.name;
      var b = document.createElement('div'); b.className = 'balken';
      var i = document.createElement('i'); i.style.width = Math.min(100, p.height / L.MAX_HEIGHT * 100) + '%'; b.appendChild(i);
      var z = document.createElement('span'); z.className = 'zahl'; z.textContent = Math.round(p.best);
      row.appendChild(n); row.appendChild(b); row.appendChild(z); box.appendChild(row);
    });
  }
  setInterval(draw, 200);

  function tick() {
    if (room.phase !== 'run') return;
    var left = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
    $('timer').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    if (left <= 0) stop();
  }
  function stop() {
    L.end(room); clearInterval(timerId); sendAll(phaseMsg()); $('timer').textContent = 'Ende';
  }
  $('start').onclick = function () {
    var min = Math.max(1, Math.min(30, parseInt($('minuten').value, 10) || 3));
    L.start(room, Date.now()); endsAt = Date.now() + min * 60000;
    clearInterval(timerId); timerId = setInterval(tick, 500); tick(); sendAll(phaseMsg());
  };
  $('ende').onclick = function () { if (room.phase === 'run') stop(); };
})();
