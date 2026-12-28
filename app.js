import { MOVES, M, DISC, SESSIONS, COMBOS } from './moves.js';
import './moves2.js';
import { sceneBack, SCENE, LOGO } from './scenes.js';
import { prep, poseAt, joints, figure, svgOf, stageBack, picto, portrait, phaseAt, CHARS, VIEW } from './coach.js';
import * as TR from './track.js';
import { renderCoach, guideFrames } from './fx.js';
import { HOJA, foto, cuadro, pasos } from './fotos.js';
import * as VO from './voice.js';
import * as FX from './sfx.js';
import * as S3 from './stage3d.js';
import { openStudio, fmtPace } from './studio.js';
import { openRun, showRun, routeSVG } from './run.js';
import { SB } from './config.js';
import * as INST from './instalar.js';
import { mantener, estado, instalada } from './pantalla.js';
import { clase, stopClase, CLASES, TUTV, tutVideos, tutOfDay, tutTechs, claseFor } from './clase.js';
import * as CINT from './cinturon.js';

const $ = s => document.querySelector(s);
const view = $('#view');
const DEF = { ch: 'kai', stance: 'o', facing: 'user', speed: 1, snd: true, voz: true, c3d: true, gallo: false };
let DB; try { DB = JSON.parse(localStorage.getItem('rdp') || '{}'); } catch (e) { DB = {}; }
DB.set = { ...DEF, ...(DB.set || {}) }; if (!DB.v3) { DB.v3 = 1; DB.set.ch = 'kai'; }   // con la llegada del coach 3D todos arrancan con él
DB.runs = DB.runs || []; DB.hist = DB.hist || []; DB.best = DB.best || {}; DB.mast = DB.mast || {};
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return '1'; } }, lsSet = k => { try { localStorage.setItem(k, '1'); } catch (e) {} };
const save = () => { try { localStorage.setItem('rdp', JSON.stringify(DB)); } catch (e) {} };
const night = () => matchMedia('(prefers-color-scheme: dark)').matches;
const lvDots = n => `<span class="lv" aria-label="Nivel ${n} de 3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
const starStr = n => '★'.repeat(n) + `<i>${'★'.repeat(5 - n)}</i>`;
const PC = {}; const pic = id => { if (DB.set.ch === 'kai' && HOJA[id]) return foto(id); const k = id + DB.set.ch + VIEW.yaw; return PC[k] || (PC[k] = picto(M[id], DB.set.ch)); };
const OUTFIT = { wr: { singlet: '#c8211b', shoeCol: '#1d1b20' }, gr: { singlet: '#1f4fbf', shoeCol: '#1d1b20' }, sb: { giTop: true, giCol: '#c8211b', bot: '#c8211b', shoeCol: '#c8211b' }, kf: { gi: true, giCol: '#1f1c24', shoeCol: '#1f1c24' }, yo: { singlet: '#2a9d8f' } };
const coachOpts = (m, disc) => { const d = disc || (m ? m.d[0] : ''); return { gloves: d === 'mt' || d === 'kb' || d === 'mm' || d === 'bx', mongkol: d === 'mt' && DB.set.ch === 'kai', shoes: d === 'ru', gi: d === 'ka' || d === 'ju' || d === 'bj', tac: d === 'km' || d === 'sy', ...(OUTFIT[d] || {}) }; };

// ---------- audio y voz ----------
let AC = null;
function ensureAudio() { VO.unlock(); if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume().catch(() => {}); if (AC && DB.set.snd) FX.carga(AC, UISFX); }
// Sonidos del juego generados con ElevenLabs (sfx/ui). fx() devuelve false si ese sonido todavía no cargó y entonces suena el tono sintetizado de siempre
const UISFX = ['ritmo', 'perfecto', 'bien', 'ok', 'fallo', 'cuenta', 'tic'].map(n => 'ui/' + n);
const fx = (n, v = 1, vel = 1) => !!(AC && DB.set.snd && FX.toca(AC, 'ui/' + n, v, vel));
function tone(f, d, type = 'sine', v = 0.25, t0 = 0, f2) {
  if (!AC || !DB.set.snd) return;
  try { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + t0; o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.05); } catch (e) {}
}
const kick = () => fx('ritmo', 0.9) || tone(150, 0.18, 'sine', 0.55, 0, 45);
const SFX = { p: () => { if (!fx('perfecto', 0.8)) { tone(880, 0.12, 'triangle', 0.2); tone(1320, 0.2, 'triangle', 0.18, 0.08); } }, b: () => fx('bien', 0.7) || tone(988, 0.15, 'triangle', 0.18), o: () => fx('ok', 0.6) || tone(660, 0.12, 'triangle', 0.15), f: () => fx('fallo', 0.7) || tone(160, 0.2, 'sawtooth', 0.1) };
function say(t) { if (!DB.set.voz) return; try { const u = new SpeechSynthesisUtterance(t); u.lang = 'es-AR'; u.rate = 1.1; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }

// ---------- escenario ----------
function initStage(el, disc = 'mt') {
  const one = svg => { svg.innerHTML = `<g>${sceneBack(night() ? 'night' : 'day', SCENE[disc] || 'ring')}</g><g class="fig" data-disc="${disc}"></g>`; return svg.querySelector('.fig'); };
  if (!el.classList.contains('split')) return one(el);
  // pantalla dividida: la misma técnica en diagonal y de frente, sincronizadas
  const [a, b] = el.querySelectorAll('svg'), g = one(a), g2 = one(b); g.dataset.yaw = SPLIT[0]; g2.dataset.yaw = SPLIT[1]; g._twin = g2; return g;
}
const SPLIT = [32, 74];
const splitHTML = id => `<div class="split"${id ? ` id="${id}"` : ''}><div class="pane"><svg viewBox="-105 -40 210 250" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg><span class="vlab">Diagonal</span></div><div class="pane"><svg viewBox="-105 -40 210 250" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg><span class="vlab">De frente</span></div></div>`;
// El coach 3D se mueve en vivo en el tutorial y en el juego; si el teléfono no puede, o mientras carga, se ven sus fotos
const want3d = (m, d) => (S3.setMask(DB.set.gallo), DB.set.c3d && DB.set.ch === 'kai' && S3.supports(m, d) && S3.status() !== 'no');
function drawCoach(g, m, t, extra) {
  if (g._twin) { const el = g.closest('.split'), d = g.dataset.disc;
    if (el && want3d(m, d)) { if (S3.status() === 'espera') S3.load(); if (S3.draw(el, m, t, d, { yaws: SPLIT, south: DB.set.stance === 's', bag: !!el.closest('#ts') })) return; } else if (el && el.classList.contains('is3d')) S3.unmount(); }
  for (const x of g._twin ? [g, g._twin] : [g]) {
    if (DB.set.ch === 'kai' && cuadro(x, m.id, t, +(x.dataset.yaw || 32), DB.set.stance === 's')) continue; x._fk = '';
    const s = renderCoach(x, m, t, DB.set.ch, coachOpts(m, g.dataset.disc), x.dataset.yaw ? { ...(extra || {}), yaw: +x.dataset.yaw } : extra);
    x.innerHTML = DB.set.stance === 's' ? `<g transform="scale(-1 1)">${s}</g>` : s;
  }
}
// ---------- compartir: estudio de video y corridas ----------
const runData = r => ({ kind: 'corrida', km: r.km, sec: r.sec, route: r.route, color: '#16a34a', time: fmtClock(r.sec), pace: fmtPace(r.sec, r.km) });
const fmtClock = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const kmTxt = km => km.toFixed(2).replace('.', ',') + ' km';
function studio(src = {}) {
  openStudio(src, SB && SB.url ? { publish: (file, meta) => import('./social.js').then(s => s.publishFile(file, meta)) } : {});
}
const runHooks = { save: r => { DB.runs.unshift(r); DB.runs = DB.runs.slice(0, 50); save(); }, studio: r => studio({ data: runData(r) }), done: () => route() };
function lastActivity() {
  const h = DB.hist[DB.hist.length - 1], r = DB.runs[0];
  if (r && (!h || r.ts > h.ts)) return { data: runData(r) };
  if (h) return { data: { kind: 'entreno', disc: h.d, discName: DISC[h.d]?.n, color: DISC[h.d]?.c, score: h.cam ? h.score : 0, reps: h.reps, stars: h.cam ? h.stars : 0 }, title: h.n };
  return {};
}
const runsHTML = () => DB.runs.length ? `<h2 style="margin-top:22px">Tus corridas</h2><div class="runlist">${DB.runs.slice(0, 4).map((r, i) => `<button class="runcard" data-run="${i}">${routeSVG(r.route) || '<span class="route"></span>'}<span><b>${kmTxt(r.km)}</b><small>${new Date(r.ts).toLocaleDateString('es', { day: 'numeric', month: 'short' })} · ${fmtClock(r.sec)} · ${fmtPace(r.sec, r.km)}</small></span></button>`).join('')}</div>` : '';
const wireRuns = el => el.querySelectorAll('[data-run]').forEach(b => b.onclick = () => showRun(DB.runs[+b.dataset.run], runHooks));
let anim = null;
function animate(fn) { stopAnim(); let last = performance.now(); const loop = now => { const dt = Math.min(0.1, (now - last) / 1000); last = now; fn(dt, now); anim = requestAnimationFrame(loop); }; anim = requestAnimationFrame(loop); }
function stopAnim() { if (anim) cancelAnimationFrame(anim); anim = null; }

// ---------- cabecera ----------
const avatar = ch => ch === 'kai' ? '<img src="icons/kai.jpg" alt="" width="40" height="40">' : portrait(ch);
function paintCoachBtn() { $('#coachAv').innerHTML = avatar(DB.set.ch); $('#coachName').textContent = CHARS[DB.set.ch].n; }
$('#coachBtn').onclick = () => { location.hash = '#progreso'; };   // el coach se elige en los ajustes: un toque sin querer ya no lo cambia
const hayProgreso = () => DB.hist.length > 0 || DB.runs.length > 0 || (DB.plans || []).length > 0 || Object.keys(DB.vistos || {}).length > 0;
const instalar = () => INST.instalar({ tieneProgreso: hayProgreso() }), traer = () => INST.traer({ tieneProgreso: hayProgreso() });
INST.alCambiar(() => { $('#install').hidden = !INST.ofrece(); });
$('#install').onclick = instalar;
// entrenando la pantalla no se apaga nunca; mirando una técnica o una clase, media hora sin tocarla; en el resto, cinco minutos
mantener(() => {
  if (!$('#play').hidden || document.querySelector('.pl, #runv')) return Infinity;
  return (/^#(t|clase)\//.test(location.hash) ? 30 : 5) * 60e3;
});
// lo de instalar en Ajustes y en Inicio
function filasApp() {
  const lista = instalada(), nota = t => `<span class="nota">${t}</span>`;
  let app = nota('Para instalarla, abrí esta página en tu teléfono.');
  if (lista) app = nota('Instalada en este teléfono'); else if (INST.ofrece()) app = '<button id="sInst">Instalar en este teléfono</button>';
  const pase = lista ? '<button id="sTraer">Traer mi progreso</button>' : '<button id="sCopia">Copiar mi progreso</button>';
  return `<div class="row"><span>App</span>${app}</div><div class="row"><span>Pantalla</span>${nota(estado())}</div>${INST.esIOS ? `<div class="row"><span>Pasar progreso</span>${pase}</div>` : ''}`;
}
function traerHTML() {
  if (!INST.esIOS || !instalada() || hayProgreso()) return '';
  return '<section class="sec"><h2>¿Ya entrenabas en Safari?</h2><p class="lead2">Tu progreso quedó ahí. Traelo a la app en un minuto.</p><button class="btn alt" id="hTraer" style="margin-top:14px">Traer mi progreso</button></section>';
}
function botonesApp() {
  [['#sInst', instalar], ['#sTraer', traer], ['#hTraer', traer], ['#sCopia', e => INST.copiarProgreso(e.currentTarget)]].forEach(([q, f]) => { const b = $(q); if (b) b.onclick = f; });
}

// ---------- rutas ----------
function route() {
  S3.unmount(); stopAnim(); stopMetro(); VO.stop(); stopClase();
  const h = decodeURIComponent(location.hash.slice(1)) || 'inicio'; const [a, b] = h.split('/');
  if (tileIO) { tileIO.disconnect(); tileIO = null; }
  document.querySelectorAll('.tabbar a').forEach(x => x.setAttribute('aria-current', (x.dataset.tab === a || (a === 'd' && x.dataset.tab === 'inicio') || (a === 't' && x.dataset.tab === 'tecnicas')) ? 'page' : 'false'));
  document.body.classList.toggle('has-planbar', a === 'armar');
  // punto rojo de novedad en Técnicas y Comunidad hasta que se visitan
  [['tecnicas', 'mt-new-tec2'], ['comunidad', 'mt-new-com2']].forEach(([t, k]) => { if (a === t) lsSet(k); const el = document.querySelector(`.tabbar a[data-tab="${t}"]`); if (el) el.classList.toggle('hasnew', !lsGet(k)); });
  // el certificado de un cinturón tiene su propia página (cinturon.js)
  if (a === 'certificado') {
    void CINT.pagina(view, b);
    window.scrollTo(0, 0);
    return;
  }
  if (a === 'tecnicas') techs(b); else if (a === 'd' && DISC[b]) disc(b); else if (a === 't' && M[b]) tut(b); else if (a === 'clase' && CLASES[b]) clase(view, b, { ch: DB.set.ch, opts: coachOpts(M[CLASES[b].tech], CLASES[b].disc), publish: SB && SB.url ? (file, meta) => import('./social.js').then(s => s.publishFile(file, meta)) : null }); else if (a === 'pelea') { view.innerHTML = ''; import('./pelea.js').then(m => { if (location.hash === '#pelea') m.pelea(view); }).catch(() => { view.innerHTML = '<section class="sec" style="margin-top:20px"><h1>Pelea</h1><p class="lead">No se pudo cargar. Revisá tu conexión.</p></section>'; }); } else if (a === 'progreso') prog(); else if (a === 'armar') builder(b); else if (a === 'comunidad') import('./social.js').then(s => s.social(view, { DISC, toast, studio: () => studio(lastActivity()), run: () => openRun(runHooks), runsHTML: runsHTML(), wireRuns }, b)).catch(() => { view.innerHTML = '<section class="sec" style="margin-top:20px"><h1>Comunidad</h1><p class="lead">No se pudo cargar. Revisá tu conexión.</p></section>'; }); else home();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

function weekStats() {
  const now = new Date(), day = 864e5, wk = DB.hist.filter(x => now - x.ts < 7 * day);
  const days = new Set(DB.hist.map(x => new Date(x.ts).toDateString())); let st = 0, c = new Date(); if (!days.has(c.toDateString())) c = new Date(c - day);
  while (days.has(c.toDateString())) { st++; c = new Date(c - day); }
  return { wk: wk.length, reps: wk.reduce((a, x) => a + (x.reps || 0), 0), streak: st, stars: DB.hist.reduce((a, x) => a + (x.stars || 0), 0) };
}

// ---------- módulos y entrenamientos combinados ----------
const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmtDur = s => s < 90 ? Math.round(s) + '\u00a0s' : Math.round(s / 60) + '\u00a0min';
const PRESETS = [
  { id: 'peleador', n: 'Peleador completo', sub: 'Muay Thai, funcional y carrera', rest: 20, mods: [{ k: 's', id: 'mt-1' }, { k: 's', id: 'fu-1' }, { k: 'c', id: 'run', min: 2 }] },
  { id: 'defensa', n: 'Defensa personal', sub: 'Krav Maga y Systema', rest: 20, mods: [{ k: 's', id: 'km-1' }, { k: 'sh', d: 'km', min: 1 }, { k: 's', id: 'sy-1' }] },
  { id: 'dojo', n: 'Día de dojo', sub: 'Karate y judo', rest: 20, mods: [{ k: 's', id: 'ka-1' }, { k: 's', id: 'ju-1' }, { k: 'sh', d: 'ka', min: 1 }] },
  { id: 'patadas', n: 'Patadas y fuerza', sub: 'Kickboxing, calistenia y cardio', rest: 20, mods: [{ k: 's', id: 'kb-2' }, { k: 's', id: 'ca-1' }, { k: 's', id: 'ru-1' }] }
];
const SAMPLER = { n: 'Prueba rápida', rest: 0, mods: [{ k: 't', id: 'jab', n: 6, d: 'kb' }, { k: 't', id: 'rkick', n: 4, d: 'mt' }, { k: 't', id: 'gyaku', n: 4 }, { k: 't', id: 'squat', n: 5 }, { k: 't', id: 'osoto', n: 3 }, { k: 't', id: 'kmpalm', n: 4 }, { k: 't', id: 'highknees', n: 10 }] };
DB.draft = DB.draft && Array.isArray(DB.draft.mods) ? DB.draft : { n: '', rest: 20, mods: [] }; DB.plans = DB.plans || [];
const clone = o => JSON.parse(JSON.stringify(o));
function modMeta(md) {
  if (md.k === 's') { const s = SESSIONS.find(x => x.id === md.id); return { d: s.d, name: s.n, type: 'Rutina', ids: sesInfo(s).ids }; }
  if (md.k === 'sh') return { d: md.d, name: 'Sombra libre', type: 'Sombra', ids: [...new Set(COMBOS[md.d].flat())] };
  if (md.k === 'c') return { d: 'ru', name: md.id === 'run' ? 'Trote en el sitio' : 'Caminata rápida', type: 'Cardio', ids: [md.id] };
  const m = M[md.id]; return { d: md.d || m.d[0], name: m.n, type: 'Técnica', ids: [md.id] };
}
function shadowItems(d, min, all) {
  const pool = COMBOS[d].filter(c => c.length <= (all ? 9 : 2)), items = []; let t = 0;
  while (t < min * 60) { const c = pool[Math.floor(Math.random() * pool.length)]; items.push({ c, n: 1, sh: 1, d }); t += c.reduce((a, id) => a + prep(M[id]).T * DB.set.speed, 0) + 0.3 * DB.set.speed; }
  return items;
}
function modItems(md) {
  const me = modMeta(md);
  if (md.k === 's') return SESSIONS.find(x => x.id === md.id).items.map(it => ({ ...it, d: me.d }));
  if (md.k === 'sh') return shadowItems(md.d, md.min, 1);
  if (md.k === 'c') return [{ m: md.id, n: Math.max(1, Math.ceil(md.min * 60 / (prep(M[md.id]).T * DB.set.speed))), d: 'ru' }];
  return [{ m: md.id, n: md.n, d: me.d }];
}
const modSecs = md => md.k === 'sh' || md.k === 'c' ? md.min * 60 : timeline(modItems(md), DB.set.speed).T;
const planSecs = p => p.mods.reduce((a, md) => a + modSecs(md), 0) + (p.rest || 0) * Math.max(0, p.mods.length - 1);
const planDiscs = p => [...new Set(p.mods.map(md => modMeta(md).d))];
function planItems(p) {
  const out = [];
  p.mods.forEach((md, i) => { const me = modMeta(md), mod = { i, n: p.mods.length, name: me.name, d: me.d }; if (i && p.rest) out.push({ rest: p.rest }); modItems(md).forEach(it => out.push({ ...it, mod })); });
  return out;
}
function playPlan(p) {
  if (!p.mods.length) return;
  play({ id: 'plan-' + (p.id || p.pid || 'draft'), title: p.n || 'Mi entrenamiento', sub: planDiscs(p).map(d => DISC[d].n).join(' + '), disc: modMeta(p.mods[0]).d, items: planItems(p), plan: 1 });
}
const segs = p => `<div class="segs" aria-hidden="true">${p.mods.map(md => `<i style="background:${DISC[modMeta(md).d].c};flex:${Math.max(1, Math.round(modSecs(md)))}"></i>`).join('')}</div>`;
function presetCard(p) {
  return `<div class="pcard">${segs(p)}<b>${p.n}</b><span class="sub">${p.sub}</span><ol>${p.mods.map(md => { const me = modMeta(md); return `<li><i style="background:${DISC[me.d].c}"></i><span>${me.name}</span><em>${DISC[me.d].n}</em></li>`; }).join('')}</ol><div class="pf"><span class="num">unos ${fmtDur(planSecs(p))}</span><button class="chip" data-preset="${p.id}">Usar esta idea</button></div></div>`;
}
function addMod(md) {
  DB.draft.mods.push(md); save(); paintBadge();
  const n = DB.draft.mods.length;
  toast(`Añadido: <b>${esc(modMeta(md).name)}</b>`, location.hash.startsWith('#armar') ? '' : `<a href="#armar">Ver mi entrenamiento (${n})</a>`);
}
function bindAdds(root) {
  root.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
    const [k, a, n] = b.dataset.add.split('|'), md = k === 's' ? { k, id: a } : k === 'sh' ? { k, d: a, min: 2 } : k === 'c' ? { k, id: a, min: 2 } : { k, id: a, n: +n || 8, d: b.dataset.d || undefined };
    const top = b.getBoundingClientRect().top; addMod(md);
    if (location.hash.startsWith('#armar')) { paintPlan(); window.scrollBy(0, b.getBoundingClientRect().top - top); }
    b.classList.add('done'); b.textContent = '✓ Añadido'; setTimeout(() => { b.classList.remove('done'); b.textContent = '+ Añadir'; }, 1400);
  });
}
function paintBadge() { const e = $('#tbBadge'); if (!e) return; const n = DB.draft.mods.length; e.textContent = n; e.hidden = !n; }
let toastT = null;
function toast(html, action = '') {
  const e = $('#toast'); e.innerHTML = `<span>${html}</span>${action}`; e.hidden = false; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 3400); return e;
}
let tileIO = null;

// novedad: la primera vez, un cartel con un tutorial en video y un botón para verlos
async function news() {
  if (lsGet('mt-news-tut2') || location.hash.replace('#', '') !== 'inicio' && location.hash !== '' || !$('#play').hidden || !$('#res').hidden || document.getElementById('news')) return;
  const ok = await tutVideos(), id = tutOfDay(ok); if (!id) return;
  lsSet('mt-news-tut2');
  const el = document.createElement('div'); el.id = 'news'; el.className = 'news'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'newsT');
  el.innerHTML = `<div class="newsIn"><span class="kick">Nuevo</span><h2 id="newsT">Clases con Kai</h2><p>Te explica cada técnica con su voz, paso a paso. Miralas y después practicá.</p><video src="videos/${id}.mp4" poster="videos/${id}.jpg" muted autoplay loop playsinline></video><div class="row"><button class="btn" id="newsGo">Ver las clases</button><button id="newsNo">Ahora no</button></div></div>`;
  document.body.appendChild(el); document.body.style.overflow = 'hidden';
  const close = () => { el.remove(); document.body.style.overflow = ''; };
  el.querySelector('#newsNo').onclick = close; el.onclick = e => { if (e.target === el) close(); };
  el.querySelector('#newsGo').onclick = () => { close(); const b = document.getElementById('tutBox'); if (b && !b.hidden) b.scrollIntoView({ behavior: 'smooth', block: 'center' }); else location.hash = '#clase/' + id; };
  el.querySelector('#newsGo').focus();
}
function home() {
  const s = weekStats(), ks = Object.keys(DISC), TD = new Set([...tutTechs()].flatMap(id => M[id]?.d || [])), vuelve = DB.hist.length > 0 || caminoIds().some(i => (DB.vistos || {})[i]);
  const cls = TUTV.map(id => CLASES[id]);
  view.innerHTML = `<section class="land ini"><div class="land-in">
    <img class="iniC" src="${DB.set.ch === 'kai' ? 'fotos/inicio.webp' : ''}" alt="" width="237" height="512"${DB.set.ch === 'kai' ? '' : ' hidden'}>
    <div class="iniT"><h1>${vuelve ? '¿Seguimos <em>entrenando?</em>' : 'Aprendé a pelear <em>desde cero</em>'}</h1>
    <p>${vuelve ? (s.streak > 1 ? `Llevás ${s.streak} días seguidos.` : s.wk ? `Esta semana entrenaste ${s.wk} ${s.wk === 1 ? 'vez' : 'veces'}.` : 'Retomá con la clase de hoy, son 5 minutos.') : 'Kai te muestra cada golpe, vos lo copiás. En tu casa y a tu ritmo.'}</p>
    <div class="ctas"><button class="btn big" id="goClase"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>Empezar</button><a class="btn ghost" href="#tecnicas">Ver los golpes</a><a class="btn pelea" href="#pelea"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h8a4 4 0 0 1 4 4v5a5 5 0 0 1-5 5H9a4 4 0 0 1-4-4V9h3V5a2 2 0 0 0-1-2zm2 15h6v3H9z" fill="currentColor"/></svg>Pelea<small>contra un rival con barra de vida</small></a></div></div>
    <div id="hoy">${claseHTML()}</div>
  </div></section>
  ${traerHTML()}
  <section class="sec"><h2>¿Qué querés entrenar?</h2>
  <div class="dtiles pocas">${ks.map(k => { const n = MOVES.filter(m => m.d.includes(k)).length; return `<a class="dt" data-k="${k}" href="#d/${k}" style="--c:${DISC[k].c}"><div class="stage"><svg viewBox="-160 -40 320 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg><span class="mv" data-mv></span>${TD.has(k) ? '<span class="dnew">Con clase</span>' : ''}</div><div class="ft"><b>${DISC[k].n}</b><span>${n} técnicas</span></div></a>`; }).join('')}</div>
  <button class="btn alt masD" id="masD">Ver las ${ks.length} disciplinas</button></section>
  <section class="sec" id="tutBox"><h2>Clases con Kai</h2><p class="lead2">Te explica cada técnica paso a paso, en menos de un minuto.</p>
    <div class="clT">${cls.map(c => `<a href="#clase/${c.id}"><img src="videos/${c.id}.jpg" alt="" loading="lazy" width="150" height="267"><b>${c.title}</b></a>`).join('')}</div></section>
  <section class="land senda"><div class="land-in">${caminoHTML()}</div></section>
  ${DB.plans.length ? `<section class="sec"><h2>Tus entrenamientos</h2><div class="saved">${DB.plans.slice(-3).reverse().map(savedCard).join('')}</div></section>` : ''}
  <section class="sec combo"><h2>Entrenamientos listos</h2><p class="lead2">Elegí uno y empezá, o armá el tuyo.</p>
    <div class="presets">${PRESETS.map(presetCard).join('')}</div>
    <a class="btn alt" href="#armar" style="margin-top:14px">Armar el mío</a></section>
  <section class="sec camOn"><div><h2>Que Kai te corrija</h2><p>Apoyá el teléfono a dos o tres metros y entrená frente a la cámara: te dice qué ajustar en cada golpe. El video no sale de tu teléfono.</p><button class="btn" id="goNow">Probar con la cámara</button></div></section>`;
  setTimeout(news, 1200);
  $('#goNow').onclick = () => playPlan(SAMPLER); botonesApp();
  $('#goClase').onclick = () => { const c = $('#hoy .clase'); c.classList.add('on'); c.querySelector('[data-clase-ir]').click(); c.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  $('#masD').onclick = e => { view.querySelector('.dtiles').classList.remove('pocas'); e.target.hidden = true; };
  view.querySelectorAll('.clase').forEach(claseBoton);
  view.querySelectorAll('[data-preset]').forEach(b => b.onclick = () => { location.hash = '#armar/' + b.dataset.preset; });
  bindSaved(view);
  const tiles = [...view.querySelectorAll('.dt[data-k]')].map((el, j) => {
    const k = el.dataset.k, mv = MOVES.filter(m => m.d.includes(k) && !m.nocam), st0 = { mt: 'rkick', kb: 'sidekick', ca: 'pushup', fu: 'burpee', ru: 'highknees', ka: 'maegeri', ju: 'osoto', km: 'kmgroin', sy: 'syrelax', bj: 'shrimp', mm: 'doubleleg', bx: 'roll', kf: 'gongbu', yo: 'perro', wr: 'singleleg', gr: 'bodylock', sb: 'podsechka' }[k], o = { el, k, mv, i: Math.max(0, mv.findIndex(m => m.id === st0)), t: -j * 0.22, vis: true, g: initStage(el.querySelector('svg'), k), lab: el.querySelector('[data-mv]') };
    o.lab.textContent = mv[o.i].n; return o;
  });
  if ('IntersectionObserver' in window) { tileIO = new IntersectionObserver(es => es.forEach(e => { const o = tiles.find(x => x.el === e.target); if (o) o.vis = e.isIntersecting; })); tiles.forEach(o => tileIO.observe(o.el)); }
  let fr = 0;
  animate(dt => {
    fr++;
    tiles.forEach((o, j) => {
      o.t += dt * 0.8; let m = o.mv[o.i], T = prep(m).T;
      if (o.t > T + 0.7) { o.t = 0; o.i = (o.i + 1) % o.mv.length; m = o.mv[o.i]; T = prep(m).T; o.lab.textContent = m.n; }
      if (o.vis && (fr < 3 || (fr + j) % 2 === 0)) drawCoach(o.g, m, Math.max(0, Math.min(o.t, T)));
    });
  });
}
function savedCard(p) {
  return `<div class="scard">${segs(p)}<b>${esc(p.n || 'Mi entrenamiento')}</b><span class="sub">${p.mods.length} ${p.mods.length === 1 ? 'módulo' : 'módulos'} · unos ${fmtDur(planSecs(p))} · ${planDiscs(p).map(d => DISC[d].n).join(', ')}</span><div class="row"><button class="btn" data-play="${p.id}">Jugar</button><button data-edit="${p.id}">Editar</button><button data-del="${p.id}" aria-label="Borrar ${esc(p.n || 'entrenamiento')}">Borrar</button></div></div>`;
}
function bindSaved(root) {
  root.querySelectorAll('[data-play]').forEach(b => b.onclick = () => { const p = DB.plans.find(x => x.id === b.dataset.play); if (p) playPlan(p); });
  root.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { const p = DB.plans.find(x => x.id === b.dataset.edit); if (!p) return; DB.draft = { ...clone(p), pid: p.id }; delete DB.draft.id; save(); paintBadge(); if (location.hash === '#armar') { builder(); } else location.hash = '#armar'; });
  root.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '¿Seguro?'; b.style.borderColor = 'var(--red)'; return; } DB.plans = DB.plans.filter(x => x.id !== b.dataset.del); save(); route(); });
}

// ---------- armar entrenamiento ----------
let catD = 'mt', CAT = [];
function builder(b) {
  const pr = PRESETS.find(p => p.id === b);
  if (pr) { const prev = clone(DB.draft); DB.draft = { n: pr.n, rest: pr.rest, mods: clone(pr.mods) }; save(); paintBadge(); history.replaceState(null, '', '#armar');
    if (prev.mods.length) setTimeout(() => { const e = toast(`Idea cargada: <b>${pr.n}</b>`, '<button id="undo">Deshacer</button>'); e.querySelector('#undo').onclick = () => { DB.draft = prev; save(); paintBadge(); builder(); e.classList.remove('show'); }; }, 50); }
  view.innerHTML = `<section class="sec bld" style="margin-top:18px"><h1>Armá tu entrenamiento</h1>
    <p class="lead2">Elegí módulos de cualquier disciplina y ponelos en el orden que quieras. En cada módulo cambia el escenario y el coach se viste para esa disciplina.</p>
    <div class="planbox" id="planbox"></div>
    <h2 style="margin-top:30px">Ideas para empezar</h2><div class="presets">${PRESETS.map(presetCard).join('')}</div>
    <h2 style="margin-top:30px">Añadir módulos</h2><p class="lead2" style="margin-top:4px">Elegí una disciplina y tocá <b>+ Añadir</b>. Podés mezclar todas las que quieras.</p>
    <div id="cat"></div><div id="saved"></div></section>
    <div class="planbar" id="planbar"></div>`;
  view.querySelectorAll('[data-preset]').forEach(x => x.onclick = () => builder(x.dataset.preset));
  paintPlan(); paintCat(); paintSaved();
}
function stepper(md, i) {
  if (md.k === 'sh' || md.k === 'c') return `<div class="stp"><button data-st="${i}" data-dv="-1" aria-label="Menos minutos" ${md.min <= 1 ? 'disabled' : ''}>−</button><span class="num">${md.min} min</span><button data-st="${i}" data-dv="1" aria-label="Más minutos" ${md.min >= 10 ? 'disabled' : ''}>+</button></div>`;
  if (md.k === 't') { const h = M[md.id].hold, lo = h ? 1 : 2, hi = h ? 6 : 30; return `<div class="stp"><button data-st="${i}" data-dv="-1" aria-label="Menos repeticiones" ${md.n <= lo ? 'disabled' : ''}>−</button><span class="num">${md.n} rep.</span><button data-st="${i}" data-dv="1" aria-label="Más repeticiones" ${md.n >= hi ? 'disabled' : ''}>+</button></div>`; }
  return '';
}
const IC = { up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7l7 7-2 2-5-5-5 5-2-2z" fill="currentColor"/></svg>', dn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 17l-7-7 2-2 5 5 5-5 2 2z" fill="currentColor"/></svg>', x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z" fill="currentColor"/></svg>' };
function paintPlan() {
  const d = DB.draft, n = d.mods.length;
  $('#planbox').innerHTML = `<div class="ph"><h2>Tu entrenamiento</h2>${n ? '<button class="chip" id="pClear">Vaciar</button>' : ''}</div>
    <label class="plname"><span>Nombre</span><input id="pn" value="${esc(d.n || '')}" placeholder="Mi entrenamiento" maxlength="40" autocomplete="off"></label>
    ${n ? `${segs(d)}<ol class="pml">${d.mods.map((md, i) => { const me = modMeta(md); return `<li class="pm" style="--c:${DISC[me.d].c}"><div class="picto">${pic(me.ids[0])}</div><div class="info"><b>${i + 1}. ${me.name}</b><span>${DISC[me.d].n} · ${me.type} · ${fmtDur(modSecs(md))}</span>${stepper(md, i)}</div><div class="ctrl"><button data-mv="${i}" data-dir="-1" aria-label="Subir ${me.name}" ${i ? '' : 'disabled'}>${IC.up}</button><button data-mv="${i}" data-dir="1" aria-label="Bajar ${me.name}" ${i < n - 1 ? '' : 'disabled'}>${IC.dn}</button><button data-rm="${i}" aria-label="Quitar ${me.name}">${IC.x}</button></div></li>`; }).join('')}</ol>
    ${n > 1 ? `<div class="restrow"><span>Descanso entre módulos</span>${[0, 15, 20, 30, 60].map(r => `<button class="chip" data-rest="${r}" aria-pressed="${(d.rest || 0) === r}">${r ? r + ' s' : 'Sin descanso'}</button>`).join('')}</div>` : ''}`
    : `<div class="empty"><b>Todavía no hay módulos.</b> Usá una de las ideas de abajo o añadí rutinas, sombra, cardio o técnicas sueltas de cualquier disciplina.</div>`}`;
  const pb = $('#planbar'), secs = planSecs(d);
  pb.innerHTML = `<div class="wrap pb-in"><div class="pbt"><b>${n ? `${n} ${n === 1 ? 'módulo' : 'módulos'} · unos ${fmtDur(secs)}` : 'Sin módulos todavía'}</b><span>${n ? planDiscs(d).map(x => DISC[x].n).join(' + ') : 'Añadí al menos uno para empezar'}</span></div><button id="pSave" ${n ? '' : 'disabled'}>${d.pid ? 'Guardar cambios' : 'Guardar'}</button><button class="btn" id="pGo" ${n ? '' : 'disabled'}>Empezar</button></div>`;
  $('#pn').oninput = e => { DB.draft.n = e.target.value; save(); };
  const pc = $('#pClear'); if (pc) pc.onclick = () => { const prev = clone(DB.draft); DB.draft = { n: '', rest: prev.rest, mods: [] }; save(); paintBadge(); paintPlan(); const e = toast('Entrenamiento vaciado', '<button id="undo">Deshacer</button>'); e.querySelector('#undo').onclick = () => { DB.draft = prev; save(); paintBadge(); paintPlan(); e.classList.remove('show'); }; };
  view.querySelectorAll('[data-mv]').forEach(b => { if (!b.dataset.dir) return; b.onclick = () => { const i = +b.dataset.mv, j = i + +b.dataset.dir, m = DB.draft.mods; [m[i], m[j]] = [m[j], m[i]]; save(); paintPlan(); const nb = view.querySelector(`[data-mv="${j}"][data-dir="${b.dataset.dir}"]`) || view.querySelector(`[data-mv="${j}"]`); if (nb) nb.focus(); }; });
  view.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { const i = +b.dataset.rm, md = DB.draft.mods.splice(i, 1)[0]; save(); paintBadge(); paintPlan(); const e = toast(`Quitado: <b>${esc(modMeta(md).name)}</b>`, '<button id="undo">Deshacer</button>'); e.querySelector('#undo').onclick = () => { DB.draft.mods.splice(i, 0, md); save(); paintBadge(); paintPlan(); e.classList.remove('show'); }; });
  view.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const md = DB.draft.mods[+b.dataset.st], dv = +b.dataset.dv; if (md.k === 't') md.n = Math.max(1, md.n + dv * (M[md.id].hold ? 1 : 2)); else md.min = Math.max(1, Math.min(10, md.min + dv)); save(); paintPlan(); });
  view.querySelectorAll('[data-rest]').forEach(b => b.onclick = () => { DB.draft.rest = +b.dataset.rest; save(); paintPlan(); });
  $('#pGo').onclick = () => playPlan(DB.draft);
  $('#pSave').onclick = () => {
    const d = DB.draft; if (!d.n) d.n = 'Mi entrenamiento ' + (DB.plans.length + 1);
    const ex = d.pid && DB.plans.find(x => x.id === d.pid);
    if (ex) Object.assign(ex, { n: d.n, rest: d.rest, mods: clone(d.mods) }); else { const id = Date.now().toString(36); DB.plans.push({ id, n: d.n, rest: d.rest, mods: clone(d.mods) }); d.pid = id; }
    save(); paintPlan(); paintSaved(); toast(`Guardado: <b>${esc(d.n)}</b>`, '<a href="#inicio">Ver en Inicio</a>');
  };
}
function mcard(md) {
  const me = modMeta(md), i = CAT.push(md) - 1, tag = md.k === 's' ? `s|${md.id}` : md.k === 'sh' ? `sh|${md.d}` : md.k === 'c' ? `c|${md.id}` : `t|${md.id}|${md.n}`;
  return `<div class="mc" style="--c:${DISC[me.d].c}"><div class="picto">${pic(me.ids[0])}</div><div class="info"><b>${me.name}</b><span>${md.k === 's' ? `${lvDots(SESSIONS.find(x => x.id === md.id).lv)} ` : ''}${me.type} · ${md.k === 't' ? md.n + ' rep. · ' : ''}${fmtDur(modSecs(md))}${md.k === 's' ? ' · ' + me.ids.length + ' técnicas' : ''}</span></div><button class="addb" data-add="${tag}" data-d="${md.d || ''}" data-ci="${i}">+ Añadir</button></div>`;
}
function paintCat() {
  const k = catD, ses = SESSIONS.filter(s => s.d === k), mv = MOVES.filter(m => m.d.includes(k) && !m.nocam); CAT = [];
  $('#cat').innerHTML = `<div class="dchips" role="group" aria-label="Disciplina">${Object.entries(DISC).map(([x, D]) => `<button class="chip" data-cd="${x}" aria-pressed="${x === k}"><i style="background:${D.c}"></i>${D.n}</button>`).join('')}</div>
    <div class="catg"><h3>Rutinas de ${DISC[k].n}</h3>${ses.map(s => mcard({ k: 's', id: s.id })).join('')}
    ${COMBOS[k] ? `<h3>Sombra libre</h3>${mcard({ k: 'sh', d: k, min: 2 })}` : ''}
    ${k === 'ru' ? `<h3>Cardio</h3>${mcard({ k: 'c', id: 'run', min: 2 })}${mcard({ k: 'c', id: 'walk', min: 2 })}` : ''}
    <h3>Técnicas sueltas</h3>${mv.map(m => mcard({ k: 't', id: m.id, n: m.hold ? 3 : 8, d: k })).join('')}</div>`;
  $('#cat').querySelectorAll('[data-cd]').forEach(b => b.onclick = () => { catD = b.dataset.cd; paintCat(); const c = $('#cat .dchips [aria-pressed=true]'); if (c) c.scrollIntoView({ block: 'nearest', inline: 'center' }); });
  bindAdds($('#cat'));
}
function paintSaved() {
  const e = $('#saved'); if (!e) return;
  e.innerHTML = DB.plans.length ? `<h2 style="margin-top:30px">Guardados</h2><div class="saved">${DB.plans.slice().reverse().map(savedCard).join('')}</div>` : '';
  bindSaved(e);
}

const PREP = 5;
const itemName = (it, shadow) => it.sh || shadow ? null : it.c ? { keys: it.c, txt: it.c.map(x => M[x].n).join(', ') } : { key: it.m, txt: M[it.m].n };
function timeline(items, k, shadow) {
  const steps = []; let t = 0;
  items.forEach((it, ii) => {
    if (it.rest) {
      const nx = items.slice(ii + 1).find(x => !x.rest); if (!nx || !steps.length) return;
      const id = nx.c ? nx.c[0] : nx.m;
      steps.push({ id, m: M[id], k: 1, t0: t, T: it.rest, rest: true, d: nx.d, mod: nx.mod, lab: 'Descanso', nm: itemName(nx, shadow), hits: [] });
      t += it.rest; return;
    }
    const ids = it.c || [it.m], sh = shadow || it.sh;
    // 5 segundos para acomodarse antes de cada ejercicio (en sombra, solo antes del primer golpe del round)
    const pv = items[ii - 1];
    if (!(pv && pv.rest) && !(sh && pv && (pv.sh || shadow))) {
      steps.push({ id: ids[0], m: M[ids[0]], k: 1, t0: t, T: PREP, rest: true, prep: true, d: it.d, mod: it.mod, lab: 'Preparate', nm: itemName(it, shadow), hits: [] });
      t += PREP;
    }
    for (let r = 0; r < it.n; r++) {
      ids.forEach(id => {
        const m = M[id], P = prep(m), T = P.T * k;
        steps.push({ id, m, k, t0: t, T, d: it.d, mod: it.mod, it: ii, rep: r, sh: !!sh, lab: sh ? ids.map(x => M[x].n).join(' + ') : m.loop ? 'Seguí el ritmo del coach' : (ids.length > 1 ? 'Combo ' : 'Repetición ') + (r + 1) + ' de ' + it.n, combo: ids.length > 1 ? ids : null,
          hits: P.hitT.map((ht, hi) => ({ at: t + ht * k, c: m.hits[hi].c, hold: !!m.hold, best: null, sum: 0, cnt: 0, done: false })) });
        t += T;
      });
      if (!M[ids[0]].loop) t += 0.3 * k;
    }
  });
  return { steps, T: t };
}
const sesInfo = s => { const tl = timeline(s.items, 1); return { reps: tl.steps.length, min: Math.max(1, Math.round(tl.T / 60)), ids: [...new Set(tl.steps.map(x => x.id))] }; };

function disc(d) {
  const D = DISC[d], ses = SESSIONS.filter(s => s.d === d), mv = MOVES.filter(m => m.d.includes(d));
  view.innerHTML = `<section class="dband" style="background:${D.c}"><div><a href="#inicio" style="color:#fff;font-weight:600;text-decoration:none">← Inicio</a><h1 style="margin-top:6px">${D.n}</h1><p>${D.sub}</p></div><div class="picto" style="background:rgba(0,0,0,.22);max-width:200px">${pic(mv[Math.min(mv.length - 1, d === 'mt' ? 5 : 0)].id)}</div></section>
  ${d === 'ru' ? `<section class="sec"><div class="socacts"><button class="socact" id="goRun"><b>Salir a correr con GPS</b><span>Distancia, tiempo, ritmo y recorrido. Al terminar, lo editás y lo compartís.</span></button></div>${runsHTML()}</section>` : ''}
  <section class="sec"><h2>Rutinas guiadas</h2><div class="cards">${ses.map(s => { const inf = sesInfo(s), b = DB.best[s.id]; return `<div class="rcard"><div class="h"><div><b>${s.n}</b><div class="meta"><span>${lvDots(s.lv)}</span><span>${inf.reps} repeticiones</span><span>unos ${inf.min} min</span></div></div><span class="st">${starStr(b ? b.stars : 0)}</span></div><div class="strip">${inf.ids.map(id => `<div class="picto">${pic(id)}</div>`).join('')}</div><div class="row2"><button class="btn" data-s="${s.id}">Jugar</button><button class="addb" data-add="s|${s.id}">+ Añadir</button></div></div>`; }).join('')}</div></section>
  ${COMBOS[d] ? `<section class="sec"><h2>Sombra libre</h2><div class="shadow"><p style="margin:0">El coach encadena combinaciones al azar y la cámara puntúa cada golpe y tu guardia. Como un round de sombra con alguien que te corrige.</p><div class="row"><span>Duración</span>${[1, 2, 3].map(n => `<button class="chip" data-dur="${n}" aria-pressed="${n === 2}">${n} min</button>`).join('')}</div><div class="row"><span>Combinaciones</span><button class="chip" data-cl="1" aria-pressed="true">Cortas</button><button class="chip" data-cl="3" aria-pressed="false">Todas</button></div><div class="row2"><button class="btn" id="goShadow">Empezar sombra</button><button class="addb" data-add="sh|${d}">+ Añadir a mi entrenamiento</button></div></div></section>` : ''}
  ${disCombos(d)}
  <section class="sec"><h2>Técnicas</h2><div class="tgrid">${mv.map(tcard).join('')}</div></section>`;
  view.querySelectorAll('[data-s]').forEach(b => b.onclick = () => playSession(SESSIONS.find(s => s.id === b.dataset.s)));
  const gr = view.querySelector('#goRun'); if (gr) { gr.onclick = () => openRun(runHooks); wireRuns(view); }
  bindAdds(view);
  let dur = 2, cl = 1;
  view.querySelectorAll('[data-dur]').forEach(b => b.onclick = () => { dur = +b.dataset.dur; view.querySelectorAll('[data-dur]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  view.querySelectorAll('[data-cl]').forEach(b => b.onclick = () => { cl = +b.dataset.cl; view.querySelectorAll('[data-cl]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  const gs = $('#goShadow'); if (gs) gs.onclick = () => {
    const items = shadowItems(d, dur, cl !== 1);
    play({ id: 'shadow-' + d, title: 'Sombra libre', sub: DISC[d].n + ', ' + dur + ' min', disc: d, items, shadow: 1 });
  };
}
function disCombos(d) {
  const lista = combosVid(g => g.every(id => M[id].d.includes(d)));
  return lista && `<section class="sec"><h2>Combinaciones en video</h2>${lista}</section>`;
}
const TT = tutTechs();
function tcardEstado(m) {
  const mejor = DB.mast[m.id];
  if (mejor) return Math.round(mejor.best * 100) + ' % mejor';
  return m.nocam ? 'Guía' : 'Sin jugar';
}
function tcard(m) {
  const num = m.num ? `<span class="tag">${m.num}</span>` : '', video = RING[m.id] || TT.has(m.id) ? '<span class="ttut">Video</span>' : '';
  return `<a class="tcard" href="#t/${m.id}"><div class="picto">${pic(m.id)}${num}${video}</div><b>${m.n}</b><span>${lvDots(m.lv)} ${tcardEstado(m)}</span></a>`;
}

function techs(f) {
  view.innerHTML = `<section class="sec" style="margin-top:20px"><h1>Técnicas</h1><div class="filters"><a class="chip" href="#tecnicas" role="button" aria-pressed="${!f}" style="text-decoration:none;display:inline-flex;align-items:center;border:1.5px solid var(--line)">Todas</a>${Object.entries(DISC).map(([k, d]) => `<a class="chip" href="#tecnicas/${k}" aria-pressed="${f === k}" style="text-decoration:none;display:inline-flex;align-items:center;border:1.5px solid var(--line)">${d.n}</a>`).join('')}</div><div class="tgrid">${MOVES.filter(m => !f || m.d.includes(f)).map(tcard).join('')}</div></section>`;
  view.querySelectorAll('.filters a[aria-pressed=true]').forEach(a => { a.style.background = 'var(--ink)'; a.style.color = 'var(--bg)'; });
}

// ---------- tutorial ----------
let metroT = null;
function stopMetro() { clearInterval(metroT); metroT = null; }
const claseLink = id => { const c = Object.values(CLASES).find(x => x.tech === id || x.practice.some(p => p[0] === id)); return c ? `<a class="clPromo" href="#clase/${c.id}"><b>Clase con el coach</b><span>${c.title}: te la explica con su voz, paso a paso.</span></a>` : ''; };
// La guía paso a paso suma el estadio y la flecha del recorrido cuando se llega a ella; si no se puede, quedan las fotos
function guide3d(m, d) {
  const box = view.querySelector('.guide'); if (!box || !want3d(m, d) || !('IntersectionObserver' in window)) return;
  const P = prep(m), times = m.f.map((f, i) => [f.n, i]).filter(x => x[0]).map(x => Math.min(P.times[x[1]], P.T - 0.04));
  const io = new IntersectionObserver(async es => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); if (!box.isConnected || !want3d(m, d)) return;
    let r = null; try { r = await S3.stills(m, d, times, { south: DB.set.stance === 's' }); } catch (e) { r = null; } if (!r || !box.isConnected) return;
    const f1 = x => x.toFixed(1); box.querySelectorAll('figure').forEach((f, i) => { const s = r[i]; if (!s) return; let ar = '';
      if (s.path) { const p = s.path, b = p[p.length - 1], a = p[1], g = Math.atan2(b[1] - a[1], b[0] - a[0]), q = k => `${f1(b[0] - 11 * Math.cos(g + k))},${f1(b[1] - 11 * Math.sin(g + k))}`, l = `M${p[0].map(f1)} Q${p[1].map(f1)} ${p[2].map(f1)}`; ar = `<path d="${l}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/><path d="${l}" fill="none" stroke="#e0242f" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M${f1(b[0])},${f1(b[1])} L${q(0.5)} L${q(-0.5)}z" fill="#e0242f" stroke="#fff" stroke-width="1.5"/>`; }
      f.querySelector('svg').outerHTML = `<svg viewBox="0 0 ${s.w} ${s.h}" aria-hidden="true"><image href="${s.src}" width="${s.w}" height="${s.h}"/>${ar}</svg>`; });
    const tx = $('#guideTx'); if (tx) tx.textContent = 'Cada cuadro es una fase. La flecha roja marca el recorrido principal desde la fase anterior.'; }, { rootMargin: '200px' });
  io.observe(box);
}
// tutoriales grabados con el coach 3D en el estadio: ring/<técnica>.mp4
const RING = { calor: 'Calentamiento', gmt: 'La guardia', jab: 'El jab', cross: 'El directo', hook: 'El gancho', upper: 'Uppercut', hook2: 'Gancho de atrás', upper2: 'Uppercut de adelante', body: 'Directo al cuerpo', liver: 'Gancho al hígado', overhand: 'El volado', elbow2: 'Codo ascendente', combo: 'Uno, dos, tres', combo2: 'Uno, dos, patada baja', combo3: 'Teep, directo, circular', combo4: 'Jab, cuerpo, gancho', combo5: 'Directo, hígado, gancho', combo6: 'Uno, cinco, dos', combo7: 'Seis, tres, cuatro', combo8: 'Jab, volado, hígado', combo9: 'Jab, codo, rodillazo', elbow: 'Codazo', knee: 'Rodillazo', teep: 'Teep', frontkick: 'Patada frontal', rkick: 'Patada circular', lowkick: 'Patada baja', highkick: 'Patada alta', sidekick: 'Patada lateral', check: 'Bloqueo de patada', contra: 'Bloqueá y contestá', esquiva: 'Esquivá y contestá', blancos: 'Dónde pega cada golpe', serie: 'Ocho golpes seguidos', serie2: 'Ocho golpes con patadas' };
// qué golpes encadena cada video de combinaciones, para llegar a ellos desde la técnica y desde la disciplina
const ENCADENA = { combo: ['jab', 'cross', 'hook'], combo2: ['jab', 'cross', 'lowkick'], combo3: ['teep', 'cross', 'rkick'], combo4: ['jab', 'body', 'hook'], combo5: ['cross', 'liver', 'hook'], combo6: ['jab', 'upper2', 'cross'], combo7: ['upper', 'hook', 'hook2'], combo8: ['jab', 'overhand', 'liver'], combo9: ['jab', 'elbow2', 'knee'] };
function combosVid(va) {
  const figuras = Object.keys(ENCADENA).filter(id => RING[id] && va(ENCADENA[id])).map(id => caminoFig(id, '<span>' + RING[id] + '</span>'));
  return figuras.length ? `<div class="tutV">${figuras.join('')}</div>` : '';
}
// en la ficha de un golpe: su video del ring y las combinaciones que lo usan
function golpeVid(id) {
  const lista = combosVid(g => g.includes(id)), combos = lista && '<h3>Usalo en combinación</h3>' + lista;
  if (!RING[id]) return combos;
  return `<div class="tutV one"><figure><b class="tutH">Miralo en el ring</b>${ringVid(id)}</figure></div>${combos}`;
}
const ringVid = id => `<video controls playsinline preload="none" poster="ring/${id}.jpg" src="ring/${id}.mp4"></video>`;
// recorrido: los videos del ring en orden, con lo que ya viste marcado; un video cuenta como visto cuando termina
const CAMINO = [['Empezá por acá', ['calor', 'gmt', 'jab', 'cross', 'combo']], ['Sumá golpes', ['hook', 'upper', 'elbow', 'knee']], ['Golpes para subir de nivel', ['hook2', 'upper2', 'body', 'liver', 'overhand', 'elbow2']], ['Patadas', ['teep', 'frontkick', 'lowkick', 'rkick', 'sidekick', 'highkick', 'blancos']], ['Combinaciones', ['combo2', 'combo3', 'serie', 'serie2']], ['Combinaciones para subir de nivel', ['combo4', 'combo5', 'combo6', 'combo7', 'combo8', 'combo9']], ['Defensa y contraataque', ['check', 'contra', 'esquiva']]];
const RONDAS = { asalto: 'Solo: leés el golpe y lo tirás con el coach.', sparring: 'Con rival: él ataca, vos te defendés y contestás.' };
// si hay una lista, solo se muestran los videos que ya están (sirve mientras se graban de nuevo)
const RINGSI = null;
if (RINGSI) { for (const o of [RING, RONDAS]) for (const k in o) if (!RINGSI.includes(k)) delete o[k]; for (const c of CAMINO) c[1] = c[1].filter(id => RING[id]); CAMINO.splice(0, CAMINO.length, ...CAMINO.filter(c => c[1].length)); }
const caminoIds = () => CAMINO.flatMap(c => c[1]);
const caminoSigue = () => caminoIds().find(id => !(DB.vistos || {})[id]);
const caminoFig = (id, txt, sig) => `<figure data-ring="${id}" class="${(DB.vistos || {})[id] ? 'visto' : ''}${id === sig ? ' sigue' : ''}">${ringVid(id)}<figcaption>${txt}</figcaption></figure>`;
const caminoTxt = () => {
  const V = DB.vistos || {}, ids = caminoIds(), n = ids.filter(i => V[i]).length, s = caminoSigue();
  return !n ? `${ids.length > 1 ? `Son ${ids.length} videos cortos, en orden.` : 'Hay un video corto.'}${RING.calor ? ' Empezá por el calentamiento.' : ''}` : s ? `Viste ${n} de ${ids.length}. Sigue: ${RING[s]}.` : 'Viste todos. Ahora probá los asaltos de un minuto.';
};
function caminoHTML() {
  const V = DB.vistos || {}, sig = caminoSigue();
  const nombre = id => M[id] ? `<a href="#t/${id}">${RING[id]}</a>` : `<span>${RING[id]}</span>`;
  const tramos = CINT.tiraHTML(DB) + CAMINO.map(([n, ids], k) => `<details class="camD"${ids.includes(sig) || (!sig && !k) ? ' open' : ''}><summary class="camN"><b>${k + 1}. ${n}</b><span data-camn="${k}">${ids.filter(i => V[i]).length} de ${ids.length}</span></summary><div class="tutV">${ids.map(id => caminoFig(id, nombre(id), sig)).join('')}</div><div data-cnodo="${k}">${CINT.nodoHTML(k, DB, ids)}</div></details>`).join('');
  const rondas = Object.entries(RONDAS).map(([id, t]) => caminoFig(id, `<span>${t}</span>`)).join('');
  return `<div class="ringBox"><h2>Tu camino, video a video</h2><p class="camP" data-camp>${caminoTxt()}</p>${tramos}${rondas ? `<details class="camD"${sig ? '' : ' open'}><summary class="camN"><b>${CAMINO.length + 1}. Asaltos de un minuto</b><span>${Object.keys(RONDAS).length}</span></summary><div class="tutV one">${rondas}</div></details>` : ''}</div>`;
}
// la clase se puede guardar en el teléfono: los videos van a un depósito aparte y se reproducen desde ahí, sin red
const RINGV = 'v10', RINGMB = {asalto: 7.9, blancos: 7.6, calor: 12.0, check: 7.4, combo: 6.5, combo2: 7.5, combo3: 7.4, contra: 7.2, cross: 7.4, elbow: 7.2, esquiva: 7.2, frontkick: 7.6, gmt: 6.4, highkick: 7.9, hook: 7.5, jab: 6.9, knee: 7.7, lowkick: 8.0, rkick: 8.1, sidekick: 7.6, sparring: 9.6, teep: 7.0, upper: 7.2, serie: 1.8, serie2: 2.0, hook2: 11.3, upper2: 9.0, body: 9.2, liver: 9.2, overhand: 9.2, elbow2: 9.3, combo4: 9.2, combo5: 9.2, combo6: 9.4, combo7: 9.4, combo8: 9.2, combo9: 9.3};
const CAJON = 'martiall-videos', LOCAL = {};
const ringSrc = id => LOCAL[id] || `ring/${id}.mp4`, ringKey = id => `ring/${id}.mp4?${RINGV}`;
const claseMB = ids => Math.round(ids.reduce((a, i) => a + (RINGMB[i] || 7), 0));
async function claseLocal(ids) {   // true si están todos guardados; deja listos los enlaces locales
  if (!('caches' in window)) return false;
  try { const c = await caches.open(CAJON); let n = 0;
    for (const id of ids) { if (LOCAL[id]) { n++; continue; } const h = await c.match(ringKey(id)); if (h) { LOCAL[id] = URL.createObjectURL(await h.blob()); n++; } }
    return n === ids.length; } catch (e) { return false; }
}
async function claseGuarda(ids, avisa) {
  const c = await caches.open(CAJON), van = new Set(ids.map(i => new URL(ringKey(i), location.href).href));
  for (const k of await c.keys()) if (!van.has(k.url)) await c.delete(k);   // solo queda la clase que vas a hacer
  for (let i = 0; i < ids.length; i++) { avisa(i + 1); if (await c.match(ringKey(ids[i]))) continue; const h = await fetch(ringKey(ids[i])); if (h.status !== 200) throw new Error('video'); await c.put(ringKey(ids[i]), h); }
  return claseLocal(ids);
}
async function claseBoton(c) {
  const b = c.querySelector('[data-clase-g]'); if (!b) return;
  if (!('caches' in window)) { b.hidden = true; return; }
  const ids = c.dataset.clase.split(',');
  if (await claseLocal(ids)) { b.textContent = 'Guardada en este teléfono: anda sin internet'; b.disabled = true; }
}
// clase del día: calentamiento, dos técnicas que siguen en el recorrido y un asalto, un video detrás del otro
// la clase queda fija todo el día (hora del teléfono): si salís y volvés, sigue siendo la misma y retoma donde la dejaste
const claseDia = () => { const h = new Date(); return h.getFullYear() * 1e4 + (h.getMonth() + 1) * 100 + h.getDate(); };
const claseHoy = () => { const k = DB.clase; return k && k.dia === claseDia() && Array.isArray(k.ids) && k.ids.length && k.ids.every(id => RING[id] || RONDAS[id]) ? k : claseNueva(); };
const claseNueva = () => { DB.clase = { dia: claseDia(), ids: claseArma(), paso: 0, vistos: 0, hecha: false }; save(); return DB.clase; };
const claseAnota = (c, x) => { const k = DB.clase; if (k && k.ids && k.ids.join(',') === c.dataset.clase) { Object.assign(k, x); save(); } };
const claseIds = () => claseHoy().ids;
const claseArma = () => {
  if (navigator.onLine === false && Array.isArray(DB.claseG) && DB.claseG.length) return DB.claseG;   // sin red, la que tenés guardada
  const V = DB.vistos || {}, tec = caminoIds().filter(id => id !== 'calor'), falta = tec.filter(id => !V[id]), h = new Date(), d = Math.floor(Date.UTC(h.getFullYear(), h.getMonth(), h.getDate()) / 864e5);
  const dos = falta.length > 1 ? falta.slice(0, 2) : [tec[(d * 2) % tec.length], tec[(d * 2 + 1) % tec.length]];
  return ['calor', ...dos, V.esquiva && RONDAS.sparring ? 'sparring' : 'asalto'].filter(id => RING[id] || RONDAS[id]);
};
const claseNom = id => RING[id] || (id === 'asalto' ? 'Asalto solo' : 'Asalto con rival');
function claseHTML() {
  const { ids, paso, vistos, hecha } = claseHoy(), sigue = paso > 0 && paso < ids.length;
  return `<div class="clase" data-clase="${ids.join(',')}" data-paso="${sigue ? paso - 1 : -1}" data-vistos="${vistos || 0}"><b>${sigue ? `Te quedaste en ${claseNom(ids[paso])}` : hecha ? 'Clase de hoy: hecha' : 'Clase de hoy, 5 minutos'}</b><ol>${ids.map((id, i) => `<li${sigue ? i < paso ? ' class="hecho"' : i === paso ? ' class="ahora"' : '' : ''}>${claseNom(id)}</li>`).join('')}</ol><div data-cvid hidden></div><div class="claseB"><button data-clase-ir>${sigue ? 'Seguir la clase' : hecha ? 'Hacerla otra vez' : 'Empezar la clase'}</button><button data-clase-ir class="sec" hidden>Saltar</button></div><button class="claseG" data-clase-g>Guardarla para usar sin internet, ${claseMB(ids)} MB</button></div>`;
}
// entre un video y otro hay un descanso corto; se puede cortar tocando Seguir
let descanso = 0;
function claseDescansa(c, k) {
  const ids = c.dataset.clase.split(','); clearInterval(descanso);
  if (k >= ids.length) return claseVa(c, k);
  const t = c.querySelector('b'), [, saltar] = c.querySelectorAll('[data-clase-ir]'); let s = 15;
  const pinta = () => { t.textContent = `Respirá: ${s}. Sigue ${claseNom(ids[k])}`; };
  saltar.textContent = 'Seguir ya'; pinta();
  descanso = setInterval(() => { if (!c.isConnected) return clearInterval(descanso); if (--s <= 0) { clearInterval(descanso); claseVa(c, k); } else pinta(); }, 1000);
}
function claseVa(c, k) {
  clearInterval(descanso);
  const ids = c.dataset.clase.split(','), caja = c.querySelector('[data-cvid]'), li = [...c.querySelectorAll('li')], [ir, saltar] = c.querySelectorAll('[data-clase-ir]');
  li.forEach((x, i) => { x.className = i < k ? 'hecho' : i === k ? 'ahora' : ''; });
  c.dataset.paso = k; claseAnota(c, { paso: k < ids.length ? k : 0, vistos: +c.dataset.vistos || 0 });
  let v = caja.querySelector('video');
  if (k >= ids.length) { if (v) { v.pause(); v.removeAttribute('src'); v.load(); } caja.hidden = true; delete caja.dataset.ring; saltar.hidden = true; ir.hidden = false; ir.textContent = 'Hacerla otra vez'; const n = +c.dataset.vistos || 0; if (n > 1) { DB.hist.push({ ts: Date.now(), id: 'clase', n: 'Clase del día', d: 'mt', score: 0, avg: 0, stars: 0, reps: 0, cam: false }); save(); } c.querySelector('b').textContent = n > 1 ? 'Clase terminada, ya cuenta en Progreso' : 'Clase terminada'; claseAnota(c, n > 1 ? { vistos: 0, hecha: true } : { vistos: 0 }); c.dataset.vistos = 0; c.dataset.paso = -1; return; }
  if (!v) { v = document.createElement('video'); v.controls = true; v.playsInline = true; v.setAttribute('playsinline', ''); caja.append(v); }
  caja.dataset.ring = ids[k]; caja.hidden = false; ir.hidden = true; saltar.hidden = false; saltar.textContent = k === ids.length - 1 ? 'Terminar' : 'Saltar';
  c.querySelector('b').textContent = `${k + 1} de ${ids.length}: ${claseNom(ids[k])}`;
  v.poster = `ring/${ids[k]}.jpg`; v.src = ringSrc(ids[k]);
  const p = v.play(); if (p && p.catch) p.catch(er => { if (er && er.name === 'NotAllowedError') c.querySelector('b').textContent = `Tocá el video para seguir: ${claseNom(ids[k])}`; });
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-clase-ir]'); if (b) { const c = b.closest('.clase'); claseVa(c, +c.dataset.paso + 1); } });
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-clase-g]'); if (!b || b.disabled) return;
  const c = b.closest('.clase'), ids = c.dataset.clase.split(','); b.disabled = true;
  try { const ok = await claseGuarda(ids, i => { b.textContent = `Guardando ${i} de ${ids.length}. No cierres la app`; }); if (!ok) throw new Error('incompleta'); DB.claseG = ids; save(); await claseBoton(c); }
  catch (er) { b.disabled = false; b.textContent = er && er.name === 'QuotaExceededError' ? 'No hay lugar en el teléfono. Tocá para probar otra vez' : 'No se pudo guardar. Tocá para probar otra vez'; }
});
document.addEventListener('ended', e => {
  const f = e.target && e.target.closest && e.target.closest('[data-ring]');
  if (!f) return;
  DB.vistos = DB.vistos || {}; DB.vistos[f.dataset.ring] = Date.now(); save(); f.classList.add('visto');
  if (e.target.closest('.clase')) { const c = e.target.closest('.clase'); c.dataset.vistos = (+c.dataset.vistos || 0) + 1; claseAnota(c, { paso: +c.dataset.paso + 1 < c.dataset.clase.split(',').length ? +c.dataset.paso + 1 : 0, vistos: +c.dataset.vistos }); claseDescansa(c, +c.dataset.paso + 1); }
  const s = caminoSigue();
  document.querySelectorAll('[data-ring]').forEach(x => x.classList.toggle('sigue', x.dataset.ring === s));
  CAMINO.forEach(([, ids], k) => { const c = document.querySelector(`[data-camn="${k}"]`); if (c) c.textContent = `${ids.filter(i => DB.vistos[i]).length} de ${ids.length}`; });
  const p = document.querySelector('[data-camp]'); if (p) p.textContent = caminoTxt();
  CAMINO.forEach(([, ids], k) => { const c = document.querySelector(`[data-cnodo="${k}"]`); if (c) c.innerHTML = CINT.nodoHTML(k, DB, ids); });
}, true);
// examen de cinturón: un minuto con cámara de las técnicas del tramo (reglas en cinturones.js)
document.addEventListener('click', e => {
  const b = e.target?.closest?.('[data-examen]');
  if (!b) return;
  const k = Number(b.dataset.examen), s = CAMINO[k] ? CINT.sesion(k, CAMINO[k][1], M) : null;
  if (s) play({ ...s, sub: 'Tu camino, tramo ' + (k + 1) });
});
function tut(id) {
  const m = M[id], P = prep(m), d = m.d[0], phases = m.f.map((f, i) => [f.n, i]).filter(x => x[0]);
  const veces = m.hold ? 3 : 8, agrega = m.nocam ? 'c|' + id : 't|' + id + '|' + veces;
  const crit = [...new Set((m.hits || []).flatMap(h => h.c.map(c => c.m)))];
  view.innerHTML = `<div class="tut"><div class="left"><div class="stage" id="ts">${splitHTML()}<div class="callout" id="tc">${phases[0][0]}<small>${m.num && !m.hold && (d === 'mt' || d === 'kb') ? 'Golpe ' + m.num : DISC[d].n}</small></div><div class="cueflash" id="tcf"></div></div>
    <div class="ctl"><button class="btn voicebtn" id="tv">Escuchar al coach</button><button class="chip" id="tp" aria-pressed="false">Pausa</button>${[0.25, 0.5, 1].map(s => `<button class="chip" data-sp="${s}" aria-pressed="${s === 0.5}">${s === 1 ? 'Normal' : s === 0.5 ? 'Lento' : 'Muy lento'}</button>`).join('')}</div>
    <div class="phases">${phases.map(([n, i]) => `<button data-ph="${i}">${n}</button>`).join('')}</div></div>
  <div class="box"><a href="#d/${d}" style="font-weight:600;text-decoration:none;color:var(--mute)">← ${DISC[d].n}</a><h1>${m.n}</h1><p class="sum">${m.sum}</p><button class="addb" style="margin-top:12px" data-add="${agrega}" data-d="${d}">+ Añadir a mi entrenamiento</button>
    ${golpeVid(id)}
    ${claseLink(m.id)}<p class="vhint">Tocá <b>Escuchar al coach</b>: te explica la técnica y luego marca el ritmo; el coach golpea en cada orden para que lo sigas.</p><h3>Cómo se hace</h3><ol class="how">${m.how.map(x => `<li><span>${x}</span></li>`).join('')}</ol>
    <h3>Errores comunes</h3><ul class="errs">${m.err.map(x => `<li>${x}</li>`).join('')}</ul>${m.src ? `<p class="vhint">Fuentes consultadas: ${m.src}.</p>` : ''}
    <h3>Guía paso a paso</h3><p id="guideTx" style="font-size:14px;color:var(--mute);margin:-4px 0 10px">${DB.set.ch === 'kai' ? 'Cada cuadro es una fase de la técnica.' : `Cada cuadro es una fase. En transparencia, la posición anterior; la flecha roja marca el recorrido principal${m.uke ? ' y la azul, el del compañero' : ''}.`}</p>
    <div class="guide">${DB.set.ch === 'kai' && HOJA[id] ? pasos(id, phases.map(x => Math.min(P.times[x[1]], P.T - 0.04)), DB.set.stance === 's').map((x, k) => `<figure><span class="gn">${k + 1}</span>${x}<figcaption>${phases[k][0]}</figcaption></figure>`).join('') : guideFrames(m, DB.set.ch, coachOpts(m, d)).map(g => `<figure><span class="gn">${g.k}</span><svg viewBox="${g.vb}" aria-hidden="true">${g.svg}</svg><figcaption>${g.n}</figcaption></figure>`).join('')}</div>
    ${m.nocam ? `<div class="metro"><b>Metrónomo de cadencia</b><label for="spm">Pasos por minuto: <span class="num" id="spmV"></span></label><input type="range" id="spm" min="${id === 'walk' ? 100 : 150}" max="${id === 'walk' ? 140 : 190}" step="2" value="${id === 'walk' ? 120 : 170}"><button class="chip" id="spmGo" aria-pressed="false">Sonar pasos</button><span style="font-size:14px;color:var(--mute)">El coach se mueve a la misma cadencia. Practicá en una caminadora o en un tramo plano.</span></div>`
      : `<h3>Lo que mide la cámara</h3><ul class="cam">${crit.map(x => `<li><i></i>${x}</li>`).join('')}</ul><p style="font-size:14px;color:var(--mute)">Se compara el ángulo de tus articulaciones con el del coach en el momento del impacto. Guardia ${DB.set.stance === 's' ? 'zurda' : 'diestra'}: la cambiás en Progreso.</p>
    <div class="sticky-cta"><button class="btn" id="tGo">Practicar: ${m.hold ? 3 : 8} repeticiones</button></div>`}
  </div></div>`;
  bindAdds(view); guide3d(m, d);
  const g = initStage($('#ts .split'), d); let t = 0, sp = 0.5, playing = true, k = 1;
  VO.init().then(() => { if (!VO.meta(id)) { $('#tv').hidden = true; const vh = view.querySelector('.vhint'); if (vh) vh.hidden = true; } });
  $('#tp').onclick = e => { playing = !playing; e.target.textContent = playing ? 'Pausa' : 'Seguir'; e.target.setAttribute('aria-pressed', !playing); };
  view.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { sp = +b.dataset.sp; view.querySelectorAll('[data-sp]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  view.querySelectorAll('[data-ph]').forEach(b => b.onclick = () => { t = P.times[+b.dataset.ph]; playing = false; $('#tp').textContent = 'Seguir'; });
  const tg = $('#tGo'); if (tg) tg.onclick = () => play({ id: 'tec-' + id, title: m.n, sub: 'Práctica de técnica', disc: d, items: [{ m: id, n: m.hold ? 3 : 8 }] });
  if (m.nocam) {
    const r = $('#spm'), upd = () => { $('#spmV').textContent = r.value; k = (120 / +r.value) / P.T; if (metroT) { stopMetro(); startM(); } };
    const startM = () => { ensureAudio(); metroT = setInterval(() => fx('tic', 0.8) || tone(1200, 0.05, 'square', 0.12), 60000 / +r.value); };
    r.oninput = upd; upd(); sp = 1; view.querySelectorAll('[data-sp]').forEach(x => x.setAttribute('aria-pressed', x.dataset.sp === '1'));
    $('#spmGo').onclick = e => { if (metroT) { stopMetro(); e.target.setAttribute('aria-pressed', 'false'); } else { startM(); e.target.setAttribute('aria-pressed', 'true'); } };
  }
  let lastPh = -1, guide = null, lastCue = -1;
  const tv = $('#tv'), cueTxt = ({ jab: 'UNO', cross: 'DOS', hook: 'TRES', upper: 'SEIS', hook2: 'CUATRO', upper2: 'CINCO' })[id] || (m.d.includes('ca') || ['jumpsquat', 'hinge', 'sybreathsq', 'sybreathpu'].includes(id) ? '¡ABAJO!' : '¡YA!');
  tv.onclick = async () => {
    if (guide) { VO.stop(); guide = null; tv.textContent = 'Escuchar al coach'; return; }
    ensureAudio(); tv.textContent = 'Cargando voz…'; await VO.init();
    const md = VO.meta(id), c = md ? await VO.play(id) : null;
    if (!c) { tv.textContent = 'Voz no disponible'; return; }
    guide = { c, cues: md.cues || [] }; lastCue = -1; playing = true; $('#tp').textContent = 'Pausa'; tv.textContent = 'Detener voz';
  };
  animate(dt => {
    if (guide && VO.playing() !== guide.c) { guide = null; tv.textContent = 'Escuchar al coach'; }
    if (guide) {
      const at = VO.now() - guide.c.t0, cues = guide.cues, H = P.hitT.length ? P.hitT : [P.T * 0.45];
      let i = -1; for (let j = 0; j < cues.length; j++) if (at >= cues[j] - 0.45) i = j;
      if (i < 0) { t += dt * (m.nocam ? 1 / k : 0.5); if (t > P.T + (m.loop ? 0 : 0.5)) t = m.loop ? t - P.T : 0; }
      else {
        const c = cues[i], gap = (cues[i + 1] ?? c + P.T) - c, kk = Math.min(1, gap / (P.T * 0.9)); t = H[i % H.length] + (at - c) / kk;
        if (i !== lastCue && at >= c) { lastCue = i; const f = $('#tcf'); f.textContent = cueTxt; f.classList.remove('show'); void f.offsetWidth; f.classList.add('show'); }
      }
    } else if (playing) { t += dt * sp / (m.nocam ? k : 1); if (t > P.T + (m.loop ? 0 : 0.5)) t = m.loop ? t - P.T : 0; }
    const tt = Math.min(t, P.T); drawCoach(g, m, tt);
    const ph = phaseAt(m, tt); if (ph !== lastPh) { lastPh = ph; $('#tc').firstChild.textContent = m.f[ph].n; view.querySelectorAll('[data-ph]').forEach(b => b.classList.toggle('on', +b.dataset.ph === ph)); }
  });
}

// ---------- progreso ----------
function prog() {
  const s = weekStats(), last = DB.hist.slice(-14), mv = MOVES.filter(m => DB.mast[m.id]).sort((a, b) => DB.mast[b.id].best - DB.mast[a.id].best);
  const opt = (k, v, l) => `<button class="chip" data-k="${k}" data-v="${v}" aria-pressed="${String(DB.set[k]) === String(v)}">${l}</button>`;
  view.innerHTML = `<section class="sec prog" style="margin-top:20px"><h1>Progreso</h1>
    <div class="kpis" style="margin-top:14px"><div><b>${DB.hist.length}</b><span>sesiones en total</span></div><div><b>${s.wk}</b><span>en los últimos 7 días</span></div><div><b>${s.streak}</b><span>${s.streak === 1 ? 'día seguido' : 'días seguidos'}</span></div><div><b>${s.stars}</b><span>estrellas</span></div></div>
    ${CINT.progHTML(DB)}
    <h2 style="margin-top:28px">Precisión por sesión</h2>${last.some(x => x.cam) ? `<div class="bars">${last.map(x => `<div style="height:${Math.max(3, Math.round((x.avg || 0) * 100))}%;background:${DISC[x.d]?.c || 'var(--red)'}" title="${x.n}"><span>${x.cam ? Math.round((x.avg || 0) * 100) : '—'}</span></div>`).join('')}</div><p style="font-size:14px;color:var(--mute)">Porcentaje medio de acierto técnico ${last.length === 1 ? 'de tu última sesión' : `de tus últimas ${last.length} sesiones`}, con el color de cada disciplina.</p>` : '<p class="empty">Acá vas a ver tu precisión cuando termines una sesión con cámara.</p>'}
    <h2 style="margin-top:28px">Dominio de técnicas</h2>${mv.length ? `<div class="mast">${mv.map(m => `<a class="r" href="#t/${m.id}" style="text-decoration:none"><div class="picto">${pic(m.id)}</div><div><b>${m.n}</b><div class="bar"><i style="width:${Math.round(DB.mast[m.id].best * 100)}%"></i></div></div><span class="num" style="text-align:right;font-size:20px">${Math.round(DB.mast[m.id].best * 100)} %</span></a>`).join('')}</div>` : '<p class="empty">Cada técnica que practiques con cámara aparece acá con tu mejor porcentaje.</p>'}
    <h2 style="margin-top:28px">Historial</h2>${DB.hist.length ? `<div style="overflow-x:auto"><table class="hist"><thead><tr><th>Fecha</th><th>Sesión</th><th class="r">Puntos</th><th class="r">Estrellas</th></tr></thead><tbody>${DB.hist.slice(-20).reverse().map(x => `<tr><td class="num">${new Date(x.ts).toLocaleDateString('es', { day: 'numeric', month: 'short' })}</td><td>${x.n}</td><td class="r num">${x.cam ? x.score : '—'}</td><td class="r"><span class="st" style="font-size:15px">${starStr(x.stars || 0)}</span></td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">Sin sesiones todavía.</p>'}
    <h2 style="margin-top:28px">Ajustes</h2><div class="set">
      <div class="row"><span>Coach</span>${opt('ch', 'kai', 'Kai')}${opt('ch', 'nia', 'Nia')}</div>
      <div class="row"><span>Coach en 3D</span>${opt('c3d', true, 'Sí')}${opt('c3d', false, 'No')}</div>
      <div class="row"><span>Casco de gallo (3D)</span>${opt('gallo', true, 'Sí')}${opt('gallo', false, 'No')}</div>
      <div class="row"><span>Guardia</span>${opt('stance', 'o', 'Diestra (izquierda adelante)')}${opt('stance', 's', 'Zurda')}</div>
      <div class="row"><span>Cámara</span>${opt('facing', 'user', 'Frontal')}${opt('facing', 'environment', 'Trasera')}</div>
      <div class="row"><span>Ritmo</span>${opt('speed', 1.35, 'Lento')}${opt('speed', 1, 'Normal')}${opt('speed', 0.8, 'Rápido')}</div>
      <div class="row"><span>Sonido</span>${opt('snd', true, 'Sí')}${opt('snd', false, 'No')}</div>
      <div class="row"><span>Voz del coach</span>${opt('voz', true, 'Sí')}${opt('voz', false, 'No')}</div>
      ${filasApp()}
      <div class="row"><span>Datos</span><button id="wipe">Borrar mi progreso</button></div>
    </div><p class="cred"><a href="creditos.html">Créditos y licencias</a></p></section>`;
  view.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k, v = b.dataset.v; DB.set[k] = v === 'true' ? true : v === 'false' ? false : isNaN(+v) ? v : +v; save(); if (k === 'ch' || k === 'c3d') paintCoachBtn(); prog(); });
  botonesApp();
  $('#wipe').onclick = e => { if (e.target.dataset.sure) { DB.hist = []; DB.best = {}; DB.mast = {}; DB.vistos = {}; save(); prog(); } else { e.target.dataset.sure = 1; e.target.textContent = 'Tocá otra vez para confirmar'; e.target.style.borderColor = 'var(--red)'; } };
}

// ---------- juego ----------
const PL = {}; const cv = $('#cv'), ctx = cv.getContext('2d'), vid = $('#vid');
const LAG = 0.15;
function playSession(s) { play({ id: s.id, title: s.n, sub: DISC[s.d].n, disc: s.d, items: s.items }); }
function setStat(id, cls, txt) { const e = $(id); e.className = 'stat ' + cls; e.querySelector('span').textContent = txt; }
function play(cfg) {
  stopAnim(); stopMetro(); ensureAudio(); VO.init().then(() => VO.loadCallouts());
  cfg.items = cfg.items.map(it => it.rest || it.d ? it : { ...it, d: cfg.disc });
  const tl = timeline(cfg.items, DB.set.speed, cfg.shadow);
  Object.assign(PL, { lastMod: null, cfg, tl, si: 0, ct: 0, run: false, paused: false, score: 0, combo: 0, mult: 1, res: [], cam: false, rec: null, recOn: false, q: null, announced: -1, t0: 0, pauseAt: 0, ready: false, overlay: '', lector: TR.crearLector() });
  $('#play').hidden = false; document.body.style.overflow = 'hidden';
  $('#pName').firstChild.textContent = cfg.title; $('#pSub').textContent = cfg.sub;
  PL.g = initStage($('#pSvg'), cfg.disc); renderTrack(); $('#hScore').textContent = '0'; $('#hCombo').textContent = 'x1'; $('#fb').innerHTML = ''; $('#pBar').style.width = '0';
  $('#play').classList.remove('nocam'); $('#gate').hidden = false; $('#gGo').textContent = 'Activar cámara'; $('#gRec').checked = false; $('#pPause').textContent = 'Pausa'; $('#pRec').setAttribute('aria-pressed', 'false');
  setStat('#sCam', '', 'Cámara apagada'); setStat('#sPose', '', 'Detector de postura sin cargar'); setStat('#sBody', '', 'Esperando verte de cuerpo entero');
  cancelAnimationFrame(PL.raf); PL.raf = requestAnimationFrame(tick);
}
async function enableCam() {
  try { await TR.startCam(vid, DB.set.facing); setStat('#sCam', 'ok', 'Cámara activa'); }
  catch (e) { setStat('#sCam', 'bad', e && e.name === 'NotAllowedError' ? 'Permiso de cámara denegado: activalo en el navegador' : 'No se pudo abrir la cámara'); return false; }
  setStat('#sPose', 'wait', 'Cargando detector de postura (unos segundos la primera vez)');
  try { await TR.loadPose(); setStat('#sPose', 'ok', 'Detector de postura listo'); PL.cam = true; }
  catch (e) { setStat('#sPose', 'bad', 'No se pudo cargar el detector: se practicará sin puntuación'); PL.cam = false; }
  return true;
}
$('#gGo').onclick = async () => {
  ensureAudio();
  if (!PL.ready) { $('#gGo').disabled = true; const ok = await enableCam(); $('#gGo').disabled = false; if (ok) { PL.ready = true; $('#gGo').textContent = '¡Empezar!'; } return; }
  PL.recOn = $('#gRec').checked; countdown();
};
$('#gX').onclick = () => closePlay();
$('#gNo').onclick = () => { ensureAudio(); TR.stopCam(); PL.cam = false; countdown(); };
function countdown() { $('#gate').hidden = true; start(); }
function start() {
  PL.run = true; PL.t0 = performance.now(); $('#play').classList.toggle('nocam', !TR.camOn());
  if (PL.recOn && PL.cam) startRec();
}
function startRec() { if (PL.rec) return; PL.rec = TR.makeRecorder(cv); if (PL.rec) { PL.rec.start(); $('#pRec').setAttribute('aria-pressed', 'true'); } }
function renderTrack() {
  const st = PL.tl.steps; $('#track').innerHTML = st.slice(PL.si, PL.si + 4).map((s, i) => s.rest && !s.prep ? `<div class="picto rest${i === 0 && PL.run ? ' now' : ''}"><span>Pausa</span></div>` : `<div class="picto${i === 0 && PL.run ? ' now' : ''}">${pic(s.id)}</div>`).join('');
}
function resize() { const r = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
function popGrade(g, msg) {
  const e = $('#grade'); e.className = 'grade ' + g[2]; e.textContent = g[0]; void e.offsetWidth; e.classList.add('show');
  $('#fb').innerHTML = msg ? `<span>${msg}</span>` : ''; SFX[g[2]]?.(); if (DB.set.voz) VO.callout(g[2] === 'f' ? 'again' : g[2]); PL.overlay = g[0]; PL.overlayT = performance.now();
}
function finalize(h, s) {
  h.done = true;
  if (!PL.cam) { PL.res.push({ id: s.id, s: null }); return; }
  let sc = h.hold ? (h.cnt ? h.sum / h.cnt : null) : (h.best ? h.best.s : null), msg;
  if (sc == null) { sc = 0; msg = 'No te veo bien: entrá de cuerpo entero en el cuadro'; }
  else { const w = h.hold ? h.last?.worst : h.best.worst; msg = sc < 0.85 && w ? w.m : ''; }
  const g = TR.grade(sc);
  PL.combo = g[2] === 'p' || g[2] === 'b' ? PL.combo + 1 : 0;
  PL.mult = PL.combo >= 8 ? 3 : PL.combo >= 5 ? 2 : PL.combo >= 3 ? 1.5 : 1;
  PL.score += Math.round(g[1] * PL.mult);
  $('#hScore').textContent = PL.score; $('#hCombo').textContent = 'x' + PL.mult;
  PL.res.push({ id: s.id, s: sc, g: g[2], msg });
  popGrade(g, msg);
}
function voice(key, txt) { if (!DB.set.voz) return; if (!(key && VO.callout(key))) say(txt); }
function sayName(nm) { if (!nm) return; if (nm.keys) sayCombo(nm.keys); else voice(nm.key, nm.txt); }
// combinación: cada técnica con la voz del coach, una tras otra; si falta alguna, la voz del teléfono dice la combinación entera
function sayCombo(ids) { if (!DB.set.voz) return; if (!VO.callout(ids[0])) { say(ids.map(x => M[x].n).join(', ')); return; } ids.slice(1).forEach((id, i) => setTimeout(() => VO.callout(id), (i + 1) * 640)); }
function announceMod(mod) {
  const last = mod.i === mod.n - 1 && mod.n > 2;
  voice(last ? 'last' : 'd_' + mod.d, last ? 'Último módulo' : 'Ahora, ' + DISC[mod.d].n);
}
function modFlash(mod) {
  const e = $('#mf'); if (!e) return;
  e.innerHTML = `<small>Módulo ${mod.i + 1} de ${mod.n} · ${DISC[mod.d].n}</small>${esc(mod.name)}`; e.style.background = DISC[mod.d].c;
  e.classList.remove('show'); void e.offsetWidth; e.classList.add('show');
}
function tick(now) {
  if ($('#play').hidden) return;
  PL.raf = requestAnimationFrame(tick); resize();
  const live = TR.camOn(); let lms = null;
  if (live && PL.cam !== null) { const d = TR.detectAll(vid, now); lms = d && d.l; PL.lector.lee(lms, d && d.w, vid.videoWidth || 640, vid.videoHeight || 480, now / 1000); }
  if (PL.run && !PL.paused) PL.ct = (now - PL.t0) / 1000;
  const steps = PL.tl.steps, ct = PL.ct;
  if (PL.run) while (PL.si < steps.length - 1 && ct >= steps[PL.si + 1].t0) PL.si++;
  const st = steps[PL.si], lt = PL.run ? (ct - st.t0) / st.k : 0;
  if (st.d && st.d !== PL.g.dataset.disc) PL.g = initStage($('#pSvg'), st.d);
  drawCoach(PL.g, st.m, st.rest ? 0 : Math.max(0, Math.min(lt, prep(st.m).T)));
  if (PL.run && PL.announced !== PL.si) {
    PL.announced = PL.si; const prev = steps[PL.si - 1];
    if (st.mod && st.mod !== PL.lastMod && !st.rest) { PL.lastMod = st.mod; modFlash(st.mod); }
    PL.ev = {}; $('#count').textContent = '';
    if (st.rest) {
      $('#pName').firstChild.textContent = st.prep ? 'Preparate' : 'Descanso'; renderTrack();
      if (!st.prep) voice('rest', 'Descanso');
      else {
        // al empezar un módulo nuevo se anuncia la disciplina y luego el ejercicio; si no, solo el ejercicio
        const lastNonRest = steps.slice(0, PL.si).reverse().find(x => !x.rest);
        if (st.mod && st.mod.i > 0 && lastNonRest && lastNonRest.mod !== st.mod) { announceMod(st.mod); PL.ev.name = false; }
        else { sayName(st.nm); PL.ev.name = true; }
      }
    } else {
      $('#pName').firstChild.textContent = st.m.n; $('#pSub').textContent = st.lab; renderTrack();
      if (st.m.loop && !fx('tic', 0.7)) tone(1200, 0.05, 'square', 0.1);
      // una vez dicho el nombre, se cuentan las repeticiones; en sombra se anuncia cada combinación
      if (st.sh) { if (!st.combo || st.combo[0] === st.id) sayCombo(st.combo || [st.id]); }
      else if (!st.m.loop && (!st.combo || st.combo[0] === st.id)) voice('c' + (st.rep + 1), String(st.rep + 1));
    }
  }
  if (PL.run && st.rest) {
    const rem = st.t0 + st.T - ct, ev = PL.ev || (PL.ev = {});
    if (!st.prep && st.mod && rem <= 6.2 && !ev.mod) { ev.mod = true; announceMod(st.mod); }
    if (!ev.name && rem <= (st.prep ? PREP - 1.5 : 4.4)) { ev.name = true; sayName(st.nm); }
    for (const n of [3, 2, 1]) if (rem <= n && !ev['n' + n]) { ev['n' + n] = true; if (!fx('cuenta', 0.7, n === 1 ? 1.335 : 1)) tone(n === 1 ? 880 : 660, 0.12, 'square', 0.15); }
    $('#count').textContent = rem <= (st.prep ? PREP : 5) ? Math.max(1, Math.ceil(rem)) : '';
  } else if (PL.run && PL.ev && PL.ev.n1 && !PL.ev.go) { PL.ev.go = true; $('#count').textContent = ''; }
  if (PL.run && st.rest) $('#pSub').textContent = `${st.prep ? 'Ahora' : 'Sigue'}: ${st.nm ? st.nm.txt : st.m.n} · ${Math.min(Math.ceil(st.T), Math.max(0, Math.ceil(st.t0 + st.T - Math.max(0, ct))))} s`;
  if (PL.run && !PL.paused) {
    const vw = vid.videoWidth || 640, vh = vid.videoHeight || 480, south = DB.set.stance === 's'; let q = null;
    for (let i = Math.max(0, PL.si - 2); i <= Math.min(steps.length - 1, PL.si + 1); i++) {
      const s = steps[i];
      for (const h of s.hits) {
        if (h.done) continue;
        if (!h.beat && ct >= h.at) { h.beat = true; kick(); }
        if (h.hold) {
          const a = s.t0 + 0.6 * s.k, b = s.t0 + s.T - 0.3;
          if (ct >= a && ct <= b) { if (lms) { const r = PL.lector.puntua(s.id, h.c, vw, vh, south); if (r) { h.sum += r.s; h.cnt++; h.last = r; q = r.s; } } }
          else if (ct > b) finalize(h, s);
        } else {
          const c0 = h.at + LAG, hw = (s.m.d.includes('ca') || s.m.d.includes('fu') ? 0.6 : 0.45) * Math.max(1, s.k);
          if (Math.abs(ct - c0) <= hw) { if (lms) { const r = PL.lector.puntua(s.id, h.c, vw, vh, south); if (r) { q = r.s; if (!h.best || r.s > h.best.s) h.best = r; } } }
          else if (ct > c0 + hw) finalize(h, s);
        }
      }
    }
    PL.q = q;
    $('#pBar').style.width = Math.min(100, (ct / PL.tl.T) * 100) + '%';
    if (ct > PL.tl.T + 0.8) { finish(); return; }
  }
  if (live) {
    TR.drawCam(ctx, vid, lms, DB.set.facing === 'user', PL.q);
    if (!PL.run) { const v = TR.bodyVisible(lms); if (v > 0.6) setStat('#sBody', 'ok', 'Te veo de cuerpo entero'); else if (lms) setStat('#sBody', 'wait', 'Alejate un poco: necesito verte de pies a cabeza'); }
    if (PL.rec) { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, cv.width, 54 * (cv.width / 600)); ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(28 * cv.width / 600)}px Barlow, sans-serif`; ctx.fillText(`${PL.cfg.title}   ${PL.score} pts   ${st.m.n}${PL.overlay && now - PL.overlayT < 700 ? '   ' + PL.overlay : ''}`, 12, 38 * (cv.width / 600)); ctx.restore(); }
  } else {
    ctx.fillStyle = '#16131b'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.fillStyle = '#8f8899'; ctx.textAlign = 'center'; ctx.font = `600 ${Math.round(cv.width / 26)}px Barlow, sans-serif`;
    ctx.fillText(PL.run ? 'Modo práctica: seguí al coach' : 'Cámara apagada', cv.width / 2, cv.height / 2); ctx.textAlign = 'start';
  }
}
$('#pPause').onclick = () => { if (!PL.run) return; if (PL.paused) { PL.t0 += performance.now() - PL.pauseAt; PL.paused = false; $('#pPause').textContent = 'Pausa'; } else { PL.paused = true; PL.pauseAt = performance.now(); $('#pPause').textContent = 'Seguir'; } };
$('#pRec').onclick = async () => { if (!TR.camOn()) { $('#fb').innerHTML = '<span>Activá la cámara para grabar</span>'; return; } if (PL.rec) return; if (PL.run) startRec(); else { $('#gRec').checked = !$('#gRec').checked; $('#pRec').setAttribute('aria-pressed', $('#gRec').checked); } };
$('#pFlip').onclick = async () => { DB.set.facing = DB.set.facing === 'user' ? 'environment' : 'user'; save(); if (TR.camOn()) { try { await TR.startCam(vid, DB.set.facing); } catch (e) { setStat('#sCam', 'bad', 'No se pudo cambiar de cámara'); } } };
$('#pX').onclick = async () => { closePlay(); if (PL.rec) { try { await PL.rec.stop(); } catch (e) {} PL.rec = null; } };
function closePlay() { PL.run = false; cancelAnimationFrame(PL.raf); TR.stopCam(); $('#play').hidden = true; document.body.style.overflow = ''; try { speechSynthesis.cancel(); } catch (e) {} route(); }

async function finish() {
  PL.run = false; cancelAnimationFrame(PL.raf);
  let blob = null; if (PL.rec) { try { blob = await PL.rec.stop(); } catch (e) {} PL.rec = null; }
  TR.stopCam(); $('#play').hidden = true; if (DB.set.voz) VO.callout('end');
  const scored = PL.res.filter(r => r.s != null), avg = scored.length ? scored.reduce((a, r) => a + r.s, 0) / scored.length : 0, stars = PL.cam ? TR.stars(avg) : 0;
  const cnt = { p: 0, b: 0, o: 0, f: 0 }; scored.forEach(r => cnt[r.g]++);
  const per = {}; PL.res.forEach(r => { const o = per[r.id] || (per[r.id] = { n: 0, sum: 0, k: 0, msgs: {} }); o.n++; if (r.s != null) { o.sum += r.s; o.k++; if (r.msg) o.msgs[r.msg] = (o.msgs[r.msg] || 0) + 1; } });
  const c = PL.cfg;
  DB.hist.push({ ts: Date.now(), id: c.id, n: c.title, d: c.disc, score: PL.score, avg: PL.cam ? avg : 0, stars, reps: PL.res.length, cam: PL.cam });
  if (PL.cam) {
    if (!DB.best[c.id] || PL.score > DB.best[c.id].score) DB.best[c.id] = { score: PL.score, stars };
    Object.entries(per).forEach(([id, o]) => { if (!o.k) return; const a = o.sum / o.k, mm = DB.mast[id] || { best: 0, n: 0 }; DB.mast[id] = { best: Math.max(mm.best, a), last: a, n: mm.n + o.n }; });
  }
  save();
  const cn = c.examen != null ? CINT.rendido(DB, save, c.examen, { cam: PL.cam, avg, medidos: PL.res.filter(r => r.s != null && !r.msg?.startsWith('No te veo')).length, total: PL.res.length }) : null;
  const url = blob ? URL.createObjectURL(blob) : null, ext = blob && /mp4/.test(blob.type) ? 'mp4' : 'webm';
  const lead = Object.keys(per)[0] || (PL.tl.steps.find(x => !x.rest) || PL.tl.steps[0]).id;
  $('#resIn').innerHTML = `<div class="big"><div class="picto">${pic(lead)}</div><div><p style="margin:0;color:var(--mute);font-weight:600">${c.title}, ${c.sub}</p><div class="score">${PL.cam ? PL.score : PL.res.length}<span style="font-size:22px;margin-left:6px">${PL.cam ? 'puntos' : 'repeticiones'}</span></div>${PL.cam ? `<div class="stars" aria-label="${stars} de 5 estrellas">${starStr(stars)}</div><p style="margin:4px 0 0">Precisión técnica media: <b class="num">${Math.round(avg * 100)} %</b></p>` : '<p style="margin:4px 0 0">Sesión sin cámara: no hay puntuación, pero cuenta para tu racha.</p>'}</div></div>
    ${PL.cam ? `<div class="counts"><div style="background:#35e0ff"><b>${cnt.p}</b><span>Perfecto</span></div><div style="background:#f5b82e"><b>${cnt.b}</b><span>Bien</span></div><div style="background:#ff9a3d"><b>${cnt.o}</b><span>OK</span></div><div style="background:#ff6b5f"><b>${cnt.f}</b><span>Fallo</span></div></div>` : ''}
    <h2>Por técnica</h2><div class="per">${Object.entries(per).map(([id, o]) => { const tip = Object.entries(o.msgs).sort((a, b) => b[1] - a[1])[0]; return `<a class="r" href="#t/${id}" style="text-decoration:none"><div class="picto">${pic(id)}</div><div><b>${M[id].n}</b><small>${o.k ? (tip ? 'A corregir: ' + tip[0] : 'Técnica limpia en todas las repeticiones') : o.n + ' repeticiones'}</small></div><span class="num" style="text-align:right;font-size:22px">${o.k ? Math.round(o.sum / o.k * 100) + ' %' : '—'}</span></a>`; }).join('')}</div>
    ${url ? `<h2>Tu video</h2><video src="${url}" controls playsinline></video>` : ''}<div class="row"><button class="btn" id="edShare">${url ? 'Editar y compartir en redes' : 'Crear tarjeta para redes'}</button>${url ? `<a class="btn alt" href="${url}" download="martiall-${new Date().toISOString().slice(0, 10)}.${ext}">Descargar</a>` : ''}</div>
    ${(() => { const cl = claseFor([...Object.keys(per), ...PL.tl.steps.map(x => x.id).filter(x => typeof x === 'string')]); return cl ? `<a class="clPromo" id="resTut" href="#clase/${cl.id}"><b>Mirá el tutorial del coach</b><span>${cl.title}: te lo explica con su voz, paso a paso, para que la próxima te salga mejor.</span></a>` : ''; })()}
    <div class="row"><button class="btn" id="again">Repetir</button><button id="back">Volver</button></div>`;
  $('#res').hidden = false; $('#res').scrollTop = 0; document.body.style.overflow = 'hidden';
  // el certificado se abre en la app: al ir a verlo se cierra esta pantalla
  $('#resIn').onclick = cn ? e => { if (e.target.closest('[data-cnver]')) { $('#res').hidden = true; document.body.style.overflow = ''; if (url) URL.revokeObjectURL(url); } } : null;
  if (cn) {
    $('#resIn').insertAdjacentHTML('afterbegin', cn.html);
    cn.despues($('#resIn'));
  }
  const rt = $('#resTut'); if (rt) rt.onclick = () => { $('#res').hidden = true; document.body.style.overflow = ''; if (url) URL.revokeObjectURL(url); };
  $('#again').onclick = () => { $('#res').hidden = true; play(c); };
  $('#back').onclick = () => { $('#res').hidden = true; document.body.style.overflow = ''; if (url) URL.revokeObjectURL(url); route(); };
  $('#edShare').onclick = () => studio({ blob, title: c.title, data: { kind: 'entreno', disc: c.disc, discName: DISC[c.disc]?.n, color: DISC[c.disc]?.c, score: PL.cam ? PL.score : 0, reps: PL.res.length, stars: PL.cam ? stars : 0 } });
  if (stars >= 4 || cn?.nuevo) { SFX.p(); }
}

$('.brand svg').outerHTML = LOGO; paintCoachBtn(); paintBadge(); VO.init().then(() => { if (location.hash.startsWith('#t/')) route(); }); route();
CINT.pendientes(DB, save);   // cinturones ganados sin conexión: se anotan en Stellar al volver
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // al volver a la app se busca si hay versión nueva; si la hay, se recarga sola, salvo en pleno entrenamiento o con un video en marcha
  const habia = !!navigator.serviceWorker.controller; let nueva = false;
  const quieto = () => $('#play').hidden && ![...document.querySelectorAll('video')].some(v => !v.paused);
  const cambia = () => { if (nueva && quieto()) { nueva = false; location.reload(); } };
  navigator.serviceWorker.register('./sw.js').then(r => { document.addEventListener('visibilitychange', () => { if (!document.hidden) { r.update().catch(() => {}); cambia(); } }); }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia) { nueva = true; cambia(); } });
}
