'use strict';
/* Wackelturm: gemeinsame Hilfen (Verbindungsart, Code, QR). Kleine Auswahl aus mathe-runde/js/common.js */
window.WT = window.WT || {};
(function (WT) {
  WT.VERSION = '0.4.0';
  WT.PREFIX = 'wackelturm-';
  WT.CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  WT.qs = new URLSearchParams(location.search);
  // ?net=bc: Testbetrieb ohne Internet, alle Seiten im selben Browser (BroadcastChannel)
  WT.NET = WT.qs.get('net') === 'bc' ? 'bc' : 'peer';
  WT.netQuery = WT.NET === 'bc' ? '?net=bc' : '';
  WT.genCode = function (n) {
    n = n || 4; var s = '';
    for (var i = 0; i < n; i++) s += WT.CODE_CHARS[Math.floor(Math.random() * WT.CODE_CHARS.length)];
    return s;
  };
  WT.rid = function (n) {
    n = n || 8; var c = 'abcdefghjkmnpqrstuvwxyz23456789', s = '';
    for (var i = 0; i < n; i++) s += c[Math.floor(Math.random() * c.length)];
    return s;
  };
  WT.makeQR = function (url) {
    try {
      var qr = qrcode(0, 'M'); qr.addData(url); qr.make();
      var n = qr.getModuleCount(), cell = 8, q = 3, size = (n + q * 2) * cell;
      var c = document.createElement('canvas'); c.width = c.height = size;
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.fillStyle = '#0D2B4E';
      for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (qr.isDark(r, k)) g.fillRect((k + q) * cell, (r + q) * cell, cell, cell);
      return c;
    } catch (e) { console.error(e); return null; }
  };

  // Farben der Steine (Olympia-Palette) und gemeinsames Zeichnen: iPad und Tafel benutzen dieselbe Funktion.
  WT.SHAPE_COLORS = { balken: '#4DB2E6', quadrat: '#FFD100', l: '#46A84A', t: '#F39200', kreuz: '#A6D27A', dach: '#B9C1C8' };
  // ctx ist schon auf Spielfeld-Einheiten umgerechnet (translate + scale). outline = Strichstärke in Einheiten.
  WT.drawBlocks = function (ctx, blocks, outline) {
    var L = window.Wackel;
    blocks.forEach(function (b) {
      var polys = L.blockPolys(b);
      function path(pl) { ctx.beginPath(); pl.forEach(function (v, i) { i ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y); }); ctx.closePath(); }
      ctx.lineJoin = 'round'; ctx.strokeStyle = '#0D2B4E'; ctx.fillStyle = '#0D2B4E'; ctx.lineWidth = outline * 2;
      polys.forEach(function (pl) { path(pl); ctx.stroke(); ctx.fill(); });
      ctx.fillStyle = WT.SHAPE_COLORS[b.s] || '#B9C1C8'; ctx.lineWidth = 1; ctx.strokeStyle = ctx.fillStyle;
      polys.forEach(function (pl) { path(pl); ctx.fill(); ctx.stroke(); });   // dünner Strich in Füllfarbe gegen Nähte
    });
  };
  WT.Emitter = class {
    constructor() { this._h = {}; }
    on(e, f) { (this._h[e] = this._h[e] || []).push(f); return this; }
    emit(e, ...a) { (this._h[e] || []).slice().forEach(function (f) { try { f(...a); } catch (err) { console.error(err); } }); }
  };
})(window.WT);
