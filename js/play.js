'use strict';
/* iPad: Code und Name, Beitritt, Zustand etwa 5x pro Sekunde an die Tafel schicken. */
(function () {
  var L = window.Wackel, $ = function (id) { return document.getElementById(id); };
  var myId = sessionStorage.getItem('wt-id') || WT.rid(10);
  sessionStorage.setItem('wt-id', myId);
  var name = '', height = 0, fallen = 0, link = null, phase = 'wait', endsAt = 0;

  var fromHash = location.hash.replace(/^#/, '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  $('codeIn').value = fromHash;

  function info() {
    var s = !link ? '' : link.open ? 'Verbunden.' : 'Verbinde …';
    var p = phase === 'run' ? ' Runde läuft.' : phase === 'end' ? ' Runde zu Ende.' : ' Warte auf den Start.';
    $('info').textContent = (name ? name + ': ' : '') + s + p;
  }

  $('los').onclick = function () {
    var n = L.sanitizeName($('nameIn').value), c = $('codeIn').value.toUpperCase().replace(/[^A-Z]/g, '');
    if (!n || c.length !== 4) { $('nameIn').focus(); return; }
    name = n; $('anmelden').hidden = true; $('spiel').hidden = false;
    link = WT.joinRoom(c, {
      onOpen: function () { link.send({ t: 'hi', id: myId, name: name }); info(); },
      onStatus: info,
      onData: function (d) { if (d && d.t === 'phase') { if (d.phase === 'run' && phase !== 'run') game.reset();
        phase = d.phase; endsAt = d.endsAt; game.setActive(phase === 'run'); info(); } }
    });
    info();
  };
  var cv = $('feld');
  function fit() {
    var r = window.devicePixelRatio || 1, w = Math.min(window.innerWidth - 48, 900), h = Math.max(300, window.innerHeight - 190);
    cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = w * r; cv.height = h * r;
  }
  fit(); window.addEventListener('resize', fit);
  var game = WT.createGame(cv, {
    onHeight: function (h) { height = h; $('hoehe').textContent = h; },
    onCollapse: function () { fallen++; }
  });

  setInterval(function () {
    if (link && link.open) link.send({ t: 'state', id: myId, name: name, height: height, fallen: fallen });
  }, 200);
})();
