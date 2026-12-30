// "De dónde sale la potencia": el directo armado por partes (pie, cadera, hombro, puño) y comparado con el que sale solo del brazo.
// Dibuja cada cuadro por su segundo; lo maneja grabar-potencia.mjs.
import * as T from '../../3d/three-lite.js';
import { createCoach } from '../../coach3d.js';
import { createArena } from '../../arena3d.js';
import { createBolsa } from '../../bolsa3d.js';
import { createImpacto } from '../../impacto3d.js';
import { GALLOS, visteGallo } from '../../gallos.js';
import { TRAMOS, DUR } from './guion-potencia.js';

const W = 1080, H = 1920, ORO = '#f8b83a', ROJO = '#ff4350', VERDE = '#3ddc7f', BLANCO = '#fff', GRIS = '#aab0c4', G2 = Math.PI / 180;
const V = (x, y, z) => new T.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a || 1e-6)); return x * x * (3 - 2 * x); };
const UP = V(0, 1, 0), out = document.getElementById('v'), X = out.getContext('2d');
let R, S, cam, arena, imp, A, bolsa, logo, D, tramoAnt = null;

export async function iniciar() {
  await Promise.all(['italic 800 60px BC', 'italic 700 60px BC', '700 60px BC'].map(f => document.fonts.load(f)));
  logo = new Image(); logo.src = '/icons/icon-512.png'; await logo.decode();
  R = new T.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H, false); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.1; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  S = new T.Scene(); S.background = new T.Color('#08070d'); cam = new T.PerspectiveCamera(30, W / H, 0.1, 40);
  arena = await createArena(T, S, { base: '/3d/', renderer: R }); arena.setQuality(0.3); arena.clock = 12;
  const apaga = { canvas: 0.42, led: 0.4, screen: 0.3, flags: 0.3, far: 0.4, apron: 0.5 }; arena.root.traverse(o => { if (apaga[o.name]) { o.material = o.material.clone(); o.material.color.multiplyScalar(apaga[o.name]); } });
  const sh = arena.lights.key.shadow.camera; Object.assign(sh, { left: -2.6, right: 2.6, top: 2.8, bottom: -2.6 }); sh.updateProjectionMatrix();
  A = { v: await peleador(0), r: await peleador(3) };
  bolsa = createBolsa(T, '/3d/'); S.add(bolsa.g); imp = createImpacto(T, { max: 3 }); S.add(imp.g);
  medir(); cuadro(0); await new Promise(o => setTimeout(o, 1500)); cuadro(0.1); tramoAnt = null; return { dur: DUR, D };
}
async function peleador(casco) {
  const c = await createCoach(T, { base: '/3d/', gear: 'wraps' }), g = new T.Group(); g.add(c.root); S.add(g); await c.prepare();
  if (casco) { await c.setMask(casco); c.setGear('wraps'); c.root.traverse(o => { if (o.isMesh) { const k = m => Object.assign(m.clone(), { name: m.name, onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey }); o.material = Array.isArray(o.material) ? o.material.map(k) : k(o.material); } }); GALLOS.potencia = { ...GALLOS.principiante, piel: [1, 1, 1], huesos: {} }; visteGallo(T, c, 'potencia'); }
  return { c, g };
}

