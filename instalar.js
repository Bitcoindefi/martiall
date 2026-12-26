// Instalar Martiall en la pantalla de inicio: el cartel del navegador donde existe (Android, Chrome) y, en iPhone, los pasos con dibujos.
// En iPhone la app instalada no ve lo guardado en Safari: el progreso se lleva copiado en el portapapeles.
import { instalada, iosViejo } from './pantalla.js';
const UA = navigator.userAgent || '';
const IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
const ANDROID = /Android/i.test(UA), ENAPP = /Instagram|FBAN|FBAV|TikTok|musical_ly/.test(UA);
let cartel = null, aviso = () => {};
export function modo() {
  if (instalada()) return 'lista';
  if (ENAPP) return 'enapp';
  if (cartel) return 'cartel';
  if (IOS) return 'ios';
  return ANDROID ? 'android' : 'no';
}
export const ofrece = () => !['lista', 'no'].includes(modo());
export const esIOS = IOS;
export function alCambiar(f) { aviso = f; f(); }
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); cartel = e; aviso(); });
window.addEventListener('appinstalled', () => { cartel = null; aviso(); });

// ---------- progreso: de Safari a la app ----------
const MARCA = 'MARTIALL1:', CLAVES = ['rdp', 'mt-pelea'];
export function exporta(ls = localStorage) { const o = {}; CLAVES.forEach(k => { const v = ls.getItem(k); if (v) o[k] = JSON.parse(v); }); return MARCA + JSON.stringify(o); }
const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
// lo pegado no es de fiar: solo las claves conocidas, con la forma esperada y sin nada que pueda ser HTML
export function lee(txt) {
  const t = String(txt || '').trim(); if (!t.startsWith(MARCA)) return null;
  const limpia = (k, v) => { if (k === '__proto__') return undefined; return typeof v === 'string' ? v.replace(/[<>"]/g, '') : v; };
  let o; try { o = JSON.parse(t.slice(MARCA.length), limpia); } catch (e) { return null; }
  if (!obj(o) || !obj(o.rdp)) return null;
  const d = o.rdp;
  if (['hist', 'runs', 'plans'].some(k => k in d && !(Array.isArray(d[k]) && d[k].every(obj))) || ['best', 'mast', 'set', 'vistos'].some(k => k in d && !obj(d[k]))) return null;
  return { rdp: d, ...(obj(o['mt-pelea']) ? { 'mt-pelea': o['mt-pelea'] } : {}) };
}
export function guarda(o, ls = localStorage) { CLAVES.forEach(k => { if (o[k]) ls.setItem(k, JSON.stringify(o[k])); }); }

// ---------- ventana ----------
const CSS = `.inst{position:fixed;inset:0;z-index:60;background:rgba(15,13,19,.72);display:grid;place-items:end center;overflow:auto;padding:calc(12px + var(--sat)) 12px calc(12px + var(--sab))}
.instIn{width:min(100%,440px);background:var(--bg);color:var(--ink);border-radius:22px;padding:18px;display:grid;gap:12px}
.instIn header{display:flex;align-items:center;justify-content:space-between;gap:10px}.instIn p{margin:0}
.instDib{display:block;width:100%;height:auto;max-height:34vh;background:#f7c548;border-radius:16px}
.instN{color:var(--mute);font-size:14px;font-weight:600}.instT{font-size:20px;font-weight:700;line-height:1.25}.instS{color:var(--mute)}
.instNav{display:flex;gap:10px}.instNav>*{flex:1}.instNav :disabled{opacity:.4;cursor:default}.instIn textarea{width:100%;min-height:90px;font:16px/1.4 Barlow,sans-serif;padding:10px;border-radius:12px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink)}
@media(min-width:700px){.inst{place-items:center}}`;
function ventana(titulo) {
  if (!document.getElementById('instCss')) { const s = document.createElement('style'); s.id = 'instCss'; s.textContent = CSS; document.head.append(s); }
  const el = document.createElement('div'), antes = document.activeElement, ov = document.body.style.overflow;
  el.className = 'inst'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', titulo);
  el.innerHTML = `<div class="instIn"><header><h2>${titulo}</h2><button data-x>Cerrar</button></header><div data-c style="display:grid;gap:12px"></div></div>`;
  const tecla = e => { if (e.key === 'Escape') cierra(); }, cierra = () => { el.remove(); document.removeEventListener('keydown', tecla); document.body.style.overflow = ov; if (antes?.isConnected) antes.focus({ preventScroll: true }); };
  el.querySelector('[data-x]').onclick = cierra; el.onclick = e => { if (e.target === el) cierra(); }; document.addEventListener('keydown', tecla);
  document.body.append(el); document.body.style.overflow = 'hidden'; el.querySelector('[data-x]').focus({ preventScroll: true });
  return { c: el.querySelector('[data-c]'), cierra };
}
async function copia(b, txt) {
  const antes = b.textContent, ok = await navigator.clipboard.writeText(txt).then(() => true, () => false);
  b.textContent = ok ? 'Copiado' : 'No se pudo copiar';
  setTimeout(() => { b.textContent = antes; }, 2500);
}

// ---------- dibujos de los pasos en iPhone ----------
const T = (x, y, s, t, a = 'start', c = '#17151c', w = 600) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="${w}" text-anchor="${a}" fill="${c}" font-family="Barlow,system-ui,sans-serif">${t}</text>`;
const R = (x, y, w, h, r, f, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`;
const SH = (x, y, c = '#17151c') => `<path d="M${x - 4} ${y - 2}h-3v11h14v-11h-3M${x} ${y + 4}v-13m-4 4 4-4 4 4" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
const MAS = (x, y) => `<rect x="${x - 7}" y="${y - 7}" width="14" height="14" rx="3" fill="none" stroke="#17151c" stroke-width="2"/><path d="M${x} ${y - 4}v8m-4-4h8" stroke="#17151c" stroke-width="2"/>`;
const ACA = (x, y, w, h, r = 10) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="#d9302a" stroke-width="4"/>`;
const TEL = s => `<svg class="instDib" viewBox="0 0 320 190" aria-hidden="true"><rect x="40" y="-60" width="240" height="238" rx="26" fill="#17151c"/><rect x="47" y="-60" width="226" height="231" rx="20" fill="#fff"/>${s}</svg>`;
const fila = (y, t, ic, on) => R(62, y, 196, 32, 9, on ? '#fff' : '#f0edf3') + T(74, y + 21, 13, t) + ic(240, y + 16) + (on ? ACA(62, y, 196, 32) : ''), nada = () => '';
const DIB = [
  TEL(R(47, 0, 226, 116, 0, '#d9302a') + T(160, 68, 30, 'Martiall', 'middle', '#fff', 700) + R(60, 128, 200, 32, 16, '#ece8f0') + T(150, 149, 13, 'martiall.vercel.app', 'middle') + '<circle cx="236" cy="144" r="2.4"/><circle cx="243" cy="144" r="2.4"/><circle cx="229" cy="144" r="2.4"/>' + ACA(220, 128, 34, 32, 16)),
  TEL(fila(18, 'Compartir', SH, true) + fila(58, 'Agregar a favoritos', nada) + fila(98, 'Nueva pestaña', nada)),
  TEL(fila(8, 'Copiar', nada) + fila(48, 'Agregar a favoritos', nada) + fila(88, 'Agregar a pantalla de inicio', nada, true) + MAS(246, 104)),
  TEL(T(62, 34, 13, 'Cancelar', 'start', '#5f5a66') + R(194, 14, 64, 30, 15, '#1f6feb') + T(226, 34, 13, 'Agregar', 'middle', '#fff') + ACA(190, 10, 72, 38, 19) + '<image href="icons/icon-192.png" x="62" y="62" width="42" height="42"/>' + T(114, 88, 16, 'Martiall') + R(62, 118, 196, 34, 9, '#f0edf3') + T(74, 140, 13, 'Abrir como app web') + R(214, 125, 34, 20, 10, '#34c759') + '<circle cx="238" cy="135" r="8" fill="#fff"/>'),
  TEL(R(47, -60, 226, 231, 20, '#1f3c9a') + [[66, 16], [118, 16], [170, 16], [222, 16], [66, 78], [170, 78], [222, 78]].map(([x, y]) => R(x, y, 34, 34, 9, 'rgba(255,255,255,.28)')).join('') + '<image href="icons/icon-192.png" x="114" y="74" width="42" height="42"/>' + ACA(110, 70, 50, 50, 14) + T(135, 136, 12, 'Martiall', 'middle', '#fff'))
];
const PASOS = [
  ['Tocá los tres puntitos, al lado de la dirección.', 'Si ves el cuadradito con una flecha para arriba, tocá ese y seguí en el paso 3.'],
  ['Tocá Compartir.', 'Es el cuadradito con una flecha para arriba.'],
  ['Bajá y tocá Agregar a pantalla de inicio.', 'También puede decir "Agregar a inicio". Si no está, al final de la lista tocá Editar acciones y sumala.'],
  ['Dejá prendido Abrir como app web y tocá Agregar.', 'Si no ves esa opción, tocá Agregar igual.'],
  ['Listo. Abrí Martiall desde el ícono.', 'La primera vez te vuelve a pedir permiso para la cámara.']
];
function pasosIOS(tieneProgreso) {
  const { c, cierra } = ventana('Instalar Martiall'); let i = 0;
  const pinta = () => {
    const fin = i === PASOS.length - 1, nota = fin && iosViejo() ? ' Tu iPhone tiene un iOS anterior al 18.4: actualizalo para que la pantalla no se bloquee en la app instalada.' : '';
    c.innerHTML = `${DIB[i]}<div aria-live="polite"><p class="instN">Paso ${i + 1} de ${PASOS.length}</p><p class="instT">${PASOS[i][0]}</p><p class="instS">${PASOS[i][1]}${nota}</p></div>
      ${fin && tieneProgreso ? '<p>La app instalada arranca vacía. Copiá tu progreso acá y, adentro de la app, tocá <b>Traer mi progreso</b>.</p><button data-copia>Copiar mi progreso</button>' : ''}
      <div class="instNav"><button data-a ${i ? '' : 'disabled'}>Anterior</button><button class="btn" data-s>${fin ? 'Entendido' : 'Siguiente'}</button></div>`;
    c.querySelector('[data-a]').onclick = () => { i--; pinta(); };
    c.querySelector('[data-s]').onclick = () => { if (fin) cierra(); else { i++; pinta(); } };
    const k = c.querySelector('[data-copia]'); if (k) k.onclick = () => copia(k, exporta());
  };
  pinta();
}
export async function instalar({ tieneProgreso = false } = {}) {
  const m = modo();
  if (m === 'cartel') {
    const e = cartel; cartel = null;
    try { await e.prompt(); await e.userChoice; } catch (error_) { console.warn('instalar:', error_.message); }
    aviso(); return;
  }
  if (m === 'ios') return pasosIOS(tieneProgreso);
  const { c } = ventana('Instalar Martiall');
  if (m === 'enapp') {
    c.innerHTML = `<p>Desde acá no se puede instalar. Copiá el enlace y abrilo en ${IOS ? 'Safari' : 'Chrome'}.</p><button class="btn">Copiar el enlace</button>`;
    c.querySelector('button').onclick = e => copia(e.currentTarget, location.origin + '/');
  } else c.innerHTML = '<p>Abrí el menú del navegador (⋮ o ≡) y tocá <b>Instalar app</b> o <b>Agregar a la pantalla principal</b>. Tu progreso sigue igual.</p>';
}

// adentro de la app instalada: pegar lo copiado en Safari
export function traer({ tieneProgreso = false } = {}) {
  const { c } = ventana('Traer mi progreso');
  c.innerHTML = `<p>En Safari, abrí Martiall y en <b>Progreso</b> tocá <b>Copiar mi progreso</b>. Después volvé acá.</p>${tieneProgreso ? '<p><b>Reemplaza el progreso que ya tenés en esta app.</b></p>' : ''}
    <button class="btn" data-p>Pegar mi progreso</button><p data-m role="status"></p><textarea hidden aria-label="Progreso copiado" placeholder="Mantené apretado acá y tocá Pegar"></textarea>`;
  const m = c.querySelector('[data-m]'), ta = c.querySelector('textarea');
  const usa = t => { const o = lee(t); if (!o) { m.textContent = 'Eso no es un progreso de Martiall. Copialo de nuevo en Safari.'; return; } try { guarda(o); } catch (e) { m.textContent = 'No se pudo guardar en este teléfono.'; return; } m.textContent = 'Listo, ya está tu progreso.'; location.reload(); };
  c.querySelector('[data-p]').onclick = async () => { let t; try { t = await navigator.clipboard.readText(); } catch (e) { ta.hidden = false; ta.focus(); m.textContent = 'Pegalo en el recuadro.'; return; } usa(t); };
  ta.oninput = () => { if (ta.value.trim()) usa(ta.value); };
}
export const copiarProgreso = b => copia(b, exporta());
