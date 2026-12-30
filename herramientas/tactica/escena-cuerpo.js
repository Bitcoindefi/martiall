// Video táctico: contra el que pega al cuerpo. Mismo motor y mismos textos que escena.js, con otra coreografía. Lo maneja grabar-cuerpo.mjs.
import * as T from '../../3d/three-lite.js';
import { createCoach } from '../../coach3d.js';
import { createArena } from '../../arena3d.js';
import { createImpacto } from '../../impacto3d.js';
import { GALLOS, visteGallo } from '../../gallos.js';
import { TRAMOS, DUR, IMP, LARGO, accion } from './guion-cuerpo.js';

const W = 1080, H = 1920, ORO = '#f8b83a', ROJO = '#ff4350', VERDE = '#3ddc7f', BLANCO = '#fff', GRIS = '#aab0c4';
const V = (x, y, z) => new T.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a || 1e-6)); return x * x * (3 - 2 * x); };
const out = document.getElementById('v'), X = out.getContext('2d'), G2 = Math.PI / 180;
const VOS = { filtros: { main: 'grayscale(1) brightness(5)' }, piel: [1, 1, 1], huesos: {} };
// el que pega al cuerpo: el gallo blanco y rojo de la app, más ancho
const ALTO = { esc: 1, piel: [0.86, 0.72, 0.62], filtros: { Shorts: 'hue-rotate(125deg) saturate(1.4) brightness(1.3)' }, huesos: { spine_01: [1.06, 1], upperarm: [1.06, 1], thigh: [1.02, 1], head: [1.02, 1] } };
let R, S, cam, arena, imp, A, D, logo, tramoAnt = null, xAnt = -1;

