// Cinturones: las reglas, sin pantalla. Cada tramo de "Tu camino" termina en un cinturón que se gana rindiendo un examen con cámara,
// y cada cinturón ganado tiene un certificado cuya huella (SHA-256) se anota en Stellar testnet (api/cinturon.js).
// Este archivo no toca el DOM: lo usan la app (cinturon.js), el servidor (servidor/certificar.js) y las pruebas.

// 3 estrellas: la misma vara que track.js usa para una sesión bien hecha
export const UMBRAL = 0.62;
export const RED = 'testnet';
export const HORIZON = 'https://horizon-testnet.stellar.org';
export const VISOR = 'https://stellar.expert/explorer/testnet';

// un cinturón por tramo, en orden. 'activo' es el código del token en Stellar (hasta 12 letras o números)
export const CINTURONES = [
  { id: 'blanco', n: 'Cinturón blanco', color: '#f4f1ea', tinta: '#17151c', activo: 'MTBLANCO' },
  { id: 'amarillo', n: 'Cinturón amarillo', color: '#f5c518', tinta: '#17151c', activo: 'MTAMARILLO' },
  { id: 'naranja', n: 'Cinturón naranja', color: '#f08a24', tinta: '#17151c', activo: 'MTNARANJA' },
  { id: 'verde', n: 'Cinturón verde', color: '#2e9e5b', tinta: '#fff', activo: 'MTVERDE' },
  { id: 'azul', n: 'Cinturón azul', color: '#2453c9', tinta: '#fff', activo: 'MTAZUL' },
  { id: 'marron', n: 'Cinturón marrón', color: '#7a4a24', tinta: '#fff', activo: 'MTMARRON' },
  { id: 'negro', n: 'Cinturón negro', color: '#17151c', tinta: '#fff', activo: 'MTNEGRO' }
];
export const C = Object.fromEntries(CINTURONES.map((c, k) => [c.id, { ...c, k }]));
export const deTramo = k => CINTURONES[k] || null;

// Qué se rinde en cada tramo. Los que enseñan técnicas sueltas rinden esas técnicas (las que la cámara sabe medir);
// los de combinaciones y defensa rinden combos armados con golpes que la cámara mide.
const COMBOS = {
  4: [['jab', 'cross', 'lowkick'], ['teep', 'cross', 'rkick'], ['jab', 'hook', 'lowkick']],
  5: [['jab', 'body', 'hook'], ['cross', 'liver', 'hook'], ['jab', 'elbow2', 'knee']],
  6: [['check', 'rkick'], ['check', 'cross'], ['check']]
};
const mide = (M, id) => !!M[id]?.hits?.length;
// ids: los videos del tramo; M: la biblioteca de técnicas. Devuelve los ejercicios del examen, en el formato de las sesiones
export function examen(k, ids, M) {
  const combos = (COMBOS[k] || []).filter(c => c.every(id => mide(M, id)));
  if (combos.length) return combos.map(c => c.length > 1 ? { c, n: 3 } : { m: c[0], n: 4 });
  const tec = (ids || []).filter(id => mide(M, id));
  return tec.map(m => ({ m, n: tec.length <= 3 ? 4 : 3 }));
}

// Los cinturones van en orden: el siguiente es el primero que falta
export const ganado = (cint, id) => !!cint?.[id]?.cert;
export const siguiente = cint => { const k = CINTURONES.findIndex(c => !ganado(cint, c.id)); return k < 0 ? null : k; };
export function estado(k, cint) {
  const c = deTramo(k); if (!c) return null;
  if (ganado(cint, c.id)) return cint[c.id].tx ? 'certificado' : 'pendiente';
  return siguiente(cint) === k ? 'abierto' : 'cerrado';
}

// El examen se aprueba con cámara, con la mayoría de los golpes medidos y 62 % de precisión media
export function nota({ cam, avg, medidos, total }) {
  if (!cam) return { ok: false, por: 'sin-camara' };
  if (!total || medidos < Math.max(3, Math.ceil(total * 0.6))) return { ok: false, por: 'pocos' };
  const a = Number(avg);
  if (Number.isNaN(a) || a < UMBRAL) return { ok: false, por: 'precision' };
  return { ok: true };
}

