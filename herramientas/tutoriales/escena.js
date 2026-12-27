// Dibuja un tutorial del ring cuadro por cuadro: el coach 3D de la app, la bolsa o el rival, la cámara y los textos. Lo maneja grabar.mjs.
import * as T from '../../3d/three-lite.js';
import { createCoach } from '../../coach3d.js';
import { createArena } from '../../arena3d.js';
import { createBolsa } from '../../bolsa3d.js';
import { createImpacto } from '../../impacto3d.js';
import { pareja } from '../../stage3d.js';
import { GUIONES, armar } from './guiones.js';
import { COMBOS, GOLPE, JUNTO, SERIE, VER, VER2, armarCombo } from './combos.js';

const W = 720, H = 1280, ORO = '#f8b83a', V = (x, y, z) => new T.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a || 1e-6)); return x * x * (3 - 2 * x); }, UP = V(0, 1, 0);
const out = document.getElementById('v'), X = out.getContext('2d'), chico = Object.assign(document.createElement('canvas'), { width: W / 4, height: H / 4 }), C4 = chico.getContext('2d');
let R, S, cam, coach, arena, bolsa, imp, riv, G, PL, id, bagP, bagD, secAnt = -1, tAnt = -1, dRiv = [0.8, 1.0];
let C = null, piso;   // C: la combinación, si es una. G es siempre el golpe que se está mostrando. piso: grupo que lleva al coach adelante o atrás

export async function iniciar(cual, voz) {
  id = cual; C = COMBOS[id] || null;
  if (C) { C.partes = C.golpes.map(([k]) => ({ ...C, ...GOLPE[k] })); G = C.partes[C.cruce]; PL = armarCombo(C, voz); } else { G = GUIONES[id]; PL = armar(G, voz); }
  await Promise.all(['italic 700 60px BC', '600 40px BC', '700 40px BC'].map(f => document.fonts.load(f)));
  const cv = document.createElement('canvas'); R = new T.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H, false); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  S = new T.Scene(); S.background = new T.Color('#0d0b12'); cam = new T.PerspectiveCamera(30, W / H, 0.1, 40); arena = await createArena(T, S, { base: '/3d/', renderer: R }); arena.clock = 0;
  coach = await createCoach(T, { base: '/3d/', gear: 'wraps' }); piso = new T.Group(); piso.add(coach.root); S.add(piso); await coach.prepare();
  riv = await pareja(T, '/3d/', S); await riv.c.prepare(); riv.g.visible = false;
  bolsa = createBolsa(T, '/3d/'); S.add(bolsa.g); imp = createImpacto(T, { max: 3 }); S.add(imp.g);
  if (C) midoCombo(); else { const p = llega(G), v = p.clone().sub(llega(G, G.imp - 0.05)).setY(0); bagD = V(0, 0, 1).lerp(v.normalize(), G.curva).setY(0).normalize(); bagP = p.clone().addScaledVector(bagD, G.punto === 'lowerarm_r' ? 0.05 : 0.09); }
  if (!bolsa.ubicar(bagP, bagD)) throw new Error('la bolsa queda encima del coach: ' + bagP.toArray());
  coach.poseAt('jab', 0.32); const jab = coach.wpos(coach.bone('hand_l')).z + 0.10, cab = 0.20; dRiv = [hastaRival(G), jab + cab]; dRiv[0] = Math.min(dRiv[0], dRiv[1]);
  cuadro(0); await new Promise(o => setTimeout(o, 1500)); cuadro(0);   // la primera pasada compila los materiales y termina de cargar la textura de la bolsa
  secAnt = tAnt = -1;
  return { dur: PL.dur, sec: PL.sec, golpes: PL.golpes, bolsa: bolsa.g.position.toArray(), rival: dRiv };
}

// dónde llega un golpe: ahí se cuelga la bolsa y a esa distancia se para el rival
function llega(g, t = g.imp) { coach.poseAt(g.mov, t); return coach.wpos(coach.bone(g.punto)); }
const hastaRival = g => llega(g).z + 0.12 + (g.cuerpo ? 0.16 : 0.22);
// En una combinación la bolsa queda quieta y cada golpe llega a distinta distancia: el coach se acerca lo que falta (avB contra la bolsa, avR contra el rival)
function midoCombo() {
  const R0 = 0.17, P = C.partes.map(g => llega(g)), xb = P.reduce((a, p) => a + p.x, 0) / 3, z = P.map((p, n) => p.z + ({ lowerarm_r: 0.05, calf_r: 0.07 }[C.partes[n].punto] ?? 0.09) - (R0 - Math.sqrt(Math.max(0, R0 * R0 - (p.x - xb) ** 2)))), lejos = Math.max(...z), dr = C.partes.map(hastaRival);
  C.dr = Math.max(...dr); C.partes.forEach((g, n) => { g.avB = lejos - z[n]; g.avR = C.dr - dr[n]; g.toca = P[n].clone().add(V(0, 0, 0.09 + g.avB)); });
  bagD = V(0, 0, 1); bagP = V(xb, P.reduce((a, p) => a + p.y, 0) / 3, lejos);
}

