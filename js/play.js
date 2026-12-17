'use strict';
/* iPad: Code und Name, Beitritt, Steine etwa 5x pro Sekunde an die Tafel schicken (Version 2).
   Mit ?solo ohne Tafel zum Üben und Ausprobieren. */
(function () {
  var L = window.Wackel, $ = function (id) { return document.getElementById(id); };
  var myId = sessionStorage.getItem('wt-id') || WT.rid(10);
  sessionStorage.setItem('wt-id', myId);
  var name = '', link = null, phase = 'wait', endsAt = 0, seed = 0, refused = false;
  var solo = WT.qs.get('solo') !== null;

  var fromHash = location.hash.replace(/^#/, '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  if (fromHash.length === 4 && !solo) {          // QR-Code gescannt: Code steht schon fest
    $('codeFeld').hidden = true; $('codeChip').hidden = false; $('codeChip').textContent = fromHash; $('codeIn').value = fromHash;
  }
  if (solo) { $('codeFeld').hidden = true; }

  function banner() {
    var b = $('banner'), t = $('bannerText'), k = $('bannerKlein');
    b.classList.remove('durchsichtig');
    if (refused) { b.hidden = false; t.textContent = 'Der Raum ist voll.'; k.textContent = 'Es spielen schon 15 Kinder.'; }
    else if (phase === 'run') { b.hidden = true; }
    else if (phase === 'end') {
      b.hidden = false; b.classList.add('durchsichtig'); t.textContent = 'Die Zeit ist um!';
      k.textContent = 'Dein höchster Turm: ' + Math.round(game.best / 10) + ' cm';
    } else {
      b.hidden = false; t.textContent = 'Gleich geht es los!';
      k.textContent = solo || (link && link.open) ? 'Warte auf den Start an der Tafel.' : 'Verbinde mit der Tafel …';
    }
    $('codeWechsel').hidden = solo;
    $('punkt').className = 'punkt' + (solo || (link && link.open) ? ' ok' : '');
  }
  function clock() {
    var left = phase === 'run' ? Math.max(0, Math.round((endsAt - Date.now()) / 1000)) : 0;
    $('zeit').textContent = phase === 'run' ? Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : '–:––';
    if (phase === 'run' && left <= 0) setPhase('end', endsAt, seed);
  }
  function setPhase(p, e, sd) {
    if (p === 'run' && phase !== 'run') game.start(sd);
    if (p !== 'run' && phase === 'run') game.stop();
    phase = p; endsAt = e; seed = sd; banner(); clock();
  }

  var cv = $('feld');
  function fit() {
    var r = window.devicePixelRatio || 1, box = cv.parentNode, w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    cv.width = Math.round(w * r); cv.height = Math.round(h * r);
  }
  window.addEventListener('resize', fit);
  var game = WT.createGame(cv, { onHeight: function (h) { $('hoehe').textContent = Math.round(h / 10); } });
  if (solo) window.WTgame = game;     // nur im Übungsmodus, für Tests

  function show() {
    $('anmelden').hidden = true; $('spiel').hidden = false; document.body.classList.add('spielt');
    $('wer').textContent = name; fit(); banner();
  }
  $('los').onclick = function () {
    var n = L.sanitizeName($('nameIn').value);
    if (!n) { $('nameIn').focus(); return; }
    name = n;
    if (solo) { show(); setPhase('run', Date.now() + 180000, 7); return; }
    var c = $('codeIn').value.toUpperCase().replace(/[^A-Z]/g, '');
    if (c.length !== 4) { $('codeIn').focus(); return; }
    show();
    var mine = link = WT.joinRoom(c, {
      onOpen: function () { if (mine !== link) return; link.send({ t: 'hi', id: myId, name: name }); banner(); },
      onStatus: function () { if (mine === link) banner(); },
      onData: function (d) {
        if (mine !== link) return;          // Meldung von einem alten Raum
        if (!d || typeof d !== 'object') return;
        if (d.t === 'full') { refused = true; game.stop(); banner(); }
        else if (d.t === 'phase' && typeof d.phase === 'string') setPhase(d.phase, Date.now() + (+d.left || 0), d.seed | 0);
      }
    });
  };
  $('codeWechsel').onclick = function () {      // zurück zur Anmeldung mit leerem Code-Feld, der Name bleibt
    if (phase === 'run') return;
    if (link) { try { link.close(); } catch (e) { /* weiter */ } }
    link = null; refused = false; game.stop(); phase = 'wait'; endsAt = 0; seed = 0;
    history.replaceState(null, '', location.pathname + location.search);
    $('codeChip').hidden = true; $('codeFeld').hidden = false; $('codeIn').value = '';
    $('spiel').hidden = true; $('anmelden').hidden = false; document.body.classList.remove('spielt');
    $('codeIn').focus();
  };
  $('nameIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('los').click(); });

  setInterval(function () {      // Steine an die Tafel (die Tafel rechnet die Höhe selbst)
    if (phase !== 'run' || !game.active || !link || !link.open) return;
    var bl = game.getBlocks().map(function (b) {
      return { i: b.i, s: b.s, x: Math.round(b.x * 10) / 10, y: Math.round(b.y * 10) / 10, a: Math.round(b.a * 1000) / 1000 };
    });
    link.send({ t: 'tower', id: myId, name: name, blocks: bl });
  }, 200);
  setInterval(clock, 500);
})();
