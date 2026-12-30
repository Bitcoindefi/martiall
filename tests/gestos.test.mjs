import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs';
import { crearGestos } from '../pelea-gestos.js';
// una persona de frente en un cuadro de 1000 x 1000: nariz, hombros, codos, muñecas y cadera
function cuerpo({ li = [0.56, 0.33], ld = [0.44, 0.33], corre = 0, baja = 0, vis = 1 } = {}) {
  const l = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: vis })), p = (i, x, y) => { l[i] = { x, y, visibility: vis }; };
  p(0, 0.5 + corre, 0.25 + baja); p(11, 0.58 + corre * 0.8, 0.38 + baja); p(12, 0.42 + corre * 0.8, 0.38 + baja); p(13, 0.6, 0.48); p(14, 0.4, 0.48);
  p(15, li[0] + corre, li[1] + baja); p(16, ld[0] + corre, ld[1] + baja); p(23, 0.56, 0.68); p(24, 0.44, 0.68); return l;
}
const pasa = (g, t, n, c) => { let r; for (let i = 0; i < n; i++) { t.v += 1 / 30; r = g.lee(cuerpo(typeof c === 'function' ? c(i / n) : c), null, 1000, 1000, t.v); } return r; };
const listo = (o) => { const g = crearGestos(o), t = { v: 0 }; pasa(g, t, 45, {}); assert.ok(g.base, 'un segundo y medio en guardia calibra'); return [g, t]; };
test('sin guardia no calibra', () => { const g = crearGestos(), t = { v: 0 }; const r = pasa(g, t, 60, { li: [0.6, 0.7], ld: [0.4, 0.7] }); assert.equal(g.base, null); assert.equal(r.guardia, false); });
test('guardia, cubrirse y guardia baja se distinguen', () => { const [g, t] = listo(); assert.deepEqual(['guardia', 'cubre'].map(k => pasa(g, t, 3, {})[k]), [true, false]); assert.equal(pasa(g, t, 3, { li: [0.54, 0.27], ld: [0.46, 0.27] }).cubre, true); assert.equal(pasa(g, t, 3, { li: [0.6, 0.7] }).guardia, false); });
test('correr el tronco o agacharse es esquivar; quedarse quieto no', () => { const [g, t] = listo(); assert.equal(pasa(g, t, 10, {}).esquiva, false); assert.equal(pasa(g, t, 4, { corre: 0.11 }).esquiva, true); assert.equal(pasa(g, t, 4, {}).esquiva, false); assert.equal(pasa(g, t, 4, { corre: -0.11 }).esquiva, true); pasa(g, t, 4, {}); assert.equal(pasa(g, t, 4, { baja: 0.1 }).esquiva, true); });
test('con movimientos chicos alcanza una inclinación menor', () => { const [a, t] = listo(), [b, u] = listo({ suave: true }); assert.equal(pasa(a, t, 4, { corre: 0.07 }).esquiva, false); assert.equal(pasa(b, u, 4, { corre: 0.07 }).esquiva, true); });
test('estirar la mano adelantada es un jab y la otra un directo; zurdo al revés', () => {
  const tira = (o, mano) => { const [g, t] = listo(o), out = []; for (let i = 0; i < 5; i++) { t.v += 1 / 30; const k = [0.2, 0.6, 1, 0.6, 0.2][i], c = mano === 'l' ? { li: [0.56 + 0.34 * k, 0.33 + 0.03 * k] } : { ld: [0.44 - 0.34 * k, 0.33 + 0.03 * k] }; out.push(...g.lee(cuerpo(c), null, 1000, 1000, t.v).golpes); } return out; };
  const j = tira({}, 'l'), c = tira({}, 'r'); assert.equal(j.length, 1); assert.equal(j[0].tipo, 'jab'); assert.equal(c[0].tipo, 'cross'); assert.equal(tira({ zurdo: true }, 'r')[0].tipo, 'jab'); assert.ok(j[0].otra && j[0].q > 0.6);
});
test('un golpe con la otra mano caída puntúa menos, y un brazo que se levanta despacio no es golpe', () => {
  const [g, t] = listo(); let r = []; for (const k of [0.3, 1]) { t.v += 1 / 30; r.push(...g.lee(cuerpo({ li: [0.56 + 0.34 * k, 0.34], ld: [0.4, 0.7] }), null, 1000, 1000, t.v).golpes); } assert.equal(r[0].otra, false); const [g2, t2] = listo(); let b = []; for (const k of [0.3, 1]) { t2.v += 1 / 30; b.push(...g2.lee(cuerpo({ li: [0.56 + 0.34 * k, 0.34] }), null, 1000, 1000, t2.v).golpes); } assert.ok(b[0].q - r[0].q > 0.3);
  const [h, u] = listo(); let n = 0; for (let i = 0; i <= 60; i++) { u.v += 1 / 30; n += h.lee(cuerpo({ li: [0.56 + 0.34 * i / 60, 0.33] }), null, 1000, 1000, u.v).golpes.length; } assert.equal(n, 0);
});
test('si la cámara no te ve bien no inventa nada', () => { const [g, t] = listo(); const r = pasa(g, t, 3, { vis: 0.1 }); assert.equal(r.ok, false); assert.equal(g.lee(null, null, 1000, 1000, 9).ok, false); });
test('la esquiva dice hacia dónde: izquierda y derecha de la persona, y agachado', () => {
  const [g, t] = listo(), v = c => { const r = pasa(g, t, 4, c); pasa(g, t, 4, {}); return [r.izq, r.der, r.abajo]; };
  assert.deepEqual(v({ corre: 0.11 }), [true, false, false], 'la derecha del cuadro es tu izquierda'); assert.deepEqual(v({ corre: -0.11 }), [false, true, false]); assert.deepEqual(v({ baja: 0.1 }), [false, false, true]); assert.deepEqual(v({}), [false, false, false]);
});
test('con un ataque en camino, esquivar temprano y aguantar sigue contando', () => {
  const [g, t] = listo(); g.fija(true); assert.equal(pasa(g, t, 75, { corre: 0.11 }).izq, true, 'dos segundos y medio aguantando'); g.fija(false); assert.equal(pasa(g, t, 4, {}).esquiva, false, 'y al volver no queda corrido');
});
test('con posturas reales de MediaPipe, la esquiva del coach a su derecha se lee a la derecha desde los tres lugares', () => {
  const D = JSON.parse(fs.readFileSync(new URL('./datos/posturas.json', import.meta.url)));
  const abre = c => { const l = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 })); D.puntos.forEach((i, k) => { const [x, y, , v] = c.slice(k * 7, k * 7 + 7).map(n => n / 1000); l[i] = { x, y, visibility: v }; }); return l; };
  for (const [n, T] of Object.entries(D.tomas)) for (const mov of ['esquiva', 'idle', 'jab']) {
    const g = crearGestos(), lee = c => g.lee(abre(c), null, D.ancho, D.alto, t += 1 / D.fps); let t = 0;
    for (const c of [...T.idle, ...T.idle, ...T.idle]) lee(c);
    const r = T[mov].map(lee); assert.equal(r.filter(x => x.der).length >= 5, mov === 'esquiva', `${mov} ${n}`); assert.ok(r.every(x => !x.izq), `${mov} ${n}: nunca a la izquierda`);
  }
});