// ---------- movimiento ----------
// golpe a velocidad real que impacta en 'at'; peso que entra y sale de la guardia
const peso = (x, dur) => x < 0 || x > dur ? null : [x, ss(0, 0.07, x) * (1 - ss(dur - 0.2, dur, x))];
const real = (t, at, imp = G.imp, dur = G.dur) => peso(t - at + imp, dur);
// sostenido: va hasta 'hasta' en lento, se queda y termina el golpe
function lento(u, hasta, va = 1.1, queda = 1.5) {
  const cola = (G.dur - hasta) / 0.75, fin = va + queda + cola;
  if (u < 0 || u > fin) return null;
  let x = hasta;
  if (u < va) x = hasta * ss(0, va, u); else if (u >= va + queda) x = hasta + (u - va - queda) * 0.75;
  return [x, ss(0, 0.15, u) * (1 - ss(fin - 0.3, fin, u))];
}
const ciclo = (u, hasta) => { const L = 1.1 + 1.5 + (G.dur - hasta) / 0.75 + 0.15; return u < L ? lento(u, hasta) : lento(u - L, hasta, 0.9, 9); };
// el paso final: un golpe a velocidad real y otro que termina más lento
function vuelta(u, t, s) {
  if (u < 2.2) return real(t, s.t + 0.9);
  const x = u - 2.7 + G.imp;
  return peso(x < G.imp ? x : G.imp + (x - G.imp) * 0.6, G.dur);
}
function golpeDe(s, u, t) {
  if (enCadena(s)) return null;
  if (s.i === 0) return real(t, s.t + 1.35);
  if (s.i === 1) return u < 2.6 ? real(t, s.t + 1.5) : lento(u - 2.9, G.imp + 0.03, 1.5, 0.7);
  if (s.i < 7) {
    const hasta = G.pasos[s.i - 2][2];
    if (hasta === 0) return null;
    return hasta > 0 ? ciclo(u - 0.35, hasta) : vuelta(u, t, s);
  }
  if (s.i < 9) return real(t, s.t + 1.0);
  return s.i > 9 && s.i < 15 ? real(t, s.t + 0.62) : null;
}
// ---------- combinaciones ----------
// los tres golpes de una serie: instante del impacto de cada uno (en segundos del tramo) y cuál de los tres es
function serieDe(s, u) {
  if (s.i === 0) return [[1.35, 2]];
  if (s.i === 1) return [...VER, ...VER2].map((x, k) => [x, k % 3]);
  if (s.i < 5) return u < 2.3 ? [[0.9, s.i - 2]] : [];
  return s.i > 9 && s.i < 15 ? SERIE.map((x, n) => [x, n]) : [];
}
const enLento = (g, u, va, queda) => { const antes = G; G = g; const r = lento(u, g.imp, va, queda); G = antes; return r; };
// golpes en curso: [parte, instante del golpe, peso]
function enCurso(s, u) {
  if (s.i === 6) return C.partes.map((g, n) => [g, ...(enLento(g, u - JUNTO.ini - n * JUNTO.paso, JUNTO.va, JUNTO.queda) || [0, 0])]);
  if (s.i > 1 && s.i < 5 && u >= 2.3) { const g = C.partes[s.i - 2]; return [[g, ...(enLento(g, u - 2.4, 1.0, 1.3) || [0, 0])]]; }
  return serieDe(s, u).map(([at, n]) => { const g = C.partes[n], x = u - at + g.imp; return x < 0 || x > g.dur ? [g, 0, 0] : [g, x, ss(0, 0.15, x) * (1 - ss(g.dur - 0.2, g.dur, x))]; });
}
// cuánto se adelantó el coach para que cada golpe llegue: da el paso justo antes de pegar. Devuelve [avance, parte del paso en curso]
function avance(s, u) {
  if (s.i > 1 && s.i < 5) return [C.partes[s.i - 2].avB, 0];
  const lento6 = s.i === 6, k = lento6 ? 'avR' : 'avB', L = lento6 ? C.partes.map((g, n) => [JUNTO.ini + n * JUNTO.paso + JUNTO.va, n]) : serieDe(s, u); if (!L.length) return [C.partes[0][k], 0];
  const dura = lento6 ? 0.55 : 0.34; let z = C.partes[L[0][1]][k], medio = 0;
  const va = (hasta, a, b) => { const w = cl((u - a) / (b - a)); if (w > 0 && w < 1 && Math.abs(hasta - z) > 0.03) medio = w; z += (hasta - z) * ss(0, 1, w); };
  L.forEach(([at, n], j) => { if (j && n === 0) va(C.partes[0][k], at - 1.5, at - 1.0); else va(C.partes[n][k], at - dura - 0.05, at - 0.05); });
  const fin = L[L.length - 1][0]; if (L.length > 1) va(C.partes[0][k], fin + 0.45, fin + 0.85);
  return [z, medio];
}
function encadena(s, u, t) {
  coach.poseAt('idle', t); const pv = coach.bone('pelvis');
  for (const [g, x, w] of enCurso(s, u)) {
    if (w <= 0.001) continue;
    const q = coach.skel.bones.map(b => b.quaternion.clone()), p = pv.position.clone(); coach.poseAt(g.mov, x);
    coach.skel.bones.forEach((b, i) => b.quaternion.copy(q[i].slerp(b.quaternion, w))); pv.position.copy(p.lerp(pv.position, w)); coach.ground();
  }
  const [z, medio] = avance(s, u); if (medio) coach.pisada(medio < 0.5 ? 'l' : 'r', 0, 0.04 * Math.sin(Math.PI * ((medio * 2) % 1)), 0);
  coach.handPose(); return z;
}
// "todo junto": el rival recibe los tres, en lento
function recibe(u, t) {
  const r = riv.c; riv.g.visible = true; riv.g.position.set(0, 0, 0); riv.g.rotation.y = 0; riv.g.updateMatrixWorld(true);
  r.setHand('fist'); r.poseAt('idle', t + 1.3); r.handPose();
  C.partes.forEach((g, n) => { const x = u - JUNTO.ini - n * JUNTO.paso - JUNTO.va + 0.02, k = x < 0 ? 0 : ss(0, 0.12, x) * Math.exp(-Math.max(0, x - 0.3) * 3); if (g.cuerpo) dobla(r, k * 0.8); else sacude(r, k * 0.7); });
  r.contact(); riv.g.position.z = C.dr; riv.g.rotation.y = Math.PI; riv.g.updateMatrixWorld(true);
}

