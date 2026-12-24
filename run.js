// Correr con GPS: tiempo, distancia, ritmo y recorrido. Al terminar se guarda y se puede pasar al estudio para compartir.
import { fmtPace } from './studio.js';
const $ = s => document.querySelector(s);
const hav = (a, b) => { const R = 6371e3, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r, x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const clock = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(x).padStart(2, '0'); };
let R = null;

function say(t) { try { const u = new SpeechSynthesisUtterance(t); u.lang = 'es-AR'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }
async function wake() { try { R.lock = await navigator.wakeLock?.request('screen'); } catch (e) {} }

export function routeSVG(route, col = '#e11d48') {
  if (!route || route.length < 2) return '';
  const la = route.map(p => p[0]), lo = route.map(p => p[1]), mx = Math.cos((Math.min(...la) + Math.max(...la)) / 2 * Math.PI / 180);
  const w = (Math.max(...lo) - Math.min(...lo)) * mx || 1e-9, h = (Math.max(...la) - Math.min(...la)) || 1e-9, s = 90 / Math.max(w, h);
  const pts = route.map(p => `${(5 + (p[1] - Math.min(...lo)) * mx * s + (90 - w * s) / 2).toFixed(1)},${(5 + (Math.max(...la) - p[0]) * s + (90 - h * s) / 2).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 100 100" class="route"><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${pts}" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}

// hooks: { save(run), studio(run) }
export function openRun(hooks) {
  if (R) return;
  R = { st: 'ready', sec: 0, m: 0, route: [], last: null, t0: 0, acc: 0, nextKm: 1, hooks };
  const el = document.createElement('div'); el.id = 'runv'; el.className = 'runv';
  el.innerHTML = `<header><button class="chip" id="rX">Cerrar</button><b>Correr</b><span id="rGps" class="rgps">Buscando GPS…</span></header>
    <div class="rbig"><small>Distancia</small><b id="rKm">0,00</b><small>km</small></div>
    <div class="rrow"><div><small>Tiempo</small><b id="rT">00:00</b></div><div><small>Ritmo</small><b id="rP">–</b></div></div>
    <div class="rmap" id="rMap"></div>
    <p class="rhint">Dejá la pantalla encendida mientras corrés: el teléfono no registra el recorrido con la pantalla bloqueada. Si querés video, filmá con la cámara del teléfono y después lo editás con tus datos en el Estudio.</p>
    <div class="rctl"><button class="btn" id="rGo">Empezar</button><button class="btn alt" id="rEnd" hidden>Terminar</button></div>`;
  document.body.appendChild(el); document.body.style.overflow = 'hidden';
  if (!navigator.geolocation) { $('#rGps').textContent = 'Sin GPS en este navegador'; }
  else R.watch = navigator.geolocation.watchPosition(onPos, e => { $('#rGps').textContent = e.code === 1 ? 'Permiso de ubicación denegado' : 'Sin señal de GPS'; }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  $('#rX').onclick = () => { if (R.st === 'run' || R.st === 'pause') { if (!confirmEnd()) return; } shut(); };
  $('#rGo').onclick = toggle;
  $('#rEnd').onclick = finish;
  R.tick = setInterval(() => { if (R.st !== 'run') return; R.sec = R.acc + (Date.now() - R.t0) / 1000; paint(); }, 500);
}
function confirmEnd() { const b = $('#rEnd'); if (b.dataset.sure === '1') return true; b.dataset.sure = '1'; b.hidden = false; b.textContent = 'Terminar y guardar'; $('#rX').textContent = 'Descartar'; return false; }
function toggle() {
  const b = $('#rGo');
  if (R.st === 'ready' || R.st === 'pause') { R.st = 'run'; R.t0 = Date.now(); R.last = null; b.textContent = 'Pausa'; $('#rEnd').hidden = false; wake(); if (R.sec === 0) say('Empezamos'); }
  else { R.acc = R.sec; R.st = 'pause'; b.textContent = 'Seguir'; }
}
function onPos(p) {
  const { latitude, longitude, accuracy } = p.coords, g = $('#rGps'); if (!g) return;
  g.textContent = accuracy <= 20 ? 'GPS listo' : `GPS ±${Math.round(accuracy)} m`; g.dataset.ok = accuracy <= 25 ? '1' : '0';
  if (R.st !== 'run' || accuracy > 30) return;
  const pt = [latitude, longitude], t = p.timestamp;
  if (R.last) { const d = hav(R.last.pt, pt), dt = Math.max(0.5, (t - R.last.t) / 1000); if (d < 3) return; if (d / dt > 9) return; R.m += d; }
  R.last = { pt, t }; R.route.push([+latitude.toFixed(6), +longitude.toFixed(6)]);
  if (R.m / 1000 >= R.nextKm) { say(`Kilómetro ${R.nextKm}. Ritmo ${fmtPace(R.sec, R.m / 1000).replace(':', ' minutos ').replace(' /km', ' segundos por kilómetro')}`); R.nextKm++; }
  paint();
}
function paint() {
  const km = R.m / 1000; $('#rKm').textContent = km.toFixed(2).replace('.', ','); $('#rT').textContent = clock(R.sec);
  $('#rP').textContent = fmtPace(R.sec, km); $('#rMap').innerHTML = routeSVG(R.route);
}
function finish() {
  if (R.st === 'run') R.sec = R.acc + (Date.now() - R.t0) / 1000;
  const run = { ts: Date.now(), km: +(R.m / 1000).toFixed(3), sec: Math.round(R.sec), route: R.route.filter((_, i, a) => a.length < 400 || i % Math.ceil(a.length / 400) === 0) };
  const hooks = R.hooks; shut();
  if (run.sec >= 10) hooks.save?.(run);
  showRun(run, hooks);
}
function shut() { if (!R) return; if (R.watch != null) navigator.geolocation.clearWatch(R.watch); clearInterval(R.tick); try { R.lock?.release(); } catch (e) {} R = null; $('#runv')?.remove(); document.body.style.overflow = ''; }

export function showRun(run, hooks) {
  const el = document.createElement('div'); el.id = 'runv'; el.className = 'runv';
  el.innerHTML = `<header><button class="chip" id="rX">Cerrar</button><b>Tu corrida</b><span></span></header>
    <div class="rbig"><small>${new Date(run.ts).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })}</small><b>${run.km.toFixed(2).replace('.', ',')}</b><small>km</small></div>
    <div class="rrow"><div><small>Tiempo</small><b>${clock(run.sec)}</b></div><div><small>Ritmo</small><b>${fmtPace(run.sec, run.km)}</b></div></div>
    <div class="rmap">${routeSVG(run.route) || '<p class="rhint">Sin recorrido registrado.</p>'}</div>
    <div class="rctl"><button class="btn" id="rSt">Editar y compartir</button></div>`;
  document.body.appendChild(el); document.body.style.overflow = 'hidden';
  $('#rX').onclick = () => { el.remove(); document.body.style.overflow = ''; hooks.done?.(); };
  $('#rSt').onclick = () => { el.remove(); hooks.studio?.(run); };
}
