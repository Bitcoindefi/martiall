// La parte que se ve de los cinturones (cinturon.js), con un documento de mentira: qué muestra cada estado y qué guarda al aprobar.
import test from 'node:test'; import assert from 'node:assert/strict';
import { M } from '../moves.js'; import '../moves2.js';

const cabeza = []; let pedidos = [], responde = () => ({ ok: false, status: 503, json: async () => ({ ok: false, por: 'sin-emisor' }) });
globalThis.document = { getElementById: id => cabeza.find(x => x.id === id) || null, createElement: () => ({}), head: { appendChild: x => cabeza.push(x) } };
globalThis.location = { origin: 'https://martiall.test', pathname: '/' };
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
globalThis.fetch = async (u, o) => { pedidos.push([u, o]); return responde(); };
const CINT = await import('../cinturon.js'), { deLink, aLink, huella, certValido } = await import('../cinturones.js');

const T1 = ['calor', 'gmt', 'jab', 'cross', 'combo'], T2 = ['hook', 'upper', 'elbow', 'knee'], TX = 'cd'.repeat(32);
const base = () => { let n = 0; const DB = { vistos: {} }; return { DB, save: () => { n++; }, guardadas: () => n }; };
const bien = { cam: true, avg: 0.8, medidos: 12, total: 12 };

test('sin cinturones: el primero se puede rendir, el segundo espera, y la tira está apagada', () => {
  const { DB } = base();
  assert.equal((CINT.tiraHTML(DB).match(/class="on"/g) || []).length, 0);
  const a = CINT.nodoHTML(0, DB, T1); assert.match(a, /data-examen="0"/); assert.match(a, /faltan 5 videos/);
  assert.match(CINT.nodoHTML(1, DB, T2), /cerrado/); assert.doesNotMatch(CINT.nodoHTML(1, DB, T2), /data-examen/);
  assert.match(CINT.nodoHTML(1, DB, T2), /cinturón blanco/);
  assert.equal(CINT.nodoHTML(7, DB, []), '');
  DB.vistos = Object.fromEntries(T1.map(i => [i, 1])); assert.match(CINT.nodoHTML(0, DB, T1), /Viste todo el tramo/);
  assert.ok(cabeza.length === 1 && cabeza[0].id === 'cnCss');   // los estilos se cargan una sola vez
});

test('el examen arma una sesión que play() entiende', () => {
  const s = CINT.sesion(0, T1, M);
  assert.equal(s.examen, 0); assert.equal(s.disc, 'mt'); assert.equal(s.title, 'Examen: cinturón blanco');
  assert.deepEqual(s.items, [{ m: 'gmt', n: 4 }, { m: 'jab', n: 4 }, { m: 'cross', n: 4 }]);
  assert.equal(CINT.sesion(9, T1, M), null); assert.equal(CINT.sesion(0, ['calor'], M), null);
});

test('desaprobar no guarda nada y dice por qué', () => {
  const { DB, save, guardadas } = base();
  for (const [r, dice] of [[{ ...bien, cam: false }, /cámara prendida/], [{ ...bien, avg: 0.4 }, /40 % de precisión/], [{ ...bien, medidos: 2 }, /te perdió/]]) {
    const x = CINT.rendido(DB, save, 0, r); assert.equal(x.ok, false); assert.match(x.html, dice); assert.match(x.html, /Todavía no/);
  }
  assert.equal(DB.cint, undefined); assert.equal(guardadas(), 0);
});