const enCadena = s => C && s.i !== 7 && s.i !== 8 && s.i !== 15;
const otra = () => G.mano === 'r' ? 'l' : 'r';
function posar(s, u, t) {
  const cierre = s.i === 15, g = cierre ? real(t, s.t + 1.7, 0.32, 0.93) : golpeDe(s, u, t);
  coach.setHand('fist'); piso.position.z = 0; piso.updateMatrixWorld(true);
  if (enCadena(s)) {
    const z = encadena(s, u, t); riv.g.visible = false;
    if (s.i === 6) recibe(u, t);
    piso.position.z = z; piso.updateMatrixWorld(true); return;
  }
  if (g) coach.combina(cierre ? 'jab' : G.mov, g[0], t, g[1]); else coach.poseAt('idle', t);
  coach.handPose();
  riv.g.visible = false;
  if (s.i === 7 || s.i === 8) intercambio(s, u, t);
}
function intercambio(s, u, t) {
  // intercambio con el rival: recibe el golpe, da un paso atrás y contesta con un jab
  const mal = s.i === 7, seg = mal ? 4.3 : 3.7, h1 = 1.0, h2 = 1.75, x = otra() === 'l' ? 1 : -1, sg = u > 3.0 ? 1 : 0;
  if (mal) { const w = sg ? 1 : ss(0.35, 0.75, u), h = coach.wpos(coach.bone('head')), hd = coach.wpos(coach.bone('hand_' + otra())); coach.reach(otra(), hd.lerp(V(h.x + x * 0.27, h.y - 0.66, h.z + 0.10), w), V(x * 0.7, -0.3, -1), V(-x * 0.2, 0.2, 1), 1); }
  else { const w = ss(h1 + 0.2, h1 + 0.5, u) * (1 - ss(2.4, 2.8, u)) + sg, h = coach.wpos(coach.bone('head')), hd = coach.wpos(coach.bone('hand_' + otra())); if (w > 0) coach.reach(otra(), hd.lerp(V(h.x + x * 0.03, h.y - 0.13, h.z + 0.225), Math.min(1, w)), V(x * 0.6, -1, 0), V(-x * 0.3, 0.2, -1), 1); }
  const golpeado = [h2, seg].reduce((a, q) => a + (u > q - 0.01 ? Math.exp(-(u - q) * 3.2) * ss(q - 0.01, q + 0.07, u) : 0), 0) * (mal ? 1 : 0.18);
  sacude(coach, golpeado);
  const r = riv.c, atras = sg ? 1 : ss(h1, h1 + 0.35, u), d = dRiv[0] + (dRiv[1] - dRiv[0]) * atras, q = u < 3 ? h2 : seg, xj = u - q + 0.32; riv.g.visible = true; riv.g.position.set(0, 0, 0); riv.g.rotation.y = 0; riv.g.updateMatrixWorld(true);   // se posa en el origen, mirando al frente, y recién después se lo lleva a su lugar
  r.setHand('fist');
  if (xj > 0 && xj < 0.93) r.combina('jab', xj, t + 1.3, ss(0, 0.07, xj) * (1 - ss(0.7, 0.93, xj))); else r.poseAt('idle', t + 1.3);
  r.handPose();
  if (!sg && atras > 0 && atras < 1) r.pisada(atras < 0.5 ? 'r' : 'l', 0, 0.05 * Math.sin(Math.PI * ((atras * 2) % 1)), 0);
  if (!sg && u > h1 - 0.01) { const k = Math.exp(-(u - h1) * 5) * ss(h1 - 0.01, h1 + 0.05, u); if (G.cuerpo) dobla(r, k); else sacude(r, k * 0.9); }
  r.contact(); riv.g.position.z = d; riv.g.rotation.y = Math.PI; riv.g.updateMatrixWorld(true);
}
const gira = (c, n, ax, a) => { c.setWorld(c.bone(n), new T.Quaternion().setFromAxisAngle(ax, a).multiply(c.wq(c.bone(n)))); };
function sacude(c, k) {
  if (k < 0.01) return;
  const ej = V(-1, 0, 0); gira(c, 'spine_02', ej, 0.10 * k); gira(c, 'spine_03', ej, 0.12 * k); gira(c, 'neck_01', ej, 0.30 * k); gira(c, 'head', ej, 0.28 * k); c.root.updateMatrixWorld(true); }