// ---------- el directo, por partes ----------
const giraY = (c, n, ax, a) => { c.setWorld(c.bone(n), new T.Quaternion().setFromAxisAngle(ax, a).multiply(c.wq(c.bone(n)))); c.root.updateMatrixWorld(true); };
const GUARDIA = { sube: 0, gira: 0, cad: 0, hom: 0, puno: 0 };
// e: { sube, gira (pie de atrás), cad, hom, puno: de 0 a 1; reloj; z, yaw: lugar; blanco: punto local adonde va el puño; tiembla }
function posar(k, e) {
  const { c, g } = A[k]; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true); g.visible = true;
  c.setHand('fist'); c.poseAt('idle', 0.3); c.handPose(); c.root.updateMatrixWorld(true);
  const wp = n => c.wpos(c.bone(n)), resp = Math.sin((e.reloj || 0) * 3.4);
  const pie = {}; for (const s of ['l', 'r']) pie[s] = { ...c.pierna(s), B: wp('ball_' + s), W: c.wq(c.bone('ball_' + s)).clone() };
  const qc = c.wq(c.bone('head')).clone(), h0 = wp('head'), man = { l: wp('hand_l').sub(h0), r: wp('hand_r').sub(h0) };
  // cadera y tronco
  const pv = c.bone('pelvis'), w = c.wpos(pv); w.z += 0.11 * e.cad; w.x += 0.02 * e.cad; w.y += -0.012 - 0.008 * resp - 0.02 * e.cad; pv.position.copy(pv.parent.worldToLocal(w)); c.root.updateMatrixWorld(true);
  giraY(c, 'pelvis', UP, 0.92 * e.cad); for (const n of ['spine_01', 'spine_02', 'spine_03']) giraY(c, n, UP, 0.17 * e.hom); giraY(c, 'spine_02', V(1, 0, 0), 0.05 * e.hom + 0.006 * resp);
  giraY(c, 'neck_01', UP, -(0.92 * e.cad + 0.51 * e.hom) * 0.5); c.setWorld(c.bone('head'), qc); c.root.updateMatrixWorld(true);
  // pies: el de adelante queda; el de atrás levanta el talón y gira sobre la punta
  for (const s of ['l', 'r']) { const o = pie[s], da = s === 'r' ? 0.95 * e.gira : 0, al = s === 'r' ? 0.72 * e.sube : 0, d = o.A.clone().sub(o.B), hz = V(d.x, 0, d.z).normalize(), Q = new T.Quaternion().setFromAxisAngle(UP, da).multiply(new T.Quaternion().setFromAxisAngle(hz.clone().cross(UP), al));
    const punta = o.B.clone(); punta.y += 0.012 * Math.sin(al); const m = punta.add(d.applyQuaternion(Q)).sub(wp('foot_' + s)); c.pisada(s, m.x, m.y, m.z, o.P.clone().applyAxisAngle(UP, da * 0.6)); c.setWorld(c.bone('foot_' + s), Q.multiply(o.Q)); c.setWorld(c.bone('ball_' + s), new T.Quaternion().setFromAxisAngle(UP, da).multiply(o.W)); c.root.updateMatrixWorld(true); }
  // manos: la de adelante cuida el mentón, la de atrás sale recta
  const h = wp('head'); c.reach('l', h.clone().add(man.l), V(0.45, -1, 0.1), V(-0.4, 0.75, -0.3), 1);
  const desde = h.clone().add(man.r), p = desde.clone(); if (e.blanco) p.lerp(e.blanco, e.puno); p.y -= 0.03 * Math.sin(Math.PI * e.puno);
  c.reach('r', p, V(-0.5 - 0.35 * e.puno, -1 + 0.35 * e.puno, 0), V(0.4 + 0.6 * e.puno, 0.75 - 0.6 * e.puno, -0.3 * (1 - e.puno)), 1);
  c.contact(); g.position.set(e.x || 0, 0, e.z || 0); g.rotation.y = e.yaw || 0; g.updateMatrixWorld(true);
}
// dónde llega cada directo: con todo el cuerpo o solo con el brazo
const BRAZO = { cad: 0.10, hom: 0.30 };
function medir() {
  const { c } = A.v, llega = e => { posar('v', { ...GUARDIA, ...e, blanco: null }); const h = c.wpos(c.bone('upperarm_r')), L = h.distanceTo(c.wpos(c.bone('lowerarm_r'))) + c.wpos(c.bone('lowerarm_r')).distanceTo(c.wpos(c.bone('hand_r'))), y = 1.40, x = -0.03; return V(x, y, h.z + Math.sqrt((L * 0.975) ** 2 - (h.x - x) ** 2 - (h.y - y) ** 2)); };
  const todo = llega({ sube: 1, gira: 1, cad: 1, hom: 1 }), brazo = llega(BRAZO); D = { todo, brazo, falta: todo.z - brazo.z };
  bolsa.ubicar(todo.clone().add(V(0, 0, 0.09)), V(0, 0, 1)); D.bolsa = bolsa.g.position.clone();
}
// las partes del golpe en el instante x (segundos desde el impacto, a velocidad real)
function partes(x, tipo) {
  const v = ss(0.09, 0.42, x), q = (a, b) => ss(a, b, x) * (1 - v);
  if (tipo === 'brazo') { const p = q(-0.15, 0); return { sube: 0, gira: 0, cad: BRAZO.cad * p, hom: BRAZO.hom * p, puno: ss(-0.17, 0, x) * (1 - ss(0.06, 0.36, x)) }; }
  return { sube: q(-0.42, -0.26), gira: q(-0.38, -0.2), cad: q(-0.30, -0.08), hom: q(-0.22, -0.03), puno: ss(-0.15, 0, x) * (1 - ss(0.06, 0.36, x)) };
}
// el golpe en curso: [partes, tipo, x]. Si el próximo arranca antes de que termine el anterior, cada parte queda en la que esté más avanzada y no salta
function golpeEn(s, u) {
  let e = GUARDIA, tipo = (s.golpes[0] || [])[1] || 'todo', cerca = -9;
  for (const [t, q, r] of s.golpes) { const x = (u - t) * (u < t ? r : Math.max(r, 0.75)); if (x < -0.45 || x > 0.44) continue; const p = partes(x, q); e = Object.fromEntries(Object.keys(GUARDIA).map(k => [k, Math.max(e[k], p[k])])); tipo = q; if (Math.abs(x) < Math.abs(cerca)) cerca = x; }
  return [e, tipo, cerca];
}

