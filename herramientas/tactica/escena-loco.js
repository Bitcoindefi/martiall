// Video táctico "Te tiran a lo loco" (sale de escena.js): dos peleadores en el ring, marcas en la lona, cámara desde arriba y textos. Dibuja cada cuadro por su segundo; lo maneja grabar.mjs.
import * as T from '../../3d/three-lite.js';
import { createCoach } from '../../coach3d.js';
import { createArena } from '../../arena3d.js';
import { createImpacto } from '../../impacto3d.js';
import { GALLOS, visteGallo } from '../../gallos.js';
import { TRAMOS, DUR, IMP, LARGO, accion } from './guion-loco.js';

const W = 1080, H = 1920, ORO = '#f8b83a', ROJO = '#ff4350', VERDE = '#3ddc7f', BLANCO = '#fff', GRIS = '#aab0c4';
const V = (x, y, z) => new T.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a || 1e-6)); return x * x * (3 - 2 * x); };
const out = document.getElementById('v'), X = out.getContext('2d'), G2 = Math.PI / 180;
const VOS = { filtros: { main: 'grayscale(1) brightness(5)' }, piel: [1, 1, 1], huesos: {} };
// el que tira a lo loco: el gallo blanco y rojo de la app, apenas más grande
const LOCO = { esc: 1.03, piel: [0.86, 0.72, 0.62], filtros: { Shorts: 'hue-rotate(125deg) saturate(1.4) brightness(1.3)' }, huesos: { spine_01: [1.06, 1], head: [1.02, 1] } };
let R, S, cam, arena, imp, A, D, marcas, logo, tramoAnt = null, xAnt = -1;

export async function iniciar() {
  await Promise.all(['italic 800 60px BC', 'italic 700 60px BC', '700 60px BC'].map(f => document.fonts.load(f)));
  logo = new Image(); logo.src = '/icons/icon-512.png'; await logo.decode();
  R = new T.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H, false); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.1; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  S = new T.Scene(); S.background = new T.Color('#08070d'); cam = new T.PerspectiveCamera(30, W / H, 0.1, 40);
  arena = await createArena(T, S, { base: '/3d/', renderer: R }); arena.setQuality(0.3); arena.clock = 12;
  const apaga = { canvas: 0.30, led: 0.22, screen: 0.2, flags: 0.2, far: 0.35, apron: 0.45 }; arena.root.traverse(o => { if (apaga[o.name]) { o.material = o.material.clone(); o.material.color.multiplyScalar(apaga[o.name]); } });
  const sh = arena.lights.key.shadow.camera; Object.assign(sh, { left: -2.6, right: 2.6, top: 2.8, bottom: -2.6 }); sh.updateProjectionMatrix();
  GALLOS.vos = VOS; GALLOS.loco = LOCO;
  A = { v: await peleador('vos', 0), r: await peleador('loco', 3) }; A.r.esc = LOCO.esc;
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
const GUANTE = 0.30;   // de la muñeca al centro de la cabeza, con el guante apoyado
// distancias medidas, para ajustar el guion: hasta dónde llega cada golpe y dónde está la cabeza en guardia
function medir() { D = {}; const { c } = A.v; for (const m in IMP) { c.poseAt(m, IMP[m]); const p = c.wpos(c.bone('hand_' + mano(m))); D[m] = p.toArray().map(q => +q.toFixed(2)); } c.poseAt('idle', 0.3); D.cab = c.wpos(c.bone('head')).toArray().map(q => +q.toFixed(2)); }
const mano = m => m === 'jab' || m === 'hook' ? 'l' : 'r';

// ---------- marcas en la lona ----------
// el pasillo por donde vienen los golpes: una banda roja que sale del rival
function hacerMarcas() {
  const g = new T.Group(), mat = (color, opacity) => new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false, side: T.DoubleSide }), q = new T.Group(), AN = 0.78, LA = 4.6, lleno = mat(ROJO, 0.2), borde = mat(ROJO, 0.95);
  const pon = (w, h, x, y, m) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(x, y, 0); q.add(o); };
  pon(AN, LA, 0, 0, lleno); for (const l of [-1, 1]) for (let i = 0; i < 16; i++) pon(0.028, LA / 27, l * AN / 2, LA * ((i + 0.5) / 16 - 0.5), borde);
  q.rotation.x = -Math.PI / 2; q.position.set(0, 0.012, -0.1); q.renderOrder = 2; g.add(q);
  return { g, ver(al) { q.visible = al > 0.01; lleno.opacity = 0.24 * al; borde.opacity = 0.95 * al; } };
}

