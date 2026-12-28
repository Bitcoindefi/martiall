import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Keypair, Account, Networks } from '@stellar/stellar-sdk';
import { CINTURONES, C, UMBRAL, deTramo, examen, estado, siguiente, nota, certificado, certValido, texto, huella, aLink, deLink, comprobar, idNuevo, txValida, soloHex } from '../cinturones.js';
import { crearCertificador, atender, Rechazo } from '../servidor/certificar.js';
import { M } from '../moves.js'; import '../moves2.js';

// los tramos de "Tu camino" se leen de app.js: si alguien suma, saca o mueve un tramo, estas pruebas lo dicen
const APP = readFileSync(new URL('../app.js', import.meta.url), 'utf8').split('\n').find(l => l.startsWith('const CAMINO = '));
const TRAMOS = JSON.parse(APP.slice('const CAMINO = '.length, -1).replaceAll("'", '"')), CAMINO = TRAMOS.map(t => t[1]);
const HOY = Date.parse('2026-12-27T15:00:00Z'), cert0 = () => certificado(0, 0.74, { ms: HOY, id: '00112233aabbccdd' });
const hex = b => Buffer.from(b).toString('hex');
// un Horizon de mentira: entrega la cuenta y se queda con lo que le mandan
function horizon({ falla = [] } = {}) {
  const h = {
    enviadas: [], seq: 100,
    async loadAccount(pk) { return new Account(pk, String(h.seq)); },
    async submitTransaction(tx) {
      const f = falla.shift();
      if (f) throw f;
      h.seq++; h.enviadas.push(tx);
      return { hash: hex(tx.hash()) };
    }
  };
  return h;
}
const malSeq = () => Object.assign(new Error('bad seq'), { response: { status: 400, data: { extras: { result_codes: { transaction: 'tx_bad_seq' } } } } });

test('hay un cinturón por tramo, con códigos de token que Stellar acepta', () => {
  assert.equal(CINTURONES.length, CAMINO.length);
  for (const c of CINTURONES) { assert.match(c.activo, /^[A-Z0-9]{1,12}$/); assert.equal(C[c.id].n, c.n); }
  assert.equal(new Set(CINTURONES.map(c => c.activo)).size, CINTURONES.length);
  assert.equal(deTramo(CINTURONES.length), null);
});

test('cada examen pide solo técnicas que la cámara sabe medir, y dura alrededor de un minuto', () => {
  CAMINO.forEach((ids, k) => {
    const it = examen(k, ids, M); assert.ok(it.length >= 2, 'tramo ' + k);
    let golpes = 0;
    for (const x of it) { const l = x.c || [x.m]; for (const id of l) { assert.ok(M[id] && M[id].hits.length, id); golpes += x.n * M[id].hits.length; } }
    assert.ok(golpes >= 8 && golpes <= 40, `tramo ${k}: ${golpes} golpes`);
  });
  assert.deepEqual(examen(0, CAMINO[0], M).map(x => x.m), ['gmt', 'jab', 'cross']);   // el calentamiento y el combo no se rinden sueltos
  assert.deepEqual(examen(0, ['calor'], M), []);
  // el examen de cada tramo va con lo que enseña: los de combinaciones encadenan golpes y el de defensa pide el bloqueo
  TRAMOS.forEach(([n, ids], k) => {
    const it = examen(k, ids, M);
    if (n.startsWith('Combinaciones')) assert.ok(it.every(x => x.c?.length === 3), n);
    if (n.startsWith('Defensa')) assert.ok(it.every(x => (x.c || [x.m]).includes('check')), n);
  });
});

test('los cinturones se ganan en orden', () => {
  assert.equal(siguiente({}), 0); assert.equal(estado(0, {}), 'abierto'); assert.equal(estado(1, {}), 'cerrado'); assert.equal(estado(9, {}), null);
  const g = { blanco: { cert: cert0(), tx: null } };
  assert.equal(estado(0, g), 'pendiente'); assert.equal(estado(1, g), 'abierto'); assert.equal(siguiente(g), 1);
  g.blanco.tx = 'ab'.repeat(32); assert.equal(estado(0, g), 'certificado');
  assert.equal(siguiente(Object.fromEntries(CINTURONES.map(c => [c.id, { cert: {} }]))), null);
});