// ---------- cámara y dibujo 3D ----------
function camara(s, u, off = -215, asp = W / H) {
  let i = s.cam.length - 1; while (i > 0 && u < s.cam[i][0]) i--; const c = s.cam[i], fin = i < s.cam.length - 1 ? s.cam[i + 1][0] : s.dur, k = 1 - (1 - cl((u - c[0]) / (fin - c[0]))) ** 1.7, L = j => c[j] + (c[j + 4] - c[j]) * k, az = L(1) * G2, el = L(2) * G2, d = c[3] + (c[7] - c[3]) * k, m = V(...c[4]);
  cam.aspect = asp; cam.clearViewOffset(); cam.position.set(m.x - Math.cos(az) * Math.cos(el) * d, m.y + Math.sin(el) * d, m.z + Math.sin(az) * Math.cos(el) * d); cam.up.copy(UP); cam.lookAt(m); if (off) cam.setViewOffset(W, H, 0, off, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
}
let caj = [0, 0, W, H]; const px = p => { const q = p.clone().project(cam); return [caj[0] + (q.x + 1) / 2 * caj[2], caj[1] + (1 - q.y) / 2 * caj[3]]; };
const hueso = (n, k = 'v') => A[k].c.wpos(A[k].c.bone(n));
function cuelga(ver, t, golpes) { bolsa.g.visible = ver; if (!ver) return; bolsa.ubicar(D.todo.clone().add(V(0, 0, 0.09)), V(0, 0, 1)); for (const [t0, k] of golpes) if (t0 <= t) bolsa.golpe(t0, k); bolsa.update(t); }
const fuerza = tipo => tipo === 'todo' ? 1.15 : 0.22;
const zDe = tipo => tipo === 'brazo' ? D.falta : 0;
function dibuja3D(s, u, t, k, tipo, e) {
  posar(k, { ...e, reloj: t, z: zDe(tipo), blanco: D[tipo] }); A[k === 'v' ? 'r' : 'v'].g.visible = false;
}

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
// el camino de la fuerza sobre el cuerpo: de la punta del pie al puño, hasta la fracción k
const CAMINO = ['ball_r', 'foot_r', 'calf_r', 'thigh_r', 'spine_01', 'spine_03', 'upperarm_r', 'lowerarm_r', 'hand_r', 'middle_02_r'];
function cadena(k, al, col = ORO, desde = 0, quien = "v") {
  if (al < 0.01 || k <= desde) return; const P = CAMINO.map(n => px(hueso(n, quien))), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const tot = L.at(-1), en = d => { let i = 1; while (i < P.length - 1 && L[i] < d) i++; const f = cl((d - L[i - 1]) / (L[i] - L[i - 1] || 1)); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f]; };
  const a = desde * tot, b = k * tot, Q = [en(a), ...P.filter((_, i) => L[i] > a && L[i] < b), en(b)];
  X.save(); X.globalAlpha = al; X.lineCap = X.lineJoin = 'round'; const traza = () => { X.beginPath(); Q.forEach((p, i) => i ? X.lineTo(...p) : X.moveTo(...p)); X.stroke(); };
  X.shadowColor = col; X.shadowBlur = 38; X.strokeStyle = col; X.globalAlpha = al * 0.55; X.lineWidth = 26; traza(); X.globalAlpha = al; X.shadowBlur = 14; X.lineWidth = 11; traza(); X.strokeStyle = '#fff8e2'; X.lineWidth = 4; traza();
  const z = Q.at(-1); X.fillStyle = '#fff'; X.shadowBlur = 40; X.beginPath(); X.arc(...z, 15, 0, 7); X.fill(); X.restore();
}
// flecha en arco, acostada, alrededor de un punto del cuerpo
function arco(c, r, a0, a1, col, al, an = 9) { if (al < 0.01) return; const P = []; for (let i = 0; i <= 40; i++) { const a = a0 + (a1 - a0) * i / 40; P.push(px(V(c.x + Math.sin(a) * r, c.y, c.z + Math.cos(a) * r))); }
  X.save(); X.globalAlpha = al; X.strokeStyle = X.fillStyle = col; X.lineWidth = an; X.lineCap = 'round'; X.shadowColor = 'rgba(0,0,0,.8)'; X.shadowBlur = 10; X.beginPath(); P.forEach((p, i) => i ? X.lineTo(...p) : X.moveTo(...p)); X.stroke(); const b = P[40], q = P[36]; X.translate(...b); X.rotate(Math.atan2(b[1] - q[1], b[0] - q[0])); X.beginPath(); X.moveTo(30, 0); X.lineTo(-10, -20); X.lineTo(-10, 20); X.fill(); X.restore(); }
