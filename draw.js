/* 핀볼 퀴즈 — 판 그리기 (캔버스) */
(function () {
'use strict';
var PB = window.PB;
var TH4 = { bg1: '#2a1a5e', bg2: '#8a2f8f', dot: 'rgba(255,214,240,.16)', wall: '#ffe3f4', glow: '#ff6fd0', bump: ['#ff5fa2', '#ffb347', '#4fd8ff'], cap: '#fff6fb', fl: '#ffe066', flE: '#ff8c42', lane: 'rgba(30,10,70,.55)', sling: '#7cf0c5', ink: '#2a1a5e' };
var TH6 = { bg1: '#050a22', bg2: '#103063', dot: 'rgba(160,230,255,.5)', wall: '#a8f6ff', glow: '#00d8ff', bump: ['#ff4fd8', '#8a6bff', '#38f2a0'], cap: '#eafcff', fl: '#e8f4ff', flE: '#00b4ff', lane: 'rgba(0,10,40,.6)', sling: '#ff9f43', ink: '#050a22' };
var STARS = []; (function () { var r = PB.mulberry(7); for (var i = 0; i < 70; i++) STARS.push([r() * PB.TW, r() * PB.TH, r() * 1.6 + .4, r() * 6]); })();

function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

function background(c, th, g, t) {
  var gr = c.createLinearGradient(0, 0, 0, PB.TH); gr.addColorStop(0, th.bg1); gr.addColorStop(1, th.bg2);
  c.fillStyle = gr; rr(c, 0, 0, PB.TW, PB.TH, 26); c.fill();
  c.save(); rr(c, 0, 0, PB.TW, PB.TH, 26); c.clip();
  if (g === 4) {
    /* 사탕 줄무늬와 물방울 */
    c.globalAlpha = .07; c.fillStyle = '#fff';
    for (var k = -PB.TH; k < PB.TW; k += 46) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 20, 0); c.lineTo(k + 20 + PB.TH, PB.TH); c.lineTo(k + PB.TH, PB.TH); c.fill(); }
    c.globalAlpha = 1;
    STARS.forEach(function (s) { c.fillStyle = th.dot; c.beginPath(); c.arc(s[0], s[1], s[2] * 2.2, 0, 6.3); c.fill(); });
  } else {
    STARS.forEach(function (s) { var a = .35 + .35 * Math.sin(t * 1.5 + s[3]); c.globalAlpha = a; c.fillStyle = th.dot; c.fillRect(s[0], s[1], s[2], s[2]); });
    c.globalAlpha = .1; c.strokeStyle = '#7fe8ff'; c.lineWidth = 1;
    for (var y = 420; y < PB.TH; y += 26) { c.beginPath(); c.moveTo(20, y); c.lineTo(370, y); c.stroke(); }
    c.globalAlpha = 1;
  }
  /* 발사 길 */
  c.fillStyle = th.lane; c.fillRect(372, 220, 26, 520);
  for (var i = 0; i < 6; i++) { var yy = 660 - i * 70 - ((t * 60) % 70); c.globalAlpha = .35; c.fillStyle = th.glow; c.beginPath(); c.moveTo(385, yy); c.lineTo(377, yy + 10); c.lineTo(393, yy + 10); c.fill(); }
  c.globalAlpha = 1;
  /* 아래쪽 물 빠지는 곳 */
  var dg = c.createLinearGradient(0, 690, 0, PB.TH); dg.addColorStop(0, 'rgba(0,0,0,0)'); dg.addColorStop(1, 'rgba(0,0,0,.45)'); c.fillStyle = dg; c.fillRect(0, 690, 372, 80);
  c.restore();
}

