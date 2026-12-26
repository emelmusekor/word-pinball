/* 핀볼 퀴즈 — 화면 흐름 */
(function () {
'use strict';
var PB = window.PB, QG = window.QG, CORE = window.CORE, ART = window.ART, D = CORE.D, qs = CORE.qs, SFX = CORE.SFX;
var $ = function (s) { return document.querySelector(s); };
var AUTO = qs.get('auto'), FAST = Math.max(1, Math.min(20, +qs.get('fast') || 1)), ALL = qs.has('all');
var sel = { g: D.sel.g || 4, u: D.sel.u || 1 };
if (qs.get('g') === '4' || qs.get('g') === '6') sel.g = +qs.get('g');
if (+qs.get('u') >= 1 && +qs.get('u') <= 12) sel.u = +qs.get('u');
var G = { screen: 'title', S: null, bot: null, fx: [], paused: false, raf: 0, last: 0, endShown: false, shake: 0, noSnd: qs.has('nosound') };
window.__pb = G;

function saveSel() { D.sel = { g: sel.g, u: sel.u }; CORE.save(); }
function show(id) { document.querySelectorAll('.screen').forEach(function (s) { s.classList.toggle('show', s.id === id); }); G.screen = id; document.body.className = 'g' + sel.g; }
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function unitsOf(g) { return QG.units(g); }
function medalIcon(m) { return ['', '🥉', '🥈', '🥇'][m] || ''; }
function starStr(n) { var s = ''; for (var i = 0; i < 3; i++) s += i < n ? '★' : '☆'; return s; }

/* ---------------- 첫 화면 ---------------- */
/* 목록이 길어 넘겨 볼 때, 고른 단원이 보이게 */
function seeUnit(u) { var g = $('#unitGrid'), b = g.querySelector('[data-u="' + u + '"]'); if (!b || g.scrollHeight <= g.clientHeight + 4) return; g.scrollTop += b.getBoundingClientRect().top - g.getBoundingClientRect().top - (g.clientHeight - b.offsetHeight) / 2; }
function renderTitle() {
  show('title');
  document.querySelectorAll('.gb[data-g]').forEach(function (b) { b.classList.toggle('on', +b.dataset.g === sel.g); });
  var h = '';
  unitsOf(sel.g).forEach(function (U, i) {
    var u = i + 1, ss = CORE.starSum(sel.g, u), m = CORE.medal(sel.g, u);
    h += '<button class="uc" data-u="' + u + '"><span class="un">' + u + '</span><span class="ut">' + esc(U.title) + '</span><span class="us">★ ' + ss + '/15</span><span class="um">' + medalIcon(m) + '</span></button>';
  });
  $('#unitGrid').innerHTML = h; seeUnit(sel.u);
  $('#bSound').textContent = D.sound ? '🔊' : '🔈';
}
var heroT0 = performance.now();
function heroLoop() {
  if (G.screen === 'title') {
    var c = $('#hero'), r = c.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(r.width * dpr) || c.height !== Math.round(r.height * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
    var x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); ART.hero(x, r.width, r.height, (performance.now() - heroT0) / 1000, sel.g);
  }
  requestAnimationFrame(heroLoop);
}

/* ---------------- 판 고르기 ---------------- */
function renderRounds() {
  show('rounds');
  var g = sel.g, u = sel.u, U = unitsOf(g)[u - 1], st = CORE.stars(g, u), R = PB.ROUNDS[g];
  $('#rTitle').textContent = u + '단원 · ' + U.title;
  $('#rMedal').textContent = medalIcon(CORE.medal(g, u));
  $('#rLearn').textContent = (g === 4 ? '익힌 낱말' : '익힌 표현') + ' 🌟 ' + CORE.mastCount(g, u) + '/' + PB.total(g, u);
  var h = '', nextSet = false;
  R.forEach(function (r, i) {
    var open = i === 0 || st[i - 1] > 0, cls = 'rc' + (r.boss ? ' boss' : '') + (open ? '' : ' lock');
    if (open && !st[i] && !nextSet) { cls += ' next'; nextSet = true; }
    var icon = r.boss ? (g === 4 ? '🐙' : '🤖') : r.rev ? '🔀' : ['🎯', '👂', '🔤', '', ''][i] || '🎯';
    if (g === 6) icon = r.boss ? '🤖' : r.rev ? '🔀' : ['📡', '💬', '🧩'][i];
    h += '<button class="' + cls + '" data-r="' + i + '"' + (open ? '' : ' disabled') + '><span class="rn">' + (i + 1) + '판</span><span class="ri">' + (open ? icon : '🔒') + '</span><span class="rt">' + r.name + '</span><span class="rs">' + starStr(st[i]) + '</span></button>';
  });
  $('#rGrid').innerHTML = h;
  renderSkins();
}
function renderSkins() {
  var have = CORE.gradeStars(sel.g), cur = D.skin || 'steel', h = '';
  CORE.SKINS.forEach(function (s) {
    var ok = have >= s.need;
    h += '<button class="sk' + (cur === s.id ? ' on' : '') + (ok ? '' : ' lock') + '" data-s="' + s.id + '"' + (ok ? '' : ' disabled') + '><canvas width="68" height="68" data-skin="' + s.id + '"></canvas>' + (ok ? s.name : '★' + s.need) + '</button>';
  });
  $('#skinRow').innerHTML = h;
  document.querySelectorAll('#skinRow canvas').forEach(function (cv) {
    var c = cv.getContext('2d'), fake = { ball: { st: 'play', x: 34, y: 34, trail: [] }, held: 1 };
    c.scale(3, 3); c.translate(-34 + 11.3, -34 + 11.3);
    try { drawBallOnly(c, fake, cv.dataset.skin); } catch (e) {}
  });
}
function drawBallOnly(c, fake, skin) { var x = 34, y = 34, gr = c.createRadialGradient(x - 3, y - 4, 1, x, y, 10), A = { steel: ['#fff', '#c9d3e0', '#5b6b80'], fire: ['#fff3b0', '#ff9a2e', '#c4230e'], melon: ['#eaffd0', '#4cc35a', '#1d6b2a'], star: ['#fffbe0', '#ffd23f', '#d18a00'], planet: ['#f3e3ff', '#a77bff', '#4b2a9e'], gold: ['#fffbe6', '#ffcc33', '#9c6b00'] }[skin]; gr.addColorStop(0, A[0]); gr.addColorStop(.5, A[1]); gr.addColorStop(1, A[2]); c.fillStyle = gr; c.beginPath(); c.arc(x, y, 10, 0, 6.3); c.fill(); if (skin === 'planet') { c.strokeStyle = '#ffd6ff'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 15, 3.5, -.4, 0, 6.3); c.stroke(); } if (skin === 'star') { c.fillStyle = '#fff'; ART.star(c, x, y, 5, 2.2, 5); } }

/* ---------------- 판 ---------------- */
function failKey(g, u, ri) { return g + '-' + u + '-' + ri; }
function startRound(ri) {
  var g = sel.g, u = sel.u, easy = (D.fails[failKey(g, u, ri)] || 0) >= 1 && !AUTO;
  var seed = +qs.get('seed') || ((Date.now() ^ (ri * 7919)) & 0xffffff);
  G.S = PB.newRun({ g: g, u: u, ri: ri, seed: seed, noSnd: G.noSnd || !CORE.canSpeak(), easy: easy });
  G.bot = AUTO ? PB.botNew(AUTO) : null;
  G.fx = []; G.paused = false; G.endShown = false; G.t0 = Date.now(); G.lastQ = null;
  show('game'); resize();
  $('#result').classList.remove('on'); $('#pauseBox').classList.remove('on');
  var R = G.S.R; banner(R.name, R.hint + (easy ? ' · 공 하나 더!' : ''), 2200);
  renderHud(); renderQ();
  try { window.CL && CL.begin(); } catch (e) {}
  CORE.ac();
}
function banner(t, s, ms) { var b = $('#banner'); b.innerHTML = '<b>' + esc(t) + '</b>' + (s ? '<span>' + esc(s) + '</span>' : ''); b.classList.add('on'); clearTimeout(G.bt); G.bt = setTimeout(function () { b.classList.remove('on'); }, ms / FAST); }

var cv = $('#cv'), ctx = cv.getContext('2d'), scale = 1, dpr = 1;
function resize() {
  var box = $('#tableBox'), r = box.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); scale = PB.px = r.width / PB.TW;
}
window.addEventListener('resize', function () { if (G.screen === 'game') { resize(); fitQ(); } });

