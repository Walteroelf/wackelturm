'use strict';
/* Turmspiel Version 2 (Matter.js): Stein mit dem Finger greifen, ziehen, loslassen. Der Stein hängt am Berührungspunkt
   und schwingt und kippt nach der Physik mit. Steinfolge, Höhe und Ausschnitt kommen aus logic.js (getestet).
   Hier nur Physik, Greifen und Zeichnen. */
(function (WT) {
  var L = window.Wackel, M = window.Matter;
  var W = L.WORLD_W, H = L.WORLD_H, PLAT = L.PLATFORM;
  var STEP = 1000 / 60;
  var SPAWN_X = W - 160;             // bereitliegender Stein rechts (Rechtshänder), Vorschau links
  var GRAB_NEAR = 70;                // so nah neben dem Stein darf man ihn noch greifen (große Finger)
  var STILL_SPEED = 0.25, STILL_MS = 1000, MILESTONE = 200;   // 20 cm

  WT.createGame = function (canvas, cb) {
    var ctx = canvas.getContext('2d');
    var engine = M.Engine.create({ gravity: { y: 0.65 }, positionIterations: 14, velocityIterations: 10 });
    var platform = M.Bodies.rectangle((PLAT.x1 + PLAT.x2) / 2, PLAT.top + PLAT.h / 2, PLAT.x2 - PLAT.x1, PLAT.h, { isStatic: true, friction: 0.7, frictionStatic: 1.5 });
    M.Composite.add(engine.world, platform);

    var seed = 1, nextI = 0, active = false;
    var blocks = [];          // { i, s, body, off }  off = Ursprung minus Schwerpunkt (ungedreht)
    var held = null, grab = null, pointer = null;
    var best = 0, prog = 0, recordUntil = 0, stillSince = 0, lastCheer = 0, cheerUntil = 0, everGrabbed = false, full = false;
    var view = L.viewFor([]), viewNow = view.top;

    function clear() {
      blocks.forEach(function (b) { M.Composite.remove(engine.world, b.body); });
      blocks = []; release(); nextI = 0; best = 0; prog = 0; recordUntil = 0; stillSince = performance.now(); lastCheer = 0; full = false;
    }

    // ---- Steine ----
    function makeBody(shape, ox, oy) {
      var parts = L.shapeParts(shape).map(function (p) {
        return M.Bodies.rectangle(p.x, p.y, p.w, p.h, { friction: 0.7, frictionStatic: 1.5, restitution: 0 });
      });
      var body = M.Body.create({ parts: parts, friction: 0.7, frictionStatic: 1.5, restitution: 0, density: 0.002, frictionAir: 0.03 });
      var off = { x: -body.position.x, y: -body.position.y };    // Ursprung (0|0) minus Schwerpunkt
      M.Body.setPosition(body, { x: ox - off.x, y: oy - off.y });
      return { body: body, off: off };
    }
    function origin(b) {
      var c = Math.cos(b.body.angle), s = Math.sin(b.body.angle);
      return { x: b.body.position.x + b.off.x * c - b.off.y * s, y: b.body.position.y + b.off.x * s + b.off.y * c };
    }
    function spawnY() { return view.top + 160; }
    function reported(b) { var o = origin(b); return { i: b.i, s: b.s, x: o.x, y: o.y, a: b.body.angle }; }

    // ---- Umrechnung Bildschirm <-> Spielfeld ----
    function map() {
      var s = Math.min(canvas.width / W, canvas.height / (H - viewNow));
      return { s: s, ox: canvas.width / 2 - W / 2 * s, oy: canvas.height - H * s };
    }
    function toWorld(e) {
      var r = canvas.getBoundingClientRect(), k = canvas.width / r.width, m = map();
      return { x: Math.max(0, Math.min(W, ((e.clientX - r.left) * k - m.ox) / m.s)),
               y: Math.max(view.top, Math.min(H, ((e.clientY - r.top) * k - m.oy) / m.s)) };
    }

    // ---- Greifen ----
    function release() {
      if (grab) M.Composite.remove(engine.world, grab);
      grab = null; held = null;
    }
    function nearestPart(polys, pt) {              // Mitte des nächsten Teils und Abstand
      var res = null;
      polys.forEach(function (pl) {
        var cx = (pl[0].x + pl[2].x) / 2, cy = (pl[0].y + pl[2].y) / 2, d = Math.hypot(cx - pt.x, cy - pt.y);
        if (!res || d < res.d) res = { x: cx, y: cy, d: d };
      });
      return res;
    }
    function inside(polys, pt) { return polys.some(function (pl) { return M.Vertices.contains(pl, pt); }); }
    function attach(b, pt) {
      var cur = b.body, c = Math.cos(-cur.angle), s = Math.sin(-cur.angle), dx = pt.x - cur.position.x, dy = pt.y - cur.position.y;
      grab = M.Constraint.create({ pointA: { x: pt.x, y: pt.y }, bodyB: cur, pointB: { x: dx * c - dy * s, y: dx * s + dy * c },
        stiffness: 0.12, damping: 0.08, length: 0 });
      M.Composite.add(engine.world, grab); held = b;
    }
    function tryGrab(polys, pt) {                  // gibt den Greifpunkt zurück oder null
      if (inside(polys, pt)) return pt;
      var np = nearestPart(polys, pt);
      return np && np.d < GRAB_NEAR ? { x: np.x, y: np.y } : null;
    }
    function down(e) {
      e.preventDefault();
      if (!active || held || full) return;
      var pt = toWorld(e); pointer = pt;
      var shape = L.shapeAt(seed, nextI);
      var g = tryGrab(L.blockPolys({ s: shape, x: SPAWN_X, y: spawnY(), a: 0 }), pt);
      if (g) {                                     // der bereitliegende Stein entsteht erst beim Greifen
        var mb = makeBody(shape, SPAWN_X, spawnY()), b = { i: nextI, s: shape, body: mb.body, off: mb.off, releasedAt: 0 };
        M.Composite.add(engine.world, mb.body); blocks.push(b); nextI++; everGrabbed = true;
        attach(b, g);
      } else {                                     // oder den zuletzt abgelegten Stein gleich wieder aufnehmen
        var last = blocks[blocks.length - 1];
        if (last && performance.now() - last.releasedAt < 1200) {
          var g2 = tryGrab(L.blockPolys(reported(last)), pt);
          if (g2) attach(last, g2);
        }
      }
      if (held && canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } }
    }
    function move(e) { if (held) { pointer = toWorld(e); grab.pointA = { x: pointer.x, y: pointer.y }; } }
    function up() { if (held) { held.releasedAt = performance.now(); release(); } }
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);

    // ---- Messen ----
    function measure(now) {
      blocks = blocks.filter(function (b) {
        var o = origin(b);
        if (o.y > H + 250 || o.x < 0 || o.x > W) {     // von der Platte gefallen: weg
          if (held === b) release();
          M.Composite.remove(engine.world, b.body); return false;
        }
        return true;
      });
      var list = blocks.map(reported);
      view = L.viewFor(list);
      var moving = !!held || blocks.some(function (b) { return b.body.speed > STILL_SPEED || Math.abs(b.body.angularSpeed) > 0.01; });
      if (moving) stillSince = now;
      var h = L.heightFromBlocks(list);
      prog = active && h > best && !moving ? Math.min(1, (now - stillSince) / STILL_MS) : 0;   // Balken: füllt sich bei Ruhe über dem Rekord
      if (active && now - stillSince >= STILL_MS && h > best) {
        best = h; recordUntil = now + 1300;
        if (best - lastCheer >= MILESTONE) { lastCheer = best - best % MILESTONE; cheerUntil = now + 1800; }
        cb && cb.onHeight && cb.onHeight(best);
      }
      full = blocks.length >= L.MAX_BLOCKS;
    }

    // ---- Zeichnen ----
    function rr(x, y, w, h, r) {
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r); ctx.lineTo(x + w, y + h - r);
      ctx.arcTo(x + w, y + h, x + w - r, y + h, r); ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r); ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
    }
    function drawFigure(now) {      // kleiner Baumeister im Rand links, jubelt bei Meilensteinen
      var cw = canvas.width, ch = canvas.height, sc = Math.min(cw, ch) / 700, m = map();
      var gutter = (cw - W * m.s) / 2; if (gutter < 90 * sc) return;
      var cheer = now < cheerUntil, wob = cheer ? Math.sin(now / 90) * 8 : 0;
      ctx.save(); ctx.translate(gutter / 2, ch - 8 * sc); ctx.scale(sc, sc);
      ctx.lineWidth = 4; ctx.strokeStyle = '#0D2B4E'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      function r(px, py, w, h, c) { ctx.fillStyle = c; ctx.fillRect(px, py, w, h); ctx.strokeRect(px, py, w, h); }
      r(-22, -90, 44, 60, '#4DB2E6'); r(-22, -30, 18, 30, '#0D2B4E'); r(4, -30, 18, 30, '#0D2B4E');
      ctx.beginPath(); ctx.arc(0, -112 + wob, 22, 0, 7); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -118 + wob, 24, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#FFD100'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0D2B4E'; ctx.fillRect(-9, -112 + wob, 4, 4); ctx.fillRect(5, -112 + wob, 4, 4);
      ctx.beginPath(); ctx.moveTo(-22, -84); ctx.lineTo(-42, cheer ? -128 + wob : -50);
      ctx.moveTo(22, -84); ctx.lineTo(42, cheer ? -128 - wob : -50); ctx.stroke();
      ctx.restore();
    }
    function draw(now) {
      var cw = canvas.width, ch = canvas.height, m = map(), outline = 3 / m.s;
      ctx.fillStyle = '#E3F3FC'; ctx.fillRect(0, 0, cw, ch);
      ctx.save(); ctx.translate(m.ox, m.oy); ctx.scale(m.s, m.s);
      var xl = -m.ox / m.s, xr = (cw - m.ox) / m.s, gy = PLAT.top + PLAT.h + 30;
      ctx.strokeStyle = '#B9C1C8'; ctx.lineWidth = 2 / m.s; ctx.setLineDash([10 / m.s, 10 / m.s]);     // Linie alle 20 cm
      ctx.fillStyle = '#4A5E74'; ctx.font = (24 / m.s) + 'px Andika, system-ui, sans-serif'; ctx.textBaseline = 'bottom'; ctx.textAlign = 'left';
      for (var h = MILESTONE; PLAT.top - h > viewNow; h += MILESTONE) {
        ctx.beginPath(); ctx.moveTo(xl, PLAT.top - h); ctx.lineTo(xr, PLAT.top - h); ctx.stroke();
        ctx.fillText(h / 10 + ' cm', xl + 12 / m.s, PLAT.top - h - 4 / m.s);
      }
      ctx.setLineDash([]);
      if (best > 0 && active) {                                                 // Rekordstrich
        ctx.strokeStyle = '#FFD100'; ctx.lineWidth = 6 / m.s; ctx.beginPath(); ctx.moveTo(xl, PLAT.top - best); ctx.lineTo(xr, PLAT.top - best); ctx.stroke();
        ctx.fillStyle = '#0D2B4E'; ctx.textAlign = 'right'; ctx.fillText('Rekord', xr - 12 / m.s, PLAT.top - best - 6 / m.s); ctx.textAlign = 'left';
      }
      ctx.fillStyle = '#A6D27A'; ctx.fillRect(xl, gy, xr - xl, H);              // Wiese
      ctx.fillStyle = '#46A84A'; ctx.fillRect(xl, gy, xr - xl, 8);
      ctx.fillStyle = '#0D2B4E'; rr(PLAT.x1, PLAT.top, PLAT.x2 - PLAT.x1, PLAT.h, 6); ctx.fill();   // Bauplatte
      ctx.fillRect(PLAT.x1 + 20, PLAT.top + PLAT.h, 16, gy - PLAT.top - PLAT.h + 4); ctx.fillRect(PLAT.x2 - 36, PLAT.top + PLAT.h, 16, gy - PLAT.top - PLAT.h + 4);
      if (active && !full) {
        ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#B9C1C8'; ctx.lineWidth = 3 / m.s;      // Ablagefächer
        rr(W - 312, spawnY() - 135, 300, 270, 16); ctx.fill(); ctx.stroke();
        rr(30, spawnY() - 70, 120, 140, 14); ctx.fill(); ctx.stroke();
        rr(30, spawnY() + 90, 120, 140, 14); ctx.fill(); ctx.stroke();
        if (!held) {                               // der bereitliegende Stein
          WT.drawBlocks(ctx, [{ s: L.shapeAt(seed, nextI), x: SPAWN_X, y: spawnY(), a: 0 }], outline);
          if (!everGrabbed) {                      // Hilfe als Bild: gestrichelter Weg vom Stein zur Platte, Punkt wandert
            var t = (now % 1800) / 1800, x0 = SPAWN_X - 20, y0 = spawnY(), x1 = PLAT.x2 - 40, y1 = PLAT.top - 140;
            ctx.strokeStyle = '#0067B1'; ctx.lineWidth = 6 / m.s; ctx.setLineDash([16 / m.s, 14 / m.s]);
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]);
            ctx.fillStyle = '#FFD100'; ctx.strokeStyle = '#0D2B4E'; ctx.lineWidth = 4 / m.s;
            ctx.beginPath(); ctx.arc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 26, 0, 7); ctx.fill(); ctx.stroke();
          }
        }
        [held ? 0 : 1, held ? 1 : 2].forEach(function (k, n) {      // die nächsten zwei klein rechts
          ctx.save(); ctx.translate(90, spawnY() + n * 160); ctx.scale(0.4, 0.4);
          WT.drawBlocks(ctx, [{ s: L.shapeAt(seed, nextI + k), x: 0, y: 0, a: 0 }], outline * 1.5); ctx.restore();
        });
      }
      WT.drawBlocks(ctx, blocks.map(reported), outline);
      if (held && pointer) {
        ctx.fillStyle = '#FFD100'; ctx.strokeStyle = '#0D2B4E'; ctx.lineWidth = 3 / m.s;
        ctx.beginPath(); ctx.arc(pointer.x, pointer.y, 14, 0, 7); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      var sc = Math.min(cw, ch) / 700, bw = 360 * sc, bh = 24 * sc, bx = (cw - bw) / 2, by = 16 * sc;
      if (active && now < recordUntil) {                                        // „Rekord!“ nach vollem Balken
        ctx.fillStyle = '#46A84A'; ctx.strokeStyle = '#0D2B4E'; ctx.lineWidth = 3 * sc;
        rr(bx, by - 4 * sc, bw, bh + 24 * sc, 16 * sc); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFFFF'; ctx.font = (36 * sc) + 'px Andika, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('Rekord!', cw / 2, by + bh / 2 + 8 * sc); ctx.textAlign = 'left';
      } else if (active && prog > 0) {                                          // Balken: so lange stillhalten, bis er voll ist
        ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#0D2B4E'; ctx.lineWidth = 3 * sc;
        rr(bx, by, bw, bh, bh / 2); ctx.fill(); ctx.stroke();
        ctx.save(); rr(bx, by, bw, bh, bh / 2); ctx.clip();
        ctx.fillStyle = '#FFD100'; ctx.fillRect(bx, by, bw * prog, bh); ctx.restore();
      }
      drawFigure(now);
    }

    // ---- Takt: feste Schritte, damit es auf jedem iPad gleich läuft ----
    var last = performance.now(), acc = 0;
    function frame(now) {
      acc += Math.min(100, now - last); last = now;
      var n = 0;
      while (acc >= STEP && n < 4) { if (active) M.Engine.update(engine, STEP); acc -= STEP; n++; }
      if (n === 4) acc = 0;
      measure(now);
      viewNow += (view.top - viewNow) * 0.12;      // Ausschnitt gleitet weich
      draw(now); requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    return {
      start: function (newSeed) { clear(); seed = newSeed | 0; active = true; everGrabbed = false; viewNow = L.viewFor([]).top; cb && cb.onHeight && cb.onHeight(0); },
      stop: function () { active = false; release(); },
      getBlocks: function () { return blocks.map(reported); },
      get best() { return best; },
      get active() { return active; },
      get full() { return full; }
    };
  };
})(window.WT);