// ---------- movimiento ----------
const gira = (c, n, ax, a) => c.setWorld(c.bone(n), new T.Quaternion().setFromAxisAngle(ax, a).multiply(c.wq(c.bone(n))));
function mezcla(c, q, p, w) { c.skel.bones.forEach((b, i) => b.quaternion.copy(q[i].slerp(b.quaternion, w))); const pv = c.bone('pelvis'); pv.position.copy(p.lerp(pv.position, w)); c.root.updateMatrixWorld(true); }
const guarda = c => [c.skel.bones.map(b => b.quaternion.clone()), c.bone('pelvis').position.clone()];
// posa a un peleador en el origen y después lo lleva a su lugar. e: { x, z, yaw, reloj, movs: [[mov, segundo, peso]], baja, tapa, golpeado, pies, hacia: [[mano, punto del mundo, peso, codo, pulgar]] }
function posar(k, e) {
  const { c, g, esc } = A[k]; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); g.updateMatrixWorld(true);
  c.setHand('fist'); c.poseAt('idle', e.reloj);
  for (const [m, x, w] of e.movs) if (w > 0.001) { const [q, p] = guarda(c); c.poseAt(m, x); mezcla(c, q, p, w); c.ground(); }
  c.handPose();
  if (e.baja > 0.002) { const pie = ['l', 'r'].map(s => c.wpos(c.bone('foot_' + s))), pv = c.bone('pelvis'), w = c.wpos(pv); w.y -= e.baja; w.z += e.baja * 0.12; pv.position.copy(pv.parent.worldToLocal(w)); c.root.updateMatrixWorld(true); for (const n of ['spine_01', 'spine_02', 'spine_03']) { gira(c, n, V(1, 0, 0), e.baja * 0.62); c.root.updateMatrixWorld(true); } gira(c, 'head', V(1, 0, 0), -e.baja * 0.7); c.root.updateMatrixWorld(true);
    ['l', 'r'].forEach((s, i) => { const d = pie[i].sub(c.wpos(c.bone('foot_' + s))); c.pisada(s, d.x, d.y, d.z); }); }
  if (e.pies) for (const s of ['l', 'r']) { const { a, b, f } = e.pies[s], F = c.wpos(c.bone('foot_' + s)).multiplyScalar(esc), en = p => V(F.x, 0, F.z).applyAxisAngle(V(0, 1, 0), p.yaw).add(V(p.x, 0, p.z)), pa = en(a), pb = en(b), q = pa.clone().lerp(pb, f), alto = Math.min(0.07, 0.4 * pa.distanceTo(pb)) * Math.sin(Math.PI * f); q.sub(V(e.x, 0, e.z)).applyAxisAngle(V(0, 1, 0), -e.yaw).sub(V(F.x, 0, F.z)).divideScalar(esc); if (q.length() > 0.32) q.setLength(0.32); if (q.length() > 0.004 || alto > 0.002) c.pisada(s, q.x, alto, q.z); }
  if (e.golpeado > 0.01) { const a = e.golpeado; for (const [n, f] of [['spine_02', 0.10], ['spine_03', 0.12], ['neck_01', 0.28], ['head', 0.26]]) { gira(c, n, V(-1, 0, 0), f * a); c.root.updateMatrixWorld(true); } if (e.lado) { gira(c, 'neck_01', V(0, 1, 0), 0.24 * a * e.lado); c.root.updateMatrixWorld(true); gira(c, 'head', V(0, 1, 0), 0.22 * a * e.lado); c.root.updateMatrixWorld(true); } }
  if (e.tapa > 0.01) { const h = c.wpos(c.bone('head')); for (const s of ['l', 'r']) { const x = s === 'l' ? 1 : -1; c.reach(s, V(h.x + x * 0.115, h.y - 0.035, h.z + 0.185), V(x * 0.35, -1, 0.25), V(-x * 0.3, 0.2, -1), e.tapa); } }
  const yaw = e.yaw, M = new T.Matrix4().compose(V(e.x || 0, 0, e.z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(esc, esc, esc)).invert();
  for (const [s, punto, w, codo, pulgar] of e.hacia || []) if (w > 0.001) c.reach(s, punto.clone().applyMatrix4(M), codo || V(s === 'l' ? 0.3 : -0.3, -1, 0), pulgar || V(s === 'l' ? -0.5 : 0.5, 0.7, -0.3), w);
  c.contact(); g.position.set(e.x || 0, 0, e.z); g.rotation.y = yaw; g.scale.setScalar(esc);
  g.updateMatrixWorld(true);
}
const cabeza = k => A[k].c.wpos(A[k].c.bone('head')).add(V(0, 0.07, 0));
const peso = (x, m) => x < 0 || x > LARGO[m] ? 0 : ss(0, 0.13, x) * (1 - ss(LARGO[m] - 0.24, LARGO[m], x));
const tramoDe = (P, x) => { if (x <= P[0][0]) return P[0]; for (let i = 1; i < P.length; i++) if (x < P[i][0]) { const a = P[i - 1], b = P[i], w = (x - a[0]) / (b[0] - a[0]), k = 0.55 * w + 0.45 * w * w * (3 - 2 * w); return a.map((q, j) => q + (b[j] - q) * k); } return P.at(-1); };
// dónde está parado cada uno en el segundo x de la acción
function lugar(s, k, x) { const p = tramoDe(s[k], x); if (k === 'r') return { x: p[1], z: p[2], yaw: p[3] * G2 }; const o = tramoDe(s.r, x - 0.06); return { x: p[1], z: p[2], yaw: Math.atan2(o[1] - p[1], o[2] - p[2]) }; }
// los pies pisan y se quedan: cada uno se levanta medio ciclo y el otro medio está clavado en la lona
const CICLO = 0.30;
function pies(s, k, x) { const o = {}; for (const [l, f0] of [['l', 0], ['r', 0.5]]) { const q = x / CICLO + f0, n = Math.floor(q), en = i => lugar(s, k, (i + 0.75 - f0) * CICLO); o[l] = { a: en(n - 1), b: en(n), f: ss(0, 0.5, q - n) }; } return o; }
function coreografia(s, u) {
  const x = accion(s, u), reloj = 0.3 + s.t * 0.7 + x, E = {};
  for (const k of ['v', 'r']) { const b = 0.5 + 0.5 * Math.sin(reloj * 4.2 + (k === 'r' ? 1.6 : 0)), p = lugar(s, k, x), q = lugar(s, k, x - 0.1), vel = Math.hypot(p.x - q.x, p.z - q.z) / 0.1;
    E[k] = { ...p, reloj: reloj + (k === 'r' ? 1.3 : 0), baja: 0.015 + 0.012 * b + 0.03 * cl(vel / 1.2), golpeado: 0, hacia: [], tapa: 0, pies: pies(s, k, x), movs: s.golpes.filter(g => g[0] === k).map(([, m, t, da]) => { let y = x - t; if (da === 'grande' && y > 0.06) y = y < 0.7 ? 0.06 + (y - 0.06) * 0.1 : 0.124 + (y - 0.7); return [m, y + IMP[m], peso(y + IMP[m], m)]; }) }; }
  // amaga: el rival arma el golpe y el jab se lo corta antes de que salga
  for (const [m, t, corta] of s.amaga || []) { const y = x - t + IMP[m]; if (y > 0 && x < corta + 0.3) E.r.movs.push([m, Math.min(y, 0.2), ss(0, 0.13, y) * (1 - ss(corta, corta + 0.28, x))]); }
  if (s.tapa) E.v.tapa = ss(s.tapa[0], s.tapa[0] + 0.25, x) * (1 - ss(s.tapa[1], s.tapa[1] + 0.25, x)); E.v.baja += 0.05 * E.v.tapa;
  for (const [k, m, t, da] of s.golpes) { const o = k === 'v' ? 'r' : 'v', y = x - t, g = ss(-0.01, 0.07, y) * Math.exp(-Math.max(0, y - 0.1) * 3.2); if (y < -0.01) continue; if (da === 'cabeza') { E[o].golpeado = Math.max(E[o].golpeado, g * (m === 'jab' ? 0.95 : 1.35)); if (m !== 'jab' && m !== 'cross') E[o].lado = 1; } if (da === 'guardia') E[o].golpeado = Math.max(E[o].golpeado, 0.3 * g); if (da === 'grande') E[k].baja += 0.10 * ss(-0.05, 0.12, y) * (1 - ss(0.75, 1.1, y)); }
  posar('v', E.v); posar('r', E.r); const ya = { v: cabeza('v'), r: cabeza('r') };
  for (const [k, m, t, da] of s.golpes) { if (da !== 'cabeza' && da !== 'guardia') continue; const o = k === 'v' ? 'r' : 'v', y = x - t; if (y < -0.2 || y > 0.4) continue;
    const dir = ya[o].clone().sub(ya[k]).setY(0).normalize(), h = mano(m), lado = V(0, 1, 0).cross(dir).multiplyScalar(h === 'l' ? 1 : -1), p = ya[o].clone();   // lado: hacia afuera, del lado de la mano que pega
    if (m === 'jab' || m === 'cross') { p.addScaledVector(dir, -(GUANTE - 0.03)); p.y -= o === 'r' ? 0.09 : 0.04; E[k].hacia.push([h, p, ss(-0.15, 0, y) * (1 - ss(0.09, 0.34, y))]); continue; }
    const f = 1 - ss(-0.2, 0, y), a = da === 'guardia' ? 0.33 : 0.25; p.addScaledVector(lado, a + 0.3 * f).addScaledVector(dir, -0.10 - 0.12 * f); p.y -= 0.03; E[k].hacia.push([h, p, ss(-0.17, -0.02, y) * (1 - ss(0.05, 0.26, y)), V(h === 'l' ? 1 : -1, 0.25, -0.2), V(0, 1, 0)]); }
  // el golpe grande que erró: la derecha sigue de largo, cruzada y abajo, y la otra mano se cae. Por eso la cara queda abierta
  for (const [k, , t, da] of s.golpes) if (da === 'grande') { const y = x - t, w = 1 - ss(0.78, 1.15, y), en = (a, b, c) => V(a, b, c).applyAxisAngle(V(0, 1, 0), E[k].yaw).add(V(E[k].x, 0, E[k].z)); if (y > 0) E[k].hacia.push(['r', en(0.36, 0.98, 0.52), ss(0.02, 0.24, y) * w], ['l', en(0.40, 0.92, 0.16), ss(-0.02, 0.2, y) * w]); }
  posar('r', E.r); posar('v', E.v);
  return { x, ya };
}