function renderHud() {
  var S = G.S, h = '';
  for (var i = 0; i < Math.max(3, S.balls); i++) h += '<i class="' + (i < S.balls ? '' : 'off') + '"></i>';
  $('#balls').innerHTML = h;
  $('#score').textContent = S.score;
  if (S.redoPhase) { $('#prog').innerHTML = '<span class="redo">다시 한 번! ' + (S.redoQ - S.redo.length - (S.q && !S.q.done ? 1 : 0)) + '/' + S.redoQ + '</span>'; return; }
  var p = ''; for (var k = 0; k < S.target; k++) p += '<i class="' + (k < S.got ? 'on' : '') + (S.boss ? ' boss' : '') + '"></i>';
  $('#prog').innerHTML = p;
}
var LISTEN = { listen: 1, listenS: 1 };
/* 보기가 칸을 넘치면 글자와 간격을 줄여 모두 보이게 */
function fitQ() { var c = $('#choices'); c.className = ''; ['t1', 't2'].forEach(function (k) { if (c.scrollHeight > c.clientHeight + 2) c.className = k; }); }
function renderQ() {
  var S = G.S, Q = S.q, card = $('#qcard');
  if (!Q) { card.classList.remove('has'); G.lastQ = null; return; }
  card.classList.add('has');
  var q = Q.q, v = Q.v, listen = LISTEN[q.k] && !v.fb;
  if (G.lastQ !== Q || G.lastFb !== v.fb) {
    G.lastQ = Q; G.lastFb = v.fb;
    var emo = (q.k === 'pic' || q.k === 'mean' || q.k === 'first' || q.k === 'miss') ? (q.emo || '') : '';
    $('#qemo').textContent = emo;
    var tx = $('#qtext'), text = v.text || '';
    if (q.pat && !v.fb) tx.innerHTML = '<span class="pat">' + esc(q.pat) + '</span>' + (text ? '<div style="font-size:.7em">' + esc(text) + '</div>' : '');
    else if (listen) tx.innerHTML = '<span style="color:#8a7bb8">잘 들어요</span>';
    else tx.textContent = text;
    tx.className = /[A-Za-z]/.test(v.text || '') && !/[가-힣]/.test(v.text || '') ? 'en' : '';
    $('#qsub').textContent = v.fb ? '' : (q.sub || '');
    $('#bSay').classList.toggle('on', !!(q.say && (listen || q.k === 'qa' || q.k === 'qa2' || (q.k === 'mean6' && /[A-Za-z]/.test(q.text)))));
    $('#bNoSnd').classList.toggle('on', !!(LISTEN[q.k] && !v.fb));
    var h = '';
    v.choices.forEach(function (c, i) { h += '<div class="ch" data-i="' + i + '"><span class="bd" style="background:' + PB.COLS[i] + '">' + PB.LETTERS[i] + '</span><span class="tx' + (c.big ? ' big' : '') + '">' + esc(c.t) + '</span></div>'; });
    $('#choices').innerHTML = h; fitQ();
    if (listen && !AUTO) { var at = Date.now(); CORE.say(q.say, S.g === 4 ? .8 : .9); setTimeout(function () { if (G.S === S && S.q === Q && !Q.done && CORE.lastSpoke() < at && !G.paused && !document.hidden) { PB.setNoSnd(S, true); G.noSnd = true; toast('글자로 보여 줄게요'); renderQ(); } }, 3000); }
    else if (q.say && !q.sayAfter && !AUTO && (q.k === 'qa' || q.k === 'qa2' || (q.k === 'mean6' && /[A-Za-z]/.test(q.text)))) CORE.say(q.say, .9);
  }
  var rows = document.querySelectorAll('#choices .ch');
  rows.forEach(function (r, i) { r.classList.toggle('closed', !!(Q.done && Q.wrongIdx === i)); r.classList.toggle('ok', !!(Q.done && Q.okIdx === i)); r.classList.toggle('sel', S.ball.st === 'glide' ? S.lane === i : !Q.done && S.want === i); });
  $('#qcard').classList.toggle('gl', S.ball.st === 'glide' && !Q.done);
  var f = Math.max(0, Q.fuse / Q.fuseMax); $('#fuse i').style.transform = 'scaleX(' + (Q.done ? 0 : f) + ')'; $('#fuse').classList.toggle('low', f < .3);
}
function toast(s) { G.fx.push({ k: 'text', s: s, x: PB.TW / 2, y: 470, size: 22, col: '#fff', t: 0, life: 1.6 }); }

