// Escenas de "Pegá suelto". Kai (y el gallo como blanco), la tensión del brazo dibujada encima y los textos. Dibuja cada cuadro por su segundo; lo maneja grabar.mjs.
import * as T from '../../3d/three-lite.js';
import { createCoach } from '../../coach3d.js';
import { createArena } from '../../arena3d.js';
import { createImpacto } from '../../impacto3d.js';
import { GALLOS, visteGallo } from '../../gallos.js';
import { TRAMOS, DUR, IMP, VEL, accion, llegadas } from './guion-suelto.js';

const W = 1080, H = 1920, ORO = '#f8b83a', ROJO = '#ff4350', VERDE = '#3ddc7f', BLANCO = '#fff', GRIS = '#aab0c4';
const V = (x, y, z) => new T.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a || 1e-6)); return x * x * (3 - 2 * x); };
const out = document.getElementById('v'), X = out.getContext('2d'), G2 = Math.PI / 180;
const RIVAL = { esc: 1, piel: [0.86, 0.72, 0.62], filtros: { Shorts: 'hue-rotate(125deg) saturate(1.4) brightness(1.3)' }, huesos: {} };
let R, S, cam, arena, imp, A, D, logo, dedos, tramoAnt = null;

export async function iniciar() {
  await Promise.all(['italic 800 60px BC', 'italic 700 60px BC', '700 60px BC'].map(f => document.fonts.load(f)));
  logo = new Image(); logo.src = '/icons/icon-512.png'; await logo.decode();
  R = new T.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H, false); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.1; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  S = new T.Scene(); S.background = new T.Color('#08070d'); cam = new T.PerspectiveCamera(30, W / H, 0.1, 40);
  arena = await createArena(T, S, { base: '/3d/', renderer: R }); arena.setQuality(0.3); arena.clock = 12;
  const apaga = { canvas: 0.30, led: 0.22, screen: 0.2, flags: 0.2, far: 0.35, apron: 0.45 }; arena.root.traverse(o => { if (apaga[o.name]) { o.material = o.material.clone(); o.material.color.multiplyScalar(apaga[o.name]); } });
  const sh = arena.lights.key.shadow.camera; Object.assign(sh, { left: -2.6, right: 2.6, top: 2.8, bottom: -2.6 }); sh.updateProjectionMatrix();
  GALLOS.rival = RIVAL;
  A = { v: await peleador(null, 0), r: await peleador('rival', 3) };
  imp = createImpacto(T, { max: 3 }); S.add(imp.g);
  medir();
  cuadro(0); await new Promise(o => setTimeout(o, 800)); cuadro(0.1); tramoAnt = null;
  return { dur: DUR, D };
}
async function peleador(gallo, casco) {
  const c = await createCoach(T, { base: '/3d/', gear: 'wraps' }), g = new T.Group(); g.rotation.order = 'YXZ'; g.add(c.root); S.add(g); await c.prepare(); if (casco) await c.setMask(casco);
  c.root.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(m => Object.assign(m.clone(), { name: m.name, onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey })) : Object.assign(o.material.clone(), { name: o.material.name, onBeforeCompile: o.material.onBeforeCompile, customProgramCacheKey: o.material.customProgramCacheKey }); });
  if (gallo) visteGallo(T, c, gallo); return { c, g };
}