// ---------- cámara ----------
const FICHAS = ['reglas', 'uno', 'dos', 'tres', 'junto'];   // con las fichas de las reglas arriba, los peleadores van más chicos y más abajo
function camara(s, u) {
  let i = s.cam.length - 1; while (i > 0 && u < s.cam[i][0]) i--; const c = s.cam[i], fin = i < s.cam.length - 1 ? s.cam[i + 1][0] : s.dur, k = 1 - (1 - cl((u - c[0]) / (fin - c[0]))) ** 1.7, L = j => c[j] + (c[j + 4] - c[j]) * k, az = L(1) * G2, el = L(2) * G2, d = (c[3] + (c[7] - c[3]) * k) * (FICHAS.includes(s.id) ? (c[2] > 60 ? 1.12 : 1.36) : c[2] > 60 ? 1 : 1.17);
  // la cámara sigue el punto medio entre los dos, salvo desde arriba: ahí queda quieta, así se ve quién se mueve
  const m = V(...c[4]); if (c[2] < 60) { m.x += (A.v.g.position.x + A.r.g.position.x) / 2; m.z += (A.v.g.position.z + A.r.g.position.z) / 2; } cam.position.set(m.x - Math.cos(az) * Math.cos(el) * d, m.y + Math.sin(el) * d, m.z + Math.sin(az) * Math.cos(el) * d);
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
const REGLAS = ['1  DIAGONAL', '2  JAB', '3  TU DERECHA'];
function fichas(act, ver, u, sale = 1, tres = false) { const y = 500, w = 306, gap = 17; for (let i = 0; i < 3; i++) { const k = ver[i] == null ? 1 : ss(ver[i], ver[i] + 0.2, u); if (k * sale < 0.01) continue; const x = X0 + i * (w + gap), on = i === act || act === 3, mist = i === 2 && !tres, txt = mist ? '3  ???' : REGLAS[i]; X.save(); X.globalAlpha = k * sale; X.translate(x + w / 2, y + 29); X.scale(1.12 - 0.12 * k, 1.12 - 0.12 * k); X.translate(-w / 2, -29);
    if (on || mist) { X.shadowColor = on ? VERDE : ORO; X.shadowBlur = 22; } caja(0, 0, w, 58, 10, on ? VERDE : mist ? ORO : 'rgba(12,13,24,.95)', on || mist ? null : 'rgba(255,255,255,.28)', 2); X.shadowBlur = 0; letra(txt, 20, 41, 36, on || mist ? '#120e06' : '#c4cadb', { w: 700, som: 0, max: w - 36 }); X.restore(); } }
function rotulo(txt, p, col, al, { dy = 0, n = 40, linea = null } = {}) { if (al < 0.01) return; X.save(); X.globalAlpha = al; X.font = F(n, 700, false); const w = X.measureText(txt).width + 36, x = cl(p[0] - w / 2, 24, W - w - 24), y = p[1] + dy; if (linea) { X.strokeStyle = col; X.lineWidth = 4; X.beginPath(); X.moveTo(...linea); X.lineTo(x + w / 2, y); X.stroke(); } caja(x, y - n, w, n + 20, 10, 'rgba(8,8,16,.80)', col, 3); letra(txt, x + 18, y + 3, n, col, { w: 700, it: false, som: 0 }); X.restore(); }
const quien = (s, u, a, b, al) => { rotulo(a, px(A.v.g.position), BLANCO, al, { n: 38, dy: 95 }); rotulo(b, px(A.r.g.position), '#ff9aa0', al, { n: 38, dy: 95 }); };
function sello(txt, x, y, col, u, t, f = 9) { const k = ss(t, t + 0.12, u) * (1 - ss(f, f + 0.2, u)); if (k < 0.01) return; X.save(); X.translate(x, y); X.rotate(-0.06); const e = 1.35 - 0.35 * k; X.scale(e, e); X.globalAlpha = k; X.font = F(60); const w = X.measureText(txt).width + 52; caja(-w / 2, -44, w, 84, 14, 'rgba(8,8,16,.86)', col, 5); letra(txt, 0, 20, 60, col, { a: 'center', som: 0 }); X.restore(); }
function trazo(P, col, al, { an = 7, raya = [], punta = false } = {}) { if (al < 0.01 || P.length < 2) return; X.save(); X.globalAlpha = al; X.strokeStyle = X.fillStyle = col; X.lineWidth = an; X.lineCap = raya.length ? 'butt' : 'round'; X.lineJoin = 'round'; X.setLineDash(raya); X.shadowColor = 'rgba(0,0,0,.7)'; X.shadowBlur = 8; X.beginPath(); P.forEach((p, i) => i ? X.lineTo(...p) : X.moveTo(...p)); X.stroke(); X.setLineDash([]); if (punta) { const b = P.at(-1), a = P[Math.max(0, P.length - 3)], g = Math.atan2(b[1] - a[1], b[0] - a[0]); X.translate(...b); X.rotate(g); X.beginPath(); X.moveTo(26, 0); X.lineTo(-12, -20); X.lineTo(-12, 20); X.fill(); } X.restore(); }
function cruz(p, r, al, col = ROJO) { if (al < 0.01) return; X.save(); X.globalAlpha = al; X.strokeStyle = col; X.lineWidth = 9; X.lineCap = 'round'; X.shadowColor = '#000'; X.shadowBlur = 8; for (const s of [1, -1]) { X.beginPath(); X.moveTo(p[0] - r, p[1] - r * s); X.lineTo(p[0] + r, p[1] + r * s); X.stroke(); } X.restore(); }
function aro(p, r, col, al) { if (al < 0.01) return; X.save(); X.globalAlpha = al; X.strokeStyle = col; X.lineWidth = 7; X.shadowColor = '#000'; X.shadowBlur = 8; X.beginPath(); X.arc(...p, r, 0, 7); X.stroke(); X.restore(); }
const guante = (k, m) => { const c = A[k].c, h = c.wpos(c.bone('hand_' + m)), n = c.wpos(c.bone('middle_02_' + m)); return h.lerp(n, 1.15); };

// ---------- cada tramo ----------
const en = (u, a, b, f = 0.2) => ss(a, a + f, u) * (1 - ss(b - f, b, u));
const camino = (s, a, b, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const p = lugar(s, 'v', a + (b - a) * i / n); return px(V(p.x, 0.03, p.z)); });
const DIB = {
  gancho(s, u) { titulo(s, u, 'TIRA A LO LOCO', 'SI TE QUEDÁS TAPADO,', 2.6, 'ALGUNA ENTRA.', 3.95, ROJO); if (u < 2.6) letra('TE TIRA A LO LOCO.', X0, 368, 104, BLANCO, { al: ss(0.15, 0.35, u) * (1 - ss(2.45, 2.6, u)) }); quien(s, u, 'VOS', 'ÉL', en(u, 0.1, 3.1)); sello('ENTRÓ', 640, 1500, ROJO, u, 4.62, 5.1); },
  error(s, u) { titulo(s, u, 'EL ERROR', 'DERECHO PARA ATRÁS,', 0.4, 'SEGUÍS EN SU CAMINO.', 2.75, ROJO); if (u >= 2.35) { rotulo('SU CAMINO', px(V(0, 0.02, -1.75)), ROJO, en(u, 2.6, s.dur), { dy: 40 }); } else quien(s, u, 'VOS', 'ÉL', en(u, 0.1, 2.35)); },
  reglas(s, u) { titulo(s, u, 'LA SALIDA', '3 COSAS', 0.5, 'PARA FRENARLO.', 0.95, ORO); fichas(-1, [0.8, 1.0, 1.2], u); marcaApp(ss(0.9, 1.2, u));
    const k = en(u, 1.8, s.dur, 0.2); if (k > 0) { X.save(); X.globalAlpha = k; X.translate(0, 26 * (1 - ss(1.8, 2.05, u))); X.shadowColor = ORO; X.shadowBlur = 18; caja(X0, 1440, 640, 138, 18, 'rgba(8,8,16,.9)', ORO, 4); X.shadowBlur = 0; caja(X0 + 22, 1463, 104, 92, 14, ORO); letra('#3', X0 + 74, 1532, 66, '#120e06', { a: 'center', som: 0 }); letra('LA QUE LO FRENA', X0 + 150, 1496, 32, GRIS, { w: 700, it: false, som: 0, esp: 3 }); letra('DE VERDAD', X0 + 150, 1552, 56, ORO, { som: 0 }); X.restore(); } },
  uno(s, u) { titulo(s, u, 'PASO 1', 'SALÍ EN DIAGONAL.', 0.85, u < 3.05 ? 'PASA DE LARGO.' : 'TIENE QUE GIRAR.', u < 3.05 ? 2.0 : 3.25, VERDE); fichas(0, [], u); marcaApp(1);
    if (u >= 0.95 && u < 3.05) { const k = en(u, 1.0, 3.05, 0.14); trazo(camino(s, 0.42, 0.47 + 0.68 * ss(1.0, 1.75, u)), VERDE, k, { an: 12, punta: true }); rotulo('VOS', px(A.v.g.position), VERDE, k, { dy: 170 }); const p = px(V(0, 0.02, -0.6)); if (u > 2.1) cruz([p[0], p[1] + 230], 34, en(u, 2.15, 3.05, 0.14)); }
    if (u >= 3.05) rotulo('TE BUSCA', px(cabeza('r')), ORO, en(u, 3.4, 5.2), { dy: -110 }); },
  dos(s, u) { titulo(s, u, 'PASO 2', 'CUANDO GIRA, JAB.', 0.85, 'LE CORTÁS EL ENVIÓN.', 2.75, VERDE); fichas(1, [], u); marcaApp(1); sello('JAB', 600, 1500, VERDE, u, 2.05, 2.7); if (u >= 2.9) sello('FRENADO', 600, 1500, VERDE, u, 4.0, 5.2); },
  tres(s, u) { titulo(s, u, 'PASO 3', u < 4.2 ? 'ESPERÁ EL GOLPE GRANDE.' : 'AHÍ VA TU DERECHA.', u < 4.2 ? 1.0 : 4.25, u < 4.2 ? 'LO ERRA: QUEDA ABIERTO.' : 'Y SALÍS.', u < 4.2 ? 2.45 : 5.5, VERDE); fichas(2, [], u, 1, u > 4.2); marcaApp(1);
    if (u < 3.1) sello('AL AIRE', 560, 1520, VERDE, u, 2.45, 2.95); else if (u < 4.75) { aro(px(cabeza('r')), 84 + 7 * Math.sin(u * 9), VERDE, en(u, 3.3, 4.7)); rotulo('ABIERTO', px(cabeza('r')), VERDE, en(u, 3.35, 4.7), { dy: -120 }); }
    if (u >= 5.35) trazo(camino(s, 2.1, 2.15 + 0.65 * ss(5.5, 6.2, u)), VERDE, en(u, 5.5, s.dur), { an: 11, punta: true }); },
  junto(s, u) { titulo(s, u, 'VELOCIDAD REAL', 'TODO JUNTO.', 0.15); const P = [['DIAGONAL', 0.8, 1.85], ['JAB', 1.85, 2.55], ['DERECHA', 2.55, 3.25], ['Y AFUERA', 3.25, 4.55]]; fichas(-1, [], u, 1, true); for (const [t, a, b] of P) if (u >= a && u < b) sello(t, 540, 1540, VERDE, u, a, b - 0.2); marcaApp(1); if (u > 0.85) { X.save(); fichas(u < 1.85 ? 0 : u < 2.55 ? 1 : u < 3.25 ? 2 : 3, [], u, 1, true); X.restore(); } },
  app(s, u) { telefono(s, u); },
  cierre(s, u) { oscuro(0.93); const k = ss(0.05, 0.4, u), l = 230 * (0.85 + 0.15 * k); X.save(); X.globalAlpha = k; X.beginPath(); X.roundRect(540 - l / 2, 740 - l / 2, l, l, 50); X.clip(); X.drawImage(logo, 540 - l / 2, 740 - l / 2, l, l); X.restore(); letra('MARTIALL', 540, 1010, 150, BLANCO, { al: k, a: 'center' }); letra('Entrená con tu coach', 540, 1076, 54, ORO, { al: ss(0.3, 0.6, u), a: 'center', w: 700 }); const q = ss(0.6, 0.85, u); X.save(); X.globalAlpha = q; caja(350, 1180, 380, 92, 46, BLANCO); letra('SEGUINOS', 540, 1245, 56, '#17120a', { a: 'center', som: 0 }); X.restore(); letra('martiall.vercel.app', 540, 1350, 42, GRIS, { al: q, a: 'center', w: 700, it: false }); },
};
const oscuro = a => { X.fillStyle = `rgba(6,5,12,${a})`; X.fillRect(0, 0, W, H); };
// el teléfono: Kai practica jab y derecha de frente, con los puntos que sigue la cámara de la app
const PUNTOS = [['head', 'neck_01'], ['upperarm_l', 'upperarm_r'], ['upperarm_l', 'lowerarm_l'], ['lowerarm_l', 'hand_l'], ['upperarm_r', 'lowerarm_r'], ['lowerarm_r', 'hand_r'], ['upperarm_l', 'thigh_l'], ['upperarm_r', 'thigh_r'], ['thigh_l', 'thigh_r'], ['thigh_l', 'calf_l'], ['calf_l', 'foot_l'], ['thigh_r', 'calf_r'], ['calf_r', 'foot_r']];
const PRACTICA = [['jab', 1.15], ['cross', 1.62], ['jab', 2.65], ['cross', 3.12]];
function telefono(s, u) {
  oscuro(0.78); const k = ss(0, 0.32, u) * (1 - ss(s.dur - 0.15, s.dur, u)), w = 560, h = 1090, x = 260, y = 400 + 90 * (1 - ss(0, 0.36, u));
  letra('PRACTICALO', 540, 270, 92, BLANCO, { al: ss(0.1, 0.35, u) * k, a: 'center' }); letra('FRENTE A LA CÁMARA', 540, 350, 66, ORO, { al: ss(0.7, 0.95, u) * k, a: 'center' });
  const movs = PRACTICA.map(([m, t]) => [m, u - t + IMP[m], peso(u - t + IMP[m], m)]); posar('v', { x: 0, z: 0, yaw: 0, reloj: 3 + u, movs, baja: 0.01, golpeado: 0, hacia: [] }); A.r.g.visible = marcas.g.visible = imp.g.visible = false;
  cam.clearViewOffset(); cam.up.set(0, 1, 0); cam.position.set(-0.55, 1.25, 4.3); cam.lookAt(0, 0.98, 0); cam.updateMatrixWorld(true); arena.update(cam, A.v.c); R.render(S, cam); A.r.g.visible = marcas.g.visible = imp.g.visible = true;
  X.save(); X.globalAlpha = k; X.shadowColor = '#000'; X.shadowBlur = 60; caja(x - 16, y - 16, w + 32, h + 32, 84, '#1b1c26', '#5a5d70', 4); X.shadowBlur = 0; X.beginPath(); X.roundRect(x, y, w, h, 68); X.clip(); X.fillStyle = '#0b0a13'; X.fillRect(x, y, w, h);
  const q = h / H * 1.02, iw = W * q, ox = x + w / 2 - iw / 2, oy = y + 30; X.drawImage(R.domElement, ox, oy, iw, H * q); const P = n => { const p = px(A.v.c.wpos(A.v.c.bone(n))); return [ox + p[0] * q, oy + p[1] * q]; };
  X.strokeStyle = 'rgba(53,224,255,.85)'; X.lineWidth = 5; for (const [a, b] of PUNTOS) { X.beginPath(); X.moveTo(...P(a)); X.lineTo(...P(b)); X.stroke(); } X.fillStyle = '#fff'; for (const n of new Set(PUNTOS.flat())) { X.beginPath(); X.arc(...P(n), 8, 0, 7); X.fill(); }
  const g = X.createLinearGradient(0, y, 0, y + 190); g.addColorStop(0, 'rgba(8,7,14,.95)'); g.addColorStop(1, 'rgba(8,7,14,0)'); X.fillStyle = g; X.fillRect(x, y, w, 190); caja(x + w / 2 - 80, y + 20, 160, 42, 21, '#000'); letra('MARTIALL', x + 40, y + 122, 44, BLANCO, { som: 0 }); caja(x + w - 172, y + 86, 136, 44, 22, 'rgba(200,30,40,.9)'); X.fillStyle = '#fff'; X.beginPath(); X.arc(x + w - 150, y + 108, 7, 0, 7); X.fill(); letra('EN VIVO', x + w - 134, y + 118, 28, '#fff', { w: 700, it: false, som: 0 });
  const n = PRACTICA.filter(q => u >= q[1]).length, t = PRACTICA[n - 1]?.[1] ?? 9, v = ss(t, t + 0.1, u) * (1 - ss(t + 0.95, t + 1.15, u)); const g2 = X.createLinearGradient(0, y + h - 330, 0, y + h); g2.addColorStop(0, 'rgba(8,7,14,0)'); g2.addColorStop(0.6, 'rgba(8,7,14,.9)'); X.fillStyle = g2; X.fillRect(x, y + h - 330, w, 330); letra('JAB Y DERECHA', x + w / 2, y + h - 78, 62, BLANCO, { a: 'center' }); letra(`COMBO ${n}`, x + w / 2, y + h - 36, 32, ORO, { a: 'center', w: 700, it: false, al: n ? 1 : 0 }); if (v > 0) { X.save(); X.translate(x + w / 2, y + h - 180); const e = 1.3 - 0.3 * v; X.scale(e, e); letra('¡PERFECTO!', 0, 0, 92, '#35e0ff', { al: v, a: 'center' }); X.restore(); }
  X.restore(); letra('MARTIALL', 540, 1610, 84, BLANCO, { al: ss(1.9, 2.2, u) * k, a: 'center' }); letra('martiall.vercel.app', 540, 1664, 44, ORO, { al: ss(1.9, 2.2, u) * k, a: 'center', w: 700, it: false });
}
const pisar = (s, u) => marcas.ver(s.id === 'error' ? ss(0.5, 1.1, u) : s.id === 'uno' ? ss(0.3, 0.8, u) * (1 - ss(3.4, 4.2, u)) : 0);