/* 사건 → 소리·효과 */
function sparks(x, y, col, n, sp) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.3, v = (sp || 220) * (.4 + Math.random()); G.fx.push({ k: 'spark', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, r: 2 + Math.random() * 2.5, col: col, t: 0, life: .5 + Math.random() * .4 }); } }
function ftext(s, x, y, col, size) { var near = G.fx.filter(function (p) { return p.k === 'text' && Math.abs(p.y - y) < 30 && p.t < .6; }).length; G.fx.push({ k: 'text', s: s, x: x, y: y - near * 26, size: size || 22, col: col || '#fff', t: 0, life: 1.1 }); }
function handleEvents() {
  var S = G.S, ev = S.ev, hud = false, qd = false;
  ev.forEach(function (e) {
    switch (e.t) {
      case 'bump': SFX.bump(e.i === 9 ? 0 : e.i); sparks(e.x, e.y, '#fff', 6, 160); if (e.i === 9) { SFX.boss(); G.shake = .12; } hud = true; break;
      case 'sling': SFX.sling(); break;
      case 'arm': ftext('범퍼 ' + e.n + '/' + e.need, e.x || PB.TW / 2, 200, '#fff', 20); break;
      case 'flip': SFX.flip(); break;
      case 'wall': if (e.v > 600) SFX.wall(); break;
      case 'launch': SFX.launch(); break;
      case 'q': SFX.q(); qd = true; if (e.redo) ftext('다시 한 번!', PB.TW / 2, 420, '#ffd84d', 24); break;
      case 'right': {
        var x = PB.holePos(S, e.i, S.q.v.choices.length), y = PB.HOLE_Y;
        SFX.right(e.combo); sparks(x, y, '#ffd84d', 22, 260); G.fx.push({ k: 'ring', x: x, y: y, r0: 18, r1: 50, col: '#ffd84d', t: 0, life: .5 });
        ftext(e.redo ? '다시 맞혔어요!' : e.first ? '정답! +' + e.pts : '정답 +' + e.pts, x, y - 60, '#ffe14d', 22);
        if (e.combo >= 3) ftext(e.combo + '연속!', PB.TW / 2, 430, '#ff8de1', 26 + Math.min(10, e.combo));
        if (S.boss && !e.redo) { G.fx.push({ k: 'bolt', x: x, y: y, x2: S.boss.x, y2: S.boss.y, t: 0, life: .35 }); setTimeout(function () { SFX.boss(); }, 120); G.shake = .2; }
        if (!AUTO && e.say) setTimeout(function () { CORE.say(e.say, .9); }, 250);
        hud = qd = true; break; }
      case 'wrong': { var wx = PB.holePos(S, e.i, S.q.v.choices.length); SFX.wrong(); ftext('땡!', wx, PB.HOLE_Y - 60, '#ff6b6b', 24); ftext('정답은 ' + PB.LETTERS[e.ai] + '!', PB.TW / 2, 430, '#ffd84d', 24); sparks(wx, PB.HOLE_Y, '#ff4d6d', 10, 180); G.shake = .15; if (!AUTO && e.say) setTimeout(function () { CORE.say(e.say, .9); }, 400); hud = qd = true; break; }
      case 'glide': SFX.glide(); qd = true; break;
      case 'steer': SFX.steer(e.lane); break;
      case 'timeout': SFX.timeout(); ftext('정답은 ' + PB.LETTERS[e.ai] + '!', PB.TW / 2, 430, '#ffd84d', 24); if (!AUTO && e.say) setTimeout(function () { CORE.say(e.say, .9); }, 300); hud = qd = true; break;
      case 'drain': SFX.drain(); ftext('공을 놓쳤어요', PB.TW / 2, 600, '#ff9aa8', 24); G.shake = .3; hud = true; break;
      case 'save': SFX.save(); ftext('한 번 더!', PB.TW / 2, 600, '#5dff9b', 24); break;
      case 'extra': SFX.extra(); ftext('공 +1!', PB.TW / 2, 520, '#5dff9b', 28); hud = true; break;
      case 'rescue': ftext('보호막!', PB.TW / 2, 700, '#5dff9b', 20); break;
      case 'redoStart': banner('다시 한 번!', '틀린 문제 ' + e.n + '개', 1600); hud = true; break;
      case 'win': SFX.win(); hud = true; break;
      case 'lose': SFX.lose(); hud = true; break;
    }
  });
  ev.length = 0;
  if (hud) renderHud();
  if (qd || S.q) renderQ(); else if (G.lastQ) renderQ();
}

