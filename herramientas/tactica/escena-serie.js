// Serie "entrenar en casa": ejercicios en el living y, en el ring, para qué sirve cada uno. Sale de escena-casa.js; el video se elige con ?v=abdomen.
// Dibuja cada cuadro por su segundo; lo maneja grabar-serie.mjs.
import * as T from '../../3d/three-lite.js';
import { createCoach } from '../../coach3d.js';
import { createArena } from '../../arena3d.js';
import { createBolsa } from '../../bolsa3d.js';
import { createImpacto } from '../../impacto3d.js';
import { GALLOS, visteGallo } from '../../gallos.js';
import { createCasa, BARRA } from './casa3d.js';
import { armar, tomaEn, accion } from './guion-serie.js';
import { ejercicios } from './ejercicios.js';
const { TRAMOS, DUR, C: VID } = await armar(new URLSearchParams(location.search).get('v'));

const W = 1080, H = 1920, ORO = '#f8b83a', ROJO = '#ff4350', VERDE = '#3ddc7f', BLANCO = '#fff', GRIS = '#aab0c4', G2 = Math.PI / 180;
const V = (x, y, z) => new T.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a || 1e-6)); return x * x * (3 - 2 * x); };
const UP = V(0, 1, 0), EX = V(1, 0, 0), out = document.getElementById('v'), X = out.getContext('2d'), Q = (ax, a) => new T.Quaternion().setFromAxisAngle(ax, a);
let R, S, casa, cam, arena, imp, A, bolsa, logo, D, tomaAnt = null;

export async function iniciar() {
  await Promise.all(['italic 800 60px BC', 'italic 700 60px BC', '700 60px BC'].map(f => document.fonts.load(f)));
  logo = new Image(); logo.src = '/icons/icon-512.png'; await logo.decode();
  R = new T.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H, false); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.1; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  S = new T.Scene(); S.background = new T.Color('#08070d'); cam = new T.PerspectiveCamera(30, W / H, 0.1, 40);
  arena = await createArena(T, S, { base: '/3d/', renderer: R }); arena.setQuality(0.3); arena.clock = 12;
  const apaga = { canvas: 0.42, led: 0.4, screen: 0.3, flags: 0.3, far: 0.4, apron: 0.5 }; arena.root.traverse(o => { if (apaga[o.name]) { o.material = o.material.clone(); o.material.color.multiplyScalar(apaga[o.name]); } });
  const sh = arena.lights.key.shadow.camera; Object.assign(sh, { left: -2.6, right: 2.6, top: 2.8, bottom: -2.6 }); sh.updateProjectionMatrix();
  casa = createCasa(T, logo); casa.cinta = new T.Mesh(new T.PlaneGeometry(0.05, 1.5), new T.MeshStandardMaterial({ color: '#f4f1e8', roughness: 0.8 })); casa.cinta.rotation.x = -Math.PI / 2; casa.cinta.position.y = 0.006; casa.cinta.receiveShadow = true; casa.S.add(casa.cinta); casa.S.environment = S.environment; casa.S.environmentIntensity = 0.35;
  A = { v: await peleador(0), r: await peleador(3) };
  bolsa = createBolsa(T, '/3d/'); S.add(bolsa.g); imp = createImpacto(T, { max: 3 }); S.add(imp.g);
  medir(); const tr = TRAMOS[1].t + TRAMOS[1].dur - 0.5; for (const t of [0, tr, 0]) cuadro(t); await new Promise(o => setTimeout(o, 1500)); cuadro(tr); cuadro(0.1); tomaAnt = null; return { dur: DUR, D };
}
async function peleador(casco) {
  const c = await createCoach(T, { base: '/3d/', gear: 'wraps' }), g = new T.Group(); g.add(c.root); S.add(g); await c.prepare();
  if (casco) { await c.setMask(casco); c.setGear('wraps'); c.root.traverse(o => { if (o.isMesh) { const k = m => Object.assign(m.clone(), { name: m.name, onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey }); o.material = Array.isArray(o.material) ? o.material.map(k) : k(o.material); } }); GALLOS.casa = { ...GALLOS.principiante, piel: [1, 1, 1], huesos: {} }; visteGallo(T, c, 'casa'); }
  return { c, g };
}

