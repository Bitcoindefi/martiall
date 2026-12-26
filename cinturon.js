// Cinturones: la parte que se ve. Las reglas están en cinturones.js y el certificado en Stellar lo anota /api/cinturon.
// Cada tramo de "Tu camino" termina en un cinturón: se rinde un examen con cámara y, al aprobar, queda un certificado
// que cualquiera puede comprobar en Stellar testnet con el link (#certificado/...).
import { CINTURONES, C, UMBRAL, HORIZON, VISOR, deTramo, examen, estado, siguiente, ganado, nota, certificado, certValido, txValida, cuentaValida, aLink, deLink, comprobar } from './cinturones.js';

const CSS = `.cnT{display:flex;gap:6px;margin:10px 0 14px}.cnT span{flex:1;height:10px;border-radius:5px;background:rgba(127,127,127,.28)}.cnT span.on{background:var(--c);box-shadow:inset 0 0 0 1px rgba(0,0,0,.25)}
.cnN{display:flex;gap:12px;align-items:center;margin:0 0 14px;padding:12px;border-radius:16px;background:rgba(127,127,127,.16)}.cnN svg{width:64px;height:40px;flex:none}.cnN div{flex:1;min-width:0}.cnN b{display:block;font-size:17px}.cnN small{display:block;opacity:.85;font-size:14px}
.cnN.cerrado{opacity:.6}.cnN button{flex:none;background:var(--gold);border-color:var(--gold);color:#17151c}.cnN a{color:inherit;font-weight:600}
.cnF{margin:0 0 16px;padding:16px;border-radius:18px;background:var(--soft);text-align:center}.cnF svg{width:150px;height:92px;display:block;margin:0 auto 6px}.cnF.ok svg{animation:cnPop .6s cubic-bezier(.2,1.6,.4,1)}
.cnF h2{margin:0 0 4px}.cnF p{margin:4px 0}.cnF .cnE{font-weight:600}.cnF .row{justify-content:center;margin-top:10px}.cnF code,.cnV code{font:600 13px/1.3 ui-monospace,monospace;word-break:break-all}
@keyframes cnPop{from{transform:scale(.4) rotate(-8deg);opacity:0}to{transform:none;opacity:1}}@media (prefers-reduced-motion:reduce){.cnF.ok svg{animation:none}}
.cnL{display:grid;gap:8px}.cnL .r{display:flex;gap:12px;align-items:center;padding:10px 12px;border-radius:14px;background:var(--soft)}.cnL svg{width:56px;height:34px;flex:none}.cnL .r>div{flex:1;min-width:0}.cnL b{display:block}.cnL small{color:var(--mute)}.cnL a{font-weight:600}
.cnV{max-width:520px}.cnV .cnF{margin-top:14px}.cnV dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 14px;margin:14px 0}.cnV dt{color:var(--mute)}.cnV dd{margin:0;font-weight:600}
.cnV .est{padding:12px 14px;border-radius:14px;font-weight:600;background:var(--soft)}.cnV .est.si{background:#12805c;color:#fff}.cnV .est.no{background:#b3261e;color:#fff}`;
function estilos() { if (document.getElementById('cnCss')) return; const s = document.createElement('style'); s.id = 'cnCss'; s.textContent = CSS; document.head.appendChild(s); }

// el dibujo: una cinta con su nudo y las dos puntas, del color del cinturón (gris si todavía no se ganó)
export function dibujo(id, on = true) {
  const c = C[id], f = on ? c.color : '#8a8590', b = on && c.id === 'negro' ? '#5d5866' : 'rgba(0,0,0,.35)';
  return `<svg viewBox="0 0 150 92" aria-hidden="true"><g fill="${f}" stroke="${b}" stroke-width="2.5" stroke-linejoin="round"><rect x="4" y="22" width="142" height="24" rx="6"/><path d="M64 44 46 86l16 2 14-36zM86 44l18 42-16 2-14-36z"/><rect x="60" y="16" width="30" height="36" rx="8"/></g></svg>`;
}
const fecha = f => new Date(f + 'T12:00:00Z').toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
const corta = t => t.slice(0, 8) + '…' + t.slice(-6);
const link = (cert, tx) => `${location.origin}${location.pathname}#certificado/${aLink(cert, tx)}`;
const guardado = (DB, id) => { const g = DB.cint && DB.cint[id]; return g && certValido(g.cert) ? { ...g, tx: txValida(g.tx) ? g.tx : null } : null; };
const limpio = DB => Object.fromEntries(CINTURONES.map(c => [c.id, guardado(DB, c.id)]).filter(x => x[1]));