/* 한 프레임 */
function frame(now) {
  G.raf = requestAnimationFrame(frame);
  if (G.screen !== 'game' || !G.S) return;
  var dt = Math.min(1 / 30, (now - (G.last || now)) / 1000); G.last = now;
  var S = G.S;
  if (!G.paused) {
    var n = FAST, h = 1 / 60;
    if (FAST === 1) h = dt || 1 / 60;
    for (var k = 0; k < n; k++) { if (G.bot) PB.botTick(S, G.bot, h); PB.step(S, h); if (S.ev.length) handleEvents(); }
    if (G.shake > 0) G.shake -= dt;
    if (S.over && !G.endShown && S.t - S.endT > 1.1) { G.endShown = true; endRound(); }
  }
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0); ctx.clearRect(0, 0, PB.TW, PB.TH);
  ART.draw(ctx, S, { skin: D.skin || 'steel', fx: G.fx, dt: G.paused ? 0 : dt * FAST, shake: G.shake });
  if (S.q && !S.q.done && (Math.floor(S.t * 10) !== G.fuseTick || G.lastLane !== S.lane + S.ball.st)) { G.fuseTick = Math.floor(S.t * 10); G.lastLane = S.lane + S.ball.st; renderQ(); }
}

/* 판 끝 */
/* 결과 화면 '다시 볼 말': 틀린 것을 최대 세 개, 누르면 읽어 줘요 */
function revHtml(g, keys) {
  var out = [], seen = {}, C = window.ENG_CONTENT['g' + g];
  (keys || []).forEach(function (k) {
    var p = k.slice(2), hit = null;
    C.forEach(function (U) {
      if (hit) return;
      if (k[0] === 'w') U.words.forEach(function (w) { if (!hit && w.en.toLowerCase() === p.toLowerCase()) hit = [w.en, w.ko]; });
      else if (k[0] === 's') U.sentences.forEach(function (s) { if (!hit && s.en === p) hit = [s.en, s.ko]; });
      else U.qa.forEach(function (q) { if (!hit && q.q + '|' + q.a === p) hit = [q.a, q.ko[1]]; });
    });
    if (hit && !seen[hit[0]] && out.length < 3) { seen[hit[0]] = 1; out.push(hit); }
  });
  return out.length ? '<div class="rev"><b>다시 볼 말</b>' + out.map(function (w) { return '<button data-say="' + esc(w[0]) + '"><span>' + esc(w[0]) + '</span><small>' + esc(w[1]) + '</small></button>'; }).join('') + '</div>' : '';
}
function endRound() {
  var S = G.S, g = S.g, u = S.u, ri = S.ri, fk = failKey(g, u, ri), R = PB.ROUNDS[g];
  var keys = Object.keys(S.mastered), newM = 0, newStar = false, before = CORE.gradeStars(g), unlocked = null;
  if (!AUTO) {
    newM = CORE.addMast(g, u, keys);
    if (S.win) { newStar = CORE.setStars(g, u, ri, S.stars); D.fails[fk] = 0; } else D.fails[fk] = (D.fails[fk] || 0) + 1;
    CORE.save();
    var after = CORE.gradeStars(g); CORE.SKINS.forEach(function (s) { if (before < s.need && after >= s.need) unlocked = s; });
    try { window.CL && CL.round({ grade: g, unit: u, round: ri + 1, stars: S.win ? S.stars : 0, done: CORE.cleared(g, u), starSum: CORE.starSum(g, u), learned: CORE.mastCount(g, u), total: PB.total(g, u), redo: S.redoOk }); } catch (e) {}
  }
  var line = 'END g' + g + ' u' + u + ' r' + (ri + 1) + ' ' + (S.win ? 'win ★' + S.stars : 'lose') + ' t=' + Math.round(S.t) + ' got=' + S.got + ' mist=' + S.mist + ' lost=' + S.lost;
  G.log = (G.log || []).concat(line); if (AUTO) document.title = line;
  var h = '';
  if (S.win) {
    h += '<h2>' + (S.boss ? (g === 4 ? '문어를 물리쳤어요!' : '로봇을 물리쳤어요!') : '판을 깼어요!') + '</h2>';
    h += '<div class="rstars">' + [0, 1, 2].map(function (i) { return i < S.stars ? '<b>★</b>' : '☆'; }).join('') + '</div>';
  } else {
    h += '<h2>아깝다!</h2><div class="rline">' + (S.got ? S.got + '/' + S.target + '까지 왔어요. ' : '') + '바로 다시!</div>';
    if ((D.fails[fk] || 0) >= 1) h += '<div class="rline">다음 판은 공 하나 더 줄게요</div>';
  }
  h += '<div class="rline">점수 ' + S.score + (S.best >= 3 ? ' · 최고 ' + S.best + '연속' : '') + '</div>';
  if (newM) h += '<div class="rline new">새로 익힌 ' + (g === 4 ? '낱말' : '표현') + ' 🌟 +' + newM + '</div>';
  if (S.redoOk) h += '<div class="rline new">틀렸던 문제 ' + S.redoOk + '개를 다시 맞혔어요. 잘했어요!</div>';
  if (unlocked) h += '<div class="rline new">새 공이 열렸어요: ' + unlocked.name + '</div>';
  h += revHtml(g, S.again) + '<div class="rbtns">';
  if (S.win && ri < R.length - 1) h += '<button class="big" data-a="next">다음 판</button>';
  h += '<button class="' + (S.win ? 'pill' : 'big') + '" data-a="again">다시 하기</button><button class="pill" data-a="list">판 고르기</button></div>';
  $('#resCard').innerHTML = h; $('#result').classList.add('on');
  if (AUTO) {
    if (ALL && ri < R.length - 1) setTimeout(function () { startRound(ri + 1); }, 600);
    else { document.title = (ALL ? 'ALLDONE ' : '') + line + ((window.__err || []).length ? ' ERR' : ''); }
  }
}
$('#resCard').addEventListener('click', function (e) {
  var b = e.target.closest('button'); if (!b) return; if (b.dataset.say) { CORE.say(b.dataset.say, 0.85, true); return; } SFX.click();
  var a = b.dataset.a, ri = G.S.ri;
  if (a === 'next') startRound(ri + 1); else if (a === 'again') startRound(ri); else { $('#result').classList.remove('on'); renderRounds(); }
});