// ---------- movimiento ----------
const PUNO = 0.19;   // de la muñeca al centro de la cabeza, con el puño apoyado
function medir() {
  const c = A.v.c, DED = /^(thumb|index|middle|ring|pinky)_0\d_/;
  c.toRest(); dedos = c.skel.bones.map(b => DED.test(b.name) ? b.quaternion.clone() : null);
  c.poseAt('cross', IMP); const h = c.wpos(c.bone('upperarm_r')), e = c.wpos(c.bone('lowerarm_r')), m = c.wpos(c.bone('hand_r')), llega = h.z + (h.distanceTo(e) + e.distanceTo(m)) * 0.96;
  A.r.c.poseAt('idle', 0.3); const cab = A.r.c.wpos(A.r.c.bone('head')).z; D = { dist: llega + PUNO + cab, llega, cab };
}
const gira = (c, n, ax, a) => c.setWorld(c.bone(n), new T.Quaternion().setFromAxisAngle(ax, a).multiply(c.wq(c.bone(n))));
function mezcla(c, q, p, w) { c.skel.bones.forEach((b, i) => b.quaternion.copy(q[i].slerp(b.quaternion, w))); const pv = c.bone('pelvis'); pv.position.copy(p.lerp(pv.position, w)); c.root.updateMatrixWorld(true); }
const guarda = c => [c.skel.bones.map(b => b.quaternion.clone()), c.bone('pelvis').position.clone()];
// e: { z, reloj, movs: [[segundo del directo, peso]], tenso: -1 (hombros bajos) a 1 (duro), abre: cuánto se afloja el puño, golpeado, hacia: [[mano, punto del mundo, peso, codo]], sacude }
function posar(k, e) {
  const { c, g } = A[k]; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
  c.setHand('fist'); c.poseAt('idle', e.reloj);
  for (const [x, w] of e.movs) if (w > 0.001) { const [q, p] = guarda(c); c.poseAt('cross', x); mezcla(c, q, p, w); c.ground(); }
  c.handPose();
  if (e.tenso) for (const [s, x] of [['l', 1], ['r', -1]]) gira(c, 'clavicle_' + s, V(0, 0, 1), x * e.tenso * (e.tenso > 0 ? 0.30 : 0.10)); c.root.updateMatrixWorld(true);
  if (e.tenso > 0) { gira(c, 'neck_01', V(1, 0, 0), 0.10 * e.tenso); c.root.updateMatrixWorld(true); }
  if (e.sacude) for (const [s, x] of [['l', 1], ['r', -1]]) { const h = c.wpos(c.bone('hand_' + s)), b = Math.sin(e.reloj * 15 + x); c.reach(s, h.add(V(x * 0.05, -0.30 + 0.035 * b, 0.02)), V(x * 0.5, -1, -0.2), V(-x * 0.5, 0.7, 0.2), e.sacude); }
  if (e.brazo) c.reach('r', c.wpos(c.bone('upperarm_r')).add(V(0.02, -0.02, e.brazo)), V(-0.15, -1, 0.1), V(0.5, 0.7, -0.3), 1);
  if (e.golpeado > 0.01) for (const [n, f] of [['spine_02', 0.10], ['spine_03', 0.12], ['neck_01', 0.28], ['head', 0.26]]) { gira(c, n, V(-1, 0, 0), f * e.golpeado); c.root.updateMatrixWorld(true); }
  const yaw = k === 'r' ? Math.PI : 0, M = new T.Matrix4().compose(V(0, 0, e.z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(1, 1, 1)).invert();
  for (const [s, punto, w, codo] of e.hacia || []) if (w > 0.001) c.reach(s, punto.clone().applyMatrix4(M), codo || V(s === 'l' ? 0.3 : -0.3, -1, 0), V(s === 'l' ? -0.5 : 0.5, 0.7, -0.3), w);
  if (e.abre && k === 'v') { c.skel.bones.forEach((b, i) => { if (dedos[i]) b.quaternion.slerp(dedos[i], e.abre); }); c.root.updateMatrixWorld(true); }
  c.contact(); g.position.set(e.tiembla || 0, 0, e.z); g.rotation.y = yaw; g.updateMatrixWorld(true);
}
const cabeza = k => A[k].c.wpos(A[k].c.bone('head')).add(V(0, 0.07, 0));
// un golpe en el segundo x de la acción: instante de la animación y peso
const fase = (x, t, tipo) => { const y = x - t; return IMP + y * VEL[tipo][y < 0 ? 0 : 1]; };
const pesoG = c => c < 0 || c > 1.15 ? 0 : ss(0, 0.08, c) * (1 - ss(0.88, 1.15, c));
// tensión del brazo en un golpe suelto: baja en la ida, un pico al llegar y otra vez baja
const pico = c => ss(IMP - 0.07, IMP - 0.005, c) * (1 - ss(IMP + 0.08, IMP + 0.2, c));
function coreografia(s, u, golpes = s.golpes) {
  const x = accion(s, u), reloj = 0.3 + s.t * 0.7 + x, z = s.rival ? -D.dist / 2 : -0.1, v = { z, reloj, movs: [], tenso: -0.5, abre: 0.14, hacia: [] }, r = { z: D.dist / 2, reloj: reloj + 1.3, movs: [], hacia: [], golpeado: 0 };
  let tens = 0.12, prog = null;
  if (s.id === 'error' || s.id === 'gancho') { v.tenso = s.id === 'error' ? ss(0.9, 1.4, u) : 1; v.abre = 0.14 * (1 - ss(0.15, 0.45, u)); tens = 1; }
  if (s.id === 'uno') { const k = 1 - ss(0.95, 1.55, u); v.tenso = 1.5 * k - 0.5; v.abre = 0.16 * (1 - k); tens = Math.max(0.12, k); v.sacude = ss(1.1, 1.5, u) * (1 - ss(2.2, 2.7, u)); }
  if (s.id === 'porque') { const ida = ss(0.8, 2.2, u), fr = ss(3.0, 3.6, u); v.movs = [[0.26, 1]]; v.brazo = 0.27 + 0.19 * ida - 0.11 * fr + 0.012 * fr * Math.sin(u * 5); v.tenso = 0.8 * fr - 0.3 * (1 - fr); v.abre = 0.12 * (1 - fr); tens = fr; }
  if (s.rival) { posar('r', { ...r, golpeado: 0 }); const cr = A.r.c.wpos(A.r.c.bone('spine_03')); for (const [m, q] of [['l', -1], ['r', 1]]) r.hacia.push([m, V(cr.x + q * 0.17, cr.y - 0.10, cr.z - 0.30), 0.85]); }
  const blanco = s.rival ? cabeza('r') : null, G = [];
  for (const [t, tipo, da] of golpes) { const c = fase(x, t, tipo), w = pesoG(c), y = x - t; if (!w) continue; const du = tipo === 'tenso';
    v.movs.push([c, w * (du ? 0.55 : 1)]); if (du) { v.tenso = 1; v.abre = 0; tens = 1; } else { const p = pico(c); tens = Math.max(tens, 0.12 + 0.88 * p); v.abre = 0.14 * (1 - p); prog = c; }
    if (da === 'cabeza') { r.golpeado = Math.max(r.golpeado, ss(-0.01, 0.07, y) * Math.exp(-Math.max(0, y - 0.1) * 3) * (du ? 0.16 : 1)); G.push([c, du]); } else if (du) G.push([c, du]); }
  if (tens > 0.9 && v.tenso > 0.5) v.tiembla = 0.0022 * Math.sin(u * 61) * v.tenso;
  if (golpes === s.paneles?.tenso) { v.tenso = 1; v.abre = 0; tens = 1; }
  posar('r', r);
  for (const [c, du] of G) { const p = blanco ? blanco.clone().add(V(0.02, -0.13, -PUNO)) : V(0.02, 1.45, z + D.llega - 0.1); v.hacia.push(['r', p, ss(IMP - (du ? 0.36 : 0.24), IMP, c) * (1 - ss(IMP + 0.07, IMP + 0.3, c)), du ? V(-1, -0.35, 0) : null]); }
  posar('v', v); A.r.g.visible = !!s.rival; return { x, tens, prog };
}

// ---------- cámara ----------
const FICHAS = ['uno', 'dos', 'tres', 'final'];
function camara(s, u, sube = FICHAS.includes(s.id) ? -270 : -215) {
  let i = s.cam.length - 1; while (i > 0 && u < s.cam[i][0]) i--; const c = s.cam[i], fin = i < s.cam.length - 1 ? s.cam[i + 1][0] : s.dur, k = 1 - (1 - cl((u - c[0]) / (fin - c[0]))) ** 1.7, L = j => c[j] + (c[j + 4] - c[j]) * k, az = L(1) * G2, el = L(2) * G2, d = c[3] + (c[7] - c[3]) * k, m = V(...c[4]);
  cam.position.set(m.x - Math.cos(az) * Math.cos(el) * d, m.y + Math.sin(el) * d, m.z + Math.sin(az) * Math.cos(el) * d); cam.up.set(0, 1, 0); cam.lookAt(m); cam.setViewOffset(W, H, 0, sube, W, H); cam.updateMatrixWorld(true);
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
const REGLAS = ['1  AFLOJÁ', '2  SALÍ SUELTO', '3  APRETÁ AL LLEGAR'];
function fichas(act, ver, u, sale = 1, tres = false) { const y = 500, w = 306, gap = 17; for (let i = 0; i < 3; i++) { const k = ver[i] == null ? 1 : ss(ver[i], ver[i] + 0.2, u); if (k * sale < 0.01) continue; const x = X0 + i * (w + gap), on = i === act, mist = i === 2 && !tres, txt = mist ? '3  ???' : REGLAS[i]; X.save(); X.globalAlpha = k * sale; X.translate(x + w / 2, y + 29); X.scale(1.12 - 0.12 * k, 1.12 - 0.12 * k); X.translate(-w / 2, -29);
    if (on || mist) { X.shadowColor = on ? VERDE : ORO; X.shadowBlur = 22; } caja(0, 0, w, 58, 10, on ? VERDE : mist ? ORO : 'rgba(12,13,24,.95)', on || mist ? null : 'rgba(255,255,255,.28)', 2); X.shadowBlur = 0; letra(txt, 20, 41, 36, on || mist ? '#120e06' : '#c4cadb', { w: 700, som: 0, max: w - 36 }); X.restore(); } }
function rotulo(txt, p, col, al, { dy = 0, n = 40, linea = null } = {}) { if (al < 0.01) return; X.save(); X.globalAlpha = al; X.font = F(n, 700, false); const w = X.measureText(txt).width + 36, x = cl(p[0] - w / 2, 24, W - w - 24), y = p[1] + dy; if (linea) { X.strokeStyle = col; X.lineWidth = 4; X.beginPath(); X.moveTo(...linea); X.lineTo(x + w / 2, y); X.stroke(); } caja(x, y - n, w, n + 20, 10, 'rgba(8,8,16,.80)', col, 3); letra(txt, x + 18, y + 3, n, col, { w: 700, it: false, som: 0 }); X.restore(); }
function sello(txt, x, y, col, u, t, f = 9) { const k = ss(t, t + 0.12, u) * (1 - ss(f, f + 0.2, u)); if (k < 0.01) return; X.save(); X.translate(x, y); X.rotate(-0.06); const e = 1.35 - 0.35 * k; X.scale(e, e); X.globalAlpha = k; X.font = F(60); const w = X.measureText(txt).width + 52; caja(-w / 2, -44, w, 84, 14, 'rgba(8,8,16,.86)', col, 5); letra(txt, 0, 20, 60, col, { a: 'center', som: 0 }); X.restore(); }
function trazo(P, col, al, { an = 7, raya = [], punta = false } = {}) { if (al < 0.01 || P.length < 2) return; X.save(); X.globalAlpha = al; X.strokeStyle = X.fillStyle = col; X.lineWidth = an; X.lineCap = raya.length ? 'butt' : 'round'; X.lineJoin = 'round'; X.setLineDash(raya); X.shadowColor = 'rgba(0,0,0,.7)'; X.shadowBlur = 8; X.beginPath(); P.forEach((p, i) => i ? X.lineTo(...p) : X.moveTo(...p)); X.stroke(); X.setLineDash([]); if (punta) { const b = P.at(-1), a = P[Math.max(0, P.length - 3)], g = Math.atan2(b[1] - a[1], b[0] - a[0]); X.translate(...b); X.rotate(g); X.beginPath(); X.moveTo(26, 0); X.lineTo(-12, -20); X.lineTo(-12, 20); X.fill(); } X.restore(); }
const en = (u, a, b, f = 0.2) => ss(a, a + f, u) * (1 - ss(b - f, b, u));
const oscuro = a => { X.fillStyle = `rgba(6,5,12,${a})`; X.fillRect(0, 0, W, H); };
const hueso = n => px(A.v.c.wpos(A.v.c.bone(n)));
const tinte = (t, malo) => { const a = [61, 220, 127], b = malo ? [255, 67, 80] : [248, 184, 58], k = cl((t - 0.12) / 0.88); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k))})`; };
// la tensión, dibujada sobre el brazo: fina y verde si va suelto, gruesa y roja si va duro, dorada en el apretón justo
function brazo(t, malo, al = 1, mapa = p => p, esc = 1) { if (al < 0.01) return; const P = ['upperarm_r', 'lowerarm_r', 'hand_r'].map(n => mapa(hueso(n))), col = tinte(t, malo); X.save(); X.globalAlpha = al * 0.9; X.lineCap = X.lineJoin = 'round'; X.strokeStyle = col; X.shadowColor = col; X.shadowBlur = 12 + 26 * t; X.lineWidth = (6 + 10 * t) * esc; X.beginPath(); P.forEach((p, i) => i ? X.lineTo(...p) : X.moveTo(...p)); X.stroke(); X.shadowBlur = 0; X.fillStyle = '#fff'; for (const p of P) { X.beginPath(); X.arc(...p, (7 + 3 * t) * esc, 0, 7); X.fill(); } X.restore(); }
function musculo(a, b, lado, col, al) { if (al < 0.01) return; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), n = [-dy / l * lado, dx / l * lado], q = [a[0] + dx * 0.52 + n[0] * l * 0.09, a[1] + dy * 0.52 + n[1] * l * 0.09]; X.save(); X.globalAlpha = al; X.translate(...q); X.rotate(Math.atan2(dy, dx)); X.shadowColor = col; X.shadowBlur = 30; X.fillStyle = col; X.globalAlpha = al * 0.62; X.beginPath(); X.ellipse(0, 0, l * 0.36, l * 0.095, 0, 0, 7); X.fill(); X.globalAlpha = al; X.shadowBlur = 0; X.strokeStyle = '#fff'; X.lineWidth = 3; X.stroke(); X.restore(); return q; }
// curva de tensión de un golpe suelto: se dibuja a medida que avanza el puño
function curva(c, al) { if (al < 0.01) return; const x = X0, y = 1372, w = 952, h = 236; X.save(); X.globalAlpha = al; caja(x, y, w, h, 18, 'rgba(8,8,16,.88)', 'rgba(255,255,255,.22)', 2); X.restore(); letra('TENSIÓN DEL BRAZO', x + 26, y + 42, 30, GRIS, { al, w: 700, it: false, som: 0, esp: 2 });
  const X1 = x + 40, X2 = x + w - 40, a = 0.06, b = 0.98, xx = q => X1 + (X2 - X1) * (q - a) / (b - a), yy = q => y + h - 62 - 118 * (0.1 + 0.9 * pico(q)), pinta = (hasta, col, an) => { X.beginPath(); for (let q = a; q <= hasta; q += 0.004) q === a ? X.moveTo(xx(q), yy(q)) : X.lineTo(xx(q), yy(q)); X.strokeStyle = col; X.lineWidth = an; X.stroke(); };
  X.save(); X.globalAlpha = al; X.lineCap = X.lineJoin = 'round'; pinta(b, 'rgba(255,255,255,.16)', 5); const q = cl(c, a, b), col = tinte(0.12 + 0.88 * pico(q), false); X.shadowColor = VERDE; X.shadowBlur = 14; pinta(q, VERDE, 8); X.shadowColor = col; X.shadowBlur = 30; X.fillStyle = col; X.beginPath(); X.arc(xx(q), yy(q), 15, 0, 7); X.fill(); X.restore();
  for (const [t, v, on] of [['SALE SUELTO', 0.2, q < IMP - 0.06], ['APRIETA', IMP + 0.04, q >= IMP - 0.06 && q < IMP + 0.13], ['VUELVE SUELTO', 0.8, q >= IMP + 0.13]]) letra(t, xx(v), y + h - 18, 32, on ? (t === 'APRIETA' ? ORO : VERDE) : '#7d8398', { al, w: 700, it: false, a: 'center', som: 0 }); }

// ---------- cada tramo ----------
const DIB = {
  gancho(s, u, E) { titulo(s, u, 'PEGÁ SUELTO', 'CUANTO MÁS APRETÁS,', 0.12, 'MÁS LENTO PEGÁS.', 1.6, ROJO); brazo(1, true, en(u, 0.2, s.dur)); marcaApp(1); },
  error(s, u, E) { titulo(s, u, 'EL ERROR', 'TODO DURO:', 0.2, 'FRENÁS TU PROPIO GOLPE.', 3.6, ROJO); marcaApp(1);
    if (u < 3.4) { { const m = hueso('hand_r'); rotulo('PUÑO DURO', [m[0] - 190, m[1]], ROJO, en(u, 0.3, 3.4), { dy: -40, linea: m }); }; { const m = hueso('upperarm_l'); rotulo('HOMBROS ARRIBA', [m[0] + 90, m[1]], ROJO, en(u, 1.2, 3.4), { dy: -110, linea: m }); }; const c = hueso('lowerarm_r'); rotulo('BRAZO RÍGIDO', c, ROJO, en(u, 2.25, 3.4), { dy: 110 }); brazo(1, true, en(u, 2.25, 3.4)); } else brazo(1, true, en(u, 3.4, s.dur)); },
  porque(s, u, E) { titulo(s, u, 'POR QUÉ', 'EL TRÍCEPS ESTIRA.', 0.45, 'EL BÍCEPS FRENA.', 3.65, ROJO); marcaApp(1);
    const a = hueso('upperarm_r'), b = hueso('lowerarm_r'), m = hueso('hand_r'), lado = Math.sign((b[0] - a[0]) * (m[1] - b[1]) - (b[1] - a[1]) * (m[0] - b[0])) || 1, f = 1 - ss(s.dur - 0.15, s.dur, u), k = ss(0.3, 0.6, u) * f, r = ss(3.3, 3.6, u) * f;
    const t = musculo(a, b, -lado, VERDE, k), g = musculo(a, b, lado, ROJO, r); if (t) rotulo('TRÍCEPS', [t[0] - 130, t[1]], VERDE, k, { dy: 150, linea: t }); if (g) rotulo('BÍCEPS', [g[0] + 30, g[1]], ROJO, r, { dy: -190, linea: g });
    trazo([[m[0] + 60, m[1] - 70], [m[0] + 60 + 130 * ss(0.9, 1.4, u), m[1] - 70]], VERDE, ss(0.9, 1.2, u) * f, { an: 14, punta: true }); trazo([[m[0] + 60, m[1] + 100], [m[0] + 60 - 190 * ss(3.7, 4.2, u), m[1] + 100]], ROJO, ss(3.7, 4.0, u) * f, { an: 14, punta: true });
    sello('FRENO PUESTO', 540, 1500, ROJO, u, 5.7, 6.8); },
  uno(s, u, E) { titulo(s, u, 'PASO 1', 'AFLOJÁ.', 1.05, 'CERRADA, SIN APRETAR.', 3.1, VERDE); fichas(0, [], u); marcaApp(1); if (u < 2.75) { rotulo('HOMBROS ABAJO', [hueso('upperarm_l')[0] + 90, hueso('upperarm_l')[1]], VERDE, en(u, 2.0, 2.75, 0.14), { dy: -110, linea: hueso('upperarm_l') }); brazo(E.tens, true, en(u, 0.1, 2.75)); } else { rotulo('CERRADA, PERO FLOJA', hueso('hand_r'), VERDE, en(u, 3.6, s.dur), { dy: 170 }); brazo(E.tens, true, en(u, 2.75, s.dur)); } },
  dos(s, u, E) { titulo(s, u, 'PASO 2', 'SALÍ SUELTO.', 1.2, 'PIE, CADERA Y BRAZO.', 2.35, VERDE); fichas(1, [], u); marcaApp(1); brazo(E.tens, false, u < 1.95 ? en(u, 0.1, 1.95) : en(u, 4.3, s.dur)); if (u > 1.95) { { const m = hueso('foot_r'); rotulo('1  PIE', [m[0] + 190, m[1]], ORO, en(u, 2.3, s.dur), { dy: -30, linea: m }); }; rotulo('2  CADERA', hueso('pelvis'), ORO, en(u, 3.4, s.dur), { dy: 20 }); rotulo('3  BRAZO', hueso('lowerarm_r'), VERDE, en(u, 4.55, s.dur), { dy: -85 }); } },
  tres(s, u, E) { titulo(s, u, 'PASO 3', 'APRETÁ AL LLEGAR.', 1.05, 'Y SOLTÁ ENSEGUIDA.', 2.75, VERDE); fichas(2, [], u, 1, u > 1.0); marcaApp(1); brazo(E.tens, false, en(u, 0.1, s.dur)); curva(fase(E.x, 1.0, 'suelto'), en(u, 0.15, s.dur)); sello('¡AHORA!', 270, 1290, ORO, u, 2.3, 3.4); },
  vos(s, u) { telefono(s, u); },
  final(s, u, E) { titulo(s, u, 'PEGÁ SUELTO', 'SUELTO EN EL CAMINO,', 0.3, 'DURO EN EL FINAL.', 1.5, ORO); fichas(-1, [], u, 1, true); marcaApp(1); brazo(E.tens, false, en(u, 0.1, s.dur)); },
  cierre(s, u) { oscuro(0.93); const k = ss(0.05, 0.4, u), l = 230 * (0.85 + 0.15 * k); X.save(); X.globalAlpha = k; X.beginPath(); X.roundRect(540 - l / 2, 740 - l / 2, l, l, 50); X.clip(); X.drawImage(logo, 540 - l / 2, 740 - l / 2, l, l); X.restore(); letra('MARTIALL', 540, 1010, 150, BLANCO, { al: k, a: 'center' }); letra('Entrená con tu coach', 540, 1076, 54, ORO, { al: ss(0.25, 0.5, u), a: 'center', w: 700 }); letra('martiall.vercel.app', 540, 1190, 42, GRIS, { al: ss(0.6, 0.85, u), a: 'center', w: 700, it: false }); },
};
// los dos golpes, uno arriba del otro: primero cada uno por su lado y después salen juntos
function carrera(s, u, t) {
  X.fillStyle = '#08070d'; X.fillRect(0, 0, W, H); const h = 560, F0 = { tenso: 510, suelto: 1100 };
  for (const k of ['tenso', 'suelto']) { const L = s.paneles[k], E = coreografia(s, u, L), y = F0[k]; camara(s, u, 0); imp.limpiar(); if (k === 'suelto') chispas(s, u, L); imp.update(t, cam); arena.update(cam, null); R.render(S, cam);
    const sy = 670; X.save(); X.beginPath(); X.roundRect(24, y, W - 48, h, 26); X.clip(); X.drawImage(R.domElement, 0, sy, W, h, 0, y, W, h); const apaga = k === 'suelto' ? 1 - ss(2.2, 2.4, u) : ss(2.45, 2.6, u) * (1 - ss(3.4, 3.6, u)); X.fillStyle = `rgba(5,4,12,${0.6 * apaga})`; X.fillRect(0, y, W, h);
    brazo(E.tens, k === 'tenso', 1 - 0.6 * apaga, p => [p[0], p[1] - sy + y]); X.restore(); const col = k === 'tenso' ? ROJO : VERDE; caja(24, y, W - 48, h, 26, null, col, 5); caja(48, y + 24, 230, 74, 14, col); letra(k === 'tenso' ? 'TENSO' : 'SUELTO', 163, y + 80, 56, '#120e06', { a: 'center', som: 0 });
    if (u > 3.4) { const l = L[1][0]; if (u > l) sello(k === 'suelto' ? 'LLEGA PRIMERO' : 'LLEGA TARDE', 760, y + 480, col, u, l + 0.03, 9); } }
  const g = X.createLinearGradient(0, 0, 0, 510); X.fillStyle = g; titulo(s, u, 'MIRALO OTRA VEZ', u < 3.5 ? 'TENSO Y SUELTO.' : 'LOS DOS A LA VEZ.', u < 3.5 ? 0.2 : 3.5); marcaApp(1);
}
// el teléfono: Kai practica el directo de frente, con los puntos que sigue la cámara de la app
const PUNTOS = [['head', 'neck_01'], ['upperarm_l', 'upperarm_r'], ['upperarm_l', 'lowerarm_l'], ['lowerarm_l', 'hand_l'], ['upperarm_r', 'lowerarm_r'], ['lowerarm_r', 'hand_r'], ['upperarm_l', 'thigh_l'], ['upperarm_r', 'thigh_r'], ['thigh_l', 'thigh_r'], ['thigh_l', 'calf_l'], ['calf_l', 'foot_l'], ['thigh_r', 'calf_r'], ['calf_r', 'foot_r']];
const PRACTICA = TRAMOS.find(s => s.id === 'vos').golpes.map(g => g[0]);
function telefono(s, u) {
  oscuro(0.78); const k = ss(0, 0.32, u) * (1 - ss(s.dur - 0.15, s.dur, u)), w = 560, h = 1090, x = 260, y = 400 + 90 * (1 - ss(0, 0.36, u));
  letra('10 DIRECTOS AL AIRE', 540, 270, 92, BLANCO, { al: ss(0.3, 0.55, u) * k, a: 'center' }); letra('SOLTÁ EL AIRE EN CADA UNO', 540, 350, 66, ORO, { al: ss(2.5, 2.75, u) * k, a: 'center' });
  coreografia(s, u); A.v.g.position.z = 0; A.v.g.updateMatrixWorld(true); imp.limpiar(); imp.update(0, cam);
  cam.clearViewOffset(); cam.up.set(0, 1, 0); cam.position.set(-0.55, 1.25, 4.3); cam.lookAt(0, 0.98, 0); cam.updateMatrixWorld(true); arena.update(cam, A.v.c); R.render(S, cam);
  X.save(); X.globalAlpha = k; X.shadowColor = '#000'; X.shadowBlur = 60; caja(x - 16, y - 16, w + 32, h + 32, 84, '#1b1c26', '#5a5d70', 4); X.shadowBlur = 0; X.beginPath(); X.roundRect(x, y, w, h, 68); X.clip(); X.fillStyle = '#0b0a13'; X.fillRect(x, y, w, h);
  const q = h / H * 1.02, iw = W * q, ox = x + w / 2 - iw / 2, oy = y + 30; X.drawImage(R.domElement, ox, oy, iw, H * q); const P = n => { const p = px(A.v.c.wpos(A.v.c.bone(n))); return [ox + p[0] * q, oy + p[1] * q]; };
  X.strokeStyle = 'rgba(53,224,255,.85)'; X.lineWidth = 5; for (const [a, b] of PUNTOS) { X.beginPath(); X.moveTo(...P(a)); X.lineTo(...P(b)); X.stroke(); } X.fillStyle = '#fff'; for (const n of new Set(PUNTOS.flat())) { X.beginPath(); X.arc(...P(n), 8, 0, 7); X.fill(); }
  const g = X.createLinearGradient(0, y, 0, y + 190); g.addColorStop(0, 'rgba(8,7,14,.95)'); g.addColorStop(1, 'rgba(8,7,14,0)'); X.fillStyle = g; X.fillRect(x, y, w, 190); caja(x + w / 2 - 80, y + 20, 160, 42, 21, '#000'); letra('MARTIALL', x + 40, y + 122, 44, BLANCO, { som: 0 }); caja(x + w - 172, y + 86, 136, 44, 22, 'rgba(200,30,40,.9)'); X.fillStyle = '#fff'; X.beginPath(); X.arc(x + w - 150, y + 108, 7, 0, 7); X.fill(); letra('EN VIVO', x + w - 134, y + 118, 28, '#fff', { w: 700, it: false, som: 0 });
  const n = PRACTICA.filter(t => u >= t).length, t = PRACTICA[n - 1] ?? 9, v = ss(t, t + 0.1, u) * (1 - ss(t + 0.7, t + 0.85, u)); const g2 = X.createLinearGradient(0, y + h - 330, 0, y + h); g2.addColorStop(0, 'rgba(8,7,14,0)'); g2.addColorStop(0.6, 'rgba(8,7,14,.9)'); X.fillStyle = g2; X.fillRect(x, y + h - 330, w, 330); letra('DIRECTO', x + w / 2, y + h - 78, 62, BLANCO, { a: 'center' }); letra(`${n} DE 10`, x + w / 2, y + h - 36, 32, ORO, { a: 'center', w: 700, it: false, al: n ? 1 : 0 }); if (v > 0) { X.save(); X.translate(x + w / 2, y + h - 180); const e = 1.3 - 0.3 * v; X.scale(e, e); letra('¡SUELTO!', 0, 0, 92, '#35e0ff', { al: v, a: 'center' }); X.restore(); }
  X.restore(); letra('MARTIALL', 540, 1610, 84, BLANCO, { al: ss(1.9, 2.2, u) * k, a: 'center' }); letra('martiall.vercel.app', 540, 1664, 44, ORO, { al: ss(1.9, 2.2, u) * k, a: 'center', w: 700, it: false });
}

// chispas: solo en los golpes sueltos que llegan
function chispas(s, u, L = llegadas(s)) { for (const [h, tipo, da] of L) if (tipo === 'suelto' && da === 'cabeza' && u >= h && u < h + 0.7) { const c = cabeza('r'), k = `${s.id}${h}`; PUNTO[k] ||= c.add(V(0.02, -0.13, -0.12)); imp.golpe(s.t + h, PUNTO[k], V(0, 0, 1), 1.1); } }
const PUNTO = {};

export function cuadro(t) {
  const s = TRAMOS.findLast(q => t >= q.t - 1e-6), u = t - s.t; X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1;
  if (s !== tramoAnt) { imp.limpiar(); tramoAnt = s; }
  if (s.id === 'cierre') { X.fillStyle = '#08070d'; X.fillRect(0, 0, W, H); DIB.cierre(s, u); const f = ss(s.dur - 0.3, s.dur - 0.02, u); if (f) oscuro(f); return; }
  arena.clock = 12 + t; if (s.paneles) return carrera(s, u, t);
  const E = coreografia(s, u); camara(s, u); chispas(s, u); imp.update(t, cam); arena.update(cam, null); R.render(S, cam); X.drawImage(R.domElement, 0, 0);
  const g = X.createRadialGradient(W / 2, H * 0.56, H * 0.24, W / 2, H * 0.55, H * 0.66); g.addColorStop(0, 'rgba(5,4,12,.05)'); g.addColorStop(1, 'rgba(5,4,12,.82)'); X.fillStyle = g; X.fillRect(0, 0, W, H); const g2 = X.createLinearGradient(0, 0, 0, 640); g2.addColorStop(0, 'rgba(5,4,12,.9)'); g2.addColorStop(0.65, 'rgba(5,4,12,.62)'); g2.addColorStop(1, 'rgba(5,4,12,0)'); X.fillStyle = g2; X.fillRect(0, 0, W, 640);
  DIB[s.id](s, u, E);
}
export const foto = (t, q = 0.93) => { cuadro(t); return out.toDataURL('image/jpeg', q); };
