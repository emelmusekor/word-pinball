/* 핀볼 퀴즈 — 판 규칙과 공 움직임 (화면과 분리: node 에서도 돌아가요) */
(function (root) {
'use strict';
var QG = root.QG;
var TW = 410, TH = 770, BR = 10;          // 판 크기(논리 좌표), 공 반지름
var GRAV = 820, VMAX = 1400, SUB = 6;     // 중력, 최고 속도, 한 프레임 쪼개기
var LANE_X = 385, LANE_Y = 712;           // 발사대 자리

/* ---- 판 모양 ---- */
var WALLS = [];
(function () {
  var cx = 210, cy = 210, r = 190, n = 24, prev = null;
  for (var i = 0; i <= n; i++) { var a = Math.PI + i * Math.PI / n, p = [cx + r * Math.cos(a), cy + r * Math.sin(a)]; if (prev) WALLS.push([prev[0], prev[1], p[0], p[1]]); prev = p; }
  WALLS.push([20, 210, 20, 540]);          // 왼쪽 벽
  WALLS.push([20, 540, 112, 640]);         // 왼쪽 안내길
  WALLS.push([400, 210, 400, 740]);        // 오른쪽 바깥 벽
  WALLS.push([370, 740, 370, 300]);        // 발사 길 안쪽 벽
  WALLS.push([370, 540, 278, 640]);        // 오른쪽 안내길
  WALLS.push([370, 722, 400, 722]);        // 발사대 바닥
})();
var SLINGS = [[50, 455, 84, 548], [340, 455, 306, 548]];
var BUMPERS = [{ x: 110, y: 132, r: 22 }, { x: 280, y: 132, r: 22 }, { x: 195, y: 82, r: 20 }];
var HOLE_Y = 330;
var HOLE_X = { 3: [88, 195, 302], 4: [68, 154, 240, 326] };
var COLS = ['#ff4d6d', '#3a86ff', '#2bc46b', '#ffbe0b'], LETTERS = ['A', 'B', 'C', 'D'];
var NUDGE_Y = 450;
var FL = [{ px: 114, py: 650, s: 1 }, { px: 276, py: 650, s: -1 }], FLEN = 66, FRAD = 7, A_REST = 0.5, A_UP = -0.45, W_UP = 24, W_DN = 13;

/* ---- 판 차례 (4학년은 낱말·그림·듣기, 6학년은 문장·묻고 답하기, 구멍 4개) ---- */
var R4 = [
  { id: 'pic', name: '그림 구멍', qk: ['pic'], nc: 3, target: 5, fuse: 28, hint: '그림에 맞는 낱말 구멍으로!' },
  { id: 'ears', name: '귀 쫑긋', qk: ['listen', 'listen', 'pic'], nc: 3, target: 6, fuse: 28, hint: '잘 듣고 그 구멍으로!' },
  { id: 'letter', name: '글자 구멍', qk: ['first', 'miss', 'mean'], nc: 3, target: 7, fuse: 26, slide: .55, hint: '구멍이 움직여요!' },
  { id: 'boss', name: '심술 문어', qk: ['pic', 'listen', 'mean', 'miss'], nc: 3, balls: 4, target: 7, fuse: 26, boss: 1, hint: '정답으로 문어를 쳐요!' },
  { id: 'mix', name: '섞어 도전', qk: ['rev'], nc: 3, target: 7, fuse: 24, slide: .85, rev: 1, hint: '지난 단원도 나와요' }
];
var R6 = [
  { id: 'signal', name: '신호 구멍', qk: ['mean6', 'qa'], nc: 3, target: 6, fuse: 26, hint: '뜻과 대답 구멍으로!' },
  { id: 'qa', name: '묻고 답하기', qk: ['qa', 'qa2'], nc: 4, target: 7, fuse: 28, hint: '구멍이 넷이에요' },
  { id: 'blank', name: '빈칸 구멍', qk: ['blank', 'okSent'], nc: 4, target: 7, fuse: 26, slide: .6, hint: '구멍이 움직여요!' },
  { id: 'boss', name: '고철 로봇', qk: ['listenS', 'qa', 'blank'], nc: 4, balls: 4, target: 7, fuse: 26, boss: 1, hint: '정답으로 로봇을 쳐요!' },
  { id: 'mix', name: '섞어 도전', qk: ['rev'], nc: 4, balls: 4, target: 8, fuse: 24, slide: .9, rev: 1, hint: '지난 단원도 나와요' }
];
var ROUNDS = { 4: R4, 6: R6 };
var REVK = { 4: ['pic', 'mean', 'listen', 'first', 'miss'], 6: ['mean6', 'qa', 'qa2', 'blank', 'okSent', 'listenS'] };

/* 익힐 것 전체: 4학년은 낱말, 6학년은 낱말+문장+묻고 답하기 */
function total(g, u) { var U = QG.units(g)[u - 1]; return g === 4 ? U.words.length : U.words.length + U.sentences.length + U.qa.length; }
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function makeQ(S) {
  var R = S.R, rng = S.rng, kind = R.qk[Math.floor(rng() * R.qk.length)], u = S.u;
  if (kind === 'rev') { u = 1 + Math.floor(rng() * S.u); kind = REVK[S.g][Math.floor(rng() * REVK[S.g].length)]; }
  var q = null;
  for (var k = 0; k < 8 && (!q || q.type !== 'pick' || (k < 7 && puncLeak(q))); k++) q = QG.make(S.g, u, kind, rng, { nc: R.nc, avoid: S.used });
  if (q && q.type === 'pick' && puncLeak(q)) q.choices.forEach(function (c) { c.t = c.t.replace(/[.?!]+$/, ''); }); // 끝 부호가 답을 알려 주지 않게
  if (!q || q.type !== 'pick') q = QG.make(S.g, u, S.g === 4 ? 'mean' : 'mean6', rng, { nc: R.nc, avoid: S.used });
  S.used[q.key] = 1;
  return q;
}
function puncLeak(q) {
  var t = q.choices.map(function (c) { return c.t; }); if (!t.some(function (x) { return / /.test(x); })) return false;
  var pu = t.map(function (x) { return (/[.?!]$/.exec(x) || [''])[0]; }), me = pu[q.ai];
  return pu.filter(function (c) { return c === me; }).length === 1;
}
function reshuffle(q, rng) {
  var c = q.choices.slice(), right = c[q.ai]; c = QG.shuffle(c, rng); q.choices = c; q.ai = c.indexOf(right);
  if (q.fb) { var f = q.fb.choices.slice(), fr = f[q.fb.ai]; f = QG.shuffle(f, rng); q.fb.choices = f; q.fb.ai = f.indexOf(fr); }
  return q;
}
function view(S, q) { return (S.noSnd && q.fb) ? { text: q.fb.text, choices: q.fb.choices, ai: q.fb.ai, fb: 1 } : { text: q.text, choices: q.choices, ai: q.ai, fb: 0 }; }

function newRun(o) {
  var g = o.g, R = ROUNDS[g][o.ri];
  var S = {
    g: g, u: o.u, ri: o.ri, R: R, rng: mulberry(o.seed || (Date.now() & 0xffffff)), t: 0,
    ball: { x: LANE_X, y: LANE_Y, vx: 0, vy: 0, st: 'lane', lt: 0, slow: 0, trail: [] },
    fl: FL.map(function (f) { return { px: f.px, py: f.py, s: f.s, a: A_REST, w: 0, down: false }; }),
    bump: BUMPERS.map(function () { return 0; }), slingF: [0, 0],
    balls: R.balls || 3, lost: 0, save: 0, saveUsed: false, rescue: 0, extraGiven: false,
    target: R.target, got: 0, mist: 0, firstOk: 0, score: 0, combo: 0, best: 0,
    used: {}, redo: [], redoQ: 0, redoOk: 0, redoPhase: false, mastered: {},
    q: null, cool: 1.2, noQ: 0, over: false, win: false, endT: 0,
    noSnd: !!o.noSnd, nudge: g === 4 ? 720 : 700, tilt: 0, ev: [], fx: [], held: 0, shake: 0, easy: o.easy || 0,
    boss: R.boss ? { x: 195, y: 205, r: 26, hp: R.target, hpMax: R.target, hit: 0, dead: 0 } : null
  };
  if (S.easy) { S.balls += 1; S.nudge *= 1.15; }
  return S;
}

/* ---- 문제 걸기·풀기 ---- */
function holePos(S, i, n) {
  var bx = HOLE_X[n][i], sl = S.R.slide || 0;
  if (!sl) return bx;
  var amp = n === 4 ? 18 : 30;
  return bx + amp * Math.sin(S.t * sl * 1.6 + i * 1.3);
}
function pose(S, fromRedo) {
  var q;
  if (fromRedo) { q = reshuffle(JSON.parse(JSON.stringify(S.redo.shift())), S.rng); q.redo = 1; }
  else q = makeQ(S);
  var v = view(S, q);
  S.q = { q: q, v: v, fuse: S.R.fuse * (S.easy ? 1.25 : 1), fuseMax: S.R.fuse * (S.easy ? 1.25 : 1), wrong: 0, closed: [], reveal: 0, done: 0, t: 0 };
  S.noQ = 0;
  S.ev.push({ t: 'q', redo: !!q.redo });
}
function setNoSnd(S, on) { S.noSnd = !!on; if (S.q && S.q.q.fb && !S.q.done) { S.q.v = view(S, S.q.q); S.q.closed = []; } }
function markMast(S, key) { S.mastered[key] = 1; }
function resolveRight(S, i) {
  var Q = S.q, first = Q.wrong === 0, q = Q.q;
  Q.done = 1; Q.reveal = 1.0; Q.okIdx = i;
  if (q.redo) { S.redoOk++; markMast(S, q.key); }
  else { S.got++; if (first) { S.firstOk++; markMast(S, q.key); } else if (S.redo.length < 4) S.redo.push(q); }
  S.combo = first ? S.combo + 1 : 0; S.best = Math.max(S.best, S.combo);
  var pts = (first ? 100 : 40) * (1 + Math.min(4, Math.floor(S.combo / 2)) * .5);
  S.score += Math.round(pts);
  if (S.boss && !q.redo) { S.boss.hp = Math.max(0, S.boss.hp - 1); S.boss.hit = .5; }
  if (S.balls === 1) { S.save = Math.max(S.save, 8); S.ev.push({ t: 'rescue' }); }
  if (!S.extraGiven && (S.combo === 4 || (S.lost > 0 && !q.redo && S.got === Math.ceil(S.target / 2)))) { S.extraGiven = true; S.balls++; S.ev.push({ t: 'extra' }); }
  S.ev.push({ t: 'right', first: first, pts: Math.round(pts), redo: !!q.redo, combo: S.combo, i: i, say: q.say || q.show });
}
function resolveWrong(S, i) {
  var Q = S.q; Q.wrong++; Q.closed.push(i); S.mist++; S.combo = 0;
  Q.fuse = Math.max(1.5, Q.fuse - 5);
  S.ev.push({ t: 'wrong', i: i });
  /* 남은 구멍이 정답 하나뿐이면 정답을 보여 주고 넘어가요 */
  var open = Q.v.choices.length - Q.closed.length;
  if (open <= 1) timeout(S, true);
}
function timeout(S, byWrong) {
  var Q = S.q; Q.done = 1; Q.reveal = 1.6; Q.okIdx = Q.v.ai; Q.miss = 1;
  if (!byWrong) S.mist++;
  S.combo = 0;
  if (!Q.q.redo && S.redo.length < 4) S.redo.push(Q.q);
  S.ev.push({ t: 'timeout', ai: Q.v.ai, say: Q.q.say || Q.q.show });
}
function afterQ(S) {
  S.q = null; S.cool = .9;
  if (S.redoPhase) { if (!S.redo.length) finish(S, true); return; }
  if (S.got >= S.target) {
    if (S.redo.length) { S.redoPhase = true; S.redoQ = S.redo.length; S.ev.push({ t: 'redoStart', n: S.redo.length }); }
    else finish(S, true);
  }
}
function finish(S, win) {
  if (S.over) return; S.over = true; S.win = win; S.endT = S.t;
  if (win) { S.stars = 1 + (S.lost <= (S.R.balls ? 2 : 1) ? 1 : 0) + (S.mist <= Math.ceil(S.target / 2) ? 1 : 0); if (S.boss) S.boss.dead = 1; }
  else S.stars = 0;
  S.ev.push({ t: win ? 'win' : 'lose' });
}

/* ---- 공 움직임 ---- */
function segHit(b, ax, ay, bx, by, rad, e, kick, sv) {
  var dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy, t = ((b.x - ax) * dx + (b.y - ay) * dy) / L2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  var cx = ax + t * dx, cy = ay + t * dy, nx = b.x - cx, ny = b.y - cy, d = Math.sqrt(nx * nx + ny * ny), R = BR + rad;
  if (d >= R || d < 1e-6) return 0;
  nx /= d; ny /= d; b.x = cx + nx * R; b.y = cy + ny * R;
  var svx = 0, svy = 0; if (sv) { svx = -sv.w * (cy - sv.py); svy = sv.w * (cx - sv.px); }
  var rvx = b.vx - svx, rvy = b.vy - svy, vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
    var tx = -ny, ty = nx, vt = rvx * tx + rvy * ty; b.vx -= vt * .04 * tx; b.vy -= vt * .04 * ty;
    if (kick && -vn > 60) { b.vx += kick * nx; b.vy += kick * ny; }
    return -vn;
  }
  return .001;
}
function circHit(b, c, e, kick) {
  var nx = b.x - c.x, ny = b.y - c.y, d = Math.sqrt(nx * nx + ny * ny), R = BR + c.r;
  if (d >= R || d < 1e-6) return 0;
  nx /= d; ny /= d; b.x = c.x + nx * R; b.y = c.y + ny * R;
  var vn = b.vx * nx + b.vy * ny;
  if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; vn = -vn * e; }
  if (kick && vn < kick) { b.vx += (kick - vn) * nx; b.vy += (kick - vn) * ny; }
  return 1;
}
function flTip(f) { return [f.px + f.s * FLEN * Math.cos(f.a), f.py + FLEN * Math.sin(f.a)]; }