test('aprobar guarda el cinturón con su certificado, y abre el siguiente', () => {
  const { DB, save, guardadas } = base(), x = CINT.rendido(DB, save, 0, bien);
  assert.ok(x.ok); assert.equal(x.nuevo, 'blanco'); assert.match(x.html, /¡Cinturón blanco!/); assert.match(x.html, /80 % de precisión/);
  assert.ok(certValido(DB.cint.blanco.cert)); assert.equal(DB.cint.blanco.cert.precision, 80); assert.equal(DB.cint.blanco.tx, null); assert.equal(guardadas(), 1);
  assert.match(CINT.nodoHTML(0, DB, T1), /Falta anotarlo en Stellar/); assert.match(CINT.nodoHTML(1, DB, T2), /data-examen="1"/);
  assert.equal((CINT.tiraHTML(DB).match(/class="on"/g) || []).length, 1);
  // rendir de nuevo uno ya ganado no emite otro certificado
  const id = DB.cint.blanco.cert.id, y = CINT.rendido(DB, save, 0, bien); assert.equal(y.html, ''); assert.equal(DB.cint.blanco.cert.id, id);
  // ni se puede saltear el orden
  assert.equal(CINT.rendido(DB, save, 3, bien).html, ''); assert.equal(DB.cint.verde, undefined);
});