// chispas: se prenden cuando la acción cruza el impacto
function chispas(s, u, t) { const x = accion(s, u); for (const [k, m, h, da] of s.golpes) if ((da === 'cabeza' || da === 'guardia') && xAnt < h && x >= h) { const o = k === 'v' ? 'r' : 'v', q = A[o].g.position.clone().sub(A[k].g.position).setY(0).normalize(); imp.golpe(t, guante(k, mano(m)), q, da === 'guardia' ? 0.35 : m === 'cross' ? 1.3 : 0.9); } xAnt = x; }

export function cuadro(t) {
  const s = TRAMOS.findLast(q => t >= q.t - 1e-6), u = t - s.t; X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1;
  if (s !== tramoAnt || accion(s, u) < xAnt) { imp.limpiar(); xAnt = accion(s, Math.max(0, u - 1 / 30)); tramoAnt = s; }
  if (s.id === 'cierre') { X.fillStyle = '#08070d'; X.fillRect(0, 0, W, H); DIB.cierre(s, u); const f = Math.max(ss(s.dur - 0.3, s.dur - 0.02, u)); if (f) oscuro(f); return; }
  arena.clock = 12 + t; const E = coreografia(s, u); camara(s, u); chispas(s, u, t); pisar(s, u); imp.update(t, cam); arena.update(cam, null); R.render(S, cam); X.drawImage(R.domElement, 0, 0);
  const g = X.createRadialGradient(W / 2, H * 0.56, H * 0.24, W / 2, H * 0.55, H * 0.66); g.addColorStop(0, 'rgba(5,4,12,.05)'); g.addColorStop(1, 'rgba(5,4,12,.82)'); X.fillStyle = g; X.fillRect(0, 0, W, H); const g2 = X.createLinearGradient(0, 0, 0, 640); g2.addColorStop(0, 'rgba(5,4,12,.9)'); g2.addColorStop(0.65, 'rgba(5,4,12,.62)'); g2.addColorStop(1, 'rgba(5,4,12,0)'); X.fillStyle = g2; X.fillRect(0, 0, W, 640);
  DIB[s.id](s, u, E);
}
export const foto = (t, q = 0.93) => { cuadro(t); return out.toDataURL('image/jpeg', q); };
