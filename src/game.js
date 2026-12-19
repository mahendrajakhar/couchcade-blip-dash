(function () {
  'use strict';
  var cv = document.getElementById('c'), g = cv.getContext('2d');
  var W = 1280, H = 720;
  var LANES = [420, 640, 860], PY = 590;
  var LIME = '#C6FF3D', PINK = '#ff3d9a', VIOLET = '#9b5cff', CYAN = '#3DF5FF', BG = '#07060d';
  var FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

  var state = 'boot';            // boot | title | play | pause | over
  var save = { best: 0, coins: 0 };
  var lane, px, score, runCoins, speed, dist, things, spawnT, t = 0, shake = 0, newBest = false, parts = [];

  function rr(x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function text(s, x, y, size, col, align, glow) {
    g.font = '800 ' + size + 'px ' + FONT;
    g.textAlign = align || 'center'; g.textBaseline = 'middle';
    if (glow) { g.shadowColor = col; g.shadowBlur = 24; }
    g.fillStyle = col; g.fillText(s, x, y);
    g.shadowBlur = 0;
  }

  function reset() {
    lane = 1; px = LANES[1]; score = 0; runCoins = 0; speed = 360; dist = 0;
    things = []; spawnT = 0.6; newBest = false; parts = []; shake = 0;
  }
  function burst(x, y, col, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283, v = 120 + Math.random() * 280;
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5, col: col });
    }
  }
  function spawn() {
    // Block pattern: 1 or 2 blocks per row (never all three), coin in a free lane.
    var free = [0, 1, 2], nb = Math.random() < Math.min(0.15 + dist / 6000, 0.55) ? 2 : 1, i, k;
    for (i = 0; i < nb; i++) {
      k = (Math.random() * free.length) | 0;
      things.push({ k: 'b', lane: free[k], y: -60, col: Math.random() < 0.5 ? PINK : VIOLET });
      free.splice(k, 1);
    }
    if (Math.random() < 0.7) {
      k = (Math.random() * free.length) | 0;
      things.push({ k: 'c', lane: free[k], y: -60 - 90 });
    }
  }
  function start() { reset(); state = 'play'; }
  function die() {
    state = 'over';
    shake = 0.4; burst(px, PY, LIME, 40);
    save.coins += runCoins;
    if (score > save.best) { save.best = score; newBest = true; }
    Couchcade.save('main', save);
  }

  function update(dt) {
    t += dt;
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) parts.splice(i, 1);
    }
    if (shake > 0) shake -= dt;
    if (state !== 'play') return;
    speed = Math.min(360 + dist * 0.08, 980);
    dist += speed * dt;
    score = (dist / 10) | 0;
    px += (LANES[lane] - px) * Math.min(1, dt * 18);
    spawnT -= dt;
    if (spawnT <= 0) { spawn(); spawnT = Math.max(210, 320 - dist / 40) / speed; }
    for (i = things.length - 1; i >= 0; i--) {
      var o = things[i]; o.y += speed * dt;
      if (o.y > H + 80) { things.splice(i, 1); continue; }
      if (o.lane === lane && Math.abs(o.y - PY) < 52) {
        if (o.k === 'c') { runCoins++; score += 5; dist += 50; burst(LANES[o.lane], o.y, CYAN, 10); things.splice(i, 1); }
        else { die(); return; }
      }
    }
  }

  function bg() {
    g.fillStyle = BG; g.fillRect(0, 0, W, H);
    // lane guides, scrolling dashes
    var off = (dist * 0.5) % 80;
    g.strokeStyle = 'rgba(155,92,255,.35)'; g.lineWidth = 4; g.setLineDash([36, 44]);
    for (var i = 0; i < 4; i++) {
      var x = (i === 0 ? 310 : i === 1 ? 530 : i === 2 ? 750 : 970);
      g.lineDashOffset = -off;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
    }
    g.setLineDash([]);
  }
  function drawPlayer() {
    var x = px, y = PY, pulse = 1 + Math.sin(t * 10) * 0.05;
    g.shadowColor = LIME; g.shadowBlur = 30;
    g.fillStyle = LIME; rr(x - 32 * pulse, y - 32 * pulse, 64 * pulse, 64 * pulse, 22); g.fill();
    g.shadowBlur = 0;
    g.fillStyle = BG; g.beginPath(); g.arc(x - 10, y - 4, 6, 0, 6.283); g.arc(x + 10, y - 4, 6, 0, 6.283); g.fill();
  }
  function drawThings() {
    for (var i = 0; i < things.length; i++) {
      var o = things[i], x = LANES[o.lane];
      if (o.k === 'b') {
        var jx = ((Math.sin(t * 40 + o.y) * 3) | 0);
        g.shadowColor = o.col; g.shadowBlur = 20; g.fillStyle = o.col;
        rr(x - 46 + jx, o.y - 40, 92, 80, 16); g.fill(); g.shadowBlur = 0;
        g.fillStyle = BG; g.fillRect(x - 30 + jx, o.y - 12, 26, 10); g.fillRect(x + 6 + jx, o.y + 6, 24, 10);
      } else {
        var w = Math.abs(Math.cos(t * 5 + o.lane)) * 20 + 8;
        g.shadowColor = CYAN; g.shadowBlur = 18; g.fillStyle = CYAN;
        g.beginPath(); g.ellipse(x, o.y, w, 24, 0, 0, 6.283); g.fill(); g.shadowBlur = 0;
      }
    }
    for (i = 0; i < parts.length; i++) {
      var p = parts[i]; g.globalAlpha = Math.max(0, p.life * 2); g.fillStyle = p.col;
      g.fillRect(p.x - 4, p.y - 4, 8, 8);
    }
    g.globalAlpha = 1;
  }
  function hud() {
    text(String(score), W / 2, 60, 80, '#fff', 'center', false);
    text('◉ ' + runCoins, 90, 50, 40, CYAN, 'left');
    text('BEST ' + save.best, W - 70, 50, 40, LIME, 'right');
  }
  function panel(lines) {
    g.fillStyle = 'rgba(7,6,13,.78)'; g.fillRect(0, 0, W, H);
    for (var i = 0; i < lines.length; i++) text.apply(null, lines[i]);
  }

  function draw() {
    g.save();
    if (shake > 0) g.translate((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16);
    bg();
    if (state === 'title') {
      text('BLIP DASH', W / 2, 210, 150, LIME, 'center', true);
      text('dodge the glitch  •  grab the coins', W / 2, 320, 38, '#a9a6c8');
      var s = 1 + Math.sin(t * 5) * 0.04;
      g.save(); g.translate(W / 2, 450); g.scale(s, s);
      text('PRESS OK TO START', 0, 0, 56, PINK, 'center', true); g.restore();
      text('BEST ' + save.best + '     ◉ ' + save.coins, W / 2, 580, 48, CYAN);
      text('◀ ▶ move   •   BACK pause', W / 2, 650, 30, '#6d6a8c');
    } else {
      drawThings(); if (state !== 'over' || shake > 0.1) drawPlayer();
      hud();
      if (state === 'pause') panel([['PAUSED', W / 2, 300, 120, VIOLET, 'center', true],
        ['OK resume  •  BACK again to quit', W / 2, 430, 40, '#fff']]);
      if (state === 'over') panel([['GAME OVER', W / 2, 220, 110, PINK, 'center', true],
        [String(score), W / 2, 350, 130, '#fff'],
        [newBest ? 'NEW BEST!' : 'best ' + save.best, W / 2, 450, 48, newBest ? LIME : '#a9a6c8'],
        ['+' + runCoins + ' coins   (total ' + save.coins + ')', W / 2, 520, 38, CYAN],
        ['OK to retry', W / 2, 620, 46, PINK, 'center', true]]);
    }
    g.restore();
  }

  var last = 0;
  function loop(ts) {
    var dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
    update(dt); draw();
    requestAnimationFrame(loop);
  }

  document.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'Enter' || k === ' ' || k === 'Escape') e.preventDefault();
    if (e.repeat) return;
    if (k === 'ArrowLeft' && state === 'play' && lane > 0) lane--;
    else if (k === 'ArrowRight' && state === 'play' && lane < 2) lane++;
    else if (k === 'Enter' || k === ' ') {
      if (state === 'title' || state === 'over') start();
      else if (state === 'pause') state = 'play';
    } else if (k === 'Escape' || k === 'GoBack') {
      if (state === 'play') state = 'pause';
      else if (state === 'pause') state = 'play';
    }
  });
  // Auto-pause when the window loses focus.
  document.addEventListener('visibilitychange', function () { if (document.hidden && state === 'play') state = 'pause'; });

  reset();
  Couchcade.ready().then(function () {
    var s = Couchcade.load('main');
    if (s && typeof s === 'object') { save.best = s.best | 0; save.coins = s.coins | 0; }
    Couchcade.log('started');
    state = 'title';
  });
  requestAnimationFrame(loop);
})();