// ---------- en "Tu camino" ----------
export function tiraHTML(DB) {
  estilos(); const g = limpio(DB), n = Object.keys(g).length;
  return `<div class="cnT" role="img" aria-label="${n} de ${CINTURONES.length} cinturones">${CINTURONES.map(c => `<span class="${g[c.id] ? 'on' : ''}" style="--c:${c.color}"></span>`).join('')}</div>`;
}
// ids: los videos del tramo; vistos: cuáles ya se vieron (para decir cuánto falta, no para cerrar el examen)
export function nodoHTML(k, DB, ids) {
  const c = deTramo(k); if (!c) return '';
  estilos(); const g = limpio(DB), e = estado(k, g), V = DB.vistos || {}, faltan = ids.filter(i => !V[i]).length;
  if (e === 'certificado' || e === 'pendiente') return `<div class="cnN">${dibujo(c.id)}<div><b>${c.n}</b><small>${e === 'certificado' ? 'Certificado en Stellar' : 'Ganado. Falta anotarlo en Stellar'} · ${g[c.id].cert.precision} %</small></div><a href="#certificado/${aLink(g[c.id].cert, g[c.id].tx)}">Ver</a></div>`;
  if (e === 'abierto') return `<div class="cnN">${dibujo(c.id, false)}<div><b>${c.n}</b><small>${faltan ? `Te ${faltan === 1 ? 'falta 1 video' : `faltan ${faltan} videos`} de este tramo. Si ya lo sabés, rendí igual.` : 'Viste todo el tramo. Rendí el examen con la cámara.'}</small></div><button data-examen="${k}">Rendir</button></div>`;
  return `<div class="cnN cerrado">${dibujo(c.id, false)}<div><b>${c.n}</b><small>Se abre cuando ganes el ${deTramo(siguiente(g)).n.toLowerCase()}.</small></div></div>`;
}
// lo que app.js le pasa a play(): un minuto de las técnicas del tramo
export function sesion(k, ids, M) {
  const c = deTramo(k), items = c ? examen(k, ids, M) : [];
  return items.length ? { id: 'examen-' + c.id, title: 'Examen: ' + c.n.toLowerCase(), disc: 'mt', items, examen: k } : null;
}