const oscuro = a => { X.fillStyle = `rgba(6,5,12,${a})`; X.fillRect(0, 0, W, H); };
function velo() { const g = X.createRadialGradient(W / 2, H * 0.56, H * 0.26, W / 2, H * 0.55, H * 0.68); g.addColorStop(0, 'rgba(5,4,12,0)'); g.addColorStop(1, 'rgba(5,4,12,.72)'); X.fillStyle = g; X.fillRect(0, 0, W, H); const g2 = X.createLinearGradient(0, 0, 0, 640); g2.addColorStop(0, 'rgba(5,4,12,.92)'); g2.addColorStop(0.65, 'rgba(5,4,12,.62)'); g2.addColorStop(1, 'rgba(5,4,12,0)'); X.fillStyle = g2; X.fillRect(0, 0, W, 640); }
// las tres partes, abajo: se prenden cuando les toca
const Y3 = 506; function tres(on, al) { ['PIE', 'CADERA', 'PUÑO'].forEach((n, i) => { const w = 290, x = X0 + i * (w + 41), k = cl(on[i]); X.save(); X.globalAlpha = al; X.shadowColor = VERDE; X.shadowBlur = 26 * k; caja(x, Y3, w, 78, 14, k > 0.5 ? VERDE : 'rgba(10,10,20,.9)', k > 0.5 ? null : 'rgba(255,255,255,.3)', 2); X.shadowBlur = 0; letra(`${i + 1}  ${n}`, x + w / 2, Y3 + 56, 50, k > 0.5 ? '#08140c' : '#c4cadb', { a: 'center', som: 0 }); X.restore(); }); }
const encendidas = e => [ss(0.5, 0.7, e.sube), ss(0.5, 0.7, e.cad), ss(0.6, 0.8, e.puno)];
const avance = e => 0.30 * e.sube + 0.30 * e.cad + 0.14 * e.hom + 0.26 * e.puno;
function contador(n, u, t, col) { const v = u - t, k = ss(0, 0.07, v) * (1 - ss(0.62, 0.8, v)); if (k < 0.01) return; const e = 1 + 0.5 * (1 - ss(0, 0.16, v)); X.save(); X.translate(180, 760); X.scale(e, e); letra(String(n), 0, 70, 240, col, { al: k, a: 'center', som: 24 }); X.restore(); }

