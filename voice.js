// Voz del coach (ElevenLabs): narraciones por técnica con tiempos de cada orden, y frases cortas para el juego.
let AC = null, META = null, CALL = null, CALLX = {}, cur = null;
const ALIAS = { sybreathsq: 'squat', sybreathpu: 'pushup' };
const BUF = {}, LOADING = {};
const KEYS = [['jab', 1], ['cross', 1], ['hook', 1], ['upper', 1], ['teep', 1], ['rkick', 2], ['lowkick', 2], ['knee', 1], ['elbow', 1], ['check', 1], ['frontkick', 2], ['sidekick', 2], ['squat', 1], ['pushup', 1], ['lunge', 1], ['plank', 1], ['burpee', 1], ['climber', 1], ['jumpsquat', 3], ['hinge', 1], ['highknees', 2], ['buttkicks', 1], ['p', 1], ['b', 1], ['o', 1], ['again', 2], ['n3', 1], ['n2', 1], ['n1', 1], ['fight', 2], ['combo', 1], ['end', 4]];

// iPhone: con el interruptor de silencio activado, el audio web se apaga. Pedimos sesión de reproducción
// (Safari 16.4+) y mantenemos un audio silencioso en marcha para que el sistema trate la voz como multimedia.
const SILENT = 'data:audio/wav;base64,UklGRmQGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YUAGAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';
let keep = null, useEl = false;
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export function unlock() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  if (!keep) { try { keep = new Audio(SILENT); keep.loop = true; keep.setAttribute('playsinline', ''); } catch (e) {} }
  if (keep && keep.paused) keep.play().catch(() => {});
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  if (AC && AC.state !== 'running') AC.resume().catch(() => {});
  return AC || { fake: 1 };
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { keep?.pause(); stop(); } });
// Plan B: si el motor de audio no arranca o no decodifica, la narración suena con un elemento <audio>.
const EL = {};
function elOf(id) { return EL[id] || (EL[id] = Object.assign(new Audio(`voice/${id}.mp3`), { preload: 'auto' })); }
export async function init() {
  if (META) return META;
  try { const r = await fetch('voice/voice.json'); META = r.ok ? await r.json() : {}; } catch (e) { META = {}; }
  const w = META.callouts?.words;
  if (w && w.length === 44) { let i = 0; CALL = {}; for (const [k, n] of KEYS) { CALL[k] = [w[i][1], w[i + n - 1][2]]; i += n; } }
  for (const [id, v] of Object.entries(META)) if (v && v.keys) for (const [k, r] of Object.entries(v.keys)) CALLX[k] = [id, r[0], r[1]];
  return META;
}
export const meta = id => META && META[id];
export function load(id) {
  if (BUF[id]) return Promise.resolve(BUF[id]);
  if (LOADING[id]) return LOADING[id];
  unlock(); if (useEl || !AC) { elOf(id); return Promise.resolve(null); }
  LOADING[id] = fetch(`voice/${id}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).then(ab => ab ? new Promise((res, rej) => AC.decodeAudioData(ab, res, rej)) : null)
    .then(b => { BUF[id] = b; return b; }).catch(() => { useEl = true; elOf(id); return null; }).finally(() => { delete LOADING[id]; });
  return LOADING[id];
}
export function now() { if (cur && cur.el) return cur.el.currentTime; return AC ? AC.currentTime : performance.now() / 1000; }
async function playEl(id) {
  const el = elOf(id); el.currentTime = 0;
  try { await el.play(); } catch (e) { return null; }
  cur = { el, t0: 0, dur: el.duration || 0, id }; el.onended = () => { if (cur && cur.el === el) cur = null; };
  return cur;
}
export async function play(id) {
  stop(); unlock();
  // en iPhone la narración larga va por <audio>: suena aunque el teléfono esté en silencio
  if (IOS || useEl || !AC) return playEl(id);
  const b = await load(id);
  if (!b || AC.state !== 'running') return playEl(id);
  const src = AC.createBufferSource(); src.buffer = b; src.connect(AC.destination); src.start();
  cur = { src, t0: AC.currentTime, dur: b.duration, id }; src.onended = () => { if (cur && cur.src === src) cur = null; };
  return cur;
}
export function stop() { try { cur?.src?.stop(); } catch (e) {} try { if (cur?.el) cur.el.pause(); } catch (e) {} cur = null; }
export const playing = () => cur;
export function loadCallouts() { const ids = ['callouts', ...new Set(Object.values(CALLX).map(x => x[0]))]; for (const id of ids) { load(id); if (IOS) CEL[id] || (CEL[id] = Object.assign(new Audio(`voice/${id}.mp3`), { preload: 'auto' })); } }
export function callout(key) {
  key = ALIAS[key] || key;
  let b = BUF.callouts, s, e;
  if (CALL && CALL[key]) [s, e] = CALL[key]; else if (CALLX[key]) { b = BUF[CALLX[key][0]]; [, s, e] = CALLX[key]; } else return false;
  if (!b || !AC || AC.state !== 'running') return calloutEl(key, s, e);
  try { const src = AC.createBufferSource(); src.buffer = b; const g = AC.createGain(); g.gain.value = 1.1; src.connect(g).connect(AC.destination); src.start(0, Math.max(0, s - 0.04), e - s + 0.14); } catch (e) { return false; }
  return true;
}

// Plan B de las frases cortas: un <audio> por archivo de frases, saltando al tramo de cada palabra.
const CEL = {};
function calloutEl(key, s, e) {
  const id = CALL && CALL[key] ? 'callouts' : CALLX[key] && CALLX[key][0]; if (!id) return false;
  const el = CEL[id] || (CEL[id] = Object.assign(new Audio(`voice/${id}.mp3`), { preload: 'auto' }));
  try { el.currentTime = Math.max(0, s - 0.04); el.play().catch(() => {}); clearTimeout(el._t); el._t = setTimeout(() => el.pause(), (e - s + 0.14) * 1000); } catch (err) { return false; }
  return true;
}