function setFlip(S, side, down) { var f = S.fl[side]; if (f.down !== down) { f.down = down; if (down) S.ev.push({ t: 'flip', s: side }); } }
function launch(S) { var b = S.ball; if (b.st !== 'lane' || S.over) return false; b.st = 'play'; b.vx = -10 - S.rng() * 30; b.vy = -1180 - S.rng() * 90; b.y = LANE_Y - 2; if (!S.saveUsed) S.save = Math.max(S.save, S.g === 4 ? 4 : 3); S.ev.push({ t: 'launch' }); return true; }

function physics(S, h) {
  var b = S.ball, i;
  S.fl.forEach(function (f) {
    var goal = f.down ? A_UP : A_REST, sp = f.down ? W_UP : W_DN, a0 = f.a;
    if (f.a > goal) f.a = Math.max(goal, f.a - sp * h); else if (f.a < goal) f.a = Math.min(goal, f.a + sp * h);
    f.w = f.s * (f.a - a0) / h;
  });
  if (S.boss && !S.boss.dead) S.boss.x = 195 + 92 * Math.sin(S.t * .55);
  if (b.st !== 'play') return;
  b.vy += GRAV * h;
  /* 기울이기: 공이 위쪽에 있을 때 누르고 있는 쪽으로 공이 흘러가요 */
  if (b.y < NUDGE_Y) { var nl = S.fl[0].down ? 1 : 0, nr = S.fl[1].down ? 1 : 0; if (nl !== nr) { b.vx += (nr - nl) * S.nudge * h; S.tilt = (nr - nl); } else S.tilt = 0; } else S.tilt = 0;
  /* 열린 구멍은 공을 살짝 끌어당겨요 */
  var Q = S.q;
  if (Q && !Q.done) {
    for (i = 0; i < Q.v.choices.length; i++) {
      if (Q.closed.indexOf(i) >= 0) continue;
      var hx = holePos(S, i, Q.v.choices.length), dx = hx - b.x, dy = HOLE_Y - b.y, d = Math.sqrt(dx * dx + dy * dy);
      if (b.vy < -60) continue; // 올라가는 공은 구멍 위를 지나가요
      if (d < 40 && d > .5) { var f = 900 * (1 - d / 40); b.vx += dx / d * f * h; b.vy += dy / d * f * h * .5; }
      if (d < 16) { capture(S, i, hx); return; }
    }
  }
  b.x += b.vx * h; b.y += b.vy * h;
  var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy); if (sp > VMAX) { b.vx *= VMAX / sp; b.vy *= VMAX / sp; }
  var hard = 0;
  for (i = 0; i < WALLS.length; i++) { var w = WALLS[i], r = segHit(b, w[0], w[1], w[2], w[3], 0, .5, 0); if (r > hard) hard = r; }
  for (i = 0; i < 2; i++) { var s = SLINGS[i], rs = segHit(b, s[0], s[1], s[2], s[3], 3, .6, 260); if (rs > 60 && S.slingF[i] <= 0) { S.slingF[i] = .15; S.ev.push({ t: 'sling', i: i }); S.score += 5; } }
  for (i = 0; i < BUMPERS.length; i++) if (circHit(b, BUMPERS[i], .5, 520) && S.bump[i] <= 0) { S.bump[i] = .18; bumped(S, i, BUMPERS[i]); }
  if (S.boss && !S.boss.dead && circHit(b, S.boss, .5, 480) && !(S.boss.cd > 0)) { S.boss.cd = .25; bumped(S, 9, S.boss); }
  S.fl.forEach(function (f) { var tp = flTip(f); segHit(b, f.px, f.py, tp[0], tp[1], FRAD, .25, 0, f); });
  if (hard > 380) S.ev.push({ t: 'wall', v: hard });
  /* 발사 길 바닥에 멈추면 다시 쏠 준비 */
  if (b.x > 372 && b.y > LANE_Y - 4 && Math.abs(b.vy) < 90) { b.st = 'lane'; b.x = LANE_X; b.y = LANE_Y; b.vx = b.vy = 0; b.lt = 0; }
  if (b.y > TH + 24 || b.x < -12 || (b.x > TW + 12)) drain(S);
}
function bumped(S, i, c) {
  S.score += 10; S.ev.push({ t: 'bump', i: i, x: c.x, y: c.y });
  if (!S.q && S.cool <= 0 && !S.over) pose(S, S.redoPhase);
}
function capture(S, i, hx) {
  var b = S.ball; b.st = 'held'; b.x = hx; b.y = HOLE_Y; b.vx = b.vy = 0; S.held = .9; b.hole = i;
  if (i === S.q.v.ai) { resolveRight(S, i); b.ok = 1; }
  else { resolveWrong(S, i); b.ok = 0; S.held = .45; }
}
function eject(S) {
  var b = S.ball; b.st = 'play';
  if (b.ok) { b.vx = (S.rng() < .5 ? -1 : 1) * (110 + S.rng() * 80); b.vy = 60; }
  else { b.vx = (195 - b.x) * .8 + (S.rng() - .5) * 100; b.vy = 300; }
  b.y = HOLE_Y + 22;
}
function drain(S) {
  var b = S.ball;
  if (S.save > 0 && !S.saveUsed) { S.saveUsed = true; S.save = 0; S.ev.push({ t: 'save' }); newBall(S, true); return; }
  S.balls--; S.lost++; S.combo = 0; S.ev.push({ t: 'drain' }); S.shake = .35;
  if (S.balls <= 0) { b.st = 'gone'; return finish(S, S.redoPhase); } // 목표를 채운 뒤 '다시 한 번'에서 놓치면 판은 깬 것으로
  newBall(S, false);
}
function newBall(S, saved) { var b = S.ball; b.st = 'lane'; b.x = LANE_X; b.y = LANE_Y; b.vx = b.vy = 0; b.lt = saved ? .6 : 0; b.trail = []; if (!saved) { S.saveUsed = false; } }