/* ---------------- 조작 ---------------- */
var ptr = {};
function press(side, down) {
  var S = G.S; if (!S || G.paused || S.over || G.screen !== 'game') return;
  if (down && S.ball.st === 'lane') PB.launch(S);
  if (S.ball.st === 'glide') { if (down) PB.steer(S, side ? 1 : -1); PB.setFlip(S, side, false); return; } // 공이 떠 있으면 ← → 는 구멍 고르기
  PB.setFlip(S, side, down);
}
function sideHeld(side) { for (var k in ptr) if (ptr[k] === side) return true; return keysDown[side] > 0; }
var keysDown = [0, 0];
var game = $('#game');
// 휙 끌고 바로 다른 단추를 눌러도 그 누름이 사라지지 않게
game.addEventListener('touchstart', function (e) { if (!e.target.closest('button') && !e.target.closest('.ov')) e.preventDefault(); }, { passive: false });
game.addEventListener('pointerdown', function (e) {
  if (e.target.closest('button') || e.target.closest('.ov')) return;
  CORE.ac(); e.preventDefault();
  // 답 누르기. 문제가 막 나온 순간과 공이 아래쪽에 있을 때 누른 것은 플리퍼로 쳐요
  var ch = e.target.closest('.ch'), Q = G.S && G.S.q; if (ch && Q && !Q.done && !G.paused && Q.t > .4 && (G.S.ball.st === 'glide' || G.S.ball.y < PB.HOLE_Y)) { PB.pick(G.S, +ch.dataset.i); return; }
  var tb = $('#tableBox').getBoundingClientRect(), side = e.clientX < tb.left + tb.width / 2 ? 0 : 1; ptr[e.pointerId] = side; press(side, true); // 판 가운데가 기준
});
function pup(e) { if (!(e.pointerId in ptr)) return; var side = ptr[e.pointerId]; delete ptr[e.pointerId]; if (!sideHeld(side)) press(side, false); }
window.addEventListener('pointerup', pup); window.addEventListener('pointercancel', pup);
var KL = { ArrowLeft: 0, KeyA: 0, KeyZ: 0, ShiftLeft: 0, ArrowRight: 1, KeyD: 1, Slash: 1, KeyM: 1, ShiftRight: 1 };
window.addEventListener('keydown', function (e) {
  if (G.screen !== 'game') return;
  if (e.code === 'Escape' || e.code === 'KeyP') { togglePause(); return; }
  if (G.paused && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); setPause(false); return; } // 돌아와서 한 번에 이어 하기
  if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'Enter') { e.preventDefault(); if (G.S && !G.paused && !e.repeat) { if (G.S.ball.st === 'glide') PB.pick(G.S, G.S.lane); else PB.launch(G.S); } return; }
  if (e.code in KL) { e.preventDefault(); if (e.repeat) return; var s = KL[e.code]; keysDown[s]++; CORE.ac(); press(s, true); }
});
window.addEventListener('keyup', function (e) {
  if (e.code in KL) { var s = KL[e.code]; keysDown[s] = Math.max(0, keysDown[s] - 1); if (!sideHeld(s)) press(s, false); }
});
window.addEventListener('blur', function () { ptr = {}; keysDown = [0, 0]; if (G.S) { PB.setFlip(G.S, 0, false); PB.setFlip(G.S, 1, false); } if (G.screen === 'game' && G.S && !G.S.over && !AUTO) setPause(true); });
function setPause(on) { G.paused = on; $('#pauseBox').classList.toggle('on', on); if (on && G.S) { PB.setFlip(G.S, 0, false); PB.setFlip(G.S, 1, false); } }
function togglePause() { if (G.S && !G.S.over) setPause(!G.paused); }
$('#bPause').addEventListener('click', togglePause);
$('#pResume').addEventListener('click', function () { setPause(false); var Q = G.S && G.S.q; if (Q && !Q.done) { G.lastQ = null; renderQ(); } }); // 돌아오면 문제를 다시 읽어 줘요
$('#pQuit').addEventListener('click', leave);
function leave() { setPause(false); $('#result').classList.remove('on'); try { speechSynthesis.cancel(); } catch (e) {} G.S = null; renderRounds(); }
/* 태블릿 '뒤로': 판에서는 멈춤, 그 밖에는 한 단계 앞 화면 */
function goBack() {
  if (G.screen === 'game') { if (G.S && !G.S.over && !G.paused) setPause(true); else leave(); return true; }
  if (G.screen === 'rounds') { renderTitle(); return true; }
  return false;
}
$('#bSay').addEventListener('click', function () { var S = G.S; if (S && S.q) CORE.say(S.q.q.say, .8, true); });
$('#bNoSnd').addEventListener('click', function () { var S = G.S; if (!S) return; G.noSnd = true; PB.setNoSnd(S, true); G.lastQ = null; renderQ(); });