test('certificar: guarda la transacción si el servidor la da, y si no queda pendiente sin romper', async () => {
  const { DB, save } = base(); CINT.rendido(DB, save, 0, bien); pedidos = [];
  assert.equal(await CINT.certificar(DB, save, 'blanco'), 'sin-emisor'); assert.equal(DB.cint.blanco.tx, null);
  assert.equal(pedidos[0][0], 'api/cinturon'); assert.deepEqual(JSON.parse(pedidos[0][1].body), { cert: DB.cint.blanco.cert });
  responde = () => { throw new Error('sin red'); }; assert.equal(await CINT.certificar(DB, save, 'blanco'), 'red');
  responde = () => ({ ok: true, json: async () => ({ ok: true, tx: 'no-es-un-hash' }) }); assert.notEqual(await CINT.certificar(DB, save, 'blanco'), 'ok'); assert.equal(DB.cint.blanco.tx, null);
  responde = () => ({ ok: true, json: async () => ({ ok: true, tx: TX, emisor: 'G' + 'A'.repeat(55) }) });
  assert.equal(await CINT.certificar(DB, save, 'blanco'), 'ok'); assert.equal(DB.cint.blanco.tx, TX);
  pedidos = []; assert.equal(await CINT.certificar(DB, save, 'blanco'), 'ok'); assert.equal(pedidos.length, 0);   // ya anotado: no se pide de nuevo
  assert.equal(await CINT.certificar(DB, save, 'negro'), 'nada');
  assert.match(CINT.nodoHTML(0, DB, T1), /Certificado en Stellar/);
  const l = CINT.nodoHTML(0, DB, T1).match(/#certificado\/([\w-]+)/)[1]; assert.deepEqual(deLink(l), { cert: DB.cint.blanco.cert, tx: TX });
  assert.match(CINT.progHTML(DB), /certificado en Stellar/); assert.match(CINT.progHTML(base().DB), /Cada tramo de Tu camino/);
});

test('al abrir la app se reintenta lo pendiente, y nada más', async () => {
  const { DB, save } = base(); CINT.rendido(DB, save, 0, bien);
  responde = () => ({ ok: true, json: async () => ({ ok: true, tx: TX }) }); pedidos = [];
  CINT.pendientes(DB, save); await new Promise(r => setTimeout(r, 5));
  assert.equal(pedidos.length, 1); assert.equal(DB.cint.blanco.tx, TX);
  pedidos = []; CINT.pendientes(DB, save); await new Promise(r => setTimeout(r, 5)); assert.equal(pedidos.length, 0);
});

test('un progreso traído de otro lado con datos raros no se dibuja ni rompe', () => {
  const DB = { vistos: {}, cint: { blanco: { cert: { v: 1, cinturon: 'blanco', tramo: 1, precision: 80, fecha: '2026-12-27', id: 'img src=x onerror' }, tx: 'x' }, rosa: { cert: {} }, amarillo: 'hola' } };
  assert.match(CINT.nodoHTML(0, DB, T1), /data-examen="0"/); assert.doesNotMatch(CINT.progHTML(DB) + CINT.tiraHTML(DB) + CINT.nodoHTML(1, DB, T2), /onerror|rosa|hola/);
});

test('la página del certificado escribe los datos del link como texto y los comprueba contra Stellar', async () => {
  // una vista de mentira: guarda el HTML y entrega un elemento por selector, para ver qué se escribió en cada uno
  const vista = () => {
    const el = {};
    return { el, innerHTML: '', querySelector: sel => { el[sel] = el[sel] || { isConnected: true, attr: {}, setAttribute(k, v) { this.attr[k] = v; } }; return el[sel]; } };
  };
  const cert = { v: 1, cinturon: 'blanco', tramo: 1, precision: 81, fecha: '2026-12-26', id: 'e2ded1d2b343ad48' }, emisor = 'G' + 'B'.repeat(55);
  const memo = Buffer.from(await huella(cert), 'hex').toString('base64');
  const enHorizon = { successful: true, source_account: emisor, memo_type: 'hash', memo, created_at: '2026-12-26T18:00:00Z' };
  let sitio = { ok: true, activo: true, emisor }, tx = enHorizon;
  responde = () => (pedidos.at(-1)[0] === 'api/cinturon' ? { ok: true, json: async () => sitio } : { ok: !!tx, json: async () => tx });

  // sin transacción: muestra el certificado y no consulta nada
  let v = vista(); pedidos = [];
  await CINT.pagina(v, aLink(cert, ''));
  assert.equal(v.el['[data-pr]'].textContent, '81 %'); assert.equal(v.el['[data-tr]'].textContent, '1 de 6'); assert.equal(v.el['[data-id]'].textContent, cert.id);
  assert.match(v.el['[data-fe]'].textContent, /2026/); assert.match(v.innerHTML, /Cinturón blanco/); assert.match(v.innerHTML, /todavía no se anotó en Stellar/);
  assert.doesNotMatch(v.innerHTML, /e2ded1d2b343ad48/); assert.equal(pedidos.length, 0);

  // con transacción: la busca en Horizon testnet y compara huella y firmante
  v = vista(); await CINT.pagina(v, aLink(cert, TX));
  assert.equal(v.el['[data-tx]'].textContent, TX); assert.equal(v.el['[data-ver]'].attr.href, 'https://stellar.expert/explorer/testnet/tx/' + TX);
  assert.equal(pedidos.at(-1)[0], 'https://horizon-testnet.stellar.org/transactions/' + TX);
  assert.equal(v.el['[data-est]'].className, 'est si'); assert.match(v.el['[data-est]'].textContent, /la huella coincide y la firmó Martiall/);

  // otra cuenta, otra huella, transacción que no existe, sitio sin cuenta emisora, sin conexión
  const dice = async (link = aLink(cert, TX)) => { const w = vista(); await CINT.pagina(w, link); return w.el['[data-est]']; };
  tx = { ...enHorizon, source_account: 'G' + 'C'.repeat(55) }; assert.match((await dice()).textContent, /no la firmó la cuenta de Martiall/);
  tx = enHorizon; assert.match((await dice(aLink({ ...cert, precision: 99 }, TX))).textContent, /su huella no es la de este certificado/);
  tx = null; let e = await dice(); assert.equal(e.className, 'est no'); assert.match(e.textContent, /no está en Stellar testnet/);
  tx = enHorizon; sitio = { ok: true, activo: false, emisor: null }; e = await dice(); assert.equal(e.className, 'est'); assert.match(e.textContent, /no tiene prendida la cuenta/);
  responde = () => { throw new Error('sin red'); }; assert.match((await dice()).textContent, /No se pudo consultar Stellar/);

  // un link roto o inventado no muestra nada suyo
  v = vista(); await CINT.pagina(v, 'PGltZyBzcmM9eD4'); assert.match(v.innerHTML, /no es un certificado de Martiall/); assert.deepEqual(v.el, {});
});