function dobla(c, k) {
  if (k < 0.01) return;
  for (const n of ['spine_01', 'spine_02', 'spine_03']) { gira(c, n, V(1, 0, 0), 0.16 * k); }
  c.root.updateMatrixWorld(true); }

// ---------- cámara ----------
const MITAD = Math.tan(15 * Math.PI / 180);
const ENC = { cuerpo: [0, 1.02, 4.15, 1.12], medio: [0, 1.10, 3.1, 1.2], torso: [0, 1.28, 2.35, 1.38], pies: [0, 0.40, 2.7, 0.70], arriba: [0, 1.22, 2.5, 2.55], frente: [0, 1.12, 3.0, 1.25] };   // [corrimiento, alto de la mira, distancia, alto de la cámara]
// cada tramo devuelve [giro, encuadre, centro]
const GIRO = {
  frente: (izq, k) => 84 + (izq ? -10 : 10) * (1 - k),
  pies: (izq, k) => izq ? 12 + 26 * k : 168 - 26 * k,
  arriba: (izq, k) => 78 + (izq ? 14 : -14) * (1 - k),
  torso: (izq, k) => izq ? 34 + 24 * k : 146 - 24 * k,
};
function camaraPaso(s, k, z, cb, lejos) {
  const enc = G.pasos[s.i - 2][3], extremo = s.i === 2 || s.i === 6, yaw = GIRO[enc] ? GIRO[enc](G.lado < 90, k) : G.lado + (90 - G.lado) * 0.12 * k - z * 4;
  let e = ENC[enc], cz = enc === 'pies' ? -0.10 : 0.15;
  if (s.i === 2) e = [0, 1.02, 4.3 - 0.4 * k + lejos, 1.12];
  if (s.i === 6) e = [0, 1.02, 4.2 + lejos, 1.12];
  if (enc === 'cuerpo' && extremo) cz = cb;
  return [yaw, e, cz];
}
function camaraRival(u) {
  const cerca = u > 3.0, a = cerca ? 34 : 24;
  return [G.mano === 'r' ? 180 - a : a, cerca ? [0, 1.28, 2.75, 1.32] : [0, 1.02, 4.35, 1.15], cerca ? 0.32 : dRiv[1] * 0.5];
}
function tomaDe(s, u) {
  const L = G.lado, bz = bolsa.g.position.z, cb = (C ? 0.56 : 0.5) * bz, lejos = Math.max(0, bz - 0.7) * 1.4, z = L > 90 ? 1 : -1, k = u / s.d;
  if (s.i === 0) { const w = ss(1.9, 3.2, u); return [L, [0, 1.18 - 0.14 * w, 3.7 + w + lejos, 1.15], cb + 0.06 * (1 - w)]; }
  if (s.i === 1) return [L + z * 10 * (k - 0.5), [0, 1.02, 4.3 + lejos, 1.15], cb];
  if (C && s.i < 5) return [L + z * 8 * (k - 0.5), [0, 1.02, 4.15 + lejos, 1.12], cb];
  if (C && s.i === 6) return [(L < 90 ? 22 : 158) + z * 6 * (k - 0.5), [0, 1.02, 4.7, 1.15], C.dr * 0.6];
  if (s.i < 7) return camaraPaso(s, k, z, cb, lejos);
  if (s.i < 9) return camaraRival(u);
  if (s.i < 15) return [L + z * 5, [0, 1.02, 4.3 + lejos, 1.12], cb];
  return [86 + 8 * k, [0, 1.34, 2.35 + 0.25 * k, 1.12], 0.1];
}
function camara(s, u) {
  const [yaw, e, cz] = tomaDe(s, u), r = yaw * Math.PI / 180, d = e[2];
  cam.fov = 30; cam.position.set(-Math.cos(r) * d, e[3], cz + Math.sin(r) * d); cam.lookAt(0, e[1] - 0.10 * d / 4, cz); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
}
const px = p => { const q = p.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };

