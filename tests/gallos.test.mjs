// Los gallos sin navegador: las cuentas de color, las escalas de hueso y que vestir y desvestir deja al luchador como estaba.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GALLOS, matrices, filtraPixeles, escalas, visteGallo } from '../gallos.js';
import { RIVALES } from '../pelea-motor.js';

const pasa = (rgb, f) => [...filtraPixeles(new Uint8ClampedArray([...rgb, 200]), f)];

test('hay un gallo por cada rival de la pelea', () => {
  assert.deepEqual(Object.keys(GALLOS).sort(), Object.keys(RIVALES).sort());
});

test('matrices: lee los filtros en orden y saltea lo que no conoce', () => {
  assert.equal(matrices('hue-rotate(125deg) saturate(1.4) brightness(1.3)').length, 3);
  assert.equal(matrices('blur(3px) brightness(0.5)').length, 1);
  assert.equal(matrices('').length, 0);
});

test('filtraPixeles: brillo, gris y recorte, sin tocar la transparencia', () => {
  assert.deepEqual(pasa([100, 50, 200], 'brightness(0.5)'), [50, 25, 100, 200]);
  assert.deepEqual(pasa([200, 200, 200], 'brightness(2)'), [255, 255, 255, 200]);
  const g = pasa([255, 0, 0], 'grayscale(1)'); assert.equal(g[0], g[1]); assert.equal(g[1], g[2]); assert.equal(g[0], 54);
  assert.deepEqual(pasa([10, 20, 30], 'cosa(1)'), [10, 20, 30, 200]);
});

test('filtraPixeles: girar el tono 0 grados o saturar 1 no cambia el color', () => {
  assert.deepEqual(pasa([40, 90, 200], 'hue-rotate(0deg) saturate(1)'), [40, 90, 200, 200]);
});

test('filtraPixeles: el pantalón azul de origen sale rojo para Beto y verde para Niran', () => {
  const azul = [30, 60, 190];
  const beto = pasa(azul, GALLOS.principiante.filtros.Shorts), niran = pasa(azul, GALLOS.muaythai.filtros.Shorts), ramos = pasa(azul, GALLOS.boxeador.filtros.Shorts);
  assert.ok(beto[0] > beto[1] && beto[0] > beto[2], 'rojo: ' + beto);
  assert.ok(niran[1] > niran[0] && niran[1] > niran[2], 'verde: ' + niran);
  assert.ok(Math.max(...ramos.slice(0, 3)) < 40, 'negro: ' + ramos);
});

test('escalas: brazos y piernas van a los dos lados, y cuello y cabeza no heredan el ancho del torso', () => {
  const E = escalas(GALLOS.boxeador.huesos);
  assert.deepEqual(E.upperarm_l, [1.12, 1, 1.12]); assert.deepEqual(E.upperarm_r, E.upperarm_l); assert.deepEqual(E.spine_01, [1.2, 0.97, 1.2]);
  assert.ok(Math.abs(E.spine_01[0] * E.neck_01[0] - 1.05) < 1e-9); assert.ok(Math.abs(E.spine_01[0] * E.neck_01[0] * E.head[0] - 0.86) < 1e-9);
});

// un luchador de mentira: lo justo para vestirlo
class Col { constructor(r = 1, g = 1, b = 1) { this.r = r; this.g = g; this.b = b; } clone() { return new Col(this.r, this.g, this.b); } copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; } multiply(c) { this.r *= c.r; this.g *= c.g; this.b *= c.b; return this; } }
class Esc { constructor() { this.v = [1, 1, 1]; } clone() { const e = new Esc(); e.v = [...this.v]; return e; } copy(e) { this.v = [...e.v]; return this; } set(...v) { this.v = v; } }
const T = { Color: Col };
function luchador() {
  const piel = { name: 'Skin', color: new Col(0.8, 0.7, 0.6) }, tela = { name: 'Shorts', color: new Col(), map: null }, nodos = [{ isMesh: true, material: [piel, tela] }];
  for (const n of ['spine_01', 'neck_01', 'head', 'upperarm_l', 'upperarm_r', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r']) nodos.push({ isBone: true, name: n, scale: new Esc() });
  return { piel, nodos, c: { root: { traverse: f => nodos.forEach(f) } } };
}

test('visteGallo: cambia piel y huesos, y deshacer deja todo como estaba', () => {
  const L = luchador(), hueso = n => L.nodos.find(o => o.name === n), deshace = visteGallo(T, L.c, 'boxeador');
  assert.ok(Math.abs(L.piel.color.r - 0.8 * 0.55) < 1e-9); assert.deepEqual(hueso('thigh_r').scale.v, [1.1, 0.96, 1.1]);
  deshace();
  assert.deepEqual([L.piel.color.r, L.piel.color.g, L.piel.color.b], [0.8, 0.7, 0.6]);
  for (const o of L.nodos) if (o.isBone) assert.deepEqual(o.scale.v, [1, 1, 1], o.name);
});

test('visteGallo: un rival que no existe no toca nada', () => {
  const L = luchador(); visteGallo(T, L.c, 'nadie')();
  assert.equal(L.piel.color.r, 0.8);
});