/* 구멍 이름표: 칸 폭(maxW)에 맞게 글자를 줄이고, 그래도 넘치면 두 줄로, 그래도 넘치면 글자 표(A~D)만 */
function labelFit(c, tx, big, maxW) {
  if (big) return { font: '30px "Segoe UI Emoji","Apple Color Emoji",sans-serif' };
  if (tx.length > 16) return null;
  var lo = 10 / (PB.px || 1); /* 화면에서 10px 보다 작아지면 안 적음(아래 카드에 같은 말이 있음) */
  var F = function (s) { return '800 ' + s + 'px system-ui,"Malgun Gothic",sans-serif'; };
  for (var s = 19; s >= Math.max(12, lo); s--) {
    c.font = F(s); var w1 = c.measureText(tx).width + 12;
    if (w1 <= maxW) return { font: F(s), size: s, lines: [tx], w: Math.max(30, w1) };
  }
  var sp = tx.indexOf(' ', Math.floor(tx.length / 2) - 3); if (sp < 0) sp = tx.lastIndexOf(' ');
  var L = sp > 0 ? [tx.slice(0, sp), tx.slice(sp + 1)] : [tx.slice(0, Math.ceil(tx.length / 2)), tx.slice(Math.ceil(tx.length / 2))];
  for (s = 15; s >= Math.max(11, lo); s--) {
    c.font = F(s); var w2 = Math.max(c.measureText(L[0]).width, c.measureText(L[1]).width) + 12;
    if (w2 <= maxW) return { font: F(s), size: s, lines: L, w: w2 };
  }
  return null;
}
function walls(c, th) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.shadowColor = th.glow; c.shadowBlur = 12; c.strokeStyle = th.wall; c.lineWidth = 5;
  c.beginPath(); PB.WALLS.forEach(function (w) { c.moveTo(w[0], w[1]); c.lineTo(w[2], w[3]); }); c.stroke();
  c.shadowBlur = 0;
}
function slings(c, S, th) {
  PB.SLINGS.forEach(function (s, i) {
    var fl = S.slingF[i] > 0, dx = i === 0 ? -1 : 1;
    c.fillStyle = fl ? '#fff' : th.sling; c.globalAlpha = fl ? 1 : .85;
    c.beginPath(); c.moveTo(s[0], s[1]); c.lineTo(s[2], s[3]); c.lineTo(s[0] + dx * 22, s[3] - 8); c.closePath(); c.fill();
    c.globalAlpha = 1; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(s[0], s[1]); c.lineTo(s[2], s[3]); c.stroke();
  });
}
function bumpers(c, S, th, t, armed) {
  PB.BUMPERS.forEach(function (b, i) {
    var hit = S.bump[i] > 0 ? S.bump[i] / .18 : 0, r = b.r * (1 + hit * .18), col = th.bump[i % 3];
    c.save(); c.translate(b.x, b.y);
    c.shadowColor = col; c.shadowBlur = 16 + hit * 20;
    c.fillStyle = col; c.beginPath(); c.arc(0, 0, r + 5, 0, 6.3); c.fill();
    c.shadowBlur = 0;
    var gr = c.createRadialGradient(-r * .3, -r * .35, 2, 0, 0, r); gr.addColorStop(0, '#fff'); gr.addColorStop(.5, th.cap); gr.addColorStop(1, col);
    c.fillStyle = hit ? '#fff' : gr; c.beginPath(); c.arc(0, 0, r - 2, 0, 6.3); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r - 7, 0, 6.3); c.stroke();
    if (armed) { var p = 1 + .12 * Math.sin(t * 8 + i); c.scale(p, p); c.fillStyle = th.ink; c.font = '900 20px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 1); }
    c.restore();
  });
}
function holes(c, S, t, F) {
  var Q = S.q, n = Q ? Q.v.choices.length : (S.R.nc || 3);
  for (var i = 0; i < n; i++) {
    var x = PB.holePos(S, i, n), y = PB.HOLE_Y, col = PB.COLS[i];
    c.save(); c.translate(x, y);
    if (!Q) { /* 문제가 없을 때: 닫힌 뚜껑 */
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(0, 0, 21, 0, 6.3); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 18, 0, 6.3); c.stroke();
      c.restore(); continue;
    }
    var closed = !!(Q.done && Q.wrongIdx === i), isOk = Q.done && Q.okIdx === i, ch = Q.v.choices[i];
    if (isOk) { var pr = 26 + 6 * Math.sin(t * 14); c.shadowColor = '#ffd84d'; c.shadowBlur = 30; c.strokeStyle = '#ffd84d'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, pr, 0, 6.3); c.stroke(); c.shadowBlur = 0; }
    var pit = c.createRadialGradient(0, 0, 2, 0, 0, 20); pit.addColorStop(0, '#000'); pit.addColorStop(1, closed ? '#444' : '#1a1030');
    c.fillStyle = pit; c.beginPath(); c.arc(0, 0, 20, 0, 6.3); c.fill();
    c.strokeStyle = closed ? '#777' : col; c.lineWidth = 6; if (!closed && !Q.done) { c.shadowColor = col; c.shadowBlur = 10 + 6 * Math.sin(t * 6 + i); }
    c.beginPath(); c.arc(0, 0, 21, 0, 6.3); c.stroke(); c.shadowBlur = 0;
    if (closed) { c.strokeStyle = '#ff5a5a'; c.lineWidth = 5; c.beginPath(); c.moveTo(-10, -10); c.lineTo(10, 10); c.moveTo(10, -10); c.lineTo(-10, 10); c.stroke(); }
    /* 글자 표(위) */
    c.fillStyle = closed ? '#666' : col; var z = Math.max(1, Math.min(1.5, .82 / (PB.px || 1))), ly = -36 - 13 * (z - 1); c.beginPath(); c.arc(0, ly, 13 * z, 0, 6.3); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = '#fff'; c.font = '900 ' + 15 * z + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(PB.LETTERS[i], 0, ly + 1);
    /* 짧은 보기는 구멍 아래에 바로 적어요 */
    var tx = ch.t, lab = closed ? null : labelFit(c, tx, ch.big, PB.HOLE_X[n][1] - PB.HOLE_X[n][0] - 8);
    if (lab) {
      if (ch.big) { c.font = lab.font; c.fillText(tx, 0, 42); }
      else {
        var lh = lab.size + 3, hh = lab.lines.length * lh + 8;
        c.fillStyle = 'rgba(255,255,255,.94)'; rr(c, -lab.w / 2, 25, lab.w, hh, 10); c.fill(); c.fillStyle = '#1b1240'; c.font = lab.font;
        lab.lines.forEach(function (ln, k) { c.fillText(ln, 0, 25 + 4 + lh * k + lh / 2); });
      }
    }
    c.restore();
  }
}
function flippers(c, S, th) {
  S.fl.forEach(function (f) {
    var tp = PB.flTip(f), ang = Math.atan2(tp[1] - f.py, tp[0] - f.px), L = PB.FLEN;
    c.save(); c.translate(f.px, f.py); c.rotate(ang);
    c.shadowColor = th.flE; c.shadowBlur = f.down ? 18 : 8;
    var gr = c.createLinearGradient(0, -9, 0, 9); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, th.fl); gr.addColorStop(1, th.flE);
    c.fillStyle = gr; c.beginPath(); c.arc(0, 0, 10, Math.PI / 2, Math.PI * 1.5); c.lineTo(L, -6); c.arc(L, 0, 6, -Math.PI / 2, Math.PI / 2); c.closePath(); c.fill();
    c.shadowBlur = 0; c.fillStyle = th.ink; c.beginPath(); c.arc(0, 0, 4, 0, 6.3); c.fill();
    c.restore();
  });
}
function ball(c, S, skin, t) {
  var b = S.ball; if (b.st === 'gone') return;
  var x = b.x, y = b.y, R = PB.BR;
  if (b.st === 'held') { var k = Math.max(.55, Math.min(1, S.held / .9)); c.save(); c.translate(x, y); c.scale(k, k); c.translate(-x, -y); }
  if (b.st === 'play' && b.trail.length) {
    b.trail.forEach(function (p, i) { c.globalAlpha = (i + 1) / b.trail.length * .35; c.fillStyle = skin === 'fire' ? '#ff7b00' : skin === 'star' ? '#ffe66d' : '#bfe9ff'; c.beginPath(); c.arc(p[0], p[1], R * (i + 1) / b.trail.length, 0, 6.3); c.fill(); });
    c.globalAlpha = 1;
  }
  var gr = c.createRadialGradient(x - 3, y - 4, 1, x, y, R), A = { steel: ['#ffffff', '#c9d3e0', '#5b6b80'], fire: ['#fff3b0', '#ff9a2e', '#c4230e'], melon: ['#eaffd0', '#4cc35a', '#1d6b2a'], star: ['#fffbe0', '#ffd23f', '#d18a00'], planet: ['#f3e3ff', '#a77bff', '#4b2a9e'], gold: ['#fffbe6', '#ffcc33', '#9c6b00'] }[skin] || ['#fff', '#ccc', '#666'];
  gr.addColorStop(0, A[0]); gr.addColorStop(.5, A[1]); gr.addColorStop(1, A[2]);
  c.fillStyle = gr; c.beginPath(); c.arc(x, y, R, 0, 6.3); c.fill();
  if (skin === 'melon') { c.strokeStyle = '#174f20'; c.lineWidth = 1.6; for (var i = -1; i <= 1; i++) { c.beginPath(); c.ellipse(x + i * 4, y, 1.5, R - 1, 0, 0, 6.3); c.stroke(); } }
  if (skin === 'star') { c.fillStyle = '#fff'; star(c, x, y, 5, 2.2, 5); }
  if (skin === 'planet') { c.strokeStyle = '#ffd6ff'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, R + 5, 3.5, -.4, 0, 6.3); c.stroke(); }
  if (skin === 'gold') { c.globalAlpha = .5 + .5 * Math.sin(t * 10); c.fillStyle = '#fff'; star(c, x + 4, y - 4, 3, 1, 4); c.globalAlpha = 1; }
  c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x - 3, y - 4, 2.6, 0, 6.3); c.fill();
  if (b.st === 'held') c.restore();
}
function star(c, x, y, r1, r2, n) { c.beginPath(); for (var i = 0; i < n * 2; i++) { var a = -Math.PI / 2 + i * Math.PI / n, r = i % 2 ? r2 : r1; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fill(); }

function boss(c, S, g, t) {
  var B = S.boss; if (!B) return;
  var x = B.x, y = B.y + Math.sin(t * 2.2) * 4, hurt = B.hit > 0;
  c.save(); c.translate(x, y);
  if (B.dead) { var k = Math.max(0, 1 - (S.t - S.endT) * 1.5); c.globalAlpha = k; c.rotate((S.t - S.endT) * 6); c.scale(1 + (1 - k), 1 + (1 - k)); }
  if (g === 4) { /* 심술 문어 */
    c.fillStyle = hurt ? '#fff' : '#b45cff';
    for (var i = 0; i < 6; i++) { var a = Math.PI * (.15 + i * .14); c.beginPath(); c.ellipse(Math.cos(a) * 18, 14 + Math.sin(t * 5 + i) * 3, 5, 14, (i - 2.5) * .25, 0, 6.3); c.fill(); }
    var gr = c.createRadialGradient(-6, -10, 3, 0, -4, 28); gr.addColorStop(0, '#f1d6ff'); gr.addColorStop(1, hurt ? '#ffffff' : '#8f3ae0');
    c.fillStyle = gr; c.beginPath(); c.ellipse(0, -4, 26, 22, 0, 0, 6.3); c.fill();
    eyes(c, hurt);
  } else { /* 고철 로봇 */
    c.fillStyle = hurt ? '#fff' : '#7d8ea8'; rr(c, -26, -22, 52, 40, 10); c.fill();
    c.strokeStyle = '#2b3a55'; c.lineWidth = 3; c.stroke();
    c.strokeStyle = '#ff4fd8'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -22); c.lineTo(0, -32); c.stroke();
    c.fillStyle = Math.sin(t * 8) > 0 ? '#ff4fd8' : '#ffd84d'; c.beginPath(); c.arc(0, -34, 4, 0, 6.3); c.fill();
    c.fillStyle = '#1b2235'; rr(c, -20, -14, 40, 18, 6); c.fill();
    c.fillStyle = hurt ? '#ff5a5a' : '#38f2a0'; c.fillRect(-14, -9, 9, 7); c.fillRect(5, -9, 9, 7);
    c.fillStyle = '#2b3a55'; for (var j = -2; j <= 2; j++) c.fillRect(j * 8 - 2, 8, 4, 6);
  }
  c.restore();
  if (!B.dead) { /* 체력 막대 */
    var w = 64, f = B.hp / B.hpMax; c.fillStyle = 'rgba(0,0,0,.55)'; rr(c, x - w / 2, y - 48, w, 9, 4); c.fill();
    c.fillStyle = f > .5 ? '#38f26b' : f > .25 ? '#ffc93d' : '#ff4d4d'; rr(c, x - w / 2 + 1, y - 47, (w - 2) * f, 7, 3); c.fill();
  }
}
function eyes(c, hurt) {
  c.fillStyle = '#fff'; c.beginPath(); c.arc(-9, -8, 7, 0, 6.3); c.arc(9, -8, 7, 0, 6.3); c.fill();
  c.fillStyle = '#1b1240';
  if (hurt) { c.lineWidth = 2.5; c.strokeStyle = '#1b1240'; c.beginPath(); c.moveTo(-13, -11); c.lineTo(-5, -5); c.moveTo(-5, -11); c.lineTo(-13, -5); c.moveTo(5, -11); c.lineTo(13, -5); c.moveTo(13, -11); c.lineTo(5, -5); c.stroke(); }
  else { c.beginPath(); c.arc(-8, -7, 3, 0, 6.3); c.arc(10, -7, 3, 0, 6.3); c.fill(); c.strokeStyle = '#1b1240'; c.lineWidth = 3; c.beginPath(); c.moveTo(-16, -18); c.lineTo(-4, -14); c.moveTo(16, -18); c.lineTo(4, -14); c.stroke(); }
}
function lanePlunger(c, S, th) {
  var b = S.ball, comp = b.st === 'lane' ? Math.min(1, b.lt / 1.6) : 0, top = 724 + comp * 12;
  c.fillStyle = '#d9d9e6'; c.fillRect(379, top, 12, 30);
  c.strokeStyle = '#888'; c.lineWidth = 2; for (var i = 0; i < 4; i++) { c.beginPath(); c.moveTo(379, top + 6 + i * 6); c.lineTo(391, top + 9 + i * 6); c.stroke(); }
  if (b.st === 'lane') { c.globalAlpha = .5 + .5 * Math.sin(S.t * 10); c.fillStyle = th.glow; c.font = '900 13px system-ui'; c.textAlign = 'center'; c.fillText('▲', 385, 690); c.globalAlpha = 1; }
}
function saveLamp(c, S) {
  if (S.save <= 0 || S.saveUsed) return;
  var a = .55 + .45 * Math.sin(S.t * 12);
  c.globalAlpha = a; c.strokeStyle = '#5dff9b'; c.lineWidth = 5; c.shadowColor = '#5dff9b'; c.shadowBlur = 14;
  c.beginPath(); c.moveTo(150, 742); c.lineTo(240, 742); c.stroke(); c.shadowBlur = 0; c.globalAlpha = 1;
}
function tiltArrows(c, S) {
  if (!S.tilt || S.ball.st !== 'play') return;
  var b = S.ball; c.globalAlpha = .7; c.fillStyle = '#fff';
  for (var i = 0; i < 3; i++) { var ox = b.x - S.tilt * (18 + i * 9); c.globalAlpha = .6 - i * .18; c.beginPath(); c.moveTo(ox + S.tilt * 6, b.y); c.lineTo(ox - S.tilt * 2, b.y - 6); c.lineTo(ox - S.tilt * 2, b.y + 6); c.fill(); }
  c.globalAlpha = 1;
}

