'use strict';
/* iPad: Code und Name, Beitritt, Steine etwa 5x pro Sekunde an die Tafel schicken (Version 2).
   Mit ?solo ohne Tafel zum Üben und Ausprobieren. */
(function () {
  var L = window.Wackel, $ = function (id) { return document.getElementById(id); };
  var myId = sessionStorage.getItem('wt-id') || WT.rid(10);
  sessionStorage.setItem('wt-id', myId);
  var name = '', link = null, phase = 'wait', endsAt = 0, seed = 0, refused = '';
  var solo = WT.qs.get('solo') !== null;

  var fromHash = location.hash.replace(/^#/, '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  $('codeIn').value = fromHash;
  if (solo) $('codeIn').value = 'ÜBEN';

  function info() {
    var s = refused ? refused : solo ? 'Üben.' : !link ? '' : link.open ? 'Verbunden.' : 'Verbinde …';
    var p = refused ? '' : phase === 'run' ? ' Los, baue!' : phase === 'end' ? ' Zeit ist um.' : ' Warte auf den Start.';
    $('info').textContent = (name ? name + ': ' : '') + s + p;
  }
  function clock() {
    var left = phase === 'run' ? Math.max(0, Math.round((endsAt - Date.now()) / 1000)) : 0;
    $('zeit').textContent = phase === 'run' ? Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : '';
    if (phase === 'run' && left <= 0) setPhase('end', endsAt, seed);
  }
  function setPhase(p, e, sd) {
    if (p === 'run' && phase !== 'run') game.start(sd);
    if (p !== 'run' && phase === 'run') game.stop();
    phase = p; endsAt = e; seed = sd; info(); clock();
  }

  var cv = $('feld');
  function fit() {
    var r = window.devicePixelRatio || 1, top = cv.getBoundingClientRect().top + window.scrollY;
    var w = window.innerWidth - 48, h = Math.max(300, window.innerHeight - top - 60);
    cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(w * r); cv.height = Math.round(h * r);
  }
  fit(); window.addEventListener('resize', fit);
  var game = WT.createGame(cv, { onHeight: function (h) { $('hoehe').textContent = Math.round(h / 10); } });

  if (solo) window.WTgame = game;     // nur im Übungsmodus, für Tests
  $('los').onclick = function () {
    var n = L.sanitizeName($('nameIn').value);
    if (!n) { $('nameIn').focus(); return; }
    name = n;
    if (solo) { $('anmelden').hidden = true; $('spiel').hidden = false; fit(); setPhase('run', Date.now() + 180000, 7); return; }
    var c = $('codeIn').value.toUpperCase().replace(/[^A-Z]/g, '');
    if (c.length !== 4) { $('codeIn').focus(); return; }
    $('anmelden').hidden = true; $('spiel').hidden = false; fit();
    link = WT.joinRoom(c, {
      onOpen: function () { link.send({ t: 'hi', id: myId, name: name }); info(); },
      onStatus: info,
      onData: function (d) {
        if (!d || typeof d !== 'object') return;
        if (d.t === 'full') { refused = 'Der Raum ist voll.'; game.stop(); info(); }
        else if (d.t === 'phase' && typeof d.phase === 'string') setPhase(d.phase, Date.now() + (+d.left || 0), d.seed | 0);
      }
    });
    info();
  };

  setInterval(function () {      // Steine an die Tafel (die Tafel rechnet die Höhe selbst)
    if (phase !== 'run' || !game.active || !link || !link.open) return;
    var bl = game.getBlocks().map(function (b) {
      return { i: b.i, s: b.s, x: Math.round(b.x * 10) / 10, y: Math.round(b.y * 10) / 10, a: Math.round(b.a * 1000) / 1000 };
    });
    link.send({ t: 'tower', id: myId, name: name, blocks: bl });
  }, 200);
  setInterval(clock, 500);
})();
