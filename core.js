/* 핀볼 퀴즈 — 저장·효과음·읽어 주기 */
(function () {
'use strict';
var KEY = 'word-pinball';
var qs = new URLSearchParams(location.search);
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
var D = load();
D.prog = D.prog || {}; D.mast = D.mast || {}; D.sel = D.sel || {}; D.fails = D.fails || {};
if (D.sound == null) D.sound = true;
function save() { if (qs.has('auto')) return; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} }
function uk(g, u) { return 'g' + g + 'u' + u; }
function stars(g, u) { var p = D.prog[uk(g, u)]; return p ? p.slice() : [0, 0, 0, 0, 0]; }
function setStars(g, u, ri, n) { var k = uk(g, u), p = D.prog[k] || [0, 0, 0, 0, 0]; var nw = n > p[ri]; p[ri] = Math.max(p[ri], n); D.prog[k] = p; save(); return nw; }
function starSum(g, u) { return stars(g, u).reduce(function (a, b) { return a + b; }, 0); }
function cleared(g, u) { return stars(g, u).filter(function (x) { return x > 0; }).length; }
function gradeStars(g) { var t = 0; for (var u = 1; u <= 12; u++) t += starSum(g, u); return t; }
function medal(g, u) { var c = cleared(g, u), s = starSum(g, u); if (c < 5) return 0; return s >= 15 ? 3 : s >= 11 ? 2 : 1; }
function mastSet(g, u) { var k = uk(g, u); return D.mast[k] || (D.mast[k] = {}); }
function mastCount(g, u) { return Object.keys(D.mast[uk(g, u)] || {}).length; }
function addMast(g, u, keys) { var m = mastSet(g, u), n = 0; keys.forEach(function (k) { if (!m[k]) { m[k] = 1; n++; } }); save(); return n; }

/* 공 꾸미기: 학년별 모은 별로 열려요 */
var SKINS = [
  { id: 'steel', name: '은빛 공', need: 0 },
  { id: 'fire', name: '불꽃 공', need: 6 },
  { id: 'melon', name: '수박 공', need: 14 },
  { id: 'star', name: '별빛 공', need: 24 },
  { id: 'planet', name: '고리 행성', need: 36 },
  { id: 'gold', name: '황금 공', need: 50 }
];

/* ---- 효과음 (Web Audio) ---- */
var AC = null, master = null, MUTE = qs.has('mute');
function ac() {
  if (MUTE) return null;
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .5; master.connect(AC.destination); } catch (e) { AC = null; } }
  if (AC && AC.state === 'suspended') AC.resume();
  return AC;
}
function tone(f, d, type, vol, f2, delay) {
  if (!D.sound) return; var a = ac(); if (!a) return;
  var t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || .3, t + .01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + d + .05);
}
function noise(d, vol, hp) {
  if (!D.sound) return; var a = ac(); if (!a) return;
  var n = Math.floor(a.sampleRate * d), buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
  for (var i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
  var s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp || 800;
  s.buffer = buf; g.gain.value = vol || .2; s.connect(f); f.connect(g); g.connect(master); s.start();
}
var SFX = {
  bump: function (k) { tone(440 + (k || 0) * 45, .12, 'square', .16, 880 + (k || 0) * 60); },
  sling: function () { tone(300, .08, 'triangle', .2, 600); },
  flip: function () { noise(.05, .18, 1800); tone(120, .05, 'square', .08); },
  wall: function () { noise(.04, .08, 600); },
  launch: function () { tone(160, .35, 'sawtooth', .12, 900); noise(.2, .1, 1200); },
  right: function (c) { var b = 523 * Math.pow(1.0595, Math.min(10, c || 0)); tone(b, .12, 'triangle', .28); tone(b * 1.26, .12, 'triangle', .28, 0, .09); tone(b * 1.5, .22, 'triangle', .3, 0, .18); },
  wrong: function () { tone(220, .25, 'sawtooth', .16, 110); },
  timeout: function () { tone(330, .3, 'triangle', .18, 160); },
  drain: function () { tone(500, .6, 'sawtooth', .16, 60); },
  save: function () { tone(660, .1, 'square', .15); tone(990, .2, 'square', .15, 0, .1); },
  extra: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, .14, 'square', .16, 0, i * .09); }); },
  q: function () { tone(880, .07, 'sine', .2); tone(1320, .1, 'sine', .2, 0, .07); },
  win: function () { [523, 659, 784, 659, 784, 1047].forEach(function (f, i) { tone(f, .18, 'triangle', .26, 0, i * .12); }); },
  lose: function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, .25, 'triangle', .2, 0, i * .16); }); },
  boss: function () { tone(90, .35, 'sawtooth', .22, 50); noise(.3, .15, 300); },
  click: function () { tone(700, .05, 'sine', .15); },
  glide: function () { tone(300, .4, 'sine', .14, 700); },
  steer: function (l) { tone(600 + (l || 0) * 120, .06, 'square', .12); }
};

/* ---- 영어 읽어 주기 (speechSynthesis, en-US) ---- */
var voice = null, voicesOk = false, spoke = 0;
function pickVoice() {
  try { var vs = speechSynthesis.getVoices() || []; var en = vs.filter(function (v) { return /^en[-_]US/i.test(v.lang); }); if (!en.length) en = vs.filter(function (v) { return /^en/i.test(v.lang); }); voice = en[0] || null; voicesOk = !!voice; } catch (e) { voicesOk = false; }
}
if (window.speechSynthesis) { pickVoice(); try { speechSynthesis.onvoiceschanged = pickVoice; } catch (e) {} }
/* ask: 학생이 소리 단추를 누른 때. 소리를 껐으면 저절로 읽지 않아요 */
function say(text, rate, ask) {
  if (!text || MUTE || qs.has('nosound') || !window.speechSynthesis || (!D.sound && !ask)) return false;
  try {
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; if (voice) u.voice = voice; u.rate = rate || .85;
    u.onstart = function () { spoke = Date.now(); };
    speechSynthesis.speak(u); return true;
  } catch (e) { return false; }
}
function canSpeak() { return D.sound && !MUTE && !qs.has('nosound') && !!window.speechSynthesis; } // 목소리가 늦게 오면 3초 확인으로 글자로 바꿔요

window.CORE = { D: D, save: save, qs: qs, stars: stars, setStars: setStars, starSum: starSum, cleared: cleared, gradeStars: gradeStars, medal: medal,
  mastCount: mastCount, addMast: addMast, SKINS: SKINS, SFX: SFX, say: say, canSpeak: canSpeak, ac: ac, lastSpoke: function () { return spoke; } };
})();