function step(S, dt) {
  if (S.over) { S.t += dt; return; }
  S.t += dt;
  var h = dt / SUB, b = S.ball;
  for (var k = 0; k < SUB; k++) physics(S, h);
  for (var i = 0; i < S.bump.length; i++) if (S.bump[i] > 0) S.bump[i] -= dt;
  S.slingF[0] -= dt; S.slingF[1] -= dt; if (S.boss) { S.boss.cd = (S.boss.cd || 0) - dt; if (S.boss.hit > 0) S.boss.hit -= dt; }
  if (S.save > 0 && b.st === 'play') S.save -= dt;
  if (S.shake > 0) S.shake -= dt;
  /* 발사대: 2초 기다리면 저절로 나가요(손을 떼도 판이 흘러가요) */
  if (b.st === 'lane') { b.lt += dt; if (b.lt > 1.6) launch(S); }
  if (b.st === 'held') { S.held -= dt; if (S.held <= 0) eject(S); }
  /* 공이 한곳에 멈춰 있으면 살짝 튕겨요 */
  if (b.st === 'play') {
    var sp = Math.abs(b.vx) + Math.abs(b.vy);
    if (sp < 25) { b.slow += dt; if (b.slow > 2.5) { b.slow = 0; b.vy = -260; b.vx = (S.rng() - .5) * 200; } } else b.slow = 0;
    b.trail.push([b.x, b.y]); if (b.trail.length > 9) b.trail.shift();
  }
  var Q = S.q;
  if (Q) {
    Q.t += dt;
    if (Q.done) { Q.reveal -= dt; if (Q.reveal <= 0 && b.st !== 'held') afterQ(S); }
    else if (b.st === 'play' || b.st === 'held') { Q.fuse -= dt; if (Q.fuse <= 0) timeout(S, false); }
  } else if (!S.over) {
    if (S.cool > 0) S.cool -= dt;
    else if (b.st === 'play') { S.noQ += dt; if (S.noQ > 4) pose(S, S.redoPhase); }
  }
  if (S.redoPhase && !S.q && !S.redo.length && !S.over) finish(S, true);
}