test('el examen se aprueba con cámara, con la mayoría de los golpes medidos y 62 % de precisión', () => {
  assert.equal(UMBRAL, 0.62);
  assert.deepEqual(nota({ cam: true, avg: 0.62, medidos: 12, total: 12 }), { ok: true });
  assert.equal(nota({ cam: false, avg: 0.9, medidos: 0, total: 12 }).por, 'sin-camara');
  assert.equal(nota({ cam: true, avg: 0.61, medidos: 12, total: 12 }).por, 'precision');
  assert.equal(nota({ cam: true, avg: 0.9, medidos: 5, total: 12 }).por, 'pocos');   // la cámara lo perdió en más de la mitad
  assert.equal(nota({ cam: true, avg: 0.9, medidos: 0, total: 0 }).por, 'pocos');
});

test('el certificado no lleva datos de la persona y su huella es siempre la misma', async () => {
  const c = cert0();
  assert.deepEqual(c, { v: 1, cinturon: 'blanco', tramo: 1, precision: 74, fecha: '2026-12-27', id: '00112233aabbccdd' });
  assert.equal(texto(c), 'martiall|1|blanco|1|74|2026-12-27|00112233aabbccdd');
  assert.equal(await huella(c), 'f5904fa9e5e1b7d1a8075ebf4919ea7c950e23487249ffd32554ea67ed0426be');   // sha256sum del texto de arriba
  assert.notEqual(await huella(c), await huella({ ...c, precision: 75 }));
  assert.match(idNuevo(), /^[0-9a-f]{16}$/); assert.notEqual(idNuevo(), idNuevo());
});

test('un certificado mal armado no pasa', () => {
  const c = cert0(); assert.ok(certValido(c));
  for (const mal of [null, {}, { ...c, v: 2 }, { ...c, cinturon: 'rosa' }, { ...c, tramo: 2 }, { ...c, precision: 61 }, { ...c, precision: 101 }, { ...c, precision: 74.5 }, { ...c, fecha: '27/12/2026' }, { ...c, fecha: '2026-13-40' }, { ...c, id: 'xyz' }, { ...c, id: '<script>alert(1)' }])
    assert.equal(certValido(mal), false, JSON.stringify(mal));
});