/* 문제가 열리면 구멍 위로 칸(레인)이 보이고, 공이 뜨면 고른 칸이 빛나요 */
function lanes(c, S, t) {
  var Q = S.q; if (!Q || Q.done) return;
  var n = Q.v.choices.length, top = PB.GLIDE_TOP, bot = PB.HOLE_Y - 26, xs = [];
  for (var i = 0; i < n; i++) xs.push(PB.holePos(S, i, n));
  var gl = S.ball.st === 'glide';
  c.save();
  var band = c.createLinearGradient(0, top, 0, bot); band.addColorStop(0, 'rgba(255,255,255,0)'); band.addColorStop(1, gl ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.06)');
  c.fillStyle = band; c.fillRect(24, top, 340, bot - top);
  c.setLineDash([6, 8]); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.28)';
  for (i = 0; i < n - 1; i++) { var mx = (xs[i] + xs[i + 1]) / 2; c.beginPath(); c.moveTo(mx, top + 10); c.lineTo(mx, bot + 4); c.stroke(); }
  c.setLineDash([]);
  if (gl) {
    var lx = xs[S.lane], half = (n === 4 ? 40 : 50), col = PB.COLS[S.lane];
    var g = c.createLinearGradient(0, S.ball.y, 0, PB.HOLE_Y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, col);
    c.globalAlpha = .45 + .15 * Math.sin(t * 10); c.fillStyle = g; c.fillRect(lx - half, S.ball.y, half * 2, PB.HOLE_Y - S.ball.y);
    c.globalAlpha = 1; c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(lx, PB.HOLE_Y, 28 + 3 * Math.sin(t * 12), 0, 6.3); c.stroke();
    /* 공 둘레 빛 */
    c.shadowColor = '#fff'; c.shadowBlur = 20; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(S.ball.x, S.ball.y, 15, 0, 6.3); c.stroke(); c.shadowBlur = 0;
    c.fillStyle = '#fff'; c.font = '900 16px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (S.lane > 0) c.fillText('◀', S.ball.x - 28, S.ball.y); if (S.lane < n - 1) c.fillText('▶', S.ball.x + 28, S.ball.y);
  }
  c.restore();
}
/* 효과(입자·떠오르는 글자·번개) */
function fxDraw(c, F, dt) {
  for (var i = F.length - 1; i >= 0; i--) {
    var p = F[i]; p.t += dt; if (p.t > p.life) { F.splice(i, 1); continue; }
    var k = p.t / p.life;
    if (p.k === 'spark') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; c.globalAlpha = 1 - k; c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.r * (1 - k * .5), 0, 6.3); c.fill(); }
    else if (p.k === 'ring') { c.globalAlpha = 1 - k; c.strokeStyle = p.col; c.lineWidth = 4 * (1 - k) + 1; c.beginPath(); c.arc(p.x, p.y, p.r0 + k * p.r1, 0, 6.3); c.stroke(); }
    else if (p.k === 'text') { var yy = p.y - k * 40; c.globalAlpha = k < .8 ? 1 : (1 - k) * 5; c.font = '900 ' + p.size + 'px system-ui,"Malgun Gothic",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 5; c.strokeStyle = 'rgba(20,10,40,.85)'; c.strokeText(p.s, p.x, yy); c.fillStyle = p.col; c.fillText(p.s, p.x, yy); }
    else if (p.k === 'bolt') { c.globalAlpha = 1 - k; c.strokeStyle = '#fff6a0'; c.lineWidth = 4; c.shadowColor = '#ffe14d'; c.shadowBlur = 16; c.beginPath(); c.moveTo(p.x, p.y); var n = 7; for (var j = 1; j <= n; j++) { var tx = p.x + (p.x2 - p.x) * j / n + (j < n ? (Math.random() - .5) * 22 : 0), ty = p.y + (p.y2 - p.y) * j / n; c.lineTo(tx, ty); } c.stroke(); c.shadowBlur = 0; }
  }
  c.globalAlpha = 1;
}

