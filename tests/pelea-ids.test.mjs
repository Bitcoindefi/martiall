import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';

test('pelea: ningún id se repite entre la escena y sus pantallas', () => {
  const ids = [...fs.readFileSync(new URL('../pelea.js', import.meta.url), 'utf8').matchAll(/\bid="([\w-]+)"/g)].map(m => m[1]);
  assert.ok(ids.includes('plEst') && ids.includes('plEstalla'));
  // plN es el número de la cuenta: lo usan dos carteles que se reemplazan entre sí, nunca están juntos
  assert.deepEqual([...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))].filter(x => x !== 'plN'), []);
});