// ---------- certificado ----------
const HEX = /^[0-9a-f]+$/, DIGITOS = '0123456789abcdef';
// Vuelve a escribir un hex dígito por dígito, tomándolos de DIGITOS: lo que sale no puede traer otra cosa.
// Lo usa deLink, porque el link del certificado lo puede armar cualquiera y sus datos terminan en una dirección de Horizon.
export function soloHex(t) {
  let s = '';
  for (const ch of String(t)) s += DIGITOS[Number.parseInt(ch, 16)] || '';
  return s;
}
const hoyUTC = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 10);
export function idNuevo(rnd = b => crypto.getRandomValues(b)) { const b = rnd(new Uint8Array(8)); return [...b].map(x => x.toString(16).padStart(2, '0')).join(''); }
// Sin nombre ni mail: solo qué se aprobó, con qué precisión y cuándo, y un id al azar para que cada certificado sea único
export function certificado(k, avg, { ms = Date.now(), id = idNuevo() } = {}) {
  const c = deTramo(k);
  return { v: 1, cinturon: c.id, tramo: k + 1, precision: Math.min(100, Math.round(avg * 100)), fecha: hoyUTC(ms), id };
}
export function certValido(x) {
  if (!x || typeof x !== 'object' || x.v !== 1) return false;
  const c = C[x.cinturon]; if (!c || x.tramo !== c.k + 1) return false;
  if (!Number.isInteger(x.precision) || x.precision < Math.round(UMBRAL * 100) || x.precision > 100) return false;
  if (typeof x.fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x.fecha) || Number.isNaN(Date.parse(x.fecha + 'T00:00:00Z'))) return false;
  return typeof x.id === 'string' && x.id.length === 16 && HEX.test(x.id);
}
// El texto que se firma: siempre los mismos campos en el mismo orden, para que la huella se pueda recalcular en cualquier lado
export const texto = x => ['martiall', x.v, x.cinturon, x.tramo, x.precision, x.fecha, x.id].join('|');
export async function huella(x) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto(x))));
  return [...b].map(v => v.toString(16).padStart(2, '0')).join('');
}
export const txValida = t => typeof t === 'string' && t.length === 64 && HEX.test(t);
export const cuentaValida = g => typeof g === 'string' && /^G[A-Z2-7]{55}$/.test(g);

// ---------- el link del certificado ----------
// Lleva el certificado entero y la transacción: quien lo abre recalcula la huella y la compara con la de Stellar, sin depender de Martiall
const b64u = s => btoa(s).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const ub64 = s => atob(String(s).replaceAll('-', '+').replaceAll('_', '/'));
export const aLink = (cert, tx) => b64u(JSON.stringify([cert.v, cert.cinturon, cert.tramo, cert.precision, cert.fecha, cert.id, tx || '']));
export function deLink(s) {
  let a; try { a = JSON.parse(ub64(s)); } catch (e) { return null; }
  if (!Array.isArray(a) || a.length !== 7) return null;
  const cert = { v: a[0], cinturon: a[1], tramo: a[2], precision: a[3], fecha: a[4], id: a[5] };
  if (!certValido(cert) || (a[6] !== '' && !txValida(a[6]))) return null;
  return { cert: { ...cert, id: soloHex(cert.id) }, tx: soloHex(a[6]) || null };
}

// ---------- comprobar contra Stellar ----------
// tx: lo que devuelve Horizon en /transactions/<hash>. La huella va en el memo (en base64) y la firma la cuenta emisora de Martiall
const hexDeB64 = s => { try { return [...ub64(s)].map(ch => ch.codePointAt(0).toString(16).padStart(2, '0')).join(''); } catch (e) { return ''; } };
export async function comprobar(cert, tx, emisor) {
  if (tx?.successful !== true) return { ok: false, por: 'sin-transaccion' };
  if (!cuentaValida(emisor) || tx.source_account !== emisor) return { ok: false, por: 'otro-emisor' };
  if (tx.memo_type !== 'hash' || hexDeB64(tx.memo) !== await huella(cert)) return { ok: false, por: 'otra-huella' };
  return { ok: true, cuando: tx.created_at || null };
}