function draw(c, S, o) {
  var th = S.g === 4 ? TH4 : TH6, t = S.t;
  c.save();
  if (S.shake > 0 || o.shake > 0) { var m = Math.max(S.shake, o.shake) * 18; c.translate((Math.random() - .5) * m, (Math.random() - .5) * m); }
  background(c, th, S.g, t);
  walls(c, th); slings(c, S, th);
  lanes(c, S, t);
  holes(c, S, t);
  bumpers(c, S, th, t, !S.q && !S.over);
  boss(c, S, S.g, t);
  lanePlunger(c, S, th); saveLamp(c, S);
  flippers(c, S, th);
  ball(c, S, o.skin, t);
  fxDraw(c, o.fx, o.dt);
  c.restore();
}

/* 첫 화면 그림: 작은 판에서 공이 튀어요 */
function hero(c, w, h, t, g) {
  var th = g === 6 ? TH6 : TH4;
  c.clearRect(0, 0, w, h);
  var k = h / 150, cx = w / 2, cy = h / 2 + 8 * k;
  c.save(); c.translate(cx, cy); c.scale(k, k); c.translate(-cx, -cy);
  var bs = [[cx - 120, cy + 10, 30], [cx + 120, cy + 10, 30], [cx, cy - 20, 24], [cx - 230, cy - 6, 18], [cx + 230, cy - 6, 18]];
  bs.forEach(function (b, i) {
    var pulse = Math.max(0, Math.sin(t * 3 - i * 1.3)) ** 8, col = th.bump[i % 3];
    c.shadowColor = col; c.shadowBlur = 16 + pulse * 26; c.fillStyle = col; c.beginPath(); c.arc(b[0], b[1], b[2] * (1 + pulse * .15) + 5, 0, 6.3); c.fill();
    c.shadowBlur = 0; var gr = c.createRadialGradient(b[0] - 8, b[1] - 9, 2, b[0], b[1], b[2]); gr.addColorStop(0, '#fff'); gr.addColorStop(1, col); c.fillStyle = gr; c.beginPath(); c.arc(b[0], b[1], b[2] - 2, 0, 6.3); c.fill();
  });
  /* 공이 범퍼 사이를 튀어 다녀요 */
  var p = (t * .55) % 1, seg = Math.floor(p * 4), f = p * 4 - seg, path = [[cx - 120, cy - 32], [cx, cy - 56], [cx + 120, cy - 32], [cx, cy + 40], [cx - 120, cy - 32]];
  var a = path[seg], b2 = path[seg + 1], x = a[0] + (b2[0] - a[0]) * f, y = a[1] + (b2[1] - a[1]) * f - Math.sin(f * Math.PI) * 30;
  var gr2 = c.createRadialGradient(x - 3, y - 4, 1, x, y, 12); gr2.addColorStop(0, '#fff'); gr2.addColorStop(.5, '#cfd8e6'); gr2.addColorStop(1, '#55657a');
  c.fillStyle = gr2; c.beginPath(); c.arc(x, y, 12, 0, 6.3); c.fill();
  c.restore();
}

window.ART = { draw: draw, hero: hero, TH4: TH4, TH6: TH6, star: star };
})();