// ---------- los ejercicios ----------
// Cada pose es una lista de números: así dos poses se mezclan sin saltos y los brazos y las piernas se resuelven encima.
// hy, hz: cadera; ho = 1: en vez de la cadera manda el hombro (colgado); inc: inclinación del tronco; cu: cuánto se redondea la espalda; cab: hacia dónde mira la cabeza
// bx, by, bz: punta del pie; pit: talón levantado; abre: puntas hacia afuera; rx, ry, rz: hacia dónde va la rodilla; pc = 1: el pie va respecto de la cadera (colgado)
// mx, my, mz: muñeca; mr = 1: respecto del hombro; piso, barra: cómo agarra; cx, cy, cz: hacia dónde va el codo
const BASE = { hy: 0, hz: 0, ho: 0, inc: 0.03, cu: 0, cab: 0.05, bx: 0.13, by: 0.022, bz: 0.08, pit: 0, abre: 0.2, hx: 0, ox: 0, puno: 0, rx: 0.28, ry: 0.05, rz: 1, pc: 0, mx: 0.1, my: -0.42, mz: 0.1, mr: 1, piso: 0, barra: 0, cx: 0.4, cy: -0.4, cz: -1 };
const val = (q, k) => q[k] ?? q[k.slice(2)] ?? 0, P = o => ({ ...BASE, ...o }), mez = (a, b, w) => { const r = {}; for (const k in { ...a, ...b }) { const x = a[k] ?? (k[1] === '_' ? val(a, k) : 0), y = b[k] ?? (k[1] === '_' ? val(b, k) : 0); r[k] = x + (y - x) * w; } return r; };
const lado = (q, s) => new Proxy(q, { get: (o, k) => o[s + '_' + k] ?? o[k] ?? 0 });
let M;   // medidas del cuerpo
function poner(q) {
  const q0 = q;   const { c } = A.v, wp = n => c.wpos(c.bone(n)), pv = c.bone('pelvis'); c.toRest();
  const gi = (n, a) => { c.setWorld(c.bone(n), Q(EX, a).multiply(M.q[n])); c.root.updateMatrixWorld(true); };
  gi('pelvis', q.inc - q.cu * 0.6); gi('spine_01', q.inc - q.cu * 0.2); gi('spine_02', q.inc + q.cu * 0.3); gi('spine_03', q.inc + q.cu * 0.6); gi('neck_01', (q.inc + q.cab) / 2); gi('head', q.cab);
  const med = p => wp(p + '_l').add(wp(p + '_r')).multiplyScalar(0.5), dc = med('thigh').sub(wp('pelvis')), dh = med('upperarm').sub(wp('pelvis')), to = V(q.hx || 0, q.hy, q.hz).sub(dc.lerp(dh, q.ho));
  pv.position.copy(pv.parent.worldToLocal(to)); c.root.updateMatrixWorld(true);
  for (const [s, x] of [['l', 1], ['r', -1]]) {
    const q = lado(q0, s), yaw = x * q.abre, off = M.punta.clone().applyQuaternion(Q(UP, yaw).multiply(Q(EX, q.pit))), H = wp('thigh_' + s), an = V(x * q.bx, q.by, q.bz).sub(off); an.lerp(V(H.x + x * (q.bx - 0.1), H.y + q.by, H.z + q.bz), q.pc);
    c.pisa(s, an, V(x * q.rx, q.ry, q.rz), q.pit, yaw, 1);
    // con el talón arriba, los dedos siguen apoyados
    if (q.pit > 0.01 && q.pc < 0.5) { const b = c.bone('ball_' + s), w = c.wq(b); c.setWorld(b, w.slerp(Q(UP, yaw).multiply(M.q['ball_' + s]), ss(0.08, 0.025, q.by))); }
  }
  c.setHand('open'); c.handPose(); c.root.updateMatrixWorld(true);
  for (const [s, x] of [['l', 1], ['r', -1]]) {
    if (q0.vuelco) break; const q = lado(q0, s), h = V(x * q.mx, q.my, q.mz); if (q.mr) h.lerp(wp('upperarm_' + s).add(h), q.mr); const codo = V(x * q.cx, q.cy, q.cz); c.reach(s, h, codo, V(-x * 0.4, 0.2, 1).lerp(V(-x, 0, 0.15), Math.max(q.piso, q.barra)), 1); c.dedos(s, 0.35, 1);
    const w = Math.max(q.piso, q.barra); if (w > 0.01) c.agarra(s, { p: h, y: q.barra > q.piso ? V(0, 1, 0.12) : V(x * 0.1, -0.06, 1), th: V(-x, 0, q.barra > q.piso ? 0 : 0.15), pole: codo, c: q.barra > q.piso ? 0.92 : q.puno ? 0.9 : 0 }, w);
  }
  if (q.vuelco) costado(q);
}
// plancha de costado: el cuerpo se arma parado y después se acuesta sobre el borde del pie y el antebrazo izquierdos
function costado(q) { const { c, g } = A.v, wp = n => c.wpos(c.bone(n)), S = wp('upperarm_l'), pie = V(wp('foot_l').x + 0.045, 0.02, wp('foot_l').z), alto = f => Math.sin(f) * (S.y - pie.y) - Math.cos(f) * (S.x - pie.x), meta = M.ua + 0.05; let a = 0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (alto(m) < meta) a = m; else b = m; }
  const s = Math.sin(a), k = Math.cos(a), B = new T.Matrix4().makeBasis(V(0, -k, s), V(0, s, k), V(-1, 0, 0)), qg = new T.Quaternion().setFromRotationMatrix(B), pos = V(0, 0, -0.86).sub(pie.clone().applyQuaternion(qg)), iv = qg.clone().invert(), loc = p => p.clone().sub(pos).applyQuaternion(iv), dl = d => d.clone().applyQuaternion(iv), Sw = S.clone().applyQuaternion(qg).add(pos);
  c.agarra('l', { p: loc(V(Sw.x - M.la, 0.05, Sw.z)), y: dl(V(-1, -0.03, 0)), th: dl(V(0, 1, 0)), pole: dl(V(0, -1, 0)), c: 0.9 }, 1);
  const R0 = wp('upperarm_r'), ar = dl(V(0, 1, 0)), ca = V(R0.x - 0.02, wp('thigh_r').y + 0.10, 0.06); c.reach('r', ca.lerp(R0.clone().addScaledVector(ar, M.B * 0.97), q.alza), V(-1, 0, -0.4), V(0, 0.3, 1), 1);
  g.userData.acostado = [pos, qg]; }
function medidas() { const { c } = A.v; c.toRest(); const wp = n => c.wpos(c.bone(n)), q = {}; c.skel.bones.forEach(b => { q[b.name] = c.wq(b).clone(); }); M = { q, punta: wp('ball_l').sub(wp('foot_l')).setX(0), L: c.RESTW.legLen, B: c.RESTW.armLen, T: wp('upperarm_l').y - wp('thigh_l').y, tob: wp('foot_l').y, cz: wp('thigh_l').z, hx: wp('thigh_l').x, mus: wp('thigh_l').distanceTo(wp('calf_l')), can: wp('calf_l').distanceTo(wp('foot_l')), ua: wp('upperarm_l').distanceTo(wp('lowerarm_l')), la: wp('lowerarm_l').distanceTo(wp('hand_l')) };
  M.pie = M.tob + M.L * 0.985; }
