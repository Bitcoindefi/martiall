// Video táctico: dos peleadores en el ring, marcas en la lona, cámara desde arriba y textos. Dibuja cada cuadro por su segundo; lo maneja grabar.mjs.
import * as T from '../../3d/three-lite.js';
import { createCoach } from '../../coach3d.js';
import { createArena } from '../../arena3d.js';
import { createImpacto } from '../../impacto3d.js';
import { GALLOS, visteGallo } from '../../gallos.js';
import { TRAMOS, DUR, IMP, LARGO, accion } from './guion-alto.js';

const W = 1080, H = 1920, ORO = '#f8b83a', ROJO = '#ff4350', VERDE = '#3ddc7f', BLANCO = '#fff', GRIS = '#aab0c4';
const V = (x, y, z) => new T.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a || 1e-6)); return x * x * (3 - 2 * x); };
const out = document.getElementById('v'), X = out.getContext('2d'), G2 = Math.PI / 180;
const VOS = { filtros: { main: 'grayscale(1) brightness(5)' }, piel: [1, 1, 1], huesos: {} };
// el alto: el gallo blanco y rojo de la app, más alto y con los brazos más largos
const ALTO = { esc: 1.13, piel: [0.86, 0.72, 0.62], filtros: { Shorts: 'hue-rotate(125deg) saturate(1.4) brightness(1.3)' }, huesos: { spine_01: [0.94, 1.03], upperarm: [0.94, 1.18], thigh: [0.92, 1.07], calf: [1, 1.04], head: [1.04, 1] } };
let R, S, cam, arena, imp, A, D, marcas, logo, tramoAnt = null, xAnt = -1;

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
  medir(); marcas = hacerMarcas(); S.add(marcas.g);
  cuadro(0); await new Promise(o => setTimeout(o, 800)); cuadro(0.1); tramoAnt = null;
  return { dur: DUR, D };
}
async function peleador(gallo, casco) {
  const c = await createCoach(T, { base: '/3d/', gear: 'box' }), g = new T.Group(); g.rotation.order = 'YXZ'; g.add(c.root); S.add(g); await c.prepare(); if (casco) await c.setMask(casco);
  c.root.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(m => Object.assign(m.clone(), { name: m.name, onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey })) : Object.assign(o.material.clone(), { name: o.material.name, onBeforeCompile: o.material.onBeforeCompile, customProgramCacheKey: o.material.customProgramCacheKey }); });
  visteGallo(T, c, gallo); return { c, g, esc: 1 };
}
// distancias reales: hasta dónde llega el jab de cada uno contra la cabeza del otro
const GUANTE = 0.30;   // de la muñeca al centro de la cabeza, con el guante apoyado
const COSTADO = [0.25, -0.03, -0.13], BRAZO = [-0.03, 0.05, 0.36];   // muñeca respecto de la cabeza del otro y respecto del hombro propio, al llegar
const VUELCA = 0.26;   // cuánto se vuelca el alto al errar la derecha
function medir() {
  const jab = {}, cab = {}; for (const k of ['v', 'r']) { const { c, esc } = A[k]; c.poseAt('jab', IMP.jab); const h = c.wpos(c.bone('upperarm_l')); jab[k] = (h.z + c.wpos(c.bone('upperarm_l')).distanceTo(c.wpos(c.bone('lowerarm_l'))) + c.wpos(c.bone('lowerarm_l')).distanceTo(c.wpos(c.bone('hand_l')))) * esc; c.poseAt('idle', 0.3); cab[k] = c.wpos(c.bone('head')).z * esc; }
  const lejos = jab.r + GUANTE + cab.v - 0.05, cerca = jab.v + GUANTE + cab.r - 0.05;
  // gancho: a qué distancia del hombro queda la muñeca con el codo a 90, y dónde tiene que pararse uno para que ahí esté la cabeza del otro
  const { c } = A.v; c.poseAt('hook', IMP.hook); const hombro = c.wpos(c.bone('upperarm_l')), medio = cerca - 0.2;
  posar('r', { z: medio / 2, reloj: 1.6, movs: [], baja: VUELCA, golpeado: 0, hacia: [] }); const cr = cabeza('r');
  D = { hombro: hombro.toArray(), cr: cr.toArray(), pasoX: cr.x + COSTADO[0] - BRAZO[0] - hombro.x, pasoZ: cr.z + COSTADO[2] - BRAZO[2] - hombro.z + medio / 2, lejos, mas: lejos + 0.12, cerca, medio, adentro: cerca - 0.26, falta: Math.round((lejos - cerca) * 100), rojo: lejos - cab.v, verde: cerca - cab.r };
}