// ---------- al terminar el examen ----------
// r: { cam, avg, medidos, total }. Si aprobó, guarda el cinturón con su certificado y devuelve el cartel del festejo
export function rendido(DB, save, k, r) {
  estilos(); const c = deTramo(k), g = limpio(DB); if (!c) return null;
  const n = nota(r), pct = Math.round((r.avg || 0) * 100);
  if (!n.ok) {
    const por = n.por === 'sin-camara' ? 'El examen se rinde con la cámara prendida, porque es la que mide cada golpe.' : n.por === 'pocos' ? 'La cámara te perdió en varios golpes. Alejate hasta entrar de cuerpo entero y probá otra vez.' : `Llegaste a ${pct} % de precisión y el examen se aprueba con ${Math.round(UMBRAL * 100)} %.`;
    return { ok: false, html: `<div class="cnF">${dibujo(c.id, false)}<h2>Todavía no</h2><p>${por}</p><p>Podés rendirlo las veces que quieras.</p></div>`, despues() {} };
  }
  if (estado(k, g) !== 'abierto') return { ok: true, html: '', despues() {} };   // ya lo tenía: no se emite otro certificado
  DB.cint = { ...g, [c.id]: { ts: Date.now(), cert: certificado(k, r.avg), tx: null } }; save();
  return { ok: true, nuevo: c.id, html: `<div class="cnF ok" data-cn="${c.id}">${dibujo(c.id)}<h2>¡${c.n}!</h2><p>Aprobaste el examen con ${pct} % de precisión.</p><p class="cnE" data-cne>Anotando tu certificado en Stellar…</p><div class="row" data-cnb></div></div>`,
    despues(root) { pinta(root.querySelector('[data-cn]'), DB, save, c.id); } };
}
async function pinta(caja, DB, save, id) {
  if (!caja) return; const e = caja.querySelector('[data-cne]'), b = caja.querySelector('[data-cnb]');
  const r = await certificar(DB, save, id), g = guardado(DB, id); if (!g || !caja.isConnected) return;
  if (g.tx) e.innerHTML = `Certificado en Stellar testnet: <code>${corta(g.tx)}</code>`;
  else e.textContent = r === 'sin-emisor' ? 'El cinturón es tuyo. El certificado en Stellar todavía no está prendido en este sitio.' : 'El cinturón es tuyo. No se pudo anotar en Stellar ahora: se prueba de nuevo cuando vuelvas.';
  b.innerHTML = `<a class="btn alt" href="#certificado/${aLink(g.cert, g.tx)}" data-cnver>Ver certificado</a>${g.tx ? '<button class="btn" data-cnshare>Compartir</button>' : ''}`;
  const s = b.querySelector('[data-cnshare]'); if (s) s.onclick = () => compartir(g, s);
}
async function compartir(g, boton) {
  const url = link(g.cert, g.tx), title = `${C[g.cert.cinturon].n} en Martiall`, text = `Gané el ${C[g.cert.cinturon].n.toLowerCase()} en Martiall. El certificado se puede comprobar en Stellar.`;
  try { if (navigator.share) { await navigator.share({ title, text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); boton.textContent = 'Link copiado'; } catch (e) { boton.textContent = 'No se pudo copiar'; }
}

// ---------- hablar con el servidor ----------
let enCurso = {};
// devuelve 'ok', 'sin-emisor' (el sitio no tiene cuenta emisora) u otro motivo; nunca tira
export function certificar(DB, save, id) {
  const g = guardado(DB, id); if (!g) return Promise.resolve('nada'); if (g.tx) return Promise.resolve('ok');
  return enCurso[id] || (enCurso[id] = (async () => {
    try {
      const r = await fetch('api/cinturon', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cert: g.cert }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok && txValida(j.tx) && guardado(DB, id)) { DB.cint[id] = { ...DB.cint[id], tx: j.tx, emisor: cuentaValida(j.emisor) ? j.emisor : null }; save(); return 'ok'; }
      return j.por || 'error';
    } catch (e) { return 'red'; } finally { delete enCurso[id]; }
  })());
}
// al abrir la app: lo que quedó sin anotar se intenta de nuevo, sin molestar
export function pendientes(DB, save) { if (navigator.onLine === false) return; for (const c of CINTURONES) { const g = guardado(DB, c.id); if (g && !g.tx) certificar(DB, save, c.id); } }

// ---------- en Progreso ----------
export function progHTML(DB) {
  estilos(); const g = limpio(DB), l = CINTURONES.filter(c => g[c.id]);
  return `<h2 style="margin-top:28px">Tus cinturones</h2>${l.length ? `<div class="cnL">${l.map(c => { const x = g[c.id]; return `<div class="r">${dibujo(c.id)}<div><b>${c.n}</b><small>${fecha(x.cert.fecha)} · ${x.cert.precision} % · ${x.tx ? 'certificado en Stellar' : 'falta anotarlo en Stellar'}</small></div><a href="#certificado/${aLink(x.cert, x.tx)}">Ver</a></div>`; }).join('')}</div>` : '<p class="empty">Cada tramo de Tu camino termina en un cinturón. Lo ganás rindiendo un examen de un minuto con la cámara, y queda certificado en Stellar.</p>'}`;
}

// ---------- la página del certificado: #certificado/<link> ----------
// La abre cualquiera, con o sin Martiall instalado. Recalcula la huella y la compara con lo que dice Stellar
export async function pagina(view, dato) {
  estilos(); const d = deLink(dato || '');
  if (!d) { view.innerHTML = '<section class="sec cnV" style="margin-top:20px"><h1>Certificado</h1><p class="empty">Este link no es un certificado de Martiall, o le falta un pedazo.</p><a class="btn alt" href="#inicio">Ir a Martiall</a></section>'; return; }
  const c = C[d.cert.cinturon];
  view.innerHTML = `<section class="sec cnV" style="margin-top:20px"><h1>Certificado</h1>
    <div class="cnF">${dibujo(c.id)}<h2>${c.n}</h2><p>Examen con cámara aprobado en Martiall.</p></div>
    <dl><dt>Precisión</dt><dd>${d.cert.precision} %</dd><dt>Fecha</dt><dd>${fecha(d.cert.fecha)}</dd><dt>Tramo</dt><dd>${d.cert.tramo} de ${CINTURONES.length}</dd><dt>Certificado</dt><dd><code>${d.cert.id}</code></dd>${d.tx ? `<dt>Transacción</dt><dd><code>${d.tx}</code></dd>` : ''}</dl>
    <p class="est" data-est>${d.tx ? 'Comprobando en Stellar…' : 'Este cinturón todavía no se anotó en Stellar.'}</p>
    <p class="mute" style="font-size:14px">La cámara del teléfono mide cada golpe y la nota sale de ahí. En Stellar queda la huella de este certificado, firmada por la cuenta de Martiall en la red de pruebas (testnet). No guarda nombre ni datos de la persona.</p>
    <div class="row">${d.tx ? `<a class="btn alt" href="${VISOR}/tx/${d.tx}" target="_blank" rel="noopener">Ver en Stellar</a>` : ''}<a class="btn" href="#inicio">Entrenar en Martiall</a></div></section>`;
  if (!d.tx) return;
  const est = view.querySelector('[data-est]'), di = (cl, t) => { if (est.isConnected) { est.className = 'est ' + cl; est.textContent = t; } };
  try {
    const [inf, tx] = await Promise.all([fetch('api/cinturon').then(r => r.json()), fetch(`${HORIZON}/transactions/${d.tx}`).then(r => r.ok ? r.json() : null)]);
    if (!inf || !inf.activo) return di('', 'Este sitio no tiene prendida la cuenta de Martiall, así que no se puede comprobar desde acá. La transacción se puede ver en Stellar.');
    const r = await comprobar(d.cert, tx, inf.emisor);
    if (r.ok) di('si', `Comprobado en Stellar: la huella coincide y la firmó Martiall${r.cuando ? ' el ' + new Date(r.cuando).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}.`);
    else di('no', r.por === 'sin-transaccion' ? 'Esa transacción no está en Stellar testnet.' : r.por === 'otro-emisor' ? 'La transacción existe, pero no la firmó la cuenta de Martiall.' : 'La transacción existe, pero su huella no es la de este certificado.');
  } catch (e) { di('', 'No se pudo consultar Stellar ahora. Probá de nuevo con conexión.'); }
}