// plancha: el cuerpo es una tabla que gira sobre la punta de los pies. f: ángulo en grados; el hombro queda sobre las manos cuando los brazos están estirados
const PLANTA = 1.12, ALTO = 17.5, BAJO = 4.5;
function plancha(f, bz = -0.92) { const a = f * G2, u = V(0, Math.sin(a), Math.cos(a)), tob = M.punta.clone().applyQuaternion(Q(EX, PLANTA)), an = V(0, 0.022, bz).sub(tob), hip = an.clone().addScaledVector(u, M.L * 0.985), hom = hip.clone().addScaledVector(u, M.T), a0 = ALTO * G2, mz = an.z + Math.cos(a0) * (M.L * 0.985 + M.T) + 0.02;
  return P({ hy: hip.y, hz: hip.z, inc: Math.PI / 2 - a, cu: 0.05, cab: Math.PI / 2 - a - 0.42, bx: 0.1, bz, pit: PLANTA, abre: 0, rx: 0.1, ry: -1, rz: 0.1, mx: 0.265, my: Math.max(0.047, hom.y - M.B * 0.975), mz, mr: 0, piso: 1, cx: 1, cy: 0.15, cz: -1.1 }); }
const CICLO1 = { flexion: 1.6, dominada: 2.4, sentadilla: 1.24, rodillas: 2.0, burpee: 2.6 };
const ciclo = (x, T) => ((x % T) + T) % T;
const EJ = {
  // baja frenando 0,9 s, empuja en 0,2 s, vuela 0,4 s y al caer ya va bajando
  flexion(x) { const y = ciclo(x, CICLO1.flexion), f = y < 0.9 ? ALTO - (ALTO - BAJO) * (1 - (1 - y / 0.9) ** 1.8) : y < 0.98 ? BAJO : y < 1.2 ? BAJO + (ALTO - BAJO) * ((y - 0.98) / 0.22) ** 1.6 : ALTO + 9.5 * 4 * ((y - 1.2) / 0.4) * (1 - (y - 1.2) / 0.4); return plancha(f); },
  dominada(x) { const y = ciclo(x, CICLO1.dominada), w = y < 0.7 ? ss(0, 0.7, y) : y < 0.9 ? 1 : 1 - ss(0.9, 2.1, y); return colgado(w, 0); },
  rodillas(x) { const y = ciclo(x, CICLO1.rodillas), w = y < 0.6 ? ss(0, 0.6, y) : y < 0.85 ? 1 : 1 - ss(0.85, 1.75, y); return colgado(0, w); },
  // cae y frena bajando, empuja en 0,2 s y salta
  sentadilla(x) { const y = ciclo(x, CICLO1.sentadilla), v = (y - 0.82) / 0.42; if (y < 0.82) { const w = y < 0.52 ? 1 - (1 - y / 0.52) ** 1.7 : y < 0.6 ? 1 : 1 - ((y - 0.6) / 0.22) ** 1.6; return mez(y < 0.52 ? PIE() : PUNTAS(), ABAJO(), w); } return vuelo(v, PUNTAS(), PIE(), 0.27); },
  burpee(x) { const y = ciclo(x, CICLO1.burpee), al = plancha(ALTO); if (y < 0.45) return mez(PIE(), CUCLI(al), ss(0, 0.45, y)); if (y < 0.75) return salto(CUCLI(al), al, (y - 0.45) / 0.3); if (y < 0.98) return al; if (y < 1.28) return salto(al, CUCLI(al), (y - 0.98) / 0.3); if (y < 1.55) return mez(CUCLI(al), ARRIBA(), ((y - 1.28) / 0.27) ** 1.5); if (y < 1.97) return vuelo((y - 1.55) / 0.42, ARRIBA(), { ...PIE(), hy: M.pie - 0.02 }, 0.27, 0.3); return mez({ ...PIE(), hy: M.pie - 0.02 }, mez(PIE(), ABAJO(), 0.35), Math.sin(Math.PI * cl((y - 1.97) / 0.63))); },
};
const PIE = () => P({ hy: M.pie, hz: 0 }), PUNTAS = () => P({ hy: M.pie + 0.085, hz: 0.05, pit: 0.75, mx: 0.12, my: -0.46, mz: -0.2 });
const ABAJO = () => P({ hy: 0.50, hz: -0.27, inc: 0.66, cab: 0.12, bx: 0.17, abre: 0.36, rx: 0.5, ry: 0.15, mx: 0.0, my: -0.2, mz: 0.4, cx: 0.7, cy: -1, cz: -0.1 });
const ARRIBA = () => P({ hy: M.pie + 0.085, hz: 0.05, pit: 0.75, mx: 0.05, my: 0.5, mz: 0.08, cx: 1, cy: 0, cz: 0.1, cab: -0.1 });
const CUCLI = al => P({ hy: 0.46, hz: al.mz - 0.68, inc: 1.22, cu: 0.25, cab: 0.75, bz: al.mz - 0.33, bx: 0.17, pit: 0.45, abre: 0.25, rx: 0.6, ry: 0.35, rz: 1, mx: 0.2, my: 0.047, mz: al.mz, mr: 0, piso: 1, cx: 0.8, cy: 0.1, cz: -1 });
const salto = (a, b, u) => { const w = ss(0, 1, u), r = mez(a, b, w); r.by += 0.09 * Math.sin(Math.PI * u); return r; };
// en el aire: el cuerpo va y vuelve por una parábola; al llegar, el pie apoya de la punta al talón
function vuelo(v, a, b, alto, desde = 0.55) { const h = 4 * alto * v * (1 - v), r = mez(a, b, ss(desde, 1, v)); r.hy += h; r.by += h; r.pit = a.pit * (1 - ss(0.75, 1, v)); r.pit += 0.25 * Math.sin(Math.PI * v); return r; }
function colgado(w, k) { const y0 = BARRA - 0.085 - M.B * 0.975, r = P({ ho: 1, hy: y0 + (BARRA - 0.155 - y0) * w, hz: -0.05 - 0.17 * Math.sin(Math.PI * cl(w)) - 0.09 * w, inc: -0.06 - 0.16 * w - 0.12 * k, cu: 0.38 * k, cab: -0.06 - 0.1 * w + 0.2 * k, pc: 1, bx: 0.11, by: -M.L * 0.965, bz: -0.09, pit: 0.75, abre: 0.05, rx: 0.1, ry: 0.1, rz: 1, mx: 0.27, my: BARRA - 0.085, mz: -0.028, mr: 0, barra: 1, cx: 0.75, cy: -1, cz: 0.15 });
  const a = { by: -0.12 * M.L / 0.82, bz: 0.32, pit: 0.35, ry: 0.9, rz: 0.9 }; for (const n in a) r[n] += (a[n] - r[n]) * k; r.bz += 0.12 * Math.sin(Math.PI * k); r.by -= 0; return r; }