test('el link lleva el certificado y la transacción, y uno tocado se rechaza', () => {
  const c = cert0(), tx = 'ab'.repeat(32), l = aLink(c, tx);
  assert.match(l, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(deLink(l), { cert: c, tx });
  assert.deepEqual(deLink(aLink(c, null)), { cert: c, tx: null });
  for (const mal of ['', 'hola', l.slice(0, -6), aLink({ ...c, cinturon: '<b>' }, tx), aLink(c, 'no-es-una-tx')]) assert.equal(deLink(mal), null);
  assert.ok(txValida(tx)); assert.ok(!txValida(tx.toUpperCase()));
});

test('el servidor firma una transacción de testnet con la huella en el memo y sin mover fondos', async () => {
  const par = Keypair.random(), hz = horizon(), s = crearCertificador({ secret: par.secret(), server: hz, ahora: () => HOY });
  assert.deepEqual(s.info(), { ok: true, red: 'testnet', activo: true, emisor: par.publicKey() });
  const c = cert0(), r = await s.certificar(c, 'ana'), tx = hz.enviadas[0];
  assert.equal(r.tx, hex(tx.hash())); assert.equal(r.emisor, par.publicKey()); assert.equal(r.activo, 'MTBLANCO');
  assert.equal(tx.networkPassphrase, Networks.TESTNET); assert.equal(tx.source, par.publicKey());
  assert.equal(tx.memo.type, 'hash'); assert.equal(hex(tx.memo.value), await huella(c));
  assert.deepEqual(tx.operations.map(o => o.type), ['bumpSequence']);
  assert.ok(par.verify(tx.hash(), tx.signatures[0].signature()));
  // y lo que devuelve Horizon después alcanza para comprobarlo desde cualquier lado
  const enHorizon = { successful: true, source_account: par.publicKey(), memo_type: 'hash', memo: Buffer.from(tx.memo.value).toString('base64'), created_at: '2026-12-27T15:00:05Z' };
  assert.deepEqual(await comprobar(c, enHorizon, par.publicKey()), { ok: true, cuando: '2026-12-27T15:00:05Z' });
  assert.equal((await comprobar({ ...c, precision: 99 }, enHorizon, par.publicKey())).por, 'otra-huella');
  assert.equal((await comprobar(c, enHorizon, Keypair.random().publicKey())).por, 'otro-emisor');
  assert.equal((await comprobar(c, { ...enHorizon, successful: false }, par.publicKey())).por, 'sin-transaccion');
  assert.equal((await comprobar(c, null, par.publicKey())).por, 'sin-transaccion');
});

test('el servidor rechaza lo que no corresponde', async () => {
  const par = Keypair.random(), hz = horizon(), s = crearCertificador({ secret: par.secret(), server: hz, ahora: () => HOY, tope: 2 });
  const falla = async (p, st, por) => { await assert.rejects(p, e => e instanceof Rechazo && e.status === st && e.por === por); };
  await falla(s.certificar({ ...cert0(), precision: 30 }), 400, 'certificado-invalido');
  await falla(s.certificar({ ...cert0(), fecha: '2026-11-01' }), 400, 'fecha');   // de hace más de un mes
  await falla(s.certificar({ ...cert0(), fecha: '2026-12-30' }), 400, 'fecha');   // del futuro
  await falla(crearCertificador({}).certificar(cert0()), 503, 'sin-emisor');
  await falla(crearCertificador({ secret: 'no-es-una-clave' }).certificar(cert0()), 503, 'sin-emisor');
  assert.equal(hz.enviadas.length, 0);
  // tope por conexión
  await s.certificar(cert0(), 'beto'); await s.certificar(cert0(), 'beto');
  await falla(s.certificar(cert0(), 'beto'), 429, 'muchos');
  await s.certificar(cert0(), 'caro'); assert.equal(hz.enviadas.length, 3);
  // uno ganado sin conexión hace dos semanas todavía se anota
  assert.ok((await s.certificar({ ...cert0(), fecha: '2026-12-13' }, 'dani')).tx);
});

test('si dos pedidos se pisan la secuencia, prueba una vez más; si Stellar no responde, avisa', async () => {
  const par = Keypair.random(), hz = horizon({ falla: [malSeq()] }), s = crearCertificador({ secret: par.secret(), server: hz, ahora: () => HOY });
  assert.ok((await s.certificar(cert0())).tx); assert.equal(hz.enviadas.length, 1);
  const roto = crearCertificador({ secret: par.secret(), server: horizon({ falla: [new Error('caído')] }), ahora: () => HOY });
  await assert.rejects(roto.certificar(cert0()), e => e.status === 502 && e.por === 'stellar');
});

test('la función web contesta GET y POST en JSON, sin mostrar la clave', async () => {
  const par = Keypair.random(), hz = horizon(), s = crearCertificador({ secret: par.secret(), server: hz, ahora: () => HOY });
  const pide = async (method, body) => { const res = { h: {}, setHeader(k, v) { this.h[k] = v; }, end(t) { this.t = t; } }; await atender({ method, body, headers: { 'x-forwarded-for': '9.9.9.9, 10.0.0.1' } }, res, s); return { st: res.statusCode, j: JSON.parse(res.t), txt: res.t }; };
  const g = await pide('GET'); assert.equal(g.st, 200); assert.equal(g.j.emisor, par.publicKey()); assert.ok(!g.txt.includes(par.secret()));
  const p = await pide('POST', { cert: cert0() }); assert.equal(p.st, 200); assert.ok(txValida(p.j.tx)); assert.ok(!p.txt.includes(par.secret()));
  assert.equal((await pide('POST', JSON.stringify({ cert: cert0() }))).st, 200);
  assert.deepEqual((await pide('POST', { cert: { x: 1 } })), { st: 400, j: { ok: false, por: 'certificado-invalido' }, txt: '{"ok":false,"por":"certificado-invalido"}' });
  assert.equal((await pide('POST', '{mal')).j.por, 'json');
  assert.equal((await pide('DELETE')).st, 405);
});

test('lo que sale de un link solo trae dígitos hexadecimales', () => {
  assert.equal(soloHex('00ff9a'), '00ff9a'); assert.equal(soloHex('ab"><x y=1>cd'), 'ab1cd'); assert.equal(soloHex(''), ''); assert.equal(soloHex(null), '');
  const c = cert0(), tx = 'ab'.repeat(32), d = deLink(aLink(c, tx));
  assert.deepEqual(d, { cert: c, tx }); assert.equal(deLink(aLink(c, '')).tx, null);
  assert.equal(deLink(aLink(c, tx.slice(2) + '">')), null); assert.equal(deLink(aLink({ ...c, id: 'javascript:alert(' }, tx)), null);
});