// ---------- textos y marcas ----------
const fuente = (n, tipo = 't') => { X.font = `${{ t: 'italic 700', s: '600', b: '700' }[tipo]} ${n}px BC`; };
const entra = (txt, n, tipo, max) => { fuente(n, tipo); const w = X.measureText(txt).width; if (w > max) fuente(Math.floor(n * max / w), tipo); };
function texto(txt, x, y, color, al = 1, sombra = 10) { X.save(); X.globalAlpha *= al; X.shadowColor = 'rgba(0,0,0,.75)'; X.shadowBlur = sombra; X.shadowOffsetY = 2; X.fillStyle = color; X.fillText(txt, x, y); X.restore(); }
function franja(k = 1) { const g = X.createLinearGradient(0, H * 0.72, 0, H); g.addColorStop(0, 'rgba(10,8,18,0)'); g.addColorStop(0.55, `rgba(10,8,18,${0.62 * k})`); g.addColorStop(1, `rgba(10,8,18,${0.9 * k})`); X.fillStyle = g; X.fillRect(0, H * 0.72, W, H * 0.28); }
function rotulo(ico, a, b, u, d) { const k = ss(0.05, 0.3, u) * (1 - ss(d - 0.18, d, u)), k2 = ss(0.4, 0.75, u) * (1 - ss(d - 0.18, d, u)), dx = (1 - ss(0.05, 0.35, u)) * -26; X.textAlign = 'left'; X.textBaseline = 'alphabetic'; let x = 54;
  if (ico) { X.save(); X.globalAlpha = k; X.fillStyle = { x: '#d9262e', v: '#2fb865' }[ico] || ORO; X.beginPath(); X.arc(103, 1130, 49, 0, 7); X.fill(); X.strokeStyle = '#fff'; X.lineWidth = 9; X.lineCap = X.lineJoin = 'round'; X.beginPath();
    if (ico === 'x') { X.moveTo(85, 1112); X.lineTo(121, 1148); X.moveTo(121, 1112); X.lineTo(85, 1148); X.stroke(); } else if (ico === 'v') { X.moveTo(81, 1132); X.lineTo(97, 1148); X.lineTo(126, 1114); X.stroke(); } else { X.fillStyle = '#17120a'; X.textAlign = 'center'; fuente(66); X.fillText(ico, 99, 1153); X.textAlign = 'left'; } X.restore(); x = 172; }
  entra(a, 58, 't', W - x - 30); texto(a, x + dx, 1144, '#fff', k); entra(b, 42, 's', W - x - 30); texto(b, x, 1200, ORO, k2); }
function barras(i, k, al) { const n = C ? 3 : 5, gap = 9, w = (616 - gap * (n - 1)) / n, x0 = 54; X.save(); X.globalAlpha = al; for (let j = 0; j < n; j++) { const x = x0 + j * (w + gap); X.fillStyle = 'rgba(255,255,255,.26)'; X.beginPath(); X.roundRect(x, 80, w, 8, 4); X.fill(); const f = cl(i + k - j); if (f > 0.02) { X.fillStyle = ORO; X.beginPath(); X.roundRect(x, 80, w * f, 8, 4); X.fill(); } } X.restore(); }
function etiqueta(hueso, txt, al) {
  if (al < 0.01) return;
  const p = px(coach.wpos(coach.bone(hueso))), izq = p[0] > W * 0.5, ex = cl(p[0] + (izq ? -120 : 120), 120, W - 120), ey = p[1] < 250 ? p[1] + 110 : p[1] - 96; fuente(30, 'b'); const w = X.measureText(txt).width + 30, bx = cl(ex - w / 2, 14, W - w - 14); X.save(); X.globalAlpha = al; X.strokeStyle = '#fff'; X.lineWidth = 3; X.beginPath(); X.moveTo(...p); X.lineTo(bx + w / 2, ey + 20); X.stroke(); X.beginPath(); X.arc(...p, 13, 0, 7); X.strokeStyle = ORO; X.lineWidth = 5; X.stroke(); X.fillStyle = '#fff'; X.beginPath(); X.arc(...p, 5, 0, 7); X.fill();
  X.fillStyle = 'rgba(14,11,20,.92)'; X.strokeStyle = 'rgba(255,255,255,.35)'; X.lineWidth = 2; X.beginPath(); X.roundRect(bx, ey - 24, w, 46, 9); X.fill(); X.stroke(); X.fillStyle = '#fff'; X.textAlign = 'center'; X.textBaseline = 'alphabetic'; X.fillText(txt, bx + w / 2, ey + 9); X.restore(); }