Object.assign(EJ, ejercicios({ T, V, cl, ss, Q, UP, EX, P, mez, med: () => M, plancha, vuelo, PIE, PUNTAS, ABAJO, ARRIBA, ALTO }));
// ---------- los golpes en el ring ----------
const LADO = -0.34;
const IMP = { jab: 0.32, cross: 0.46, round: 0.44, cuerpo: 0.38, hook: 0.40, alta: 0.46, rodilla: 0.47 }, LARGO = { jab: 0.93, cross: 1.15, round: 1.1, cuerpo: 1.0, hook: 1.0, alta: 1.1, rodilla: 1.05, esquiva: 0.9 };
const medio = (c, a, b, k) => c.wpos(c.bone(a)).lerp(c.wpos(c.bone(b)), k);
function medir() { medidas(); const { c } = A.v; c.setHand('fist'); D = {}; for (const [m, f] of [['jab', () => medio(c, 'hand_l', 'middle_02_l', 1.2)], ['cross', () => medio(c, 'hand_r', 'middle_02_r', 1.2)], ['round', () => medio(c, 'calf_r', 'foot_r', 0.62)], ['alta', () => medio(c, 'calf_r', 'foot_r', 0.75)], ['hook', () => medio(c, 'hand_l', 'middle_02_l', 1.0)], ['rodilla', () => c.wpos(c.bone('calf_r')).add(V(0, 0.02, 0.05))]]) { c.poseAt(m, IMP[m]); D[m] = f(); }
  const r = A.r.c; r.setHand('fist'); r.poseAt('cuerpo', IMP.cuerpo); D.cuerpo = medio(r, 'hand_r', 'middle_02_r', 1.2); c.poseAt('idle', 0.3); D.panza = medio(c, 'spine_01', 'spine_02', 0.6); D.panza.z += 0.13; c.guard(1, 1); M0 = medio(c, 'hand_l', 'middle_02_l', 1.2); M0.z += 0.02; }
