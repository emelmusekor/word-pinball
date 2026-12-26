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
var GLIDE_TOP = 120, READ_T = { 4: 4, 6: 5 }, MIN_GLIDE = 2.0; // 공이 뜨는 구역, 문제를 읽을 시간, 구멍을 고를 최소 시간
var FL = [{ px: 114, py: 650, s: 1 }, { px: 276, py: 650, s: -1 }], FLEN = 66, FRAD = 7, A_REST = 0.5, A_UP = -0.45, W_UP = 24, W_DN = 13;

/* ---- 판 차례 (4학년은 낱말·그림·듣기, 6학년은 문장·묻고 답하기, 구멍 4개) ---- */
var R4 = [
  { id: 'pic', name: '그림 구멍', qk: ['pic'], nc: 3, target: 6, fuse: 28, hint: '그림에 맞는 낱말 구멍으로!' },
  { id: 'ears', name: '귀 쫑긋', qk: ['listen', 'listen', 'pic'], nc: 3, target: 7, fuse: 28, hint: '잘 듣고 그 구멍으로!' },
  { id: 'letter', name: '글자 구멍', qk: ['first', 'miss', 'mean'], nc: 3, arm: 2, target: 6, fuse: 26, slide: .55, hint: '구멍이 움직여요!' },
  { id: 'boss', name: '심술 문어', qk: ['pic', 'listen', 'mean', 'miss'], nc: 3, balls: 4, target: 8, fuse: 26, boss: 1, hint: '정답으로 문어를 쳐요!' },
  { id: 'mix', name: '섞어 도전', qk: ['rev'], nc: 3, arm: 2, target: 6, fuse: 24, slide: .85, rev: 1, hint: '지난 단원도 나와요' }
];
var R6 = [
  { id: 'signal', name: '신호 구멍', qk: ['mean6', 'qa'], nc: 3, target: 7, fuse: 26, hint: '뜻과 대답 구멍으로!' },
  { id: 'qa', name: '묻고 답하기', qk: ['qa', 'qa2'], nc: 4, target: 7, fuse: 28, hint: '구멍이 넷이에요' },
  { id: 'blank', name: '빈칸 구멍', qk: ['blank', 'okSent'], nc: 4, arm: 2, target: 6, fuse: 26, slide: .4, hint: '구멍이 움직여요!' },
  { id: 'boss', name: '고철 로봇', qk: ['listenS', 'qa', 'blank'], nc: 4, balls: 4, target: 8, fuse: 26, boss: 1, hint: '정답으로 로봇을 쳐요!' },
  { id: 'mix', name: '섞어 도전', qk: ['rev'], nc: 4, arm: 2, balls: 4, target: 7, fuse: 24, slide: .6, rev: 1, hint: '지난 단원도 나와요' }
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
  if (S.g === 6 && (q.k === 'qa' || q.k === 'qa2')) { sameUnitQa(S.g, u, q, R.nc, rng); var dots = q.choices.filter(function (c) { return /[.?!]$/.test(c.t); }).length; if (puncLeak(q) || (dots && dots < q.choices.length)) q.choices.forEach(function (c) { c.t = c.t.replace(/[.?!]+$/, ''); }); }
  S.used[q.key] = 1;
  return q;
}

/* 6학년 묻고 답하기: 오답 보기를 같은 단원에서, 뜻을 알아야 가를 수 있는 것으로 골라요.
 * 이 질문에도 맞는 대답이 될 수 있는 것(질문의 내용 낱말이 들어 있거나, 다른 질문과 이어지는 낱말이 없는 두루뭉술한 대답)은 빼요. */