/* 첫 화면·판 고르기 단추 */
document.querySelectorAll('.gb[data-g]').forEach(function (b) { b.addEventListener('click', function () { SFX.click(); sel.g = +b.dataset.g; saveSel(); renderTitle(); }); });
$('#unitGrid').addEventListener('click', function (e) {
  var b = e.target.closest('.uc'); if (!b) return; SFX.click(); sel.u = +b.dataset.u; saveSel(); openUnit();
});
function openUnit() {
  try { window.CL && CL.open({ grade: sel.g, unit: sel.u, done: CORE.cleared(sel.g, sel.u), starSum: CORE.starSum(sel.g, sel.u), learned: CORE.mastCount(sel.g, sel.u), total: PB.total(sel.g, sel.u) }); } catch (e) {}
  renderRounds();
}
$('#rGrid').addEventListener('click', function (e) { var b = e.target.closest('.rc'); if (!b || b.disabled) return; SFX.click(); startRound(+b.dataset.r); });
$('#rBack').addEventListener('click', function () { SFX.click(); renderTitle(); });
$('#skinRow').addEventListener('click', function (e) { var b = e.target.closest('.sk'); if (!b || b.disabled) return; D.skin = b.dataset.s; CORE.save(); SFX.click(); renderSkins(); });
$('#bSound').addEventListener('click', function () { D.sound = !D.sound; G.noSnd = qs.has('nosound'); CORE.save(); renderTitle(); if (D.sound) SFX.click(); });

/* 시작 */
requestAnimationFrame(heroLoop);
requestAnimationFrame(frame);
var r0 = +qs.get('r');
if (AUTO || qs.get('u')) {
  sel.u = sel.u || 1; document.body.className = 'g' + sel.g;
  if (AUTO || r0) startRound(Math.max(0, Math.min(4, (r0 || 1) - 1))); else renderRounds();
} else renderTitle();
try { CL.mount($('#clHost')); CL.ready(function (i) { if (i.grade && !qs.get('g')) { sel.g = i.grade; saveSel(); if (G.screen === 'title') renderTitle(); } }); CL.back(goBack); } catch (e) {}
})();