const peso = (x, m) => x < 0 || x > LARGO[m] ? 0 : ss(0, 0.07, x) * (1 - ss(LARGO[m] - 0.22, LARGO[m], x));
function golpea(k, G, u, reloj, lento) { const { c } = A[k]; c.setHand('fist'); let m = null, x = 0, w = 0; for (const [n, t] of G) { const y = u < t || !lento ? u - t + IMP[n] : IMP[n] + (u - t) * 0.75, p = peso(y, n); if (p > w) { m = n; x = y; w = p; } } c.combina(m || 'idle', x, reloj, w); c.handPose(); return { m, x: m ? x - IMP[m] : -9, w }; }
const lugar = (k, x, z, yaw = 0, ver = true) => { const { g, c } = A[k]; g.position.set(x, 0, z); g.rotation.y = yaw; g.visible = ver; c.contact(); g.updateMatrixWorld(true); };
// patada de costado sostenida: sube la rodilla, estira y aguanta
const SOST = [0.18, 0.47];
function sostiene(x) { const { c } = A.v, w = ss(0.2, 1.5, x) * (1 - ss(5.2, 6, x)), t = SOST[0] + (SOST[1] - SOST[0]) * w; c.setHand('fist'); c.combina('side', t, 0.3, ss(0, 0.3, x)); const k = 0.012 * Math.sin(x * 5.3) + 0.006 * Math.sin(x * 11); for (const n of ['spine_01', 'spine_02']) { c.setWorld(c.bone(n), Q(V(0, 0, 1), k * w).multiply(c.wq(c.bone(n)))); c.root.updateMatrixWorld(true); } c.handPose(); return {}; }
const fijo = k => { const { g } = A[k]; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true); };
let M0; const mano0 = () => M0;
function enRing(s, q, u, t) {
  for (const k of ['v', 'r']) { if (A[k].g.parent !== S) S.add(A[k].g); fijo(k); } bolsa.g.visible = q.ej === 'golpe'; let e;
  if (q.ej === 'golpe') { e = golpea('v', q.golpes, u, 0.3 + t, q.lento); A.r.g.visible = false; const n0 = q.golpes[0][0], dirs = { round: V(0.62, 0, 0.78), alta: V(0.62, 0, 0.78), hook: V(-0.62, 0, 0.78) }, d = (dirs[n0] || V(0, 0, 1)).normalize(), fijo = dirs[n0] || n0 === 'rodilla';
    // la bolsa queda donde llega el golpe más largo; con los más cortos Kai se acerca
    const base = q.golpes.some(g => g[0] === 'cross') ? 'cross' : n0, p = D[base].clone(); bolsa.ubicar(p, d); const combo = q.golpes.length > 2, f = combo ? { jab: 0.04, cross: 0.09, rodilla: 0.1 } : { jab: 0.6, cross: 1, round: 1.5, alta: 1.2, hook: 0.9, rodilla: 0.7 }; for (const [n, g] of q.golpes) if (g <= u) bolsa.golpe(s.t + g, f[n]); bolsa.update(t);
    let z = 0, y = 0; if (base === 'cross' && e.m === 'jab') z = (D.cross.z - D.jab.z) * ss(-0.32, 0, e.x) * (1 - ss(0.05, 0.3, e.x));
    // entrar y salir: el paso lleva el cuerpo hasta la distancia del golpe y lo saca
    if (q.entra) { let w = 0; for (const [, g] of q.golpes) w = Math.max(w, ss(g - 0.42, g - 0.03, u) * (1 - ss(g + 0.12, g + 0.55, u))); z -= 0.42 * (1 - w); y = 0.035 * Math.sin(Math.PI * w); }
    if (q.rebota) y = Math.max(y, 0.045 * Math.abs(Math.sin(u * Math.PI / 0.36)) * (1 - e.w));
    lugar('v', 0, z); if (y) { A.v.g.position.y = y; A.v.g.updateMatrixWorld(true); } void fijo;
    for (const [n, g] of q.golpes) if (u >= g && u < g + 0.5) imp.golpe(s.t + g, (n0 !== base || q.golpes.some(h => h[0] !== n0) ? p : D[n]).clone().add(V(0, 0, -0.02)), d, (combo ? 0.8 : f[n]) + 0.1); }
  else if (q.ej === 'jab-rival') { // el rival tira jabs a la cabeza: Kai los esquiva o los frena con la guardia
    const v = A.v.c; v.setHand('fist'); v.poseAt('idle', 0.3); const cab = v.wpos(v.bone('head')).add(V(0, 0.05, 0.1)); let w = 0, x = 0; if (q.esquiva) for (const [, g] of q.golpes) { const y = u - g + 0.34; if (y > 0 && y < 0.9) { x = y; w = ss(0, 0.05, y) * (1 - ss(0.75, 0.9, y)); } }
    v.combina(w ? 'esquiva' : 'idle', x, 0.3 + t, w); if (!q.esquiva) v.guard(1, 1); v.handPose(); let hit = 0; if (!q.esquiva) { for (const [, g] of q.golpes) { const y = u - g; if (y > -0.01) hit = Math.max(hit, ss(-0.01, 0.05, y) * Math.exp(-Math.max(0, y - 0.07) * 6)); } }
    let paso = 0; if (q.esquiva) for (const [, g] of q.golpes) paso = Math.max(paso, ss(-0.28, -0.04, u - g) * (1 - ss(0.45, 0.75, u - g))); // sale al costado con un saltito
    lugar('v', LADO * paso, -0.4 - 0.03 * hit); if (paso) { A.v.g.position.y = 0.07 * Math.sin(Math.PI * paso); A.v.g.updateMatrixWorld(true); } const mano = medio(v, 'hand_l', 'middle_02_l', 1.1); e = golpea('r', q.golpes, u, 1.4 + t); const obj = q.esquiva ? cab : mano0(v); lugar('r', obj.x + D.jab.x, -0.4 + obj.z + D.jab.z - (q.esquiva ? 0.12 : 0), Math.PI); void mano;
    if (!q.esquiva) for (const [, g] of q.golpes) if (u >= g && u < g + 0.5) imp.golpe(s.t + g, V(obj.x, D.jab.y, obj.z - 0.4), V(0, 0, -1), 0.6); }
  else { // le pegan al cuerpo y aguanta: apenas se cierra y no baja las manos
    golpea('v', [], u, 0.3 + t); let w = 0; for (const [, g] of q.golpes) { const y = u - g; if (y > -0.02) w = Math.max(w, ss(-0.02, 0.05, y) * Math.exp(-Math.max(0, y - 0.07) * 5)); }
    const { c } = A.v; if (w > 0.01) { const m = Object.fromEntries(['l', 'r'].map(k => [k, c.pierna(k)])); for (const [n, a] of [['spine_01', 0.07], ['spine_02', 0.08], ['spine_03', 0.03]]) { c.setWorld(c.bone(n), Q(EX, a * w).multiply(c.wq(c.bone(n)))); c.root.updateMatrixWorld(true); } void m; }
    lugar('v', 0, -0.35); e = golpea('r', q.golpes, u, 1.4 + t); lugar('r', D.panza.x + D.cuerpo.x, -0.35 + D.panza.z + D.cuerpo.z, Math.PI);
    for (const [, g] of q.golpes) if (u >= g && u < g + 0.5) imp.golpe(s.t + g, D.panza.clone().add(V(0, 0, -0.33)), V(0, 0, -1), 0.9); }
  return e;
}
function enCasa(q, x, t) { const { g, c } = A.v; if (g.parent !== casa.S) casa.S.add(g); fijo('v'); casa.barra.visible = true; let y = {};
  if (q.ej === 'guardia') { golpea('v', [['jab', 0.75]], x, 0.3 + t); } else { if (q.ej === 'sostenida') { const e = sostiene(x); y = e; } else { const p = EJ[q.ej](x); poner(p); y = p; } }
  lugar('v', y.ox || 0, 0); const ac = q.ej === 'lateral' && g.userData.acostado; if (ac) { g.position.copy(ac[0]); g.quaternion.copy(ac[1]); g.updateMatrixWorld(true); } g.traverse(o => { if (/^Contacto_/.test(o.name) && (ac || q.ej === 'sentado')) o.visible = false; }); casa.cinta.visible = q.ej === 'costado'; casa.barra.visible = q.ej === 'dominada' || q.ej === 'rodillas'; return y; }