// flechas que muestran el giro, alrededor de la cadera y del pecho; la mitad de atrás queda tapada por el cuerpo
function giro(dir, al, av) {
  if (al < 0.01) return;
  for (const [h, r, col] of [['pelvis', 0.25, ORO], ['spine_03', 0.29, '#fff']]) { const c = coach.wpos(coach.bone(h)); if (h === 'spine_03') c.y += 0.04;
    const N = 40, a0 = Math.atan2(cam.position.x - c.x, cam.position.z - c.z) - dir * 1.75, P = [];
    for (let i = 0; i <= N; i++) { const a = a0 + dir * 3.5 * av * i / N; P.push(px(V(c.x + Math.sin(a) * r, c.y, c.z + Math.cos(a) * r))); }
    X.save(); X.globalAlpha = al; X.shadowColor = 'rgba(0,0,0,.6)'; X.shadowBlur = 8; X.strokeStyle = X.fillStyle = col; X.lineWidth = 8; X.lineCap = 'round'; X.lineJoin = 'round'; X.beginPath(); X.moveTo(...P[0]); P.forEach(p => X.lineTo(...p)); X.stroke();
    if (av > 0.15) { const b = P[N], q = P[N - 4], g = Math.atan2(b[1] - q[1], b[0] - q[0]); X.translate(...b); X.rotate(g); X.beginPath(); X.moveTo(20, 0); X.lineTo(-10, -16); X.lineTo(-10, 16); X.closePath(); X.fill(); } X.restore(); } }
function angulo(l, al) {
  if (al < 0.01) return;
  const [a, b, c] = ['upperarm_', 'lowerarm_', 'hand_'].map(n => px(coach.wpos(coach.bone(n + l)))); X.save(); X.globalAlpha = al; X.strokeStyle = ORO; X.lineWidth = 6; X.lineCap = X.lineJoin = 'round'; X.shadowColor = 'rgba(0,0,0,.5)'; X.shadowBlur = 6; X.beginPath(); X.moveTo(...a); X.lineTo(...b); X.lineTo(...c); X.stroke(); X.fillStyle = '#fff'; X.beginPath(); X.arc(...b, 11, 0, 7); X.fill(); X.restore(); }
function aro(p, col, al) {
  if (al < 0.01) return;
  X.save(); X.globalAlpha = al; X.strokeStyle = col; X.lineWidth = 7; X.shadowColor = 'rgba(0,0,0,.5)'; X.shadowBlur = 6; X.beginPath(); X.arc(...p, 58, 0, 7); X.stroke(); X.restore(); }
function numero(n, col, u, d) { const k = ss(0, 0.08, u) * (1 - ss(d - 0.2, d, u)), e = 1 + 0.5 * (1 - ss(0, 0.16, u)); X.save(); X.globalAlpha = k; X.translate(G.lado < 90 ? 118 : W - 118, C ? 215 : 330); X.scale(e, e); X.textAlign = 'center'; fuente(170); X.textBaseline = 'middle'; texto(n, 0, 0, col, 1, 16); X.restore(); }