/* ---- 자동 시험용 봇 (?auto=good|mid|bad|idle) — 시험에서만 공을 살짝 이끌어요 ---- */
var BOTS = { good: { miss: .03, right: .97, steer: 1 }, mid: { miss: .12, right: .75, steer: .8 }, bad: { miss: .35, right: .3, steer: .45 }, idle: null };
function botNew(mode) { return { B: BOTS[mode] || null, hold: [0, 0], cd: [0, 0], qid: null, aim: -1, mode: mode }; }
function botTick(S, bot, dt) {
  if (!bot.B || S.over) return;
  var B = bot.B, b = S.ball, rng = Math.random;
  if (b.st === 'lane' && b.lt > .4) launch(S);
  for (var s = 0; s < 2; s++) {
    var f = S.fl[s];
    if (bot.hold[s] > 0) { bot.hold[s] -= dt; if (bot.hold[s] <= 0) setFlip(S, s, false); continue; }
    if (bot.cd[s] > 0) { bot.cd[s] -= dt; continue; }
    if (b.st !== 'play' || b.vy < -40) continue;
    var tp = flTip(f), dx = tp[0] - f.px, dy = tp[1] - f.py, L2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((b.x - f.px) * dx + (b.y - f.py) * dy) / L2));
    var d = Math.hypot(b.x - (f.px + t * dx), b.y - (f.py + t * dy));
    if (d < 26 && t > .12) { bot.cd[s] = .4; if (rng() < B.miss) continue; setFlip(S, s, true); bot.hold[s] = .2; }
  }
  var Q = S.q;
  if (Q && !Q.done) {
    if (bot.qid !== Q) { bot.qid = Q; var n = Q.v.choices.length, w = []; for (var i = 0; i < n; i++) if (i !== Q.v.ai) w.push(i); bot.aim = rng() < B.right ? Q.v.ai : w[Math.floor(rng() * w.length)]; }
    if (Q.closed.indexOf(bot.aim) >= 0) bot.aim = Q.v.ai;
    if (b.st === 'play' && b.y < NUDGE_Y - 20 && bot.hold[0] <= 0 && bot.hold[1] <= 0) {
      var hx = holePos(S, bot.aim, Q.v.choices.length), want = 0, tf = .25;
      if (b.y < HOLE_Y) { var A = GRAV / 2, Bq = b.vy, Cq = b.y - HOLE_Y, disc = Bq * Bq - 4 * A * Cq; tf = disc > 0 ? (-Bq + Math.sqrt(disc)) / (2 * A) : .25; }
      var ahead = hx - (b.x + b.vx * Math.min(tf, .8));
      if (Math.abs(ahead) > 14) want = ahead > 0 ? 1 : -1;
      if (rng() > B.steer) want = 0;
      setFlip(S, 0, want < 0); setFlip(S, 1, want > 0); bot.steering = 1;
    }
  } else if (bot.steering && bot.hold[0] <= 0 && bot.hold[1] <= 0) { setFlip(S, 0, false); setFlip(S, 1, false); bot.steering = 0; }
  if (b.y >= NUDGE_Y - 20 && bot.steering) { if (bot.hold[0] <= 0) setFlip(S, 0, false); if (bot.hold[1] <= 0) setFlip(S, 1, false); bot.steering = 0; }
}

/* node 시뮬레이션: 한 판을 끝까지 */
function simulate(o, mode) {
  var S = newRun(o), bot = botNew(mode), dt = 1 / 60;
  while (!S.over && S.t < 600) { botTick(S, bot, dt); step(S, dt); S.ev.length = 0; }
  return S;
}

root.PB = { TW: TW, TH: TH, BR: BR, WALLS: WALLS, SLINGS: SLINGS, BUMPERS: BUMPERS, HOLE_Y: HOLE_Y, HOLE_X: HOLE_X, COLS: COLS, LETTERS: LETTERS, FLEN: FLEN, FRAD: FRAD,
  ROUNDS: ROUNDS, REVK: REVK, total: total, newRun: newRun, step: step, setFlip: setFlip, launch: launch, setNoSnd: setNoSnd, holePos: holePos, flTip: flTip,
  botNew: botNew, botTick: botTick, simulate: simulate, makeQ: makeQ, view: view, mulberry: mulberry, LANE_X: LANE_X, LANE_Y: LANE_Y };
})(typeof window !== 'undefined' ? window : globalThis);