// ---------- cámara ----------
function camara(q, u, fin) { const c = q.cam, k = 1 - (1 - cl((u - q.a) / (fin - q.a))) ** 1.7, L = j => c[j] + (c[j + 4] - c[j]) * k, az = L(0) * G2, el = L(1) * G2, d = L(2), m = V(...c[3]); cam.clearViewOffset(); cam.position.set(m.x - Math.cos(az) * Math.cos(el) * d, m.y + Math.sin(el) * d, m.z + Math.sin(az) * Math.cos(el) * d); cam.up.copy(UP); cam.lookAt(m); cam.setViewOffset(W, H, 0, -170, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); }
const px = p => { const q = p.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
const hueso = (n, k = 'v') => A[k].c.wpos(A[k].c.bone(n));

// ---------- textos ----------
const F = (n, w = 800, it = true) => `${it ? 'italic ' : ''}${w} ${n}px BC`;
function letra(txt, x, y, n, col, { al = 1, w = 800, it = true, a = 'left', max = 940, som = 14, esp = 0 } = {}) { if (al <= 0.01) return 0; X.save(); X.letterSpacing = esp + 'px'; X.font = F(n, w, it); const t = X.measureText(txt).width; if (t > max) X.font = F(n * max / t, w, it); X.globalAlpha *= al; X.textAlign = a; X.textBaseline = 'alphabetic'; X.shadowColor = 'rgba(0,0,0,.85)'; X.shadowBlur = som; X.shadowOffsetY = 3; X.fillStyle = col; X.fillText(txt, x, y); X.restore(); return Math.min(t, max); }
const caja = (x, y, w, h, r, f, b, gr = 3) => { X.beginPath(); X.roundRect(x, y, w, h, r); if (f) { X.fillStyle = f; X.fill(); } if (b) { X.strokeStyle = b; X.lineWidth = gr; X.stroke(); } };
const X0 = 64, en = (u, a, b, f = 0.2) => ss(a, a + f, u) * (1 - ss(b - f, b, u));
function titulo(s, u, chico, l1, t1, l2, t2, col) { const f = 1 - ss(s.dur - 0.14, s.dur, u), e = t => ss(t, t + 0.2, u) * f, dx = t => -30 * (1 - ss(t, t + 0.22, u));
  X.save(); X.globalAlpha = e(0.02); X.fillStyle = ORO; X.fillRect(X0, 254, 18, 18); X.restore(); letra(chico, X0 + 32, 273, 28, GRIS, { al: e(0.02), w: 700, it: false, esp: 4 });
  letra(l1, X0 + dx(t1), 368, 104, BLANCO, { al: e(t1) }); if (l2) letra(l2, X0 + dx(t2), 460, 92, col, { al: e(t2) }); }
function marcaApp() { X.save(); X.beginPath(); X.roundRect(944, 158, 72, 72, 16); X.clip(); X.drawImage(logo, 944, 158, 72, 72); X.restore(); letra('MARTIALL', 926, 192, 32, BLANCO, { a: 'right' }); letra('martiall.vercel.app', 926, 224, 25, ORO, { w: 700, it: false, a: 'right' }); }
function rotulo(txt, p, col, al, { dx = 0, dy = 0, n = 40, linea = false } = {}) { if (al < 0.01) return; X.save(); X.globalAlpha = al; X.font = F(n, 700, true); const w = X.measureText(txt).width + 36, x = cl(p[0] + dx - w / 2, 24, W - w - 24), y = p[1] + dy; if (linea) { X.strokeStyle = col; X.lineWidth = 4; X.beginPath(); X.moveTo(...p); X.lineTo(x + w / 2, y - n / 2 + 10); X.stroke(); X.fillStyle = BLANCO; X.beginPath(); X.arc(...p, 9, 0, 7); X.fill(); } caja(x, y - n, w, n + 20, 10, 'rgba(8,8,16,.88)', col, 3); letra(txt, x + 18, y + 3, n, col, { w: 700, som: 0 }); X.restore(); }
function signo(p, ok, al, r = 44) { if (al < 0.01) return; X.save(); X.globalAlpha = al; X.translate(...p); const e = 1.4 - 0.4 * al; X.scale(e, e); X.shadowColor = '#000'; X.shadowBlur = 12; X.fillStyle = ok ? '#22b35e' : '#d9262e'; X.beginPath(); X.arc(0, 0, r, 0, 7); X.fill(); X.shadowBlur = 0; X.strokeStyle = '#fff'; X.lineWidth = 9; X.lineCap = X.lineJoin = 'round'; X.beginPath(); const q = r * 0.4; if (ok) { X.moveTo(-q * 1.1, 0); X.lineTo(-q * 0.2, q * 0.85); X.lineTo(q * 1.15, -q * 0.8); } else { X.moveTo(-q, -q); X.lineTo(q, q); X.moveTo(q, -q); X.lineTo(-q, q); } X.stroke(); X.restore(); }
const oscuro = a => { X.fillStyle = `rgba(6,5,12,${a})`; X.fillRect(0, 0, W, H); };
function velo() { const g = X.createRadialGradient(W / 2, H * 0.56, H * 0.26, W / 2, H * 0.55, H * 0.68); g.addColorStop(0, 'rgba(5,4,12,0)'); g.addColorStop(1, 'rgba(5,4,12,.72)'); X.fillStyle = g; X.fillRect(0, 0, W, H); const g2 = X.createLinearGradient(0, 0, 0, 640); g2.addColorStop(0, 'rgba(5,4,12,.92)'); g2.addColorStop(0.65, 'rgba(5,4,12,.62)'); g2.addColorStop(1, 'rgba(5,4,12,0)'); X.fillStyle = g2; X.fillRect(0, 0, W, 640); }
// los músculos que trabajan: la misma línea en el ejercicio y en el golpe
const brazo = s => [`hand_${s}`, `lowerarm_${s}`, `upperarm_${s}`, 'spine_03'], espalda = s => [`hand_${s}`, `lowerarm_${s}`, `upperarm_${s}`, 'spine_02', 'spine_01'], pierna = s => [`ball_${s}`, `foot_${s}`, `calf_${s}`, `thigh_${s}`, 'pelvis'], panza = ['pelvis', 'spine_01', 'spine_02', 'spine_03'];
const pant = s => [`ball_${s}`, `foot_${s}`, `calf_${s}`];
const LINEAS = { flexion: [brazo('l'), brazo('r')], dominada: [espalda('l'), espalda('r')], sentadilla: [pierna('l'), pierna('r')], rodillas: [panza], cross: [brazo('r')], jab: [espalda('l')], round: [pierna('r')], aguanta: [panza], codos: [panza], lateral: [['foot_l', 'calf_l', 'thigh_l', 'upperarm_l']], pajaro: [['hand_r', 'lowerarm_r', 'upperarm_r', 'spine_02', 'pelvis', 'thigh_l', 'calf_l', 'foot_l']], mano: [panza], altas: [pierna('l'), pierna('r')], altasg: [brazo('l'), brazo('r')], zancada: [pierna('l'), pierna('r')], rebote: [pant('l'), pant('r')], costado: [pant('l'), pant('r')], unapie: [pant('l')], alto: [pierna('l'), pierna('r')], balanceo: [pierna('r')], cosaca: [pierna('r'), pierna('l')], sostenida: [pierna('l')], sentado: [['foot_l', 'calf_l', 'thigh_l', 'pelvis', 'thigh_r', 'calf_r', 'foot_r']], hook: [brazo('l')], alta: [pierna('r')], rodilla: [pierna('r')], burpee: [] };
const NOMBRADAS = { cadena: [['foot_r', 'calf_r', 'thigh_r', 'pelvis', 'spine_02', 'upperarm_r', 'lowerarm_r', 'hand_r']], costado: [['thigh_l', 'pelvis', 'spine_01', 'spine_03', 'upperarm_l', 'lowerarm_l', 'hand_l']], panza: [panza], apoyo: [pierna('l')], piernas: [pierna('l'), pierna('r')], guardia: [brazo('l'), brazo('r')], pateo: [panza, pierna('r')] };
function linea(N, al, col = ORO) { if (al < 0.01) return; const L = N.map(n => px(hueso(n))); X.save(); X.lineCap = X.lineJoin = 'round'; const tz = () => { X.beginPath(); L.forEach((p, i) => i ? X.lineTo(...p) : X.moveTo(...p)); X.stroke(); };
  X.shadowColor = col; X.shadowBlur = 34; X.strokeStyle = col; X.globalAlpha = al * 0.5; X.lineWidth = 24; tz(); X.globalAlpha = al; X.shadowBlur = 12; X.lineWidth = 10; tz(); X.strokeStyle = '#fff8e2'; X.lineWidth = 4; tz(); X.fillStyle = '#fff'; for (const p of L) { X.beginPath(); X.arc(...p, 7, 0, 7); X.fill(); } X.restore(); }
function flecha(x, y0, y1, col, al) { if (al < 0.01) return; const s = Math.sign(y1 - y0); X.save(); X.globalAlpha = al; X.strokeStyle = X.fillStyle = col; X.lineWidth = 14; X.lineCap = 'round'; X.shadowColor = 'rgba(0,0,0,.8)'; X.shadowBlur = 12; X.beginPath(); X.moveTo(x, y0); X.lineTo(x, y1); X.stroke(); X.beginPath(); X.moveTo(x, y1 + s * 40); X.lineTo(x - 30, y1 - s * 6); X.lineTo(x + 30, y1 - s * 6); X.fill(); X.restore(); }
// los cinco números, arriba: el que toca va prendido y los que ya pasaron quedan tildados
function cinco(n, al) { for (let i = 1; i <= VID.ejs.length; i++) { const x = X0 + (i - 1) * 118, y = 506, on = i === n, ya = i < n; X.save(); X.globalAlpha = al; if (on) { X.shadowColor = ORO; X.shadowBlur = 24; } caja(x, y, 100, 70, 14, on ? ORO : ya ? 'rgba(61,220,127,.9)' : 'rgba(10,10,20,.96)', on || ya ? null : 'rgba(255,255,255,.35)', 2); X.shadowBlur = 0; letra(String(i), x + 50, y + 54, 56, on || ya ? '#140f05' : '#c4cadb', { a: 'center', som: 0 }); X.restore(); } }
function placa(txt, chico, u, a, b) { const k = en(u, a, b, 0.16); if (k < 0.01) return; const e = 1.25 - 0.25 * ss(a, a + 0.18, u); X.save(); X.translate(540, 1690); X.scale(e * 0.86, e * 0.86); X.globalAlpha = k; X.shadowColor = '#000'; X.shadowBlur = 30; caja(-250, -110, 500, 190, 26, 'rgba(8,8,16,.92)', ORO, 5); X.shadowBlur = 0; letra(txt, 0, 15, 140, BLANCO, { a: 'center', som: 0, max: 450 }); letra(chico, 0, 66, 38, ORO, { a: 'center', w: 700, it: false, som: 0, esp: 1, max: 460 }); X.restore(); }
const ringo = (txt, u, a, b) => { const k = en(u, a, b, 0.15); if (k < 0.01) return; X.save(); X.globalAlpha = k; X.font = F(46, 700); const w = X.measureText(txt).width + 60; caja(540 - w / 2, 1560, w, 76, 38, 'rgba(8,8,16,.9)', VERDE, 3); letra(txt, 540, 1615, 46, VERDE, { a: 'center', w: 700, som: 0 }); X.restore(); };
// título de un pedazo del tramo
const tit = (s, u, a, b, chico, l1, t1, l2, t2, col) => { if (u >= a && u < b) titulo({ dur: b - a }, u - a, chico, l1, t1 - a, l2, t2 - a, col); };
const DIB = {
  gancho(s, u) { titulo(s, u, VID.chico, VID.l1, 0.12, VID.l2, s.F[1][0], ORO); const k = en(u, s.F[1][0] + 0.7, s.dur); X.save(); X.globalAlpha = k; X.font = F(50); const w = Math.min(X.measureText(VID.cinta).width, 800) + 56; caja(X0, 506, w, 76, 14, ORO); letra(VID.cinta, X0 + 28, 561, 50, '#140f05', { som: 0, max: 800 }); X.restore(); },
  ejercicio(s, u) { const e = s.e, r0 = s.tomas.find(q => q.en === 'ring').a, n = 'EJERCICIO ' + s.n; let i = e.pistas.length - 1; while (i > 0 && u < s.P[i]) i--; tit(s, u, 0, r0, n, e.nombre, s.F[0][0] + 0.35, e.pistas[i], s.P[i], VERDE);
    tit(s, u, r0, s.dur, 'PARA QUÉ TE SIRVE', e.sirve[0], r0 + 0.1, e.sirve[1], r0 + 0.9, ORO); if (u >= r0 && e.ringo) ringo(e.ringo, u, r0 + 0.6, s.dur); },
  // la rutina entera en una placa, para guardarla
  plan(s, u) { oscuro(0.8 * ss(0, 0.25, u)); titulo(s, u, 'GUARDÁ ESTA PLACA', VID.plan[0], 0.02, VID.plan[1], 0.12, ORO); const f = 1 - ss(s.dur - 0.12, s.dur, u); VID.ejs.forEach((e, i) => { const k = ss(0.08 + i * 0.09, 0.3 + i * 0.09, u) * f, y = 540 + i * 146; X.save(); X.globalAlpha = k; X.translate(-40 * (1 - k), 0); caja(X0, y, 952, 126, 18, 'rgba(18,18,32,.95)', 'rgba(255,255,255,.16)', 2); caja(X0 + 20, y + 20, 86, 86, 14, ORO); letra(String(i + 1), X0 + 63, y + 87, 68, '#140f05', { a: 'center', som: 0 }); letra(e.nombre.replace('.', ''), X0 + 134, y + 83, 62, BLANCO, { som: 0, max: 540 }); letra(e.fila || e.dosis, X0 + 920, y + 85, 66, ORO, { a: 'right', som: 0, max: 250 }); X.restore(); });
    const y0 = 570 + VID.ejs.length * 146; VID.cajas.forEach(([a, b, fr], i) => { const t = s.F[fr] ? s.F[fr][0] : 0.4, k = ss(t, t + 0.2, u) * f, x = X0 + i * 486; X.save(); X.globalAlpha = k; caja(x, y0, 466, 176, 18, 'rgba(18,18,32,.95)', VERDE, 4); letra(a, x + 233, y0 + 54, 36, GRIS, { a: 'center', w: 700, it: false, som: 0, esp: 2 }); letra(b, x + 233, y0 + 144, 92, VERDE, { a: 'center', som: 0, max: 420 }); X.restore(); });
    VID.fuente.forEach((l, i) => letra(l, X0, y0 + 240 + i * 48, 37, i ? GRIS : BLANCO, { al: ss(0.5, 0.8, u) * f, w: 700, it: false, som: 6, max: 952 })); },
  cierre(s, u) { if (u < s.fin) { oscuro(0.35); titulo({ dur: s.fin }, u, VID.chico, 'GUARDALO.', 0.3, VID.pregunta, s.F[1][0], ORO); } const f = ss(s.fin - 0.15, s.fin + 0.1, u); if (!f) return; oscuro(0.95 * f); const k = ss(s.fin, s.fin + 0.35, u), l = 230 * (0.85 + 0.15 * k);
    X.save(); X.globalAlpha = k; X.beginPath(); X.roundRect(540 - l / 2, 740 - l / 2, l, l, 50); X.clip(); X.drawImage(logo, 540 - l / 2, 740 - l / 2, l, l); X.restore(); letra('MARTIALL', 540, 1010, 150, BLANCO, { al: k, a: 'center' }); letra('Entrená con tu coach', 540, 1080, 56, ORO, { al: ss(s.fin + 0.2, s.fin + 0.5, u), a: 'center', w: 700 }); letra('martiall.vercel.app', 540, 1180, 42, GRIS, { al: ss(s.fin + 0.45, s.fin + 0.75, u), a: 'center', w: 700, it: false }); oscuro(ss(s.dur - 0.35, s.dur - 0.03, u)); },
};
export function cuadro(t) {
  const s = TRAMOS.findLast(q => t >= q.t - 1e-6), u = t - s.t, q = tomaEn(s, u), fin = (s.tomas[s.tomas.indexOf(q) + 1] || { a: s.dur }).a, x = accion(q.ritmo, u); X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; arena.clock = 12 + t;
  if (q !== tomaAnt) { imp.limpiar(); tomaAnt = q; }
  const ring = q.en === 'ring', e = ring ? enRing(s, q, u, t) : enCasa(q, x, t); camara(q, u, fin); if (ring) { imp.update(t, cam); arena.update(cam, null); } R.render(ring ? S : casa.S, cam); X.drawImage(R.domElement, 0, 0); velo();
  if (s.n) { const L = ring ? NOMBRADAS[q.linea] || LINEAS[e.m] || [] : ejLinea(q.ej, x); for (const N of L) linea(N, 0.9 * en(u, q.a + (ring ? 0.05 : q.a ? 0 : 0.7), fin, 0.2)); }
  (DIB[s.id] || DIB.ejercicio)(s, u, q, x); if (s.n) { cinco(s.n, 1); placa(s.e.dosis, s.e.unidad, u, s.placa, s.tomas.find(q => q.en === 'ring').a); } if (s.id !== 'cierre' || u < s.fin - 0.1) marcaApp();
}
const espejo = L => L.map(N => N.map(n => n.replace(/_(l|r)$/, (_, k) => k === 'l' ? '_r' : '_l')));
const ejLinea = (ej, x) => { const L = LINEAS[ej] || []; return (ej === 'pajaro' && Math.floor(x / 6.4) % 2) || (ej === 'unapie' && x % 3.36 > 1.6) ? espejo(L) : L; };
export const foto = (t, q = 0.93) => { cuadro(t); return out.toDataURL('image/jpeg', q); };