export async function iniciar() {
  await Promise.all(['italic 800 60px BC', 'italic 700 60px BC', '700 60px BC'].map(f => document.fonts.load(f)));
  logo = new Image(); logo.src = '/icons/icon-512.png'; await logo.decode();
  R = new T.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H, false); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.1; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  S = new T.Scene(); S.background = new T.Color('#08070d'); cam = new T.PerspectiveCamera(30, W / H, 0.1, 40);
  arena = await createArena(T, S, { base: '/3d/', renderer: R }); arena.setQuality(0.3); arena.clock = 12;
  const apaga = { canvas: 0.30, led: 0.22, screen: 0.2, flags: 0.2, far: 0.35, apron: 0.45 }; arena.root.traverse(o => { if (apaga[o.name]) { o.material = o.material.clone(); o.material.color.multiplyScalar(apaga[o.name]); } });
  const sh = arena.lights.key.shadow.camera; Object.assign(sh, { left: -2.6, right: 2.6, top: 2.8, bottom: -2.6 }); sh.updateProjectionMatrix();
  GALLOS.vos = VOS; GALLOS.alto = ALTO;
  A = { v: await peleador('vos', 0), r: await peleador('alto', 3) }; A.r.esc = ALTO.esc;
  imp = createImpacto(T, { max: 3 }); S.add(imp.g);
  medir();
  cuadro(0); await new Promise(o => setTimeout(o, 800)); cuadro(0.1); tramoAnt = null;
  return { dur: DUR, D };
}
async function peleador(gallo, casco) {
  const c = await createCoach(T, { base: '/3d/', gear: 'box' }), g = new T.Group(); g.rotation.order = 'YXZ'; g.add(c.root); S.add(g); await c.prepare(); if (casco) await c.setMask(casco);
  c.root.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(m => Object.assign(m.clone(), { name: m.name, onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey })) : Object.assign(o.material.clone(), { name: o.material.name, onBeforeCompile: o.material.onBeforeCompile, customProgramCacheKey: o.material.customProgramCacheKey }); });
  visteGallo(T, c, gallo); return { c, g, esc: 1 };
}
// ---------- movimiento ----------
const ZV = -0.45;   // vos quedás parado acá y el rival entra y sale
const UP = V(0, 1, 0), EJX = V(1, 0, 0), EJZ = V(0, 0, 1), TRONCO = ['spine_01', 'spine_02', 'spine_03'];
const gira = (c, n, ax, a) => { c.setWorld(c.bone(n), new T.Quaternion().setFromAxisAngle(ax, a).multiply(c.wq(c.bone(n)))); c.root.updateMatrixWorld(true); };
function mezcla(c, q, p, w) { c.skel.bones.forEach((b, i) => b.quaternion.copy(q[i].slerp(b.quaternion, w))); const pv = c.bone('pelvis'); pv.position.copy(p.lerp(pv.position, w)); c.root.updateMatrixWorld(true); }
const guarda = c => [c.skel.bones.map(b => b.quaternion.clone()), c.bone('pelvis').position.clone()], en3 = (c, n) => c.wpos(c.bone(n));
// posa a un peleador en el origen, mirando a +z, y después lo lleva a su lugar.
// e: { x, z, reloj, movs: [[mov, segundo, peso]], baja, inc, paso, golpeado, dobla, manos, codo, hacia: [[mano, punto del mundo, peso, codo, pulgar]] }
function posar(k, e) {
  const { c, g, esc } = A[k]; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); g.updateMatrixWorld(true);
  c.setHand('fist'); c.poseAt('idle', e.reloj);
  for (const [m, x, w] of e.movs) if (w > 0.001) { const [q, p] = guarda(c); c.poseAt(m, x); mezcla(c, q, p, w); c.ground(); }
  c.handPose();
  const baja = e.baja + 0.05 * e.dobla + 0.05 * e.codo, inc = e.inc + 0.34 * e.dobla + 0.06 * e.codo, lad = 0.16 * e.dobla + 0.13 * e.codo;
  if (baja + inc + lad > 0.002) {
    const pie = ['l', 'r'].map(s => en3(c, 'foot_' + s)), pv = c.bone('pelvis'), w = c.wpos(pv); w.y -= baja; w.z -= inc * 0.13; pv.position.copy(pv.parent.worldToLocal(w)); c.root.updateMatrixWorld(true);
    gira(c, 'pelvis', EJX, inc * 0.35);
    for (const n of TRONCO) { gira(c, n, EJX, inc * 0.30 + baja * 0.3); gira(c, n, EJZ, lad / 3); }
    gira(c, 'head', EJX, -(inc * 0.75 + baja * 0.5) * (1 - 0.7 * e.dobla)); gira(c, 'head', EJZ, -lad * 0.6);
    ['l', 'r'].forEach((s, i) => { const d = pie[i].sub(en3(c, 'foot_' + s)); c.pisada(s, d.x, d.y, d.z); });
  }
  if (e.paso) c.pisada(e.paso < 0.5 ? 'l' : 'r', 0, 0.045 * Math.sin(Math.PI * ((e.paso * 2) % 1)), 0);
  if (e.golpeado > 0.01) { const a = e.golpeado; for (const [n, f] of [['spine_02', 0.10], ['spine_03', 0.12], ['neck_01', 0.28], ['head', 0.26]]) gira(c, n, V(-1, 0, 0), f * a); }
  // las manos abajo, tapando la panza: es el error
  if (e.manos > 0.001) { const p = en3(c, 'spine_01'); for (const [s, x] of [['l', 1], ['r', -1]]) c.reach(s, V(p.x + x * 0.10, p.y - 0.02 + x * 0.05, p.z + 0.30 + x * 0.03), V(x * 0.75, -0.6, -0.4), V(-x * 0.3, 1, 0), e.manos); }
  // el codo de atrás baja pegado a las costillas y el guante no se mueve de la cara
  if (e.codo > 0.001) { const h = en3(c, 'head'); c.reach('r', V(h.x - 0.10, h.y - 0.10, h.z + 0.16), V(-0.10, -1, 0.05), V(0.2, 0.2, -1), e.codo); c.reach('l', V(h.x + 0.11, h.y - 0.12, h.z + 0.21), V(0.25, -1, 0), V(-0.3, 0.2, -1), e.codo); }
  const yaw = k === 'r' ? Math.PI : 0, M = new T.Matrix4().compose(V(e.x || 0, 0, e.z), new T.Quaternion().setFromAxisAngle(UP, yaw), V(esc, esc, esc)).invert();
  for (const [s, punto, w, codo, pulgar] of e.hacia || []) if (w > 0.001) c.reach(s, punto.clone().applyMatrix4(M), codo || V(s === 'l' ? 0.3 : -0.3, -1, 0), pulgar || V(s === 'l' ? -0.5 : 0.5, 0.7, -0.3), w);
  c.contact(); g.position.set(e.x || 0, 0, e.z); g.rotation.y = yaw; g.scale.setScalar(esc); g.updateMatrixWorld(true);
}
const hueso = (k, n) => en3(A[k].c, n), cabeza = k => hueso(k, 'head').add(V(0, 0.07, 0));
// adónde apunta la muñeca según lo que toca. sg: hacia dónde pega (+1 vos, -1 rival)
function blanco(o, m, da) {
  const sg = o === 'r' ? 1 : -1, corre = p => { p.z -= sg * 0.29; return p; };
  if (m === 'higado') { const p = da === 'codo' ? hueso(o, 'lowerarm_r').add(V(sg * 0.15, 0.03, 0)) : hueso(o, 'spine_02').add(V(sg * 0.27, 0.0, 0)); p.z -= sg * 0.07; return p; }   // entra desde el costado
  if (m === 'cuerpo') return corre(hueso(o, 'spine_01').add(V(0, 0.05, 0)));
  if (da === 'guante') { const p = hueso(o, m === 'cross' ? 'hand_l' : 'hand_r').lerp(hueso(o, m === 'cross' ? 'hand_r' : 'hand_l'), 0.35); p.z -= sg * 0.25; return p; }
  return corre(cabeza(o));
}
const NADA = { x: 0, z: 0, reloj: 0.6, movs: [], baja: 0, inc: 0, golpeado: 0, dobla: 0, manos: 0, codo: 0, hacia: [] };
// ---------- distancias: se busca dónde tiene que pararse el rival para que cada golpe llegue con el brazo como corresponde ----------
const RECTO = 0.515, DOBLADO = [0.05, 0.36];   // del hombro a la muñeca: brazo casi estirado, y gancho con el codo a unos 90 grados [costado, adelante]
function medir() {
  D = {};
  const busca = (n, k, m, da, ev = {}, er = {}) => {
    const o = k === 'v' ? 'r' : 'v', mano = m === 'jab' || m === 'higado' ? 'l' : 'r', sg = k === 'v' ? 1 : -1; let d = 1.05, x = 0;
    for (let i = 0; i < 7; i++) {
      posar('v', { ...NADA, z: ZV, ...ev, movs: k === 'v' ? [[m, IMP[m], 1]] : ev.movs || [] }); posar('r', { ...NADA, x, z: ZV + d, ...er, movs: k === 'r' ? [[m, IMP[m], 1]] : er.movs || [] });
      const S0 = hueso(k, 'upperarm_' + mano), w = blanco(o, m, da);
      if (m === 'higado') { x += w.x - (S0.x - sg * DOBLADO[0]); d += w.z - (S0.z + sg * DOBLADO[1]); }
      else { const lat = Math.hypot(w.x - S0.x, w.y - S0.y), ade = Math.sqrt(Math.max(0.02, RECTO ** 2 - lat ** 2)); d -= sg * (w.z - S0.z) - ade; }
    }
    const S0 = hueso(k, 'upperarm_' + mano), L = hueso(k, 'upperarm_' + mano).distanceTo(blanco(o, m, da)); D[n] = [+d.toFixed(3), +x.toFixed(3), +L.toFixed(3)]; void S0;
  };
  const hb = { baja: 0.08, inc: 0.10 };
  busca('higado', 'r', 'higado', 'cuerpo', {}, hb); busca('codo', 'r', 'higado', 'codo', { codo: 1 }, hb); busca('higado3', 'r', 'higado', 'cuerpo', { movs: [['cross', 0.75, 0.6]] }, { baja: 0.25, inc: 0.38 });
  busca('rectoR', 'r', 'cuerpo', 'cuerpo'); busca('recto', 'v', 'cuerpo', 'cuerpo'); busca('cross', 'r', 'cross', 'cara', { manos: 1 }); busca('jab', 'v', 'jab', 'cara'); busca('jabBajo', 'v', 'jab', 'cara', {}, { baja: 0.13, inc: 0.62 });
  for (const n of ['higado', 'higado3']) D[n][0] = Math.max(D[n][0], n === 'higado' ? 0.68 : 0.74);   // más cerca se tocan las cabezas
  D.jabBajo[0] += 0.07; D.jab[0] += 0.10; D.cross[0] += 0.12;   // en movimiento la cabeza va más adelante que en la medida
  D.medio = [D.jab[0] + 0.06, 0]; D.lejos = [D.jab[0] + 0.34, 0]; D.larga = [D.jab[0] + 0.24, 0];
}
function separa(s, x) { // [distancia, corrimiento al costado, parte del paso en curso]
  const L = s.d; let i = L.length - 1; while (i > 0 && x < L[i][0]) i--; const a = D[L[i][1]]; if (i === L.length - 1) return [a[0], a[1], 0];
  const b = D[L[i + 1][1]], k = cl((x - L[i][0]) / (L[i + 1][0] - L[i][0])), w = ss(0, 1, k); return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, Math.abs(b[0] - a[0]) > 0.02 && k > 0.01 && k < 0.99 ? k : 0];
}
const peso = (x, m) => x < 0 || x > LARGO[m] ? 0 : ss(0, 0.07, x) * (1 - ss(LARGO[m] - 0.22, LARGO[m], x)), tramo = (r, x, a = 0.3, b = 0.35) => r ? ss(r[0], r[0] + a, x) * (1 - ss(r[1] - b, r[1], x)) : 0;
const golpea = (y, f = 3.2) => y > -0.01 ? ss(-0.01, 0.07, y) * Math.exp(-Math.max(0, y - 0.12) * f) : 0;
function coreografia(s, u) {
  const x = accion(s, u), [d, lado, paso] = separa(s, x), reloj = 0.3 + s.t * 0.7 + x, E = {};
  for (const k of ['v', 'r']) { const b = 0.5 + 0.5 * Math.sin(reloj * 4.2 + (k === 'r' ? 1.6 : 0)); E[k] = { ...NADA, z: k === 'v' ? ZV : ZV + d, x: k === 'r' ? lado : 0, reloj: reloj + (k === 'r' ? 1.3 : 0), movs: s.golpes.filter(q => q[0] === k).map(([, m, t]) => [m, x - t + IMP[m], peso(x - t + IMP[m], m)]), baja: 0.012 * b, hacia: [] }; }
  E.r.paso = paso; E.v.manos = tramo(s.manos, x); E.v.codo = tramo(s.codo, x, 0.35, 0.4);
  for (const [a, b, h, i] of s.agacha || []) { const w = ss(a, a + 0.38, x) * (1 - ss(b - 0.05, b + 0.4, x)); E.r.baja += h * w; E.r.inc += i * w; }
  for (const [k, m, t, da] of s.golpes) { const o = E[k === 'v' ? 'r' : 'v'], y = x - t; if (da === 'cara') o.golpeado = Math.max(o.golpeado, golpea(y) * 0.95); if (da === 'guante') o.golpeado = Math.max(o.golpeado, golpea(y, 6) * 0.18); if (da === 'cuerpo') o.dobla = Math.max(o.dobla, golpea(y, s.id === 'tres' ? 0.5 : 2.4)); if (da === 'codo') o.dobla = Math.max(o.dobla, golpea(y, 7) * 0.12); }
  // primera pasada sin apuntar, para saber dónde quedó cada blanco
  posar('v', { ...E.v, movs: [], golpeado: 0, dobla: 0 }); posar('r', { ...E.r, movs: [], baja: 0, inc: 0 }); const quieto = { v: cabeza('v'), r: cabeza('r') };
  // el puño va adonde estaba la cara al llegar, no la sigue cuando se va para atrás
  const cara = {}; for (const k of ['v', 'r']) { posar(k, { ...E[k], golpeado: 0 }); cara[k] = cabeza(k); }
  posar('v', E.v); posar('r', E.r);
  for (const [k, m, t, da] of s.golpes) {
    const o = k === 'v' ? 'r' : 'v', sg = k === 'v' ? 1 : -1, y = x - t, mano = m === 'jab' || m === 'higado' ? 'l' : 'r'; if (y < -0.5 || y > 1.3) continue;
    if (da === 'corto') continue;
    if (da === 'pasa') { const p = quieto[o].clone(); p.z = ZV + 0.80; p.x += 0.02; p.y -= 0.10; E[k].hacia.push([mano, p, ss(-0.17, 0, y) * (1 - ss(0.55, 1.0, y)), V(-0.8, -0.6, 0)]); continue; }   // la derecha larga queda tirada
    if (da === 'bajo') { const p = hueso(o, 'spine_01'); p.z -= sg * 0.52; E[k].hacia.push([mano, p, ss(-0.2, 0, y) * (1 - ss(0.14, 0.4, y))]); continue; }   // va al cuerpo pero no llega
    const p = blanco(o, m, da); if (da === 'cara') { p.copy(cara[o]); p.y -= s.id === 'dos' ? 0.04 : 0.12; p.z -= sg * (0.29 - 0.07 * ss(0, 0.08, y) + 0.24 * (1 - ss(-0.18, 0, y))); }
    if (m === 'higado') { const f = 1 - ss(-0.24, 0, y); p.x += sg * 0.24 * Math.sin(f * Math.PI * 0.6); p.y -= 0.05 * f; p.z -= sg * 0.16 * f; E[k].hacia.push([mano, p, ss(-0.28, -0.08, y) * (1 - ss(0.12, 0.36, y)), V(1, -0.30, -0.15), V(-0.2, 1, -0.2)]); continue; }
    E[k].hacia.push([mano, p, (da === 'cara' ? ss(-0.24, -0.10, y) : ss(-0.15, 0, y)) * (1 - ss(0.09, 0.34, y)), m === 'cuerpo' ? V(-0.6, -0.6, 0) : null]);
  }
  posar('r', E.r); posar('v', E.v);
  return { x, quieto, d };
}