// ---------- marcas en la lona ----------
function hacerMarcas() {
  const g = new T.Group(), M = {}, mat = (color, opacity) => new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false, side: T.DoubleSide });
  const disco = (n, r, col, dentro = 0) => { const q = new T.Group(), lleno = new T.Mesh(dentro ? new T.RingGeometry(dentro, r, 72) : new T.CircleGeometry(r, 72), mat(col, 0.2)), borde = mat(col, 0.95); q.add(lleno); for (let i = 0; i < 40; i++) q.add(new T.Mesh(new T.RingGeometry(r - 0.014, r + 0.014, 4, 1, i / 40 * Math.PI * 2, Math.PI / 32), borde)); q.rotation.x = -Math.PI / 2; q.renderOrder = 2; g.add(q); M[n] = { q, ver(al, x, z, y) { q.visible = al > 0.01; q.position.set(x, y, z); q.scale.setScalar(0.85 + 0.15 * ss(0, 1, al)); lleno.material.opacity = 0.2 * al; borde.opacity = 0.95 * al; } }; };
  disco('rojo', D.rojo, ROJO); disco('verde', D.verde, VERDE); disco('hueco', 0.98, VERDE);
  return { g, ...M };
}

// ---------- movimiento ----------
const gira = (c, n, ax, a) => c.setWorld(c.bone(n), new T.Quaternion().setFromAxisAngle(ax, a).multiply(c.wq(c.bone(n))));
function mezcla(c, q, p, w) { c.skel.bones.forEach((b, i) => b.quaternion.copy(q[i].slerp(b.quaternion, w))); const pv = c.bone('pelvis'); pv.position.copy(p.lerp(pv.position, w)); c.root.updateMatrixWorld(true); }
const guarda = c => [c.skel.bones.map(b => b.quaternion.clone()), c.bone('pelvis').position.clone()];
// posa a un peleador en el origen y después lo lleva a su lugar. e: { x, z, y, reloj, movs: [[mov, segundo, peso]], baja, paso, golpeado, hacia: [[mano, punto del mundo, peso, codo]], cae }
function posar(k, e) {
  const { c, g, esc } = A[k]; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); g.updateMatrixWorld(true);
  c.setHand('fist'); c.poseAt('idle', e.reloj);
  for (const [m, x, w] of e.movs) if (w > 0.001) { const [q, p] = guarda(c); c.poseAt(m, x); mezcla(c, q, p, w); c.ground(); }
  c.handPose();
  if (e.baja > 0.002) { const pie = ['l', 'r'].map(s => c.wpos(c.bone('foot_' + s))), pv = c.bone('pelvis'), w = c.wpos(pv); w.y -= e.baja; w.z += e.baja * 0.12; pv.position.copy(pv.parent.worldToLocal(w)); c.root.updateMatrixWorld(true); for (const n of ['spine_01', 'spine_02', 'spine_03']) { gira(c, n, V(1, 0, 0), e.baja * 0.62); c.root.updateMatrixWorld(true); } gira(c, 'head', V(1, 0, 0), -e.baja * 0.7); c.root.updateMatrixWorld(true);
    ['l', 'r'].forEach((s, i) => { const d = pie[i].sub(c.wpos(c.bone('foot_' + s))); c.pisada(s, d.x, d.y, d.z); }); }
  if (e.paso) c.pisada(e.paso < 0.5 ? 'l' : 'r', 0, 0.045 * Math.sin(Math.PI * ((e.paso * 2) % 1)), 0);
  if (e.golpeado > 0.01) { const a = e.golpeado; for (const [n, f] of [['spine_02', 0.10], ['spine_03', 0.12], ['neck_01', 0.28], ['head', 0.26]]) { gira(c, n, V(-1, 0, 0), f * a); c.root.updateMatrixWorld(true); } if (e.lado) { gira(c, 'neck_01', V(0, 1, 0), 0.24 * a * e.lado); c.root.updateMatrixWorld(true); gira(c, 'head', V(0, 1, 0), 0.22 * a * e.lado); c.root.updateMatrixWorld(true); } }
  if (e.cae) { const [q, p] = guarda(c); c.relax(e.reloj); const h = c.wpos(c.bone('spine_03')); for (const s of ['l', 'r']) { const x = s === 'l' ? 1 : -1; c.reach(s, V(h.x + x * 0.52, h.y + 0.05, h.z + 0.14), V(x * 0.4, -0.6, -1), V(0, 0.3, 1), 1); } c.ground(); mezcla(c, q, p, ss(0, 0.45, e.cae)); c.ground(); }
  const yaw = k === 'r' ? Math.PI : 0, M = new T.Matrix4().compose(V(e.x || 0, 0, e.z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(esc, esc, esc)).invert();
  for (const [s, punto, w, codo, pulgar] of e.hacia || []) if (w > 0.001) c.reach(s, punto.clone().applyMatrix4(M), codo || V(s === 'l' ? 0.3 : -0.3, -1, 0), pulgar || V(s === 'l' ? -0.5 : 0.5, 0.7, -0.3), w);
  c.contact(); g.position.set(e.x || 0, 0, e.z); g.rotation.y = yaw; g.scale.setScalar(esc);
  if (e.cae) { const f = cl(e.cae / 0.78), a = 88 * f ** 2.2 - (e.cae > 0.78 ? 5 * Math.exp(-(e.cae - 0.78) * 7) * Math.abs(Math.sin((e.cae - 0.78) * 13)) : 0); g.rotation.x = -a * G2; g.position.y = 0.13 * ss(20, 88, a); g.position.z -= -0.10 * f; }
  c.root.traverse(o => { if (/^Contacto_/.test(o.name) && e.cae) o.visible = false; });
  g.updateMatrixWorld(true);
}
const cabeza = k => A[k].c.wpos(A[k].c.bone('head')).add(V(0, 0.07, 0));
// separación entre los dos en el segundo x de la acción, y paso en curso
function separa(s, x) {
  if (s.dist === 'entra') { const w = ss(1.05, 1.68, x), w2 = ss(1.9, 2.3, x); return [D.lejos + (D.cerca - D.lejos) * w + (D.adentro - D.cerca) * w2, w > 0.01 && w < 0.99 ? w : w2 > 0.01 && w2 < 0.99 ? w2 : 0]; }
  return [D[s.dist], 0];
}
const peso = (x, m) => x < 0 || x > LARGO[m] ? 0 : ss(0, 0.07, x) * (1 - ss(LARGO[m] - 0.22, LARGO[m], x));
const CABV = V(0, 0, 0);   // dónde está la cabeza de cada uno en guardia: ahí apuntan los golpes que pasan de largo
function coreografia(s, u) {
  const x = accion(s, u), [d, paso] = separa(s, x), reloj = 0.3 + s.t * 0.7 + x, z = { v: s.dist === 'entra' ? -D.lejos / 2 + (D.lejos - d) : -d / 2, r: s.dist === 'entra' ? D.lejos / 2 : d / 2 };
  // el gancho es corto: el alto quedó volcado hacia adelante después de su derecha y vos entrás un paso, hasta que el puño le llega con el codo doblado
  const gh = s.cae ? 1.25 : (s.golpes.find(q => q[3] === 'gancho') || [])[2], entra = gh ? ss(gh - 0.26, gh, x) : 0; 
  const E = {}; for (const k of ['v', 'r']) { const b = 0.5 + 0.5 * Math.sin(reloj * 4.2 + (k === 'r' ? 1.6 : 0)); E[k] = { z: z[k], reloj: reloj + (k === 'r' ? 1.3 : 0), movs: s.golpes.filter(q => q[0] === k).map(([, m, t]) => [m, x - t + IMP[m], peso(x - t + IMP[m], m)]), baja: 0.012 * b, golpeado: 0, hacia: [] }; }
  E.v.paso = paso || (entra > 0.01 && entra < 0.99 ? entra : 0);
  if (gh) { z.v += D.pasoZ * entra; E.v.z = z.v; E.v.x = D.pasoX * entra; E.r.baja += VUELCA * ss(gh - 0.5, gh - 0.12, x) * (s.cae ? 1 : 1 - ss(gh + 0.3, gh + 0.7, x)); }
  for (const t of s.esquivas || []) { const y = x - t, w = y < 0 || y > 0.9 ? 0 : 1; if (w) E.v.movs.push(['esquiva', y < 0.36 ? y : y, 1]); }
  for (const [a, b, h] of s.agacha || []) E.v.baja += h * ss(a, a + 0.26, x) * (1 - ss(b - 0.05, b + 0.3, x));
  for (const [k, m, t, da] of s.golpes) { const o = k === 'v' ? 'r' : 'v', y = x - t; if ((da === 'cabeza' || da === 'gancho') && y > -0.01) { E[o].golpeado = Math.max(E[o].golpeado, ss(-0.01, 0.07, y) * Math.exp(-Math.max(0, y - 0.1) * 3.2) * (da === 'gancho' ? 1.15 : 0.85)); if (da === 'gancho') E[o].lado = 1; } }
  if (s.cae && x > s.cae) { E.r.cae = x - s.cae; E.r.movs = []; E.r.golpeado *= 1 - ss(0.2, 0.8, E.r.cae); }
  // primera pasada: sin apuntar, para saber dónde quedan las cabezas. Los que esquivan dejan el blanco donde estaba en guardia
  const quieto = {}; for (const k of ['v', 'r']) { posar(k, { ...E[k], movs: [], baja: 0, golpeado: 0, hacia: [], cae: 0, paso: 0 }); quieto[k] = cabeza(k); }
  posar('v', E.v); posar('r', E.r); const ya = { v: cabeza('v'), r: cabeza('r') };
  for (const [k, m, t, da] of s.golpes) { const queda = 1 - ss(0, 0.32, E[k].cae || 0); if (queda < 0.001) continue;
    const o = k === 'v' ? 'r' : 'v', sg = k === 'v' ? 1 : -1, y = x - t, w = ss(-0.15, 0, y) * (1 - ss(0.09, 0.34, y)), mano = m === 'cross' ? 'r' : 'l';
    if (da === 'gancho') { // el brazo va armado (codo a 90, a la altura del puño) y barre en arco alrededor del hombro: de afuera hacia adentro
      const c = A.v.c, h = c.wpos(c.bone('upperarm_l')), f = 1 - ss(-0.22, 0, y), g = 1.35 * f - 0.35 * ss(0, 0.16, y), b = V(...BRAZO).applyAxisAngle(V(0, 1, 0), g); b.y -= 0.16 * f; if (y > -0.04 && y < 0.02) b.lerp(ya[o].clone().add(V(...COSTADO)).sub(h), 0.6);
      E[k].hacia.push([mano, h.add(b), ss(-0.32, -0.2, y) * (1 - ss(0.14, 0.34, y)), V(1, -0.05, -0.15).applyAxisAngle(V(0, 1, 0), g * 0.6), V(0, 1, 0)]); continue; }
    const p = (da === 'pasa' ? quieto[o] : ya[o]).clone(); p.z -= sg * (da === 'pasa' ? -0.12 : GUANTE - 0.02);
    if (da === 'pasa' && m === 'cross') { p.x += 0.10; p.y += 0.05; }
    // si después lo agarra el gancho, la derecha queda tirada y baja despacio: por eso la cara está abierta
    if (da === 'pasa' && s.golpes.some(q => q[3] === 'gancho')) { p.lerp(V(0.34, 0.92, z[k] - 0.40), ss(0.12, 0.42, y)); E[k].hacia.push([mano, p, ss(-0.15, 0, y) * (1 - ss(0.75, 1.1, y)) * queda], ['l', V(-0.24, 1.2, z[k] - 0.34), ss(0.16, 0.46, y) * (1 - ss(0.85, 1.2, y)) * queda]); continue; }
    E[k].hacia.push([mano, p, w]); }
  posar('r', E.r); posar('v', E.v);
  return { x, quieto, ya, z, d };
}

