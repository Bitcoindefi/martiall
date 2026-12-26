// El material cómic sin navegador: un three de mentira alcanza para probar qué mallas viste, que la tinta se saca sola y que todo vuelve a como estaba.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createComic, cuidaRitmo } from '../comic3d.js';

class V3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; } normalize() { const l = Math.hypot(this.x, this.y, this.z) || 1; this.x /= l; this.y /= l; this.z /= l; return this; } transformDirection() { return this; } }
class Mat { constructor(o = {}) { Object.assign(this, o); this.tirado = false; } dispose() { this.tirado = true; } }
class Nodo { constructor() { this.children = []; this.parent = null; this.userData = {}; this.position = new V3(); this.quaternion = new V3(); this.scale = new V3(1, 1, 1); } add(o) { o.parent = this; this.children.push(o); } remove(o) { this.children = this.children.filter(x => x !== o); o.parent = null; } traverse(f) { f(this); [...this.children].forEach(c => c.traverse(f)); } }
class Mesh extends Nodo { constructor(g, m) { super(); this.geometry = g; this.material = m; this.isMesh = true; } }
class Skinned extends Mesh { constructor(g, m) { super(g, m); this.isSkinnedMesh = true; } bind(s) { this.skeleton = s; } }
const T = { Vector3: V3, MeshLambertMaterial: class extends Mat {}, MeshBasicMaterial: class extends Mat { constructor(o) { super(o); this.isMeshBasicMaterial = true; } }, Mesh, SkinnedMesh: Skinned, BackSide: 1 };
const geo = n => ({ attributes: { normal: {}, position: { count: n } } });

function modelo() {
  const root = new Nodo(), piel = new Mat({ name: 'Rival', map: 'textura' });
  const cuerpo = new Skinned(geo(11000), piel); cuerpo.skeleton = {}; cuerpo.bindMatrix = {};
  const vacia = new Skinned(geo(3), piel); vacia.skeleton = {}; vacia.bindMatrix = {};
  const sombra = new Mesh(geo(26), new Mat({ transparent: true }));
  root.add(cuerpo); root.add(vacia); root.add(sombra);
  return { root, piel, cuerpo, vacia, sombra };
}

test('viste: el cuerpo lleva color y tinta, las partes vacías no llevan tinta y la sombra de contacto no se toca', () => {
  const M = modelo(), v = createComic(T).viste(M.root);
  assert.notEqual(M.cuerpo.material, M.piel); assert.equal(M.cuerpo.material.map, 'textura'); assert.equal(M.cuerpo.material.toneMapped, false);
  assert.equal(M.cuerpo.material, M.vacia.material, 'un mismo material de origen da un solo material cómic');
  assert.equal(M.sombra.material.transparent, true);
  assert.equal(M.root.children.filter(o => o.userData.comicTinta).length, 1); assert.equal(v.tinta, true);
});

test('quita: vuelve el material con que vino el modelo y no queda tinta', () => {
  const M = modelo(), v = createComic(T).viste(M.root), comic = M.cuerpo.material;
  v.quita();
  assert.equal(M.cuerpo.material, M.piel); assert.equal(M.vacia.material, M.piel); assert.equal(M.root.children.length, 3); assert.equal(comic.tirado, true); assert.equal(v.tinta, false);
});

test('vestir dos veces no repite el traje ni la tinta', () => {
  const M = modelo(), K = createComic(T); K.viste(M.root); const comic = M.cuerpo.material; K.viste(M.root);
  assert.equal(M.cuerpo.material, comic); assert.equal(M.root.children.filter(o => o.userData.comicTinta).length, 1);
});

test('sin grosor no hay tinta (escenarios)', () => {
  const M = modelo(), v = createComic(T).viste(M.root, { ancho: 0, borde: 0 });
  assert.equal(v.tinta, false); assert.equal(M.root.children.length, 3);
});

test('cuidaRitmo: a buen ritmo no toca nada', () => {
  const M = modelo(), v = createComic(T).viste(M.root), r = cuidaRitmo(v, { cuadros: 10 });
  for (let i = 0; i < 100; i++) assert.equal(r(1 / 60), 0);
  assert.equal(v.tinta, true);
});

test('cuidaRitmo: si viene lento saca primero la tinta y después vuelve al material de siempre', () => {
  const M = modelo(), v = createComic(T).viste(M.root), r = cuidaRitmo(v, { cuadros: 10 });
  for (let i = 0; i < 10; i++) r(0.06);
  assert.equal(v.tinta, false); assert.notEqual(M.cuerpo.material, M.piel);
  for (let i = 0; i < 10; i++) r(0.06);
  assert.equal(M.cuerpo.material, M.piel); assert.equal(r(0.06), 2);
});

test('cuidaRitmo: una pausa larga no cuenta como cuadro lento', () => {
  const M = modelo(), v = createComic(T).viste(M.root), r = cuidaRitmo(v, { cuadros: 10 });
  for (let i = 0; i < 9; i++) r(1 / 60);
  r(3); r(1 / 60);
  assert.equal(v.tinta, true);
});

test('viste: una malla oculta (las manos bajo los guantes) no lleva tinta', () => {
  const M = modelo(); M.cuerpo.visible = false; const v = createComic(T).viste(M.root);
  assert.equal(v.tinta, false); assert.notEqual(M.cuerpo.material, M.piel);
});

test('viste: conserva el retoque que ya traía el material y lo distingue en la clave del programa', () => {
  const M = modelo(); let llamado = 0; M.piel.onBeforeCompile = () => { llamado++; }; M.piel.customProgramCacheKey = () => 'rojo';
  createComic(T).viste(M.root); const m = M.cuerpo.material, sh = { uniforms: {}, fragmentShader: 'a\n#include <opaque_fragment>\nb' };
  m.onBeforeCompile(sh);
  assert.equal(llamado, 1); assert.match(m.customProgramCacheKey(), /rojo$/); assert.match(sh.fragmentShader, /uComicGolpe/); assert.ok(sh.uniforms.uComicGolpe);
});

test('destello: queda entre 0 y 1 y llega al material', () => {
  const M = modelo(), K = createComic(T); K.viste(M.root); const sh = { uniforms: {}, fragmentShader: '#include <opaque_fragment>' };
  M.cuerpo.material.onBeforeCompile(sh);
  K.destello(3); assert.equal(sh.uniforms.uComicGolpe.value, 1); K.destello(-1); assert.equal(sh.uniforms.uComicGolpe.value, 0);
});