const alinea = a => { X.textAlign = a; X.textBaseline = 'alphabetic'; };
function dibTitulo(s, u) {
  const k = ss(0.15, 0.55, u) * (1 - ss(s.d - 0.2, s.d, u)); franja(ss(0, 0.4, u));
  X.save(); X.globalAlpha = k; X.fillStyle = '#e0242f'; X.fillRect(54, 1046, 96 * ss(0.2, 0.7, u), 7); X.restore(); alinea('left');
  entra(G.titulo, 118, 't', W - 100); texto(G.titulo, 52 - 40 * (1 - ss(0.15, 0.5, u)), 1152, '#fff', k, 16); entra(G.baja, 44, 's', W - 100); texto(G.baja, 54, 1208, ORO, k * ss(0.7, 1.1, u));
}
function dibVer(s, u) {
  franja();
  if (C) { rotulo('', 'Así se ve', C.ve, u, s.d); [...VER, ...VER2].forEach((x, k) => { if (u >= x - 0.08 && u < x + 0.5) numero(String(k % 3 + 1), ORO, u - x + 0.08, 0.58); }); return; }
  if (u < 2.75) rotulo('', 'Así se ve', G.ve, u, 2.75); else rotulo('', 'En cámara lenta', G.lenta, u - 2.75, s.d - 2.75);
}
function marca(m, quieto, s, u) {
  const al = ss(1.2, 1.55, u) * (1 - ss(Math.min(s.d - 0.15, 3.0), Math.min(s.d, 3.25), u));
  if (m[0] === 'etiqueta') etiqueta(m[1], m[2], quieto ? ss(0.7, 1, u) * (1 - ss(s.d - 0.35, s.d - 0.1, u)) : al);
  else if (m[0] === 'giro') giro(m[1], ss(0.5, 0.7, u) * (1 - ss(2.7, 3.0, u)), ss(0.5, 1.4, u));
  else angulo(m[1], al);
}
function dibPaso(s, u) {
  const n = s.i - 2, p = G.pasos[n]; let al = 1;
  if (p[4]) marca(p[4], p[2] === 0, s, u);
  if (n === 0) al = ss(0, 0.3, u); else if (n === 4) al = 1 - ss(s.d - 0.2, s.d, u);
  franja(); rotulo(String(n + 1), p[0], p[1], u, s.d); barras(n, cl(u / s.d), al);
}
function dibGolpe(s, u) {
  const n = s.i - 2, [, a, b, marca] = C.golpes[n], g = C.partes[n]; let al = 1;
  etiqueta(g.punto, marca, ss(3.2, 3.5, u) * (1 - ss(4.5, 4.75, u)));
  if (n === 0) al = ss(0, 0.3, u); else if (n === 2) al = 1 - ss(s.d - 0.2, s.d, u);
  franja(); rotulo(String(n + 1), a, b, u, s.d); barras(n, cl(u / s.d), al);
}
// cartel arriba del rival con el lugar donde pega
function blanco(p, txt, al) {
  if (al < 0.01) return;
  const y = 250, x = cl(p[0], 130, W - 130); X.save(); X.globalAlpha = al; X.strokeStyle = ORO; X.lineWidth = 3; X.beginPath(); X.moveTo(x, y + 26); X.lineTo(p[0], p[1] - 30); X.stroke();
  X.lineWidth = 6; X.beginPath(); X.arc(...p, 30, 0, 7); X.stroke(); X.beginPath(); X.arc(...p, 13, 0, 7); X.stroke(); X.restore();
  X.save(); X.globalAlpha = al; fuente(44); const w = X.measureText(txt).width + 56; X.fillStyle = ORO; X.beginPath(); X.roundRect(x - w / 2, y - 34, w, 62, 31); X.fill(); X.fillStyle = '#17120a'; alinea('center'); X.fillText(txt, x, y + 12); X.restore();
}
function dibJunto(s, u) {
  C.partes.forEach((g, n) => { const x = u - JUNTO.ini - n * JUNTO.paso, al = ss(0.4, 0.65, x) * (1 - ss(1.35, 1.6, x)); if (al > 0.01) blanco(px(coach.wpos(coach.bone(g.punto)).add(V(0, 0, 0.08))), C.golpes[n][4], al); });
  franja(); rotulo('', 'Todo junto, lento', C.ve, u, s.d);
}
function dibRival(s, u) {
  const mal = s.i === 7, tx = mal ? G.error : G.bien, k = ss(3.2, 3.5, u) * (1 - ss(s.d - 0.3, s.d - 0.05, u));
  aro(px(coach.wpos(coach.bone('hand_' + otra()))), mal ? '#e0242f' : '#2fd070', k); franja(); rotulo(mal ? 'x' : 'v', tx[0], tx[1], u, s.d);
}
function punto(j, hecho, ultimo, u, k) {
  const r = 21 * (ultimo ? 1 + 0.35 * (1 - ss(ULTIMO(), ULTIMO() + 0.28, u)) : 1); X.save(); X.globalAlpha = k; X.beginPath(); X.arc(W / 2 + (j - (C ? 1 : 2)) * 78, 1206, r, 0, 7);
  if (hecho) { X.fillStyle = ORO; X.fill(); } else { X.strokeStyle = '#fff'; X.lineWidth = 4; X.stroke(); }
  X.restore();
}
const ULTIMO = () => C ? SERIE[2] : 0.62;
function dibCuenta(s, u) {
  const previa = s.i === 9, N = C ? 3 : 5, h = ULTIMO(), pego = u >= h, hechos = previa ? 0 : s.i - 10 + (pego ? 1 : 0), k = ss(0.05, 0.3, previa ? u : 9) * (s.i === 9 + N ? 1 - ss(s.d - 0.2, s.d, u) : 1), tx = 'Ahora vos: ' + (C ? '3 series' : G.cinco);
  franja(); alinea('center'); entra(tx, 60, 't', W - 80); texto(tx, W / 2, 1146, '#fff', k);
  for (let j = 0; j < N; j++) punto(j, j < hechos, j === hechos - 1, u, k);
  const c = u - (s.d - 2.25), q = Math.floor(c / 0.75), v = pego ? u - 0.62 : u + s.d - 0.62;
  if (previa) { if (c > 0 && q < 3) numero(String(3 - q), '#fff', c - q * 0.75, 0.75); } else if (C) { if (u < 1.05) numero(String(s.i - 9), ORO, u, 1.05); } else if (hechos > 0 && v < 1.05) numero(String(hechos), ORO, v, 1.05);
}
function dibCierre(u) {
  const k = ss(0.5, 0.95, u), a = ss(0.8, 1.3, u); franja(1.1); alinea('center'); fuente(112); texto('MARTIALL', W / 2, 1140 + 20 * (1 - k), '#fff', k, 18);
  X.fillStyle = '#e0242f'; X.globalAlpha = k; X.fillRect(W / 2 - 85 * a, 1160, 170 * a, 7); X.globalAlpha = 1; fuente(40, 's'); texto('Entrená con tu coach', W / 2, 1212, ORO, ss(1.0, 1.4, u));
}
function dibujo(s, u) {
  if (s.i === 0) dibTitulo(s, u); else if (s.i === 1) dibVer(s, u); else if (C && s.i === 6) dibJunto(s, u); else if (C && s.i < 5) dibGolpe(s, u); else if (s.i < 7) dibPaso(s, u); else if (s.i < 9) dibRival(s, u); else if (s.i < 15) dibCuenta(s, u); else dibCierre(u);
}