// ---------- cámara ----------
const FICHAS = ['reglas', 'uno', 'dos', 'tres'];   // con las fichas de las reglas arriba, los peleadores van más chicos y más abajo
function camara(s, u) {
  let i = s.cam.length - 1; while (i > 0 && u < s.cam[i][0]) i--; const c = s.cam[i], fin = i < s.cam.length - 1 ? s.cam[i + 1][0] : s.dur, k = 1 - (1 - cl((u - c[0]) / (fin - c[0]))) ** 1.7, L = j => c[j] + (c[j + 4] - c[j]) * k, az = L(1) * G2, el = L(2) * G2, d = (c[3] + (c[7] - c[3]) * k) * (FICHAS.includes(s.id) ? (c[2] > 60 ? 1.12 : 1.36) : c[2] > 60 ? 1 : 1.17);
  // en el tramo 'golpe' la cámara tiembla apenas
  const m = V(...c[4]); cam.position.set(m.x - Math.cos(az) * Math.cos(el) * d, m.y + Math.sin(el) * d, m.z + Math.sin(az) * Math.cos(el) * d);
  cam.up.set(0, 1, 0); if (c[2] > 60) cam.up.set(Math.sin(az), 0, Math.cos(az)); cam.lookAt(m); cam.setViewOffset(W, H, 0, FICHAS.includes(s.id) ? -270 : c[2] > 60 ? -170 : -215, W, H); cam.updateMatrixWorld(true); return c[2] > 60;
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
const REGLAS = ['1  CABEZA AFUERA', '2  ENTRÁ CON JAB', '3  GANCHO'];
function fichas(act, ver, u, sale = 1, tres = false) { const y = 500, w = 306, gap = 17; for (let i = 0; i < 3; i++) { const k = ver[i] == null ? 1 : ss(ver[i], ver[i] + 0.2, u); if (k * sale < 0.01) continue; const x = X0 + i * (w + gap), on = i === act, mist = i === 2 && !tres, txt = mist ? '3  ???' : REGLAS[i]; X.save(); X.globalAlpha = k * sale; X.translate(x + w / 2, y + 29); X.scale(1.12 - 0.12 * k, 1.12 - 0.12 * k); X.translate(-w / 2, -29);
    if (on || mist) { X.shadowColor = on ? VERDE : ORO; X.shadowBlur = 22; } caja(0, 0, w, 58, 10, on ? VERDE : mist ? ORO : 'rgba(12,13,24,.95)', on || mist ? null : 'rgba(255,255,255,.28)', 2); X.shadowBlur = 0; letra(txt, 20, 41, 36, on || mist ? '#120e06' : '#c4cadb', { w: 700, som: 0, max: w - 36 }); X.restore(); } }
function rotulo(txt, p, col, al, { dy = 0, n = 40, linea = null } = {}) { if (al < 0.01) return; X.save(); X.globalAlpha = al; X.font = F(n, 700, false); const w = X.measureText(txt).width + 36, x = cl(p[0] - w / 2, 24, W - w - 24), y = p[1] + dy; if (linea) { X.strokeStyle = col; X.lineWidth = 4; X.beginPath(); X.moveTo(...linea); X.lineTo(x + w / 2, y); X.stroke(); } caja(x, y - n, w, n + 20, 10, 'rgba(8,8,16,.80)', col, 3); letra(txt, x + 18, y + 3, n, col, { w: 700, it: false, som: 0 }); X.restore(); }
const quien = (s, u, a, b, al) => { rotulo(a, px(V(0, 0, A.v.g.position.z)), BLANCO, al, { n: 38, dy: 95 }); rotulo(b, px(V(0, 0, A.r.g.position.z)), '#ff9aa0', al, { n: 38, dy: 95 }); };
function sello(txt, x, y, col, u, t, f = 9) { const k = ss(t, t + 0.12, u) * (1 - ss(f, f + 0.2, u)); if (k < 0.01) return; X.save(); X.translate(x, y); X.rotate(-0.06); const e = 1.35 - 0.35 * k; X.scale(e, e); X.globalAlpha = k; X.font = F(60); const w = X.measureText(txt).width + 52; caja(-w / 2, -44, w, 84, 14, 'rgba(8,8,16,.86)', col, 5); letra(txt, 0, 20, 60, col, { a: 'center', som: 0 }); X.restore(); }
function trazo(P, col, al, { an = 7, raya = [], punta = false } = {}) { if (al < 0.01 || P.length < 2) return; X.save(); X.globalAlpha = al; X.strokeStyle = X.fillStyle = col; X.lineWidth = an; X.lineCap = raya.length ? 'butt' : 'round'; X.lineJoin = 'round'; X.setLineDash(raya); X.shadowColor = 'rgba(0,0,0,.7)'; X.shadowBlur = 8; X.beginPath(); P.forEach((p, i) => i ? X.lineTo(...p) : X.moveTo(...p)); X.stroke(); X.setLineDash([]); if (punta) { const b = P.at(-1), a = P[Math.max(0, P.length - 3)], g = Math.atan2(b[1] - a[1], b[0] - a[0]); X.translate(...b); X.rotate(g); X.beginPath(); X.moveTo(26, 0); X.lineTo(-12, -20); X.lineTo(-12, 20); X.fill(); } X.restore(); }
function cruz(p, r, al, col = ROJO) { if (al < 0.01) return; X.save(); X.globalAlpha = al; X.strokeStyle = col; X.lineWidth = 9; X.lineCap = 'round'; X.shadowColor = '#000'; X.shadowBlur = 8; for (const s of [1, -1]) { X.beginPath(); X.moveTo(p[0] - r, p[1] - r * s); X.lineTo(p[0] + r, p[1] + r * s); X.stroke(); } X.restore(); }
function aro(p, r, col, al) { if (al < 0.01) return; X.save(); X.globalAlpha = al; X.strokeStyle = col; X.lineWidth = 7; X.shadowColor = '#000'; X.shadowBlur = 8; X.beginPath(); X.arc(...p, r, 0, 7); X.stroke(); X.restore(); }
const guante = (k, m) => { const c = A[k].c, h = c.wpos(c.bone('hand_' + m)), n = c.wpos(c.bone('middle_02_' + m)); return h.lerp(n, 1.15); };

// ---------- cada tramo ----------
const en = (u, a, b, f = 0.2) => ss(a, a + f, u) * (1 - ss(b - f, b, u));
const lona = (k, r) => px(V(0, 0.02, A[k].g.position.z + r));
const DIB = {
  gancho(s, u) { titulo(s, u, 'EL ALTO', 'EL ALTO SOLO TE GANA', 0.15, 'SI TE QUEDÁS LEJOS.', 1.95, ORO); quien(s, u, 'VOS', 'EL ALTO', en(u, 0.1, s.dur)); rotulo('SU ALCANCE', px(V(0, 0.02, 0)), ROJO, en(u, 0.35, s.dur), { dy: 80 }); },
  error(s, u) { titulo(s, u, 'EL ERROR', 'ÉL TE LLEGA.', 1.45, 'VOS, NO.', 2.55, ROJO); const arriba = u < 1.25;
    if (arriba) { rotulo('ÉL', px(cabeza('r')), '#ff9aa0', en(u, 0.1, 1.25), { dy: -140 }); rotulo('VOS', px(cabeza('v')), BLANCO, en(u, 0.1, 1.25), { dy: 190 }); }
    const k = en(u, 3.2, s.dur, 0.18); if (k > 0) { const a = px(guante('v', 'l')), c = cabeza('r'); c.z -= 0.12; c.y -= 0.02; const b = px(c); trazo([a, b], ROJO, k, { raya: [14, 10] }); for (const p of [a, b]) trazo([[p[0], p[1] - 26], [p[0], p[1] + 26]], ROJO, k);
      X.save(); X.globalAlpha = k; caja(X0, 1330, 400, 132, 14, 'rgba(8,8,16,.86)', 'rgba(255,255,255,.2)', 2); X.restore(); letra('TE FALTAN', X0 + 26, 1376, 32, GRIS, { al: k, w: 700, it: false, som: 0, esp: 2 }); letra(`${D.falta} CM`, X0 + 26, 1440, 68, ROJO, { al: k, som: 0 }); } },
  reglas(s, u) { titulo(s, u, '3 REGLAS', '3 REGLAS PARA GANARLE', 0.15, 'AL ALTO.', 1.3, ORO); fichas(-1, [0.5, 0.75, 1.0], u); marcaApp(ss(0.9, 1.2, u));
    const k = en(u, 2.35, s.dur, 0.2); if (k > 0) { X.save(); X.globalAlpha = k; X.translate(0, 26 * (1 - ss(2.35, 2.6, u))); X.shadowColor = ORO; X.shadowBlur = 18; caja(X0, 1420, 700, 138, 18, 'rgba(8,8,16,.9)', ORO, 4); X.shadowBlur = 0; caja(X0 + 22, 1443, 104, 92, 14, ORO); letra('#3', X0 + 74, 1512, 66, '#120e06', { a: 'center', som: 0 }); letra('ASÍ', X0 + 150, 1474, 30, GRIS, { w: 700, it: false, som: 0, esp: 3 }); const w = letra('FRAZIER ', X0 + 150, 1532, 56, ORO, { som: 0 }); letra('TIRÓ A ALI', X0 + 150 + w, 1532, 56, BLANCO, { som: 0 }); X.restore(); }
    const q = en(u, 4.4, s.dur, 0.18); if (q > 0) { X.save(); X.globalAlpha = q; caja(X0, 1336, 440, 62, 31, 'rgba(8,8,16,.9)', ORO, 3); letra('ALI · 31-0 · INVICTO', X0 + 220, 1380, 38, BLANCO, { a: 'center', w: 700, it: false, som: 0 }); X.restore(); } },
  uno(s, u, E) { titulo(s, u, 'REGLA 1', 'CABEZA AFUERA.', 0.2, 'SU JAB PASA DE LARGO.', 2.7, VERDE); fichas(0, [], u); marcaApp(1); const top = u > 0.95 && u < 2.65;
    if (top) { const a = E.quieto.r.clone(), b = E.quieto.v.clone(); a.x -= 0.12; b.z -= 0.55; trazo([px(a), px(b)], BLANCO, en(u, 1.0, 2.65, 0.1), { raya: [18, 13], punta: true }); aro(px(E.quieto.v), 62, ROJO, en(u, 1.05, 2.65, 0.12)); cruz(px(E.quieto.v), 26, en(u, 1.75, 2.65, 0.12)); rotulo('LÍNEA DEL JAB', px(b), BLANCO, en(u, 1.1, 2.65, 0.12), { dy: 90, n: 36 }); }
    if (u >= 2.65) { aro(px(E.quieto.v), 70, ROJO, en(u, 2.9, 4.6) * 0.9); sello('AL AIRE', 760, 1430, VERDE, u, 3.45, 4.9); } },
  dos(s, u) { titulo(s, u, 'REGLA 2', 'ENTRÁ CON TU JAB.', 0.6, 'ADENTRO, LE SOBRA BRAZO.', 2.2, VERDE); fichas(1, [], u); marcaApp(1); if (u >= 2.3 && u < 3.3) rotulo('TU ZONA', px(V(0, 0, A.r.g.position.z - 0.95)), VERDE, en(u, 2.45, 3.3, 0.14), { dy: 230 }); if (u >= 3.3) { rotulo('SE PASA', px(guante('r', 'r')), ROJO, en(u, 3.55, 4.8), { dy: -70 }); } },
  tres(s, u, E) { titulo(s, u, 'REGLA 3', 'GANCHO DE IZQUIERDA.', 0.7, 'CUANDO TIRA LA DERECHA.', 2.2, VERDE); fichas(2, [], u, 1, u > 0.7); marcaApp(1);
    if (u < 2.3) aro(px(guante('v', 'l')), 78 + 8 * Math.sin(u * 9), VERDE, en(u, 0.9, 2.3));
    if (u >= 2.3 && u < 4.5) { rotulo('SU DERECHA', px(guante('r', 'r')), ROJO, en(u, 2.7, 4.4), { dy: -80 }); rotulo('AGACHATE', px(cabeza('v')), VERDE, en(u, 3.45, 4.5), { dy: 380 }); }
    if (u >= 4.5 && u < 6.3) { if (u > 5.2) sello('POR AFUERA', 540, 1500, VERDE, u, 5.3, 6.1); }
    if (u >= 6.3) { const k = en(u, 6.35, s.dur); X.save(); X.globalAlpha = k; caja(X0, 582, 470, 56, 28, 'rgba(8,8,16,.88)', BLANCO, 3); letra('REPETICIÓN · VELOCIDAD REAL', X0 + 235, 622, 33, BLANCO, { a: 'center', w: 700, it: false, som: 0 }); X.restore(); } },
  caida(s, u) { titulo(s, u, 'FRAZIER VS ALI', 'ASÍ FRAZIER', 0.2, 'TIRÓ A ALI.', 0.95, ORO); marcaApp(1); const k = en(u, 2.1, s.dur); X.save(); X.globalAlpha = k; caja(X0, 500, 330, 60, 30, 'rgba(8,8,16,.88)', ORO, 3); letra('1971 · ROUND 15', X0 + 165, 543, 38, ORO, { a: 'center', w: 700, it: false, som: 0 }); X.restore();
    quien(s, u, 'FRAZIER', 'ALI', en(u, 0.1, 1.75)); sello('CAÍDA', 700, 1500, VERDE, u, 2.55, 5.3); },
  guardalo(s, u) { oscuro(0.72 * ss(0, 0.25, u)); titulo(s, u, 'GUARDÁ ESTE VIDEO', 'GUARDALO.', 0.12); const k = ss(0.35, 0.6, u) * (1 - ss(s.dur - 0.14, s.dur, u)), e = 0.7 + 0.3 * k + 0.12 * Math.sin(Math.PI * cl((u - 0.35) / 0.35)); X.save(); X.globalAlpha = k; X.translate(540, 900); X.scale(e, e); X.shadowColor = ORO; X.shadowBlur = 40; X.fillStyle = ORO; X.beginPath(); X.moveTo(-95, -120); X.arcTo(-95, -142, -70, -142, 24); X.lineTo(70, -142); X.arcTo(95, -142, 95, -118, 24); X.lineTo(95, 140); X.lineTo(0, 62); X.lineTo(-95, 140); X.closePath(); X.fill(); X.restore(); },
  app(s, u) { telefono(s, u); },
  cierre(s, u) { oscuro(0.93); const k = ss(0.05, 0.4, u), l = 230 * (0.85 + 0.15 * k); X.save(); X.globalAlpha = k; X.beginPath(); X.roundRect(540 - l / 2, 740 - l / 2, l, l, 50); X.clip(); X.drawImage(logo, 540 - l / 2, 740 - l / 2, l, l); X.restore(); letra('MARTIALL', 540, 1010, 150, BLANCO, { al: k, a: 'center' }); letra('Entrená con tu coach', 540, 1076, 54, ORO, { al: ss(0.3, 0.6, u), a: 'center', w: 700 }); const q = ss(0.6, 0.85, u); X.save(); X.globalAlpha = q; caja(350, 1180, 380, 92, 46, BLANCO); letra('SEGUINOS', 540, 1245, 56, '#17120a', { a: 'center', som: 0 }); X.restore(); letra('martiall.vercel.app', 540, 1350, 42, GRIS, { al: q, a: 'center', w: 700, it: false }); },
};
const oscuro = a => { X.fillStyle = `rgba(6,5,12,${a})`; X.fillRect(0, 0, W, H); };
// el teléfono: Kai practica el gancho de frente, con los puntos que sigue la cámara de la app
const PUNTOS = [['head', 'neck_01'], ['upperarm_l', 'upperarm_r'], ['upperarm_l', 'lowerarm_l'], ['lowerarm_l', 'hand_l'], ['upperarm_r', 'lowerarm_r'], ['lowerarm_r', 'hand_r'], ['upperarm_l', 'thigh_l'], ['upperarm_r', 'thigh_r'], ['thigh_l', 'thigh_r'], ['thigh_l', 'calf_l'], ['calf_l', 'foot_l'], ['thigh_r', 'calf_r'], ['calf_r', 'foot_r']];
const PRACTICA = [1.15, 2.55];
function telefono(s, u) {
  oscuro(0.78); const k = ss(0, 0.32, u) * (1 - ss(s.dur - 0.15, s.dur, u)), w = 560, h = 1090, x = 260, y = 400 + 90 * (1 - ss(0, 0.36, u));
  letra('PRACTICALO', 540, 270, 92, BLANCO, { al: ss(0.1, 0.35, u) * k, a: 'center' }); letra('FRENTE A LA CÁMARA', 540, 350, 66, ORO, { al: ss(0.7, 0.95, u) * k, a: 'center' });
  const movs = PRACTICA.map(t => ['hook', u - t + IMP.hook, peso(u - t + IMP.hook, 'hook')]); posar('v', { z: 0, reloj: 3 + u, movs, baja: 0.01, golpeado: 0, hacia: [] }); A.r.g.visible = marcas.g.visible = imp.g.visible = false;
  cam.clearViewOffset(); cam.up.set(0, 1, 0); cam.position.set(-0.55, 1.25, 4.3); cam.lookAt(0, 0.98, 0); cam.updateMatrixWorld(true); arena.update(cam, A.v.c); R.render(S, cam); A.r.g.visible = marcas.g.visible = imp.g.visible = true;
  X.save(); X.globalAlpha = k; X.shadowColor = '#000'; X.shadowBlur = 60; caja(x - 16, y - 16, w + 32, h + 32, 84, '#1b1c26', '#5a5d70', 4); X.shadowBlur = 0; X.beginPath(); X.roundRect(x, y, w, h, 68); X.clip(); X.fillStyle = '#0b0a13'; X.fillRect(x, y, w, h);
  const q = h / H * 1.02, iw = W * q, ox = x + w / 2 - iw / 2, oy = y + 30; X.drawImage(R.domElement, ox, oy, iw, H * q); const P = n => { const p = px(A.v.c.wpos(A.v.c.bone(n))); return [ox + p[0] * q, oy + p[1] * q]; };
  X.strokeStyle = 'rgba(53,224,255,.85)'; X.lineWidth = 5; for (const [a, b] of PUNTOS) { X.beginPath(); X.moveTo(...P(a)); X.lineTo(...P(b)); X.stroke(); } X.fillStyle = '#fff'; for (const n of new Set(PUNTOS.flat())) { X.beginPath(); X.arc(...P(n), 8, 0, 7); X.fill(); }
  const g = X.createLinearGradient(0, y, 0, y + 190); g.addColorStop(0, 'rgba(8,7,14,.95)'); g.addColorStop(1, 'rgba(8,7,14,0)'); X.fillStyle = g; X.fillRect(x, y, w, 190); caja(x + w / 2 - 80, y + 20, 160, 42, 21, '#000'); letra('MARTIALL', x + 40, y + 122, 44, BLANCO, { som: 0 }); caja(x + w - 172, y + 86, 136, 44, 22, 'rgba(200,30,40,.9)'); X.fillStyle = '#fff'; X.beginPath(); X.arc(x + w - 150, y + 108, 7, 0, 7); X.fill(); letra('EN VIVO', x + w - 134, y + 118, 28, '#fff', { w: 700, it: false, som: 0 });
  const n = PRACTICA.filter(t => u >= t).length, t = PRACTICA[n - 1] ?? 9, v = ss(t, t + 0.1, u) * (1 - ss(t + 0.95, t + 1.15, u)); const g2 = X.createLinearGradient(0, y + h - 330, 0, y + h); g2.addColorStop(0, 'rgba(8,7,14,0)'); g2.addColorStop(0.6, 'rgba(8,7,14,.9)'); X.fillStyle = g2; X.fillRect(x, y + h - 330, w, 330); letra('GANCHO', x + w / 2, y + h - 78, 62, BLANCO, { a: 'center' }); letra(`COMBO ${n}`, x + w / 2, y + h - 36, 32, ORO, { a: 'center', w: 700, it: false, al: n ? 1 : 0 }); if (v > 0) { X.save(); X.translate(x + w / 2, y + h - 180); const e = 1.3 - 0.3 * v; X.scale(e, e); letra('¡PERFECTO!', 0, 0, 92, '#35e0ff', { al: v, a: 'center' }); X.restore(); }
  X.restore(); letra('MARTIALL', 540, 1610, 84, BLANCO, { al: ss(1.9, 2.2, u) * k, a: 'center' }); letra('martiall.vercel.app', 540, 1664, 44, ORO, { al: ss(1.9, 2.2, u) * k, a: 'center', w: 700, it: false });
}
function pisar(s, u) { const zr = A.r.g.position.z, zv = A.v.g.position.z, y = 0.012; let r = 0, v = 0, h = 0;
  if (s.id === 'gancho') r = ss(0.1, 0.5, u); if (s.id === 'error') { r = ss(0, 0.3, u); v = ss(0.3, 0.7, u); } if (s.id === 'reglas') r = 0.7; if (s.id === 'uno') r = 0.55; if (s.id === 'dos') { r = u < 2.3 ? 0.8 : 1; h = ss(2.3, 2.6, u); }
  marcas.rojo.ver(r, 0, zr, y); marcas.verde.ver(v, 0, zv, y + 0.004); marcas.hueco.ver(h, 0, zr, y + 0.004); }

// chispas: se prenden cuando la acción cruza el impacto
function chispas(s, u, t) { const x = accion(s, u); for (const [k, m, h, da] of s.golpes) if ((da === 'cabeza' || da === 'gancho') && xAnt < h && x >= h) { const p = guante(k, 'l'), z = k === 'v' ? 1 : -1; imp.golpe(t, p, da === 'gancho' ? V(-0.8, 0.1, 0.6).normalize() : V(0, 0, z), da === 'gancho' ? 1.2 : 0.8); } xAnt = x; }

export function cuadro(t) {
  const s = TRAMOS.findLast(q => t >= q.t - 1e-6), u = t - s.t; X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1;
  if (s !== tramoAnt || accion(s, u) < xAnt) { imp.limpiar(); xAnt = accion(s, Math.max(0, u - 1 / 30)); tramoAnt = s; }
  if (s.id === 'cierre') { X.fillStyle = '#08070d'; X.fillRect(0, 0, W, H); DIB.cierre(s, u); const f = Math.max(ss(s.dur - 0.3, s.dur - 0.02, u)); if (f) oscuro(f); return; }
  arena.clock = 12 + t; const E = coreografia(s, u); camara(s, u); chispas(s, u, t); pisar(s, u); imp.update(t, cam); arena.update(cam, null); R.render(S, cam); X.drawImage(R.domElement, 0, 0);
  const g = X.createRadialGradient(W / 2, H * 0.56, H * 0.24, W / 2, H * 0.55, H * 0.66); g.addColorStop(0, 'rgba(5,4,12,.05)'); g.addColorStop(1, 'rgba(5,4,12,.82)'); X.fillStyle = g; X.fillRect(0, 0, W, H); const g2 = X.createLinearGradient(0, 0, 0, 640); g2.addColorStop(0, 'rgba(5,4,12,.9)'); g2.addColorStop(0.65, 'rgba(5,4,12,.62)'); g2.addColorStop(1, 'rgba(5,4,12,0)'); X.fillStyle = g2; X.fillRect(0, 0, W, 640);
  DIB[s.id](s, u, E);
}
export const foto = (t, q = 0.93) => { cuadro(t); return out.toDataURL('image/jpeg', q); };