// ---------- cámara ----------
const FICHAS = ['reglas', 'uno', 'dos', 'tres', 'resumen'];
function camara(s, u, d0) {
  let i = s.cam.length - 1; while (i > 0 && u < s.cam[i][0]) i--; const c = s.cam[i], fin = i < s.cam.length - 1 ? s.cam[i + 1][0] : s.dur, k = 1 - (1 - cl((u - c[0]) / (fin - c[0]))) ** 1.7, L = j => c[j] + (c[j + 4] - c[j]) * k, az = L(1) * G2, el = L(2) * G2, ch = FICHAS.includes(s.id), d = (c[3] + (c[7] - c[3]) * k) * (ch ? 1.22 : 1.1);
  const m = V(...c[4]); m.z += ZV + d0 / 2; cam.position.set(m.x - Math.cos(az) * Math.cos(el) * d, m.y + Math.sin(el) * d, m.z + Math.sin(az) * Math.cos(el) * d);
  cam.up.set(0, 1, 0); cam.lookAt(m); cam.setViewOffset(W, H, 0, ch ? -270 : -215, W, H); cam.updateMatrixWorld(true);
}
const px = p => { const q = p.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
// ---------- textos ----------
const F = (n, w = 800, it = true) => `${it ? 'italic ' : ''}${w} ${n}px BC`;
function letra(txt, x, y, n, col, { al = 1, w = 800, it = true, a = 'left', max = 940, som = 14, esp = 0 } = {}) { if (al <= 0.01) return 0; X.save(); X.letterSpacing = esp + 'px'; X.font = F(n, w, it); const t = X.measureText(txt).width; if (t > max) { X.font = F(n * max / t, w, it); } X.globalAlpha *= al; X.textAlign = a; X.textBaseline = 'alphabetic'; X.shadowColor = 'rgba(0,0,0,.85)'; X.shadowBlur = som; X.shadowOffsetY = 3; X.fillStyle = col; X.fillText(txt, x, y); X.restore(); return Math.min(t, max); }
const caja = (x, y, w, h, r, f, b, gr = 3) => { X.beginPath(); X.roundRect(x, y, w, h, r); if (f) { X.fillStyle = f; X.fill(); } if (b) { X.strokeStyle = b; X.lineWidth = gr; X.stroke(); } };
const X0 = 64;
// título en dos líneas: la primera blanca y la segunda de color, cada una entra cuando la voz la dice
function titulo(s, u, chico, l1, t1, l2, t2, col) { const f = 1 - ss(s.dur - 0.14, s.dur, u), e = (t, a = 0.2) => ss(t, t + a, u) * f, dx = t => -30 * (1 - ss(t, t + 0.22, u));
  X.save(); X.globalAlpha = e(0.02); X.fillStyle = ORO; X.fillRect(X0, 254, 18, 18); X.restore(); letra(chico, X0 + 32, 273, 28, GRIS, { al: e(0.02), w: 700, it: false, esp: 4 });
  letra(l1, X0 + dx(t1), 368, 104, BLANCO, { al: e(t1) }); if (l2) letra(l2, X0 + dx(t2), 460, 92, col, { al: e(t2) }); }
function marcaApp(al) { if (al < 0.01) return; X.save(); X.globalAlpha = al; X.beginPath(); X.roundRect(944, 158, 72, 72, 16); X.clip(); X.drawImage(logo, 944, 158, 72, 72); X.restore(); letra('MARTIALL', 926, 192, 32, BLANCO, { al, a: 'right' }); letra('martiall.vercel.app', 926, 224, 25, ORO, { al, w: 700, it: false, a: 'right' }); }
const PASOS = ['1  CODO', '2  JAB', '3  NADA LARGO'];
// act: la ficha que se está explicando; las anteriores quedan en verde
function fichas(act, ver, u, tres = false) { const y = 500, w = 306, gap = 17; for (let i = 0; i < 3; i++) { const k = ver[i] == null ? 1 : ss(ver[i], ver[i] + 0.2, u); if (k < 0.01) continue; const x = X0 + i * (w + gap), on = i <= act, mist = i === 2 && !tres, col = i < act ? VERDE : i === act || mist ? ORO : null; X.save(); X.globalAlpha = k; X.translate(x + w / 2, y + 29); X.scale(1.12 - 0.12 * k, 1.12 - 0.12 * k); X.translate(-w / 2, -29);
    if (i === act || mist) { X.shadowColor = ORO; X.shadowBlur = 22; } caja(0, 0, w, 58, 10, col || 'rgba(12,13,24,.95)', col ? null : 'rgba(255,255,255,.28)', 2); X.shadowBlur = 0; letra(mist ? '3  ???' : PASOS[i], 20, 41, 36, col ? '#120e06' : '#c4cadb', { w: 700, som: 0, max: w - 36 }); X.restore(); void on; } }
function rotulo(txt, p, col, al, { dy = 0, n = 40, linea = null } = {}) { if (al < 0.01) return; X.save(); X.globalAlpha = al; X.font = F(n, 700, false); const w = X.measureText(txt).width + 36, x = cl(p[0] - w / 2, 24, W - w - 24), y = p[1] + dy; if (linea) { X.strokeStyle = col; X.lineWidth = 4; X.beginPath(); X.moveTo(...linea); X.lineTo(x + w / 2, y); X.stroke(); } caja(x, y - n, w, n + 20, 10, 'rgba(8,8,16,.80)', col, 3); letra(txt, x + 18, y + 3, n, col, { w: 700, it: false, som: 0 }); X.restore(); }
function sello(txt, x, y, col, u, t, f = 9) { const k = ss(t, t + 0.12, u) * (1 - ss(f, f + 0.2, u)); if (k < 0.01) return; X.save(); X.translate(x, y); X.rotate(-0.06); const e = 1.35 - 0.35 * k; X.scale(e, e); X.globalAlpha = k; X.font = F(60); const w = X.measureText(txt).width + 52; caja(-w / 2, -44, w, 84, 14, 'rgba(8,8,16,.86)', col, 5); letra(txt, 0, 20, 60, col, { a: 'center', som: 0 }); X.restore(); }
function trazo(P, col, al, { an = 7, raya = [], punta = false } = {}) { if (al < 0.01 || P.length < 2) return; X.save(); X.globalAlpha = al; X.strokeStyle = X.fillStyle = col; X.lineWidth = an; X.lineCap = raya.length ? 'butt' : 'round'; X.lineJoin = 'round'; X.setLineDash(raya); X.shadowColor = 'rgba(0,0,0,.7)'; X.shadowBlur = 8; X.beginPath(); P.forEach((p, i) => i ? X.lineTo(...p) : X.moveTo(...p)); X.stroke(); X.setLineDash([]); if (punta) { const b = P.at(-1), a = P[Math.max(0, P.length - 3)], g = Math.atan2(b[1] - a[1], b[0] - a[0]); X.translate(...b); X.rotate(g); X.beginPath(); X.moveTo(26, 0); X.lineTo(-12, -20); X.lineTo(-12, 20); X.fill(); } X.restore(); }
function cruz(p, r, al, col = ROJO) { if (al < 0.01) return; X.save(); X.globalAlpha = al; X.strokeStyle = col; X.lineWidth = 9; X.lineCap = 'round'; X.shadowColor = '#000'; X.shadowBlur = 8; for (const s of [1, -1]) { X.beginPath(); X.moveTo(p[0] - r, p[1] - r * s); X.lineTo(p[0] + r, p[1] + r * s); X.stroke(); } X.restore(); }
function aro(p, r, col, al) { if (al < 0.01) return; X.save(); X.globalAlpha = al; X.strokeStyle = col; X.lineWidth = 7; X.shadowColor = '#000'; X.shadowBlur = 8; X.beginPath(); X.arc(...p, r, 0, 7); X.stroke(); X.restore(); }
const guante = (k, m) => { const c = A[k].c, h = c.wpos(c.bone('hand_' + m)), n = c.wpos(c.bone('middle_02_' + m)); return h.lerp(n, 1.15); };

// ---------- cada tramo ----------
const en = (u, a, b, f = 0.2) => ss(a, a + f, u) * (1 - ss(b - f, b, u));
const quien = al => { for (const [k, t, col] of [['v', 'VOS', BLANCO], ['r', 'ÉL', '#ff9aa0']]) { const p = hueso(k, 'pelvis'); p.y = 0; rotulo(t, px(p), col, al, { n: 38, dy: 40 }); } };
const medioManos = k => hueso(k, 'hand_l').lerp(hueso(k, 'hand_r'), 0.5);
function tilde(p, r, al) { if (al < 0.01) return; X.save(); X.globalAlpha = al; X.fillStyle = VERDE; X.beginPath(); X.arc(...p, r, 0, 7); X.fill(); X.strokeStyle = '#0b1a10'; X.lineWidth = r * 0.24; X.lineCap = X.lineJoin = 'round'; X.beginPath(); X.moveTo(p[0] - r * 0.42, p[1] + r * 0.05); X.lineTo(p[0] - r * 0.1, p[1] + r * 0.36); X.lineTo(p[0] + r * 0.45, p[1] - r * 0.32); X.stroke(); X.restore(); }
const costillas = k => hueso(k, 'spine_02').add(V(k === 'v' ? -0.13 : 0.13, 0, 0.03));
const DIB = {
  gancho(s, u) { titulo(s, u, 'CONTRA EL QUE PEGA AL CUERPO', '¿TE PEGAN AL CUERPO?', 0.12, 'NO BAJES LAS MANOS.', 1.4, ROJO); quien(en(u, 0.1, 2.3)); const k = en(u, 2.85, s.dur); aro(px(medioManos('v')), 105, ROJO, k); rotulo('CARA LIBRE', px(cabeza('v')), ROJO, en(u, 3.1, s.dur), { dy: -135 }); },
  trampa(s, u) { titulo(s, u, 'LA TRAMPA', 'TE TOCAN ABAJO,', 0.3, 'Y EL PRÓXIMO VA A LA CARA.', 2.45, ROJO); rotulo('1  ABAJO', px(costillas('v')), ORO, en(u, 0.75, 1.75), { dy: 210 }); rotulo('BAJÁS LA GUARDIA', px(medioManos('v')), ORO, en(u, 1.65, 2.95), { dy: 200 }); const k = en(u, 3.65, s.dur); aro(px(cabeza('v')), 120, ROJO, k); rotulo('2  A LA CARA', px(cabeza('v')), ROJO, k, { dy: -160 }); },
  reglas(s, u) { titulo(s, u, 'LA SOLUCIÓN', 'SE FRENA', 0.2, 'CON TRES COSAS.', 0.75, VERDE); fichas(-1, [0.9, 1.15, 1.4], u); marcaApp(ss(0.9, 1.2, u));
    const k = en(u, 2.2, s.dur); if (k > 0) { X.save(); X.globalAlpha = k; X.translate(0, 26 * (1 - ss(2.2, 2.45, u))); X.shadowColor = ORO; X.shadowBlur = 18; caja(X0, 1440, 740, 138, 18, 'rgba(8,8,16,.92)', ORO, 4); X.shadowBlur = 0; caja(X0 + 22, 1463, 104, 92, 14, ORO); letra('#3', X0 + 74, 1532, 66, '#120e06', { a: 'center', som: 0 }); letra('UN GOLPE', X0 + 150, 1494, 30, GRIS, { w: 700, it: false, som: 0, esp: 3 }); const w = letra('QUE NO ', X0 + 150, 1552, 56, ROJO, { som: 0 }); letra('TENÉS QUE TIRAR', X0 + 150 + w, 1552, 56, BLANCO, { som: 0, max: 420 }); X.restore(); } },
  uno(s, u) { titulo(s, u, 'PASO 1', 'BAJÁ EL CODO,', 0.85, 'NO LA MANO.', 1.8, VERDE); fichas(0, [], u); marcaApp(1); const c = px(hueso('v', 'lowerarm_r'));
    if (u < 2.75) { const k = en(u, 1.0, 2.75, 0.15); aro(c, 74, VERDE, k); rotulo('EL CODO', c, VERDE, k, { dy: 170 }); }
    else if (u < 4.45) { const k = en(u, 3.55, 4.45, 0.15); tilde([c[0] - 20, c[1] + 120], 46, k); rotulo('COSTILLAS TAPADAS', c, VERDE, k, { dy: 250 }); }
    else { const h = px(cabeza('v')); rotulo('CARA TAPADA', h, VERDE, en(u, 5.35, s.dur), { dy: -140 }); aro(px(medioManos('v')), 100, VERDE, en(u, 5.35, s.dur)); } },
  dos(s, u) { titulo(s, u, 'PASO 2', 'CUANDO SE AGACHA,', 0.85, 'JAB.', 2.15, VERDE); fichas(1, [], u); marcaApp(1); if (u < 2.95) rotulo('SE AGACHA', px(cabeza('r')), ORO, en(u, 1.35, 2.4), { dy: -150 });
    else if (u < 4.55) { rotulo('LLEGA MENOS', px(cabeza('r')), ORO, en(u, 3.5, 4.55, 0.15), { dy: -170 }); const a = px(guante('r', 'l')), t = hueso('v', 'spine_01'); t.z += 0.14; t.y = guante('r', 'l').y; trazo([a, px(t)], ORO, en(u, 3.5, 4.55, 0.15), { raya: [14, 10] }); }
    else sello('LO FRENA', 700, 1520, VERDE, u, 5.5, 6.6); },
  tres(s, u) { titulo(s, u, 'PASO 3', 'GUARDATE', 0.85, 'LA DERECHA LARGA.', 1.35, ORO); fichas(2, [], u, u > 0.85); marcaApp(1); const g = px(guante('v', 'r'));
    if (u < 2.4) { aro(g, 74 + 7 * Math.sin(u * 9), ORO, en(u, 0.9, 2.4)); rotulo('ESTA NO', g, ORO, en(u, 1.3, 2.4), { dy: 190 }); }
    else if (u < 4.3) { rotulo('DE LEJOS', g, ROJO, en(u, 2.95, 4.2), { dy: -90 }); rotulo('SE METE POR ABAJO', px(cabeza('r')), ROJO, en(u, 3.6, 4.3, 0.15), { dy: 420 }); }
    else { const p = px(costillas('v')); aro(p, 92, ROJO, en(u, 4.75, s.dur)); rotulo('HÍGADO LIBRE', p, ROJO, en(u, 4.95, s.dur), { dy: 230 }); } },
  resumen(s, u) { titulo(s, u, 'EN RESUMEN', 'CODO, JAB', 0.2, 'Y NADA LARGO.', 1.3, VERDE); fichas(3, [], u, true); marcaApp(1); tilde(px(hueso('v', 'lowerarm_r')).map((q, i) => q + (i ? 130 : 0)), 44, en(u, 0.5, 1.1, 0.12)); rotulo('PROBALO EN SPARRING', [540, 1600], ORO, en(u, 2.5, s.dur), { n: 52 }); },
  pregunta(s, u) { titulo(s, u, 'TU TURNO', '¿PEGÁS AL CUERPO', 0.85, 'O SOLO A LA CABEZA?', 1.8, ORO); marcaApp(1); rotulo('CUERPO', px(guante('v', 'r')), ORO, en(u, 1.4, 2.1), { dy: 130 }); rotulo('CABEZA', px(cabeza('r')), ORO, en(u, 2.6, 3.5), { dy: -160 });
    const k = ss(2.75, 3.0, u) * (1 - ss(s.dur - 0.14, s.dur, u)); X.save(); X.globalAlpha = k; X.translate(540, 1560); X.scale(1.2 - 0.2 * k, 1.2 - 0.2 * k); caja(-215, -50, 430, 100, 50, ORO); letra('COMENTÁ', 0, 21, 64, '#17120a', { a: 'center', som: 0 }); X.restore(); },
  cierre(s, u) { oscuro(0.93); const k = ss(0.05, 0.4, u), l = 230 * (0.85 + 0.15 * k); X.save(); X.globalAlpha = k; X.beginPath(); X.roundRect(540 - l / 2, 740 - l / 2, l, l, 50); X.clip(); X.drawImage(logo, 540 - l / 2, 740 - l / 2, l, l); X.restore(); letra('MARTIALL', 540, 1010, 150, BLANCO, { al: k, a: 'center' }); letra('Entrená con tu coach', 540, 1076, 54, ORO, { al: ss(0.3, 0.6, u), a: 'center', w: 700 }); const q = ss(0.6, 0.85, u); X.save(); X.globalAlpha = q; caja(350, 1180, 380, 92, 46, BLANCO); letra('SEGUINOS', 540, 1245, 56, '#17120a', { a: 'center', som: 0 }); X.restore(); letra('martiall.vercel.app', 540, 1350, 42, GRIS, { al: q, a: 'center', w: 700, it: false }); },
};
const oscuro = a => { X.fillStyle = `rgba(6,5,12,${a})`; X.fillRect(0, 0, W, H); };
// chispas: se prenden cuando la acción cruza el impacto
const TOCA = { cara: 0.9, cuerpo: 1, codo: 0.55, guante: 0.5 };
function chispas(s, u, t) { const x = accion(s, u); for (const [k, m, h, da] of s.golpes) if (TOCA[da] && xAnt < h && x >= h) { const z = k === 'v' ? 1 : -1; imp.golpe(t, guante(k, m === 'jab' || m === 'higado' ? 'l' : 'r'), m === 'higado' ? V(-z * 0.8, 0.1, z * 0.5).normalize() : V(0, 0, z), TOCA[da]); } xAnt = x; }
export function cuadro(t) {
  const s = TRAMOS.findLast(q => t >= q.t - 1e-6), u = t - s.t; X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1;
  if (s !== tramoAnt || accion(s, u) < xAnt) { imp.limpiar(); xAnt = accion(s, Math.max(0, u - 1 / 30)); tramoAnt = s; }
  if (s.id === 'cierre') { X.fillStyle = '#08070d'; X.fillRect(0, 0, W, H); DIB.cierre(s, u); const f = Math.max(ss(s.dur - 0.3, s.dur - 0.02, u)); if (f) oscuro(f); return; }
  arena.clock = 12 + t; const E = coreografia(s, u); camara(s, u, E.d); chispas(s, u, t); imp.update(t, cam); arena.update(cam, null); R.render(S, cam); X.drawImage(R.domElement, 0, 0);
  const g = X.createRadialGradient(W / 2, H * 0.56, H * 0.24, W / 2, H * 0.55, H * 0.66); g.addColorStop(0, 'rgba(5,4,12,.05)'); g.addColorStop(1, 'rgba(5,4,12,.82)'); X.fillStyle = g; X.fillRect(0, 0, W, H); const g2 = X.createLinearGradient(0, 0, 0, 640); g2.addColorStop(0, 'rgba(5,4,12,.9)'); g2.addColorStop(0.65, 'rgba(5,4,12,.62)'); g2.addColorStop(1, 'rgba(5,4,12,0)'); X.fillStyle = g2; X.fillRect(0, 0, W, 640);
  DIB[s.id](s, u, E);
}
export const foto = (t, q = 0.93) => { cuadro(t); return out.toDataURL('image/jpeg', q); };