var STOP = {};
('i im i\'m you your my me a an the in on at to of and do does did is are am was be it its it\'s what how where when why who which can could would like have has get off often go there this that some any not no yes so too very please sure yes okay ok really').split(' ').forEach(function (w) { STOP[w] = 1; });
function cw(t) { var o = {}; String(t).toLowerCase().replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).forEach(function (w) { w = w.replace(/^'+|'+$/g, ''); if (w && !STOP[w] && !STOP[w.replace(/'s$/, '')]) o[w.replace(/'s$/, '')] = 1; }); return o; }
function inter(a, b) { for (var k in a) if (b[k]) return true; return false; }
function minus(a, b) { var o = {}; for (var k in a) if (!b[k]) o[k] = 1; return o; }
function firstW(t) { return String(t).split(' ')[0].toLowerCase(); }
/* 다른 물음의 대답이라도 이 물음에 맞을 수 있으면 오답 보기로 쓰지 않아요 (물음 꼴, 그 물음에 맞는 대답 꼴) */
var QA_CLASH = [
  [/^How (are|about) you\b/i, /^(I'm (great|fine|good|okay|sad|happy|angry)\b|Not |No, I'm not|Yes, I am)/i],
  [/^How('s| is) your\b/i, /^It's (sweet|salty|sour|spicy|delicious|good|great)\b/i],
  [/^(Are|Is|Can|Do|Does|Would|Will|May|Let's)\b/i, /^(Yes|No|Sure|Sorry|Sounds|Okay|Not |I'm (great|fine|good|okay|sad|happy|angry)\b)/i],
  [/^Do you know anything about\b/i, /^It's (sweet|salty|delicious)\b/i],
  [/\bWhere is\b|^Where's\b/i, /^It's (on|in|under|behind|next to|near|by|between) (the|front)\b/i],
  [/^How can I get\b/i, /^(Take |Go straight|It's (in front|behind|between|next to))/i],
  [/^(What can we do|How about)\b/i, /^(How about|We should)\b/i],
  [/^When is\b/i, /^(It's|.* is) on\b/i],
  [/^How often\b/i, /\b(times?|once|twice|every)\b/i],
  [/^Why are you (?!happy)/i, /^(Because (?!I won)|I have an? )/i],
  [/^Why are you happy/i, /^Because I won/i],
  [/^(What|Where) are you going\b/i, /^I'm going to\b/i],
  [/How much is it\?$/i, /\bwon\.$/i],
  [/What is it\?$/i, /^It's\b/i],
  [/^What('s wrong| is wrong)/i, /^(I have|Because)\b/i],
  [/^(Who is (he|she)|What does (he|she) do)\b/i, /^(He|She)'s (a|an|my)\b/i],
  [/^I'm sorry\?/i, /./]
];
function qaClash(q, a) {
  if (/What do you think\?$/i.test(q) && /^I (don't )?think\b/i.test(a)) return !(/\bshe's\b/i.test(a) !== /\bshe's\b/i.test(q) && !/^I think so/i.test(a));
  return QA_CLASH.some(function (r) { return r[0].test(q) && r[1].test(a); });
}
function sameUnitQa(g, u, q, nc, rng) {
  var U = QG.units(g)[u - 1], m = /^q:(.*)\|(.*)$/.exec(q.key); if (!m) return;
  var Q0 = m[1], A0 = m[2], cq = cw(Q0), own = {}, cands = [];
  U.qa.forEach(function (x) { if (x.q === Q0) own[x.a] = 1; });
  var fits = function (t) { return t === Q0 || t === A0 || (q.k === 'qa' ? qaClash(Q0, t) : qaClash(t, A0)); }; // 이 말도 맞으면 오답 보기로 못 써요
  if (q.k === 'qa') {
    var otherQ = U.qa.filter(function (x) { return x.q !== Q0; }).map(function (x) { return minus(cw(x.q), cq); });
    var pool = U.qa.map(function (x) { return x.a; }).concat(U.sentences.map(function (x) { return x.en; }).filter(function (t) { return !/\?$/.test(t); }));
    var generic = !inter(cw(A0), cq); // 정답이 질문 낱말 없이 답하는 꼴(예: 위치)이면 같은 꼴 문장은 정답일 수 있어요
    pool.forEach(function (t) {
      if (own[t] || fits(t) || cands.indexOf(t) >= 0) return;
      if (generic && firstW(t) === firstW(A0)) return;
      var c = cw(t); if (inter(c, cq)) return;                 // 질문 낱말이 들어 있으면 정답일 수 있어요
      if (otherQ.length) { if (!otherQ.some(function (o) { return inter(c, o); })) return; } // 다른 질문에 이어지는 낱말이 있어야 확실히 오답
      else if (Object.keys(own).some(function (a) { return firstW(a) === firstW(t); })) return; // 질문이 한 가지뿐인 단원: 대답과 다른 꼴의 말만
      cands.push(t);
    });
  } else {
    var ca = cw(A0), qs = [];
    U.qa.forEach(function (x) { if (qs.indexOf(x.q) < 0) qs.push(x.q); });
    U.sentences.forEach(function (x) { if (/\?$/.test(x.en) && qs.indexOf(x.en) < 0) qs.push(x.en); });
    qs.forEach(function (t) {
      if (fits(t)) return;
      if (U.qa.some(function (x) { return x.q === t && x.a === A0; })) return;
      var c2 = cw(t), tie = inter(ca, minus(cq, c2)) || inter(ca, minus(c2, cq));
      if (inter(ca, minus(c2, cq))) return;                     // 대답이 그 질문 쪽 낱말을 품으면 헷갈려요
      if (firstW(t) === firstW(Q0) && !inter(ca, minus(cq, c2))) return; // 같은 꼴 질문인데 대답이 두루뭉술하면 둘 다 맞아요
      if (!tie && firstW(t) === firstW(Q0)) return;
      if (!Object.keys(ca).length && !/^(what|where|when|why|how|which|who)$/.test(firstW(t))) return; // 'Sure.' 같은 대답은 예/아니오 질문 모두에 맞을 수 있어요
      cands.push(t);
    });
  }
  var right = q.choices[q.ai].t, keep = QG.shuffle(cands, rng).slice(0, nc - 1);
  /* 모자라면 원래(다른 단원) 보기로 채워요 */
  var rest = q.choices.filter(function (c, i) { return i !== q.ai && keep.indexOf(c.t) < 0 && !fits(c.t); }).map(function (c) { return c.t; });
  rest.sort(function (x, y) { return (Object.keys(cw(x)).length ? 0 : 1) - (Object.keys(cw(y)).length ? 0 : 1); }); // 'Sure.' 같은 두루뭉술한 말은 맨 뒤로
  if (q.k === 'qa2' && !Object.keys(cw(A0)).length) { // 두루뭉술한 대답('Sure.')에는 '무엇·어디·언제' 같은 질문만 오답으로
    var wh = function (t) { return /^(what|where|when|why|how|which|who)$/.test(firstW(t)); };
    rest = rest.filter(wh);
    if (keep.length + rest.length < nc - 1) { var mq = []; QG.units(g).forEach(function (V) { V.qa.forEach(function (x) { if (wh(x.q) && !fits(x.q) && mq.indexOf(x.q) < 0 && keep.indexOf(x.q) < 0 && rest.indexOf(x.q) < 0) mq.push(x.q); }); }); rest = rest.concat(QG.shuffle(mq, rng)); }
  }
  var spec = rest.filter(function (t) { return Object.keys(cw(t)).length; }), gen = rest.filter(function (t) { return !Object.keys(cw(t)).length; });
  if (keep.length + spec.length < nc - 1 && q.k === 'qa') { // 두루뭉술한 말 대신 다른 단원의 또렷한 대답으로
    var more = []; QG.units(g).forEach(function (V, vi) { if (vi === u - 1) return; V.qa.forEach(function (x) { var c = cw(x.a); if (firstW(x.q) !== firstW(Q0) && !fits(x.a) && Object.keys(c).length && !inter(c, cq) && more.indexOf(x.a) < 0 && keep.indexOf(x.a) < 0 && spec.indexOf(x.a) < 0 && x.a !== right) more.push(x.a); }); });
    spec = spec.concat(QG.shuffle(more, rng));
  }
  var one = {}, uniq = function (t) { var k = t.replace(/[.?!]+$/, '').toLowerCase(); if (one[k]) return false; return (one[k] = 1); }; // 끝 부호만 다른 같은 말은 하나로
  keep = keep.concat(spec, gen).filter(uniq).slice(0, nc - 1);
  if (keep.length < nc - 1) { // 그래도 모자라면 다른 단원에서, 이 물음·대답과 이어지지 않는 말로
    var far = []; QG.units(g).forEach(function (V) { V.qa.forEach(function (x) { var t = q.k === 'qa' ? x.a : x.q; if (firstW(q.k === 'qa' ? x.q : t) !== firstW(Q0) && !fits(t) && !own[t] && Object.keys(cw(t)).length && far.indexOf(t) < 0 && keep.indexOf(t) < 0) far.push(t); }); });
    keep = keep.concat(QG.shuffle(far, rng).filter(uniq)).slice(0, nc - 1);
  }
  var all = QG.shuffle([right].concat(keep), rng);
  q.choices = all.map(function (t) { return { t: t }; }); q.ai = all.indexOf(right); q.su = Math.min(cands.length, nc - 1);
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
    balls: 3, bonusBall: ((R.balls || 3) > 3 ? 1 : 0) + (R.arm ? 1 : 0), lost: 0, save: 0, saveUsed: false, rescue: 0, extraGiven: false,
    target: R.target, got: 0, mist: 0, firstOk: 0, score: 0, combo: 0, best: 0,
    used: {}, again: [], redo: [], redoQ: 0, redoOk: 0, redoPhase: false, mastered: {},
    q: null, cool: 1.2, noQ: 0, over: false, win: false, endT: 0,
    noSnd: !!o.noSnd, lane: -1, touched: false, hand: false, idleQ: false, go: false, want: -1, actT: null, ev: [], fx: [], held: 0, shake: 0, easy: o.easy || 0,
    boss: R.boss ? { x: 195, y: 205, r: 26, hp: R.target, hpMax: R.target, hit: 0, dead: 0 } : null
  };
  if (S.easy) { S.balls += 1; }
  return S;
}

/* 4공 판(bonusBall)은 셋으로 시작하고 첫 정답 때 넷째 공을 줘요(손 떼면 30초 안에 끝나게) */
/* ---- 문제 걸기·풀기 ---- */
function holePos(S, i, n) {
  var bx = HOLE_X[n][i], sl = S.R.slide || 0;
  if (!sl) return bx;
  var amp = n === 4 ? 18 : 30;
  return bx + amp * Math.sin(S.t * sl * 1.6 + i * 1.3);
}
/* 문제와 보기를 끝까지 읽을 시간(초): 영어는 1초에 5글자, 우리말은 9글자. 손을 떼고 있으면 짧게 */
function readTime(S, v) {
  if (S.idleQ) return READ_T[S.g];
  var s = (v.text || '') + v.choices.map(function (c) { return c.t; }).join(''), n = function (re) { return (s.match(re) || []).length; };
  return Math.max(READ_T[S.g], Math.min(26, 2 + n(/[A-Za-z]/g) / 5 + n(/[가-힣]/g) / 9));
}
function pose(S, fromRedo) {
  var q;
  if (fromRedo) { q = reshuffle(JSON.parse(JSON.stringify(S.redo.shift())), S.rng); q.redo = 1; }
  else q = makeQ(S);
  var v = view(S, q);
  S.q = { q: q, v: v, fuse: S.R.fuse * (S.easy ? 1.25 : 1), fuseMax: S.R.fuse * (S.easy ? 1.25 : 1), wrong: 0, closed: [], reveal: 0, done: 0, t: 0 };
  S.q.read = readTime(S, v); S.hand = false; S.want = -1;
  S.noQ = 0;
  S.ev.push({ t: 'q', redo: !!q.redo });
}
function setNoSnd(S, on) { S.noSnd = !!on; if (S.q && S.q.q.fb && !S.q.done) { S.want = -1; S.q.v = view(S, S.q.q); } }
function markMast(S, key) { S.mastered[key] = 1; }
function resolveRight(S, i) {
  var Q = S.q, q = Q.q;
  Q.done = 1; Q.reveal = 1.0; Q.okIdx = i;
  if (q.redo) { S.redoOk++; markMast(S, q.key); }
  else { S.got++; S.firstOk++; markMast(S, q.key); }
  S.combo++; S.best = Math.max(S.best, S.combo);
  var pts = 100 * (1 + Math.min(4, Math.floor(S.combo / 2)) * .5);
  S.score += Math.round(pts);
  if (S.boss && !q.redo) { S.boss.hp = Math.max(0, S.boss.hp - 1); S.boss.hit = .5; }
  if (S.bonusBall && (S.got === 1 || S.got === 3)) { S.bonusBall--; S.balls++; S.ev.push({ t: 'extra' }); } // 뒤 판은 첫째·셋째 정답 때 공을 더 줘요
  if (S.balls === 1) { S.save = Math.max(S.save, 8); S.ev.push({ t: 'rescue' }); }
  if (!S.extraGiven && (S.combo === 4 || (S.lost > 0 && !q.redo && S.got === Math.ceil(S.target / 2)))) { S.extraGiven = true; S.balls++; S.ev.push({ t: 'extra' }); }
  S.ev.push({ t: 'right', first: true, pts: Math.round(pts), redo: !!q.redo, combo: S.combo, i: i, say: q.say || q.show });
}
/* 틀린 구멍: 그 문제는 끝(정답을 보여 주고 판 끝에 다시), 공은 아래로 튕겨요. 구멍을 닫아 소거하지 않아요. */
function resolveWrong(S, i) {
  var Q = S.q; Q.wrong++; Q.wrongIdx = i; S.mist++; S.combo = 0;
  Q.done = 1; Q.reveal = 1.6; Q.okIdx = Q.v.ai; Q.miss = 1; S.again.push(Q.q.key);
  if (!Q.q.redo && S.redo.length < 4) S.redo.push(Q.q);
  S.ev.push({ t: 'wrong', i: i, ai: Q.v.ai, say: Q.q.say || Q.q.show });
}
function timeout(S) {
  var Q = S.q; Q.done = 1; Q.reveal = 1.6; Q.okIdx = Q.v.ai; Q.miss = 1; S.again.push(Q.q.key);
  S.mist++; S.combo = 0;
  if (!Q.q.redo && S.redo.length < 4) S.redo.push(Q.q);
  S.ev.push({ t: 'timeout', ai: Q.v.ai, say: Q.q.say || Q.q.show });
}
function afterQ(S) {
  S.idleQ = !S.hand; // 이 문제 동안 손을 한 번도 안 댔으면 다음 문제는 기다려 주지 않아요
  S.q = null; S.cool = .9;
  if (S.redoPhase) { if (!S.redo.length) finish(S, true); return; }
  if (S.got >= S.target) {
    if (S.redo.length) { S.redoPhase = true; S.redoQ = S.redo.length; S.ev.push({ t: 'redoStart', n: S.redo.length }); }
    else finish(S, true);
  }
}
function finish(S, win) {
  if (S.over) return; S.over = true; S.win = win; S.endT = S.t;
  if (win) { S.stars = 1 + (S.lost <= (S.R.balls ? 2 : 1) ? 1 : 0) + (S.mist <= Math.ceil(S.target / 3) ? 1 : 0); if (S.boss) S.boss.dead = 1; }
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

function setFlip(S, side, down) { var f = S.fl[side]; if (down) S.touched = S.hand = true; if (f.down !== down) { f.down = down; if (down) S.ev.push({ t: 'flip', s: side }); } }
function launch(S) { var b = S.ball; if (b.st !== 'lane' || S.over) return false; b.st = 'play'; b.vx = -10 - S.rng() * 30; b.vy = -1180 - S.rng() * 90; b.y = LANE_Y - 2; if (!S.saveUsed) S.save = Math.max(S.save, S.g === 4 ? 4 : 3); S.ev.push({ t: 'launch' }); return true; }

/* 튕김판은 안쪽 면만 튕겨 줘요. 바깥 면(안내길 쪽)까지 튕기면 공이 안내길에 갇혀 안 내려와요 */
function slingFront(b, i) { var s = SLINGS[i], c = (b.x - s[0]) * (s[3] - s[1]) - (b.y - s[1]) * (s[2] - s[0]); return i ? c < 0 : c > 0; }
function physics(S, h) {
  var b = S.ball, i;
  S.fl.forEach(function (f) {
    var goal = f.down ? A_UP : A_REST, sp = f.down ? W_UP : W_DN, a0 = f.a;
    if (f.a > goal) f.a = Math.max(goal, f.a - sp * h); else if (f.a < goal) f.a = Math.min(goal, f.a + sp * h);
    f.w = f.s * (f.a - a0) / h;
  });
  if (S.boss && !S.boss.dead) S.boss.x = 195 + 92 * Math.sin(S.t * .55);
  if (b.st === 'glide') return glide(S, h);
  if (b.st !== 'play') return;
  b.vy += GRAV * h;
  /* 문제가 열려 있을 때 떨어지는 공이 구멍 위 구역에 들어오면 둥실 떠서 천천히 내려와요(← → 로 구멍 고르기) */
  var Q = S.q;
  if (Q && !Q.done && S.touched && b.vy > 0 && b.y > GLIDE_TOP && b.y < HOLE_Y - 30 && b.x > 30 && b.x < 362) { startGlide(S); return; }
  b.x += b.vx * h; b.y += b.vy * h;
  var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy); if (sp > VMAX) { b.vx *= VMAX / sp; b.vy *= VMAX / sp; }
  var hard = 0;
  for (i = 0; i < WALLS.length; i++) { var w = WALLS[i], r = segHit(b, w[0], w[1], w[2], w[3], 0, .5, 0); if (r > hard) hard = r; }
  for (i = 0; i < 2; i++) { var s = SLINGS[i], rs = segHit(b, s[0], s[1], s[2], s[3], 3, .6, slingFront(b, i) ? 260 : 0); if (rs > 60 && S.slingF[i] <= 0) { S.slingF[i] = .15; S.ev.push({ t: 'sling', i: i }); S.score += 5; } }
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
  if (!S.q && S.cool <= 0 && !S.over) { S.arm = (S.arm || 0) + 1; if (S.arm >= (S.R.arm || 1)) { S.arm = 0; pose(S, S.redoPhase); } else S.ev.push({ t: 'arm', n: S.arm, need: S.R.arm }); }
}
function nearestLane(S, x) { var n = S.q.v.choices.length, best = 0, bd = 1e9; for (var i = 0; i < n; i++) { var d = Math.abs(holePos(S, i, n) - x); if (d < bd) { bd = d; best = i; } } return best; }
function startGlide(S) {
  var b = S.ball; b.st = 'glide'; b.vx = 0; b.vy = 0; S.lane = nearestLane(S, b.x); b.gt = 0; S.go = false; S.actT = null;
  S.ev.push({ t: 'glide', lane: S.lane });
  if (S.want >= 0) pick(S, S.want);
}
function glide(S, h) {
  var b = S.ball, Q = S.q;
  if (!Q || Q.done) { b.st = 'play'; b.vy = 80; return; }
  var n = Q.v.choices.length, tx = holePos(S, S.lane, n);
  b.gt += h;
  b.x += (tx - b.x) * Math.min(1, 9 * h);
  // 읽을 시간만큼 떠 있다가 내려와요. 한 칸이라도 옮기면 남은 시간은 반, 답을 바로 누르면 곧장 내려가요
  var rest = Q.read * (S.easy ? 1.2 : 1) - Q.t, wait = S.actT == null ? rest : Math.max(2 - (S.t - S.actT), rest * .5);
  var left = Math.max(MIN_GLIDE - b.gt, wait, .25), v = S.go ? Math.max(190, Math.min(420, (HOLE_Y - b.y) / .3)) : Math.max(10, Math.min(240, (HOLE_Y - b.y) / left));
  b.y += v * h;
  if (b.y >= HOLE_Y) capture(S, S.lane, tx);
}
/* 답을 바로 눌러 그 구멍으로. 공이 뜨기 전에 누르면 기억했다가 뜰 때 넣어요 */
function pick(S, i) { S.touched = S.hand = true; if (!S.q || S.q.done || !S.q.v.choices[i]) return; S.want = i; if (S.ball.st !== 'glide') return; S.go = true; if (i !== S.lane) S.ev.push({ t: 'steer', lane: i }); S.lane = i; }
/* ← → : 공이 떠 있을 때는 구멍을 한 칸씩 옮겨요(플리퍼는 안 움직여요). 썼으면 true */
function steer(S, dir) {
  var b = S.ball; S.touched = S.hand = true; if (b.st !== 'glide' || !S.q || S.q.done) return false;
  S.actT = S.t;
  var n = S.q.v.choices.length, l = Math.max(0, Math.min(n - 1, S.lane + dir));
  if (l !== S.lane) { S.lane = l; S.ev.push({ t: 'steer', lane: l }); }
  return true;
}
function capture(S, i, hx) {
  var b = S.ball; b.st = 'held'; b.x = hx; b.y = HOLE_Y; b.vx = b.vy = 0; S.held = .9; b.hole = i;
  if (i === S.q.v.ai) { resolveRight(S, i); b.ok = 1; }
  else { resolveWrong(S, i); b.ok = 0; S.held = .5; }
}
function eject(S) {
  var b = S.ball; b.st = 'play';
  if (b.ok) { b.vx = (S.rng() < .5 ? -1 : 1) * (110 + S.rng() * 80); b.vy = S.R.arm ? 160 : 60; } // 뒤 판은 맞혀도 공이 세게 내려와 플리퍼로 살려야 해요
  else { b.vx = (195 - b.x) * .9 + (S.rng() - .5) * 60; b.vy = 420; }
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
  if (b.st === 'lane') { b.lt += dt; if (b.lt > 1.3) launch(S); }
  if (b.st === 'held') { S.held -= dt; if (S.held <= 0) eject(S); }
  if (b.st === 'glide') { b.trail.length = 0; }
  /* 공이 한곳에 멈춰 있으면 살짝 튕겨요 */
  if (b.st === 'play') {
    var sp = Math.abs(b.vx) + Math.abs(b.vy);
    if (sp < 25) { b.slow += dt; if (b.slow > 2.5) { b.slow = 0; b.vy = -260; b.vx = (S.rng() - .5) * 200; } } else b.slow = 0;
    /* 좁은 곳에서 4초 넘게 맴돌면 가운데로 보내요 */
    if (b.ax == null || Math.abs(b.x - b.ax) > 45 || Math.abs(b.y - b.ay) > 45) { b.ax = b.x; b.ay = b.y; b.near = 0; }
    else if ((b.near += dt) > 4) { b.ax = null; b.vx = (b.x < 195 ? 1 : -1) * (120 + S.rng() * 80); b.vy = -300; }
    b.trail.push([b.x, b.y]); if (b.trail.length > 9) b.trail.shift();
  }
  var Q = S.q;
  if (Q) {
    Q.t += dt;
    if (Q.done) { Q.reveal -= dt; if (Q.reveal <= 0 && b.st !== 'held') afterQ(S); }
    else if (b.st === 'play') { Q.fuse -= dt; if (Q.fuse <= 0) timeout(S); } // 공이 떠 있는 동안은 시간이 멈춰요
  } else if (!S.over) {
    if (S.cool > 0) S.cool -= dt;
    else if (b.st === 'play') { S.noQ += dt; if (S.noQ > (S.R.arm ? 7 : 4)) { S.arm = 0; pose(S, S.redoPhase); } }
  }
  if (S.redoPhase && !S.q && !S.redo.length && !S.over) finish(S, true);
}

/* ---- 자동 시험용 봇 (?auto=good|mid|bad|idle|human|rand) — 사람처럼 반응이 늦어요 ----
 * know: 정답 구멍을 고를 확률(나머지는 아무 구멍), d: 보고 누르기까지 걸리는 시간(초), tap: 이어 누르는 간격, fe: 플리퍼 박자 어긋남(초), miss: 플리퍼를 아예 안 누를 확률 */
var BOTS = {
  good: { know: .97, d: [.15, .3], tap: [.1, .2], fe: .03, miss: .05 },
  mid: { know: .8, d: [.15, .45], tap: [.12, .3], fe: .05, miss: .12 },
  human: { know: 1, d: [.15, .45], tap: [.12, .3], fe: .05, miss: .12 },
  rand: { know: 0, d: [.15, .45], tap: [.12, .3], fe: .05, miss: .12 },
  bad: { know: 0, d: [.3, .6], tap: [.2, .4], fe: .08, miss: .3 },
  idle: null
};
function botNew(mode) { return { B: BOTS[mode] || null, mode: mode, hold: [0, 0], cd: [0, 0], plan: [-1, -1], gl: null, act: 0, aim: -1, stat: { right: 0, wrong: 0 } }; }
function U(r, a) { return a[0] + r() * (a[1] - a[0]); }
function botTick(S, bot, dt) {
  if (!bot.B || S.over) return;
  var B = bot.B, b = S.ball, rng = Math.random;
  if (b.st === 'lane' && b.lt > .4 + U(rng, B.d)) launch(S);
  /* 플리퍼: 공이 닿을 때를 내다보고 누르지만 박자가 조금씩 어긋나요 */
  for (var s = 0; s < 2; s++) {
    var f = S.fl[s];
    if (bot.hold[s] > 0) { bot.hold[s] -= dt; if (bot.hold[s] <= 0) setFlip(S, s, false); continue; }
    if (bot.cd[s] > 0) { bot.cd[s] -= dt; continue; }
    if (b.st !== 'play' || b.vy < -40 || b.y < 520) { bot.plan[s] = -1; continue; }
    if (bot.plan[s] < 0) bot.plan[s] = .08 + (rng() * 2 - 1) * B.fe * 1.7;
    var la = bot.plan[s], px = b.x + b.vx * la, py = b.y + b.vy * la + GRAV * la * la / 2;
    var tp = flTip(f), dx = tp[0] - f.px, dy = tp[1] - f.py, L2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((px - f.px) * dx + (py - f.py) * dy) / L2));
    var d = Math.hypot(px - (f.px + t * dx), py - (f.py + t * dy));
    if (d < 20 && t > .1) { bot.cd[s] = .4; bot.plan[s] = -1; if (rng() < B.miss) continue; setFlip(S, s, true); bot.hold[s] = .2; }
  }
  /* 구멍 고르기: 공이 뜨면 잠깐 뒤에 마음을 정하고, 한 칸씩 눌러 옮겨요 */
  var Q = S.q;
  if (b.st === 'glide' && Q && !Q.done) {
    if (bot.gl !== Q) { bot.gl = Q; bot.act = U(rng, B.d); var n = Q.v.choices.length; bot.aim = rng() < B.know ? Q.v.ai : Math.floor(rng() * n); }
    bot.act -= dt;
    if (bot.act <= 0) { if (S.lane !== bot.aim) { steer(S, bot.aim > S.lane ? 1 : -1); bot.act = U(rng, B.tap); } else if (!S.go) pick(S, S.lane); }
  }
  for (var k = 0; k < S.ev.length; k++) { var e = S.ev[k]; if (e.t === 'right' && !e.redo) bot.stat.right++; else if (e.t === 'wrong') bot.stat.wrong++; }
}

/* node 시뮬레이션: 한 판을 끝까지 */
function simulate(o, mode) {
  var S = newRun(o), bot = botNew(mode), dt = 1 / 60;
  while (!S.over && S.t < 600) { botTick(S, bot, dt); step(S, dt); S.ev.length = 0; }
  return S;
}

root.PB = { TW: TW, TH: TH, BR: BR, WALLS: WALLS, SLINGS: SLINGS, BUMPERS: BUMPERS, HOLE_Y: HOLE_Y, HOLE_X: HOLE_X, COLS: COLS, LETTERS: LETTERS, FLEN: FLEN, FRAD: FRAD,
  ROUNDS: ROUNDS, REVK: REVK, total: total, newRun: newRun, step: step, setFlip: setFlip, launch: launch, setNoSnd: setNoSnd, holePos: holePos, flTip: flTip,
  botNew: botNew, botTick: botTick, steer: steer, pick: pick, GLIDE_TOP: GLIDE_TOP, simulate: simulate, makeQ: makeQ, view: view, mulberry: mulberry, LANE_X: LANE_X, LANE_Y: LANE_Y };
})(typeof window !== 'undefined' ? window : globalThis);
