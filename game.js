/* 遊戲室：用像素 LOGO 跑步的小遊戲。空白鍵 / ↑ / 點一下＝跳，↓ / 手指往下滑＝蹲（空中按會快速落下）。
   index.html 呼叫 uminGame(彈窗, 翻譯函式)，打開彈窗時 open()、關掉時 close()。 */
window.uminGame = function (modal, translate) {
  'use strict';
  var stage = modal.querySelector('.game__stage'), canvas = modal.querySelector('canvas'), ctx = canvas.getContext('2d');
  var msg = modal.querySelector('.game__msg'), title = modal.querySelector('.game__h'), cta = modal.querySelector('.game__cta');
  var scoreEl = modal.querySelector('.game__score'), bestEl = modal.querySelector('.game__best');
  var H = 150, GROUND = 130, HEAD = 29, LEG = 7, X = 22;   // 單位是像素格
  var W = 480, ink = {}, head = new Image();
  head.onload = function () { if (modal.classList.contains('is-open')) draw(); };
  head.src = 'images/game-head.png';
  var best = 0;
  try { best = parseInt(localStorage.getItem('umin-game-best'), 10) || 0; } catch (e) {}
  var s, raf = 0, last = 0, left = 0;

  function reset(mode) {
    s = { mode: mode, t: 0, dist: 0, v: W < 320 ? 2.9 : 3.7, y: 0, vy: 0, duck: false, things: [], wait: 50, endAt: 0 };
  }
  function size() {
    var w = stage.clientWidth, dpr = window.devicePixelRatio || 1;
    var scale = Math.max(1, Math.round(dpr * w / (w < 560 ? 240 : 480))) / dpr;   // 每一格剛好是整數個螢幕像素
    W = Math.ceil(w / scale);
    canvas.width = W; canvas.height = H;
    canvas.style.width = W * scale + 'px';
    canvas.style.height = H * scale + 'px';
  }
  function colours() {
    var css = getComputedStyle(modal);
    ['ink', 'ink-mid', 'ink-dim', 'line', 'line-soft', 'accent'].forEach(function (n) { ink[n] = css.getPropertyValue('--' + n).trim(); });
  }
  function px(colour, list, x, y) {
    ctx.fillStyle = ink[colour];
    list.forEach(function (r) { ctx.fillRect(Math.round(x) + r[0], Math.round(y) + r[1], r[2], r[3]); });
  }

  // 障礙物：矮仙人掌、高仙人掌、飛鳥。box 是碰撞範圍，比圖小一點
  var KIND = {
    small: { w: 13, h: 20, box: [2, 2, 9, 18], a: [[4, 0, 5, 20], [0, 6, 2, 6], [0, 10, 5, 3], [11, 3, 2, 7], [8, 8, 5, 3]], b: [[5, 1, 1, 18]] },
    tall: { w: 17, h: 30, box: [3, 2, 11, 28], a: [[6, 0, 6, 30], [0, 8, 3, 10], [0, 15, 7, 3], [15, 5, 2, 10], [11, 12, 6, 3]], b: [[7, 1, 1, 28], [1, 9, 1, 7]] },
    bird: { w: 20, h: 14, box: [2, 4, 16, 6] }
  };
  var WING = [[[6, 5, 11, 4], [1, 4, 6, 4], [16, 4, 4, 2], [8, 0, 5, 5]], [[6, 5, 11, 4], [1, 4, 6, 4], [16, 4, 4, 2], [8, 9, 5, 5]]];
  function spawn() {
    var score = s.dist / 10, roll = Math.random(), x = W + 10;
    if (score > 200 && roll < 0.25) s.things.push({ k: 'bird', x: x, y: Math.random() < 0.5 ? GROUND - 18 : GROUND - 39 });   // 低的用跳、高的用蹲（或跳）
    else if (roll < 0.6) {
      s.things.push({ k: 'small', x: x, y: GROUND - 20 });
      if (score > 80 && Math.random() < 0.45) s.things.push({ k: 'small', x: x + 14, y: GROUND - 20 });
    } else s.things.push({ k: 'tall', x: x, y: GROUND - 30 });
    s.wait = s.v * (44 + Math.random() * 42);
  }
  function step() {
    s.t += 1;
    s.v = Math.min(W < 320 ? 5.6 : 8, s.v + 0.0011);
    s.dist += s.v;
    if (s.y > 0 || s.vy > 0) {
      s.vy -= s.duck ? 1.2 : 0.44;
      s.y = Math.max(0, s.y + s.vy);
      if (!s.y) s.vy = 0;
    }
    s.wait -= s.v;
    if (s.wait <= 0) spawn();
    s.things.forEach(function (o) { o.x -= s.v + (o.k === 'bird' ? 0.5 : 0); });
    s.things = s.things.filter(function (o) { return o.x > -30; });
    var low = s.duck && !s.y, top = GROUND - s.y - (low ? 21 : HEAD + LEG) + 4, bottom = GROUND - s.y - 2;
    var hit = s.things.some(function (o) {
      var b = KIND[o.k].box;
      return o.x + b[0] < X + 24 && o.x + b[0] + b[2] > X + 6 && o.y + b[1] < bottom && o.y + b[1] + b[3] > top;
    });
    if (hit) over();
  }
  function draw() {
    if (!s) return;
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;
    var i, x;
    for (i = 0; i < 9; i++) { x = ((i * 97 + 30 - s.dist * 0.08) % (W + 20) + W + 20) % (W + 20) - 10; px(i % 3 ? 'line' : 'accent', i % 3 ? [[0, 0, 2, 2]] : [[1, 0, 1, 3], [0, 1, 3, 1]], x, 12 + (i * 37) % 52); }
    for (i = 0; i < 4; i++) { x = ((i * 190 + 60 - s.dist * 0.25) % (W + 200) + W + 200) % (W + 200) - 100; px('line-soft', [[24, 0, 20, 6], [14, 6, 40, 6], [6, 12, 58, 6], [0, 18, 72, 8]], x, GROUND - 26); }
    px('ink-dim', [[0, 0, W, 2]], 0, GROUND);
    for (i = 0; i < 26; i++) { x = ((i * 47 - s.dist) % (W + 40) + W + 40) % (W + 40) - 20; px('line', [[0, 0, 3 + i % 4 * 2, 1]], x, GROUND + 5 + (i * 5) % 12); }
    s.things.forEach(function (o) {
      if (o.k === 'bird') { px('ink-mid', WING[Math.floor(s.t / 10) % 2], o.x, o.y); return; }
      px('ink-dim', KIND[o.k].a, o.x, o.y);
      px('ink-mid', KIND[o.k].b, o.x, o.y);
    });
    var feet = GROUND - Math.round(s.y), low = s.duck && !s.y, run = s.mode === 'run' && !s.y ? Math.floor(s.t / 5) % 2 : 2;
    if (!low) {
      px('ink-mid', run === 0 ? [[9, 0, 4, 7], [13, 5, 2, 2], [18, 0, 4, 4]] : run === 1 ? [[9, 0, 4, 4], [18, 0, 4, 7], [22, 5, 2, 2]] : [[9, 0, 4, 7], [13, 5, 2, 2], [18, 0, 4, 7], [22, 5, 2, 2]], X, feet - LEG);
    }
    if (head.complete && head.naturalWidth) ctx.drawImage(head, low ? X - 2 : X, low ? feet - 21 : feet - LEG - HEAD + 1, low ? 34 : 30, low ? 21 : HEAD);
    scoreEl.textContent = pad(s.dist / 10);
    bestEl.textContent = pad(best);
  }
  function pad(n) { return ('0000' + Math.floor(n)).slice(-5); }
  function loop(now) {
    if (s.mode !== 'run') return;
    left += Math.min(100, now - last);
    last = now;
    while (left >= 1000 / 60 && s.mode === 'run') { step(); left -= 1000 / 60; }
    draw();
    if (s.mode === 'run') raf = requestAnimationFrame(loop);
  }
  function say(head, line) {
    title.textContent = head;
    cta.textContent = line;
    translate(msg);
    msg.hidden = false;
  }
  function start() {
    reset('run');
    msg.hidden = true;
    last = performance.now(); left = 0;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }
  function over() {
    s.mode = 'over';
    s.endAt = performance.now();
    best = Math.max(best, Math.floor(s.dist / 10));
    try { localStorage.setItem('umin-game-best', best); } catch (e) {}
    say('遊戲結束', '再玩一次');
  }
  function press() {
    if (s.mode === 'run') { if (!s.y) { s.vy = 7.4; s.y = 0.01; } }
    else if (s.mode === 'ready' || performance.now() - s.endAt > 450) start();   // 剛撞到時多按的那一下不算
  }

  document.addEventListener('keydown', function (e) {
    if (!modal.classList.contains('is-open') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowDown') { s.duck = true; e.preventDefault(); return; }
    if (e.key !== ' ' && e.key !== 'ArrowUp') return;
    if (e.key === ' ' && e.target.closest('button')) return;   // 焦點在關閉鈕時，空白鍵是按下按鈕
    e.preventDefault();
    if (!e.repeat) press();
  });
  document.addEventListener('keyup', function (e) { if (e.key === 'ArrowDown' && s) s.duck = false; });
  var downY = null;
  stage.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    downY = e.clientY;
    stage.setPointerCapture(e.pointerId);
    press();
  });
  stage.addEventListener('pointermove', function (e) { if (downY !== null && e.clientY - downY > 22) s.duck = true; });
  ['pointerup', 'pointercancel'].forEach(function (n) { stage.addEventListener(n, function () { downY = null; if (s) s.duck = false; }); });
  function idle() { cancelAnimationFrame(raf); reset('ready'); draw(); say('準備好了嗎?', '開始'); }
  window.addEventListener('resize', function () {
    if (!modal.classList.contains('is-open') || Math.abs(stage.clientWidth - parseFloat(canvas.style.width)) < 3) return;
    size(); idle();
  });
  document.addEventListener('visibilitychange', function () { last = performance.now(); });
  return {
    open: function () { colours(); size(); idle(); stage.focus({ preventScroll: true }); },
    close: function () { cancelAnimationFrame(raf); reset('ready'); },
    state: function () { return s; }
  };
};
