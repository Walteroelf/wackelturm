'use strict';
/* Turmspiel (Matter.js): Ein Block schwingt oben hin und her, Tippen lässt ihn fallen.
   Höhe und Einsturz kommen aus logic.js (getestet). Hier nur Physik und Zeichnen. */
(function (WT) {
  var L = window.Wackel, M = window.Matter;
  var WORLD_W = 800, WORLD_H = 1000, PLAT_TOP = 900, PLAT_W = 220, PLAT_H = 30;
  var COLORS = ['#4DB2E6', '#46A84A', '#FFD100', '#F39200', '#A6D27A', '#B9C1C8'];
  var COOLDOWN = 700;

  WT.createGame = function (canvas, cb) {
    var ctx = canvas.getContext('2d');
    var engine = M.Engine.create({ gravity: { y: 1 } });
    var platform = M.Bodies.rectangle(WORLD_W / 2, PLAT_TOP + PLAT_H / 2, PLAT_W, PLAT_H, { isStatic: true, friction: 1 });
    M.Composite.add(engine.world, platform);
    var blocks = [], next = newSpec(), t0 = performance.now(), lastDrop = 0;
    var peak = 0, height = 0, active = false, visibleH = WORLD_H;

    function newSpec() {
      return { w: 70 + Math.floor(Math.random() * 90), h: 30 + Math.floor(Math.random() * 30), c: COLORS[Math.floor(Math.random() * COLORS.length)] };
    }
    function swingX() {
      var half = (WORLD_W / 2 - 120);
      return WORLD_W / 2 + Math.sin((performance.now() - t0) / 2200 * Math.PI * 2) * half;
    }
    function swingY() { return WORLD_H - visibleH + 70; }

    function reset() {
      blocks.forEach(function (b) { M.Composite.remove(engine.world, b); });
      blocks = []; peak = 0; height = 0; next = newSpec();
    }
    function drop() {
      var now = performance.now();
      if (!active || now - lastDrop < COOLDOWN) return;
      lastDrop = now;
      var b = M.Bodies.rectangle(swingX(), swingY(), next.w, next.h,
        { friction: 0.8, restitution: 0, density: 0.002, frictionAir: 0.01, plugin: { c: next.c } });
      M.Composite.add(engine.world, b); blocks.push(b); next = newSpec();
    }
    canvas.addEventListener('pointerdown', function (e) { e.preventDefault(); drop(); });

    function measure() {
      var info = blocks.map(function (b) { return { top: b.bounds.min.y, speed: b.speed }; });
      height = L.towerHeight(info, PLAT_TOP);
      if (height > peak) peak = height;
      if (L.hasCollapsed(peak, height)) { reset(); cb && cb.onCollapse && cb.onCollapse(); }
      // abgestürzte Blöcke entfernen
      blocks = blocks.filter(function (b) {
        if (b.position.y > WORLD_H + 300) { M.Composite.remove(engine.world, b); return false; }
        return true;
      });
      var top = blocks.reduce(function (m, b) { return Math.min(m, b.bounds.min.y); }, PLAT_TOP);
      visibleH = Math.max(WORLD_H, PLAT_TOP - top + 400);
      cb && cb.onHeight && cb.onHeight(height);
    }

    function draw() {
      var W = canvas.width, H = canvas.height, s = Math.min(W / WORLD_W, H / visibleH);
      ctx.fillStyle = '#EEF5FA'; ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(W / 2 - WORLD_W / 2 * s, H - WORLD_H * s); ctx.scale(s, s);
      ctx.lineWidth = 3 / s; ctx.strokeStyle = '#0D2B4E';
      function poly(b, fill) {
        ctx.beginPath(); b.vertices.forEach(function (v, i) { i ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y); });
        ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
      }
      poly(platform, '#0D2B4E');
      blocks.forEach(function (b) { poly(b, b.plugin.c); });
      // schwingender Block
      if (active) {
        var x = swingX(), y = swingY();
        ctx.fillStyle = next.c; ctx.fillRect(x - next.w / 2, y - next.h / 2, next.w, next.h); ctx.strokeRect(x - next.w / 2, y - next.h / 2, next.w, next.h);
        ctx.setLineDash([8 / s, 8 / s]); ctx.beginPath(); ctx.moveTo(x, y + next.h / 2); ctx.lineTo(x, PLAT_TOP); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.restore();
    }

    var last = performance.now();
    function frame(now) {
      var dt = Math.min(33, now - last); last = now;
      if (active) M.Engine.update(engine, dt);
      measure(); draw(); requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    return {
      setActive: function (a) { active = !!a; if (a && !blocks.length) { peak = 0; } },
      reset: reset,
      get height() { return height; }
    };
  };
})(window.WT);