// en las combinaciones la bolsa va sujeta: cede un poco y vuelve antes del golpe siguiente
function sujeta(t) {
  const cede = PL.golpes.reduce((a, [h, q]) => a + (q !== 'bolsa' || t < h ? 0 : ss(0, 0.09, t - h) * (1 - ss(0.09, 0.5, t - h))), 0);
  bolsa.g.children[0].rotation.set(-0.045 * cede, 0, 0);
}
// chispas y bolsa: q dice a qué le pegó (la bolsa, el rival, el guante o la cara)
function impacto(h, q, k, n) {
  if (q === 'bolsa' && C) { bolsa.golpe(h, k * 0.45); imp.golpe(h, C.partes[n].toca, bagD, k); return; }
  if (q === 'bolsa') { bolsa.golpe(h, k); imp.golpe(h, bagP.clone().addScaledVector(bagD, 0.02), bagD, k); return; }
  if (q === 'rival') imp.golpe(h, coach.wpos(coach.bone((C ? C.partes[n] : G).punto)).add(V(0, 0, 0.09)), V(0, 0, 1), k); else imp.golpe(h, riv.c.wpos(riv.c.bone('hand_l')).add(V(0, 0, -0.10)), V(0, 0, -1), k);
}
export function cuadro(t) {
  const s = PL.sec.findLast(q => t >= q.t - 1e-6), u = t - s.t; arena.clock = 12 + t; if (s.i !== secAnt && !(s.i > 10 && s.i < 15)) { bolsa.ubicar(bagP, bagD); imp.limpiar(); tAnt = t - 0.034; } secAnt = s.i;
  posar(s, u, t); coach.root.updateMatrixWorld(true);
  const conBolsa = s.i < 3 || (C ? s.i < 5 : s.i === 6) || (s.i > 8 && s.i < 15); bolsa.g.visible = conBolsa;
  for (const [h, q, k, n] of PL.golpes) if (h > tAnt && h <= t) impacto(h, q, k, n);
  tAnt = t;
  if (conBolsa) bolsa.update(t);
  if (conBolsa && C) sujeta(t);
  camara(s, u); imp.update(t, cam); arena.update(cam, coach); R.render(S, cam);
  X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.drawImage(R.domElement, 0, 0);
  // resplandor: las luces fuertes, borrosas y a un cuarto de tamaño, se suman encima
  C4.globalCompositeOperation = 'source-over'; C4.filter = 'brightness(0.82) contrast(2.1) blur(7px)'; C4.drawImage(R.domElement, 0, 0, W / 4, H / 4); C4.filter = 'none'; X.save(); X.globalCompositeOperation = 'screen'; X.globalAlpha = 0.38; X.imageSmoothingQuality = 'high'; X.drawImage(chico, 0, 0, W, H); X.restore();
  const g = X.createRadialGradient(W / 2, H * 0.46, H * 0.32, W / 2, H * 0.5, H * 0.72); g.addColorStop(0, 'rgba(5,3,14,0)'); g.addColorStop(1, 'rgba(5,3,14,.32)'); X.fillStyle = g; X.fillRect(0, 0, W, H);
  dibujo(s, u); const neg = Math.max(1 - ss(0, 0.25, t), ss(PL.dur - 0.45, PL.dur - 0.05, t)); if (neg > 0) { X.fillStyle = `rgba(0,0,0,${neg})`; X.fillRect(0, 0, W, H); }
}
export const foto = (t, q = 0.94) => { cuadro(t); return out.toDataURL('image/jpeg', q); };