// ---------- tramos ----------
const DIB = {
  gancho(s, u, e) { titulo(s, u, 'LA POTENCIA', '¿SOLO CON EL BRAZO?', 0.15, 'LA FUERZA QUEDA EN EL PISO.', 1.85, ROJO); const k = en(u, 2.35, s.dur); rotulo('PIES QUIETOS', px(hueso('foot_r')), ROJO, k, { dx: 170, dy: 130, linea: true }); },
  estudio(s, u) { titulo(s, u, 'EL ESTUDIO', 'MIDIERON EL DIRECTO', 1.7, 'DE 120 BOXEADORES.', 2.95, ORO); const k = en(u, 0.15, s.dur), n = Math.round(120 * ss(2.5, 3.5, u)); letra('1985', 540, 1500, 210, BLANCO, { al: k * (1 - ss(2.35, 2.6, u)), a: 'center', som: 30 }); letra(String(n), 540, 1500, 250, ORO, { al: ss(2.5, 2.7, u) * k, a: 'center', som: 30 }); letra('BOXEADORES', 540, 1570, 62, BLANCO, { al: ss(2.7, 2.95, u) * k, a: 'center' }); },
  pie(s, u, e) { titulo(s, u, '1 · EL PIE', 'EL TALÓN SUBE', 1.0, 'Y GIRA HACIA AFUERA.', 2.7, VERDE); if (u > 0.95) { cadena(0.16 * e.sube, ss(0.2, 0.7, e.sube)); const b = hueso('ball_r'), h = hueso('foot_r'), a = Math.atan2(h.x - b.x, h.z - b.z); b.y = 0.03; arco(b, 0.19, a - 0.95 * e.gira - 0.1, a + 0.05, ORO, ss(0.1, 0.5, e.gira)); rotulo('TALÓN', px(h), VERDE, en(u, 2.0, s.dur), { dx: -190, dy: -170, linea: true }); } tres([1, 0, 0], ss(0.2, 0.5, u)); },
  cadera(s, u, e) { titulo(s, u, '2 · LA CADERA', 'GIRA LA CADERA.', 0.75, 'EL HOMBRO VA CON ELLA.', 2.4, VERDE); const p = hueso('pelvis'), q = hueso('spine_03'); p.y += 0.02; q.y += 0.06; arco(p, 0.27, -0.6, -0.6 + 1.9 * Math.max(0.05, e.cad), ORO, ss(0.05, 0.3, e.cad)); arco(q, 0.33, -0.75, -0.75 + 2.1 * Math.max(0.05, e.hom), BLANCO, ss(0.05, 0.3, e.hom)); tres([1, ss(0.7, 1.0, u), 0], 1); },
  puno(s, u, e) { titulo(s, u, '3 · EL PUÑO', 'SALE ÚLTIMO.', 0.3, 'Y BIEN RECTO.', 1.75, VERDE); cadena(avance(e), ss(0.02, 0.2, avance(e))); tres([1, 1, ss(0.9, 1.1, u)], 1 - ss(s.dur - 0.2, s.dur, u)); },
  error(s, u, e) { titulo(s, u, 'EL ERROR', 'TALÓN CLAVADO:', 0.7, 'PEGÁS SOLO CON EL BRAZO.', 3.0, ROJO); if (u < 2.2) { const h = hueso('foot_r'); h.y = 0.03; signo([px(h)[0], px(h)[1] - 10], false, en(u, 1.0, 2.2), 58); rotulo('NO SUBE', px(h), ROJO, en(u, 1.3, 2.2), { dx: -40, dy: 190 }); }
    else { const p = px(hueso('pelvis')); signo(p, false, en(u, 2.35, s.dur), 42); rotulo('CADERA FRENADA', p, ROJO, en(u, 2.5, s.dur), { dx: -150, dy: 200, n: 38 }); cadena(0.74 + 0.26 * e.puno, ss(0.1, 0.4, e.puno), ROJO, 0.70); } },
  lentos(s, u, e) { titulo(s, u, 'AHORA VOS', '5 LENTOS.', 1.0, 'PIE, CADERA, PUÑO.', 2.3, ORO); cadena(avance(e), ss(0.02, 0.2, avance(e))); tres(encendidas(e), ss(1.8, 2.1, u)); s.golpes.forEach(([t], i) => contador(i + 1, u, t, BLANCO)); },
  fondo(s, u, e) { titulo(s, u, 'AHORA VOS', '5 A FONDO.', 0.15, 'CON TODO EL CUERPO.', 1.0, VERDE); s.golpes.forEach(([t], i) => contador(i + 1, u, t, ORO)); },
  cierre(s, u, e) { if (u < 2.15) { titulo({ dur: 2.15 }, u, 'LA POTENCIA', 'EL GOLPE EMPIEZA', 0.1, 'EN EL PISO.', 0.8, ORO); cadena(avance(e), ss(0.02, 0.2, avance(e))); } const f = ss(1.95, 2.2, u); if (!f) return; oscuro(0.95 * f); const k = ss(2.1, 2.45, u), l = 230 * (0.85 + 0.15 * k);
    X.save(); X.globalAlpha = k; X.beginPath(); X.roundRect(540 - l / 2, 740 - l / 2, l, l, 50); X.clip(); X.drawImage(logo, 540 - l / 2, 740 - l / 2, l, l); X.restore(); letra('MARTIALL', 540, 1010, 150, BLANCO, { al: k, a: 'center' }); letra('Entrenalo con tu coach', 540, 1080, 56, ORO, { al: ss(2.35, 2.65, u), a: 'center', w: 700 }); letra('martiall.vercel.app', 540, 1180, 42, GRIS, { al: ss(2.7, 3, u), a: 'center', w: 700, it: false }); oscuro(ss(s.dur - 0.35, s.dur - 0.03, u)); },
};
// la comparación: dos paneles, arriba el de menor nivel y abajo el mejor
const PAN = [[0, 520, W, 610], [0, 1150, W, 610]];
function comparacion(s, u, t) {
  const n = s.id === 'menor' ? 0 : 1; X.fillStyle = '#08070d'; X.fillRect(0, 0, W, H);
  PAN.forEach((p, i) => { const act = i === n, k = i ? 'v' : 'r', tipo = i ? 'todo' : 'brazo', [e, , x] = act ? golpeEn(s, u) : [GUARDIA, tipo, -9]; dibuja3D(s, u, t, k, tipo, e);
    cuelga(true, t, act ? s.golpes.map(([g]) => [s.t + g, fuerza(tipo)]) : []); camara(s, u, 0, p[2] / p[3]); caj = p; imp.g.visible = false;
    R.setSize(p[2], p[3], false); arena.update(cam, null); R.render(S, cam); X.drawImage(R.domElement, p[0], p[1]);
    X.save(); X.beginPath(); X.rect(...p); X.clip(); const g = X.createLinearGradient(0, 0, 620, 0); g.addColorStop(0, 'rgba(6,5,12,.9)'); g.addColorStop(1, 'rgba(6,5,12,0)'); X.fillStyle = g; X.fillRect(...p);
    const col = i ? VERDE : ROJO, meta = i ? 38 : 17, a = i ? (act ? ss(1.3, 2.1, u) : 0) : act ? ss(2.3, 3.0, u) : 1, y = p[1];
    if (i ? act : true) { if (act) { if (i) cadena(avance(e), ss(0.02, 0.2, avance(e))); else cadena(0.74 + 0.26 * e.puno, ss(0.1, 0.4, e.puno), ROJO, 0.70, k); }
      letra(i ? 'LOS MEJORES' : 'MENOR NIVEL', X0, y + 84, 58, BLANCO); letra('PIERNA DE ATRÁS', X0, y + 330, 34, GRIS, { w: 700, it: false, esp: 1 }); letra(Math.round(meta * a) + '%', X0 - 4, y + 480, 170, col, { al: ss(0, 0.1, a) }); caja(X0, y + 510, 380, 26, 13, 'rgba(255,255,255,.18)'); if (a > 0.02) caja(X0, y + 510, 380 * meta / 50 * a, 26, 13, col); }
    if (!act) { X.fillStyle = `rgba(6,5,12,${i ? 0.86 : 0.45})`; X.fillRect(...p); } X.restore(); });
  R.setSize(W, H, false); caj = [0, 0, W, H]; X.fillStyle = ORO; X.fillRect(0, 1137, W, 5);
  titulo({ dur: 99 }, n ? 9 : u, 'EL ESTUDIO', 'CUÁNTO PONE', 0.1, 'LA PIERNA DE ATRÁS', 0.35, ORO); letra('Filimonov y otros, 1985. Directo de derecha, 120 boxeadores.', 540, 1812, 32, GRIS, { a: 'center', w: 700, it: false }); marcaApp();
}
// partes del cuerpo en los tramos que no son un golpe entero
function parcial(s, u) {
  if (s.id === 'pie') { const b = ss(3.95, 4.2, u) * (1 - ss(4.3, 4.55, u)) * 0.6; return { ...GUARDIA, sube: ss(2.35, 2.85, u) - b, gira: ss(3.0, 3.5, u) - b }; }
  const c = ss(1.75, 2.35, u); return { sube: 1, gira: 1, cad: c, hom: ss(2.5, 3.05, u), puno: 0 };
}
export function cuadro(t) {
  const s = TRAMOS.findLast(q => t >= q.t - 1e-6), u = t - s.t; X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; arena.clock = 12 + t; imp.g.visible = true;
  if (s !== tramoAnt) { imp.limpiar(); tramoAnt = s; }
  if (s.id === 'menor' || s.id === 'mejores') return comparacion(s, u, t);
  let e = GUARDIA;
  if (s.id === 'estudio') { posar('v', { ...GUARDIA, reloj: t }); posar('r', { ...GUARDIA, reloj: t + 1, z: 1.5, yaw: Math.PI }); cuelga(false); }
  else { let tipo; if (s.id === 'pie' || s.id === 'cadera') { e = parcial(s, u); tipo = 'todo'; } else [e, tipo] = golpeEn(s, u); dibuja3D(s, u, t, 'v', tipo, e); cuelga(!!s.bolsa, t, s.golpes.map(([g, q, r]) => [s.t + g, fuerza(q) * (r < 1 && q === 'todo' ? 0.4 : 1)]));
    for (const [g, q, r] of s.golpes) if (q === 'todo' && r === 1 && u >= g && u < g + 0.5) imp.golpe(s.t + g, D.todo.clone().add(V(0, 0, 0.07)), V(0, 0, 1), 1.1); }
  camara(s, u); imp.update(t, cam); arena.update(cam, null); R.render(S, cam); X.drawImage(R.domElement, 0, 0); velo(); DIB[s.id](s, u, e); if (s.id !== 'cierre' || u < 2) marcaApp();
}
export const foto = (t, q = 0.93) => { cuadro(t); return out.toDataURL('image/jpeg', q); };
