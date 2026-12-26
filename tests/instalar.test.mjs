// Pase del progreso de Safari a la app instalada: lo copiado vuelve igual y lo que no es de Martiall no entra.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = { addEventListener() {} };
const { exporta, lee, guarda } = await import('../instalar.js');
const caja = (o = {}) => ({ o, getItem: k => o[k] ?? null, setItem(k, v) { o[k] = v; } });

test('lo copiado se pega igual', () => {
  const a = caja({ rdp: JSON.stringify({ hist: [{ n: 'Jab', stars: 3 }], runs: [], set: { ch: 'nia' } }), 'mt-pelea': '{"ganados":{"principiante":1}}', otra: 'x' }), b = caja();
  guarda(lee(exporta(a)), b);
  assert.equal(b.o.rdp, a.o.rdp); assert.equal(b.o['mt-pelea'], a.o['mt-pelea']); assert.equal(b.o.otra, undefined);
});
test('rechaza lo que no es un progreso', () => {
  for (const t of ['', 'hola', 'MARTIALL1:{', 'MARTIALL1:{}', 'MARTIALL1:{"rdp":[]}', 'MARTIALL1:{"rdp":{"hist":{}}}', 'MARTIALL1:{"rdp":{"hist":[null]}}', 'MARTIALL1:{"rdp":{"set":3}}']) assert.equal(lee(t), null, t);
});
test('no deja pasar HTML', () => {
  assert.equal(lee('MARTIALL1:{"rdp":{"hist":[{"n":"<img src=x onerror=1>"}]}}').rdp.hist[0].n, 'img src=x onerror=1');
});
