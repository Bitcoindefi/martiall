// Escenario 3D de la app: un solo lienzo que se muda entre el tutorial y el juego, con las dos vistas (diagonal y de frente).
// Si el teléfono no puede o va lento, la app sigue con las fotos del mismo coach (fotos.js).
import { prep, poseAt, joints, applySteps, lowest, ukeAt, ukeSeg, ukeClaves, segAt, GROUND } from './coach.js';
import { idlePose } from './fx.js';
import { legTo, armTo } from './duo.js';
import { conBolsa, createBolsa } from './bolsa3d.js';
import { createImpacto } from './impacto3d.js';

const FIGHT = ['mt', 'kb', 'bx', 'mm'], ABIERTA = ['yo', 'ju', 'bj', 'wr', 'gr', 'sb', 'sy'], STRIKE = { hook: 'hook', upper: 'upper', elbow: 'elbow', rkick: 'round', highkick: 'round', lowkick: 'low', sidekick: 'side', knee: 'knee' };
export const supports = (m, disc) => !!m && !!m.f;
export const FACE = 10, CASCO = 3;   // la cara elegida y cuál de los 10 cascos usa la app
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a || 1e-6), 0, 1); return x * x * (3 - 2 * x); };
// datos para posar al personaje en el instante t de la técnica m
// la guardia zurda es la de boxeo vista en espejo
export const espejo = (m, south) => m.id === 'zurda' || south;
const alReves = p => ({ ...p, aN: p.aF, aF: p.aN, lN: p.lF, lF: p.lN, ab: p.ab && { aN: p.ab.aF, aF: p.ab.aN, lN: p.ab.lF, lF: p.ab.lN } });
// pies que se deslizan: casi no se despegan del piso
const rasante = (J, J0, h, atras) => { for (const L of ['lN', 'lF']) { const a = J[L].a, c = atras ? Math.max(0, J.hip[0] - atras - a[0]) : 0; if (c) J[L] = { ...J[L], a: [a[0] += c, a[1]], to: [J[L].to[0] + c, J[L].to[1]] }; const d = J0[L].a[1] - h - a[1]; if (d > 0) J[L] = { ...J[L], a: [a[0], a[1] + d], to: [J[L].to[0], J[L].to[1] + d] }; } };
// Con las manos plantadas el tronco sigue a los hombros y son los pies los que viajan (escalador y burpee)
function plantado(m, tt, p) { const U = prep(m).times, mix = (a, b, u) => a + (b - a) * u;
  if (m.id === 'climber') { const q = poseAt(m, 0), R = joints(q.p, q.root), piso = R.lN.a[1], o = { ...q.p };
    for (const L of ['lN', 'lF']) { const u = Math.min(1, Math.max(0, (q.p[L][0] - p.p[L][0]) / (q.p[L][0] + 5))); if (u > 0.002) o[L] = legTo(q.root, mix(R[L].a[0], R[L].a[0] + 97, u), piso - 9 * Math.sin(Math.PI * u) + 3 * u, mix(100, 80, u)); } return { p: o, root: q.root }; }
  const i = tt > U[1] && tt < U[2] ? 1 : tt > U[3] && tt < U[4] ? 3 : 0; if (!i) return p; const u = ss(U[i], U[i + 1], tt), A = poseAt(m, U[i]), B = poseAt(m, U[i + 1]), a = joints(A.p, A.root), b = joints(B.p, B.root), t = mix(A.p.t, B.p.t, u);
  const S = [mix(a.sh[0], b.sh[0], u), mix(a.sh[1], b.sh[1], u)], v = joints({ ...A.p, t }, [0, 0]).sh, r = [S[0] - v[0], S[1] - v[1]], o = { ...A.p, t, h: mix(A.p.h, B.p.h, u) };
  for (const L of ['lN', 'lF']) o[L] = legTo(r, mix(a[L].a[0], b[L].a[0], u), mix(a[L].a[1], b[L].a[1], u) - 9 * Math.sin(Math.PI * u), mix(A.p[L][2], B.p[L][2], u)); for (const M of ['aN', 'aF']) o[M] = armTo(r, t, mix(a[M].w[0], b[M].w[0], u), Math.max(a[M].w[1], b[M].w[1])); return { p: o, root: r }; }
// Saludo al sol: en las flexiones de pie el cuerpo se dobla sobre los pies, y los pies no cambian de lugar; de la plancha al perro, y en el perro boca abajo, las que no se mueven son las manos
function quieto(m, t, J) { const perro = m.id === 'perro'; if (m.id !== 'saludo' && !perro) return J; const P = prep(m), pie = i => { const q = poseAt(m, P.times[i]), j = joints(q.p, q.root); return perro ? (j.aF.w[0] + j.aN.w[0]) / 2 : i > 3 && i < 9 ? (j.aF.w[0] + j.aN.w[0]) / 2 - 26 : (j.lF.a[0] + j.lN.a[0]) / 2; }, O = P.pies ||= P.times.map((_, i) => pie(i) - pie(0)), { k, u } = segAt(m, t), d = O[k - 1] + (O[k] - O[k - 1]) * u, v = a => [a[0] - d, ...a.slice(1)], x = { ...J, hip: v(J.hip), sh: v(J.sh), neck: v(J.neck), hc: v(J.hc) };
  for (const n of ['aN', 'aF']) x[n] = { ...J[n], e: v(J[n].e), w: v(J[n].w) }; for (const n of ['lN', 'lF']) x[n] = { ...J[n], k: v(J[n].k), a: v(J[n].a), to: v(J[n].to) }; return x; }
export function poseData(m, t, disc, now = null) {
  const P = prep(m), tt = cl(t, 0, P.T); let p = poseAt(m, tt);
  if (now !== null && !m.hold) { const lastGuard = m.f[m.f.length - 1].p === m.f[0].p ? P.times[m.f.length - 2] : P.T; if (t >= P.T - 0.02 || (tt >= lastGuard && !m.loop) || tt <= 0.001) p = idlePose(p.p, p.root, m, now, true); }
  if (m.id === 'climber' || m.id === 'burpee') p = plantado(m, tt, p);
  if (m.id === 'zurda') p = { p: alReves(p.p), root: p.root };
  if (m.id === 'techstand') { const [t] = tramo(LEV.incl, levQ(m, tt)); p = { p: { ...p.p, t, h: t + 12 }, root: p.root }; }
  if (m.id === 'bridge') p = { p: { ...p.p, t: p.p.t - 8 * cl((180 - p.p.t) / 30, 0, 1) }, root: p.root };
  if (m.id === 'jumpsquat' || m.id === 'burpee') { const a = P.times[m.id === 'burpee' ? 6 : 2] + 0.17, b = P.T, c = a + 0.18, w = ss(a - 0.06, c, tt) * (1 - ss(c, b, tt)); const br = (v, d) => v.map((q, i) => i > 1 ? q : q + (d - 22 * i - q) * w); p = { p: { ...p.p, t: p.p.t + 24 * w, h: p.p.h + 12 * w, aF: br(p.p.aF, 30), aN: br(p.p.aN, 34) }, root: p.root }; }
  if (m.id === 'ukemi') { const [t] = tramo(CAE.incl, caeQ(m, tt)); p = { p: { ...p.p, t }, root: p.root }; }
  const J = quieto(m, tt, applySteps(m, tt, joints(p.p, p.root))), fight = FIGHT.includes(disc), low = GROUND - 3;
  const cerca = s => J[s === 'l' ? 'aF' : 'aN'].w[1], hands = m.id === 'techstand' || m.id === 'ukemi' ? '' : ['l', 'r'].filter(s => cerca(s) > low - 19).join(''), o = { fight: fight ? 1 : 0, hands, hw: { l: ss(low - 19, low - 9, cerca('l')), r: ss(low - 19, low - 9, cerca('r')) }, air: Math.max(0, (low - lowest(J)) * 0.0098) };
  const kind = fight && STRIKE[m.id], hit = m.hits && m.hits[0];
  if (kind && hit) { const i = hit.f, a = P.times[Math.max(0, i - 1)], b = P.times[i], c = P.times[Math.min(P.times.length - 1, i + 1)]; o.strike = { kind, w: tt <= b ? ss(a - 0.04, b, tt) : 1 - ss(b + 0.03, Math.max(c, b + 0.2), tt) }; }
  // puños y palmas de karate, kung fu y Krav Maga: giro de cadera, mano que espera en la cintura, golpe derecho y palma con los dedos hacia arriba
  const U = P.times, env = (a, b, c, d) => ss(U[a], U[b], tt) * (1 - ss(U[c], d === undefined ? P.T : U[d], tt));
  if (m.id === 'gyaku') { const w = ss(-0.02, U[1], tt) * (1 - ss(U[2], U[3], tt)); o.puno = { r: 1, cin: [w, 1 - w], sal: [0, w], tw: [-0.42, -0.50, 0.54, 0.80, w] }; }
  if (m.id === 'maegeri') { const r = 1 - ss(0, U[1], tt) * (1 - ss(U[4], P.T, tt)); o.puno = { r, cin: [0, r], sal: [0, 0], tw: [-0.42, -0.50, 0, 0, 0] }; }
  if (m.id === 'mabu') { const d = env(0, 1, 2, 3), z = env(3, 4, 5, 6); o.puno = { r: 1, cin: [1 - z, 1 - d], sal: [z, d], tw: [0, 0, 0.06, 0.22, d - z] }; }
  if (m.id === 'gongbu') { const r = env(0, 1, 4, 5), d = env(1, 2, 3, 4); o.puno = { r: 1, cin: [1, 1 - d], sal: [0, d], tw: [-0.30 * r, -0.36 * r, 0.42, 0.66, d] }; }
  if (m.id === 'dengtui') { const e = env(1, 2, 3, 4); o.puno = { r: 1, cin: [0, 1], sal: [e, 0], alto: 0.02, tw: [0, 0, -0.10, -0.30, e] }; o.palma = [e, 0]; }
  if (m.id === 'linwan') { const d = U[1] * 0.65, z = ss(0, d, tt) * (1 - ss(U[1], U[1] + d, tt)); o.puno = { r: 1, cin: [0, 0], sal: [z, 1 - z], centro: 1, tw: [0, 0, 0, 0, 0] }; }
  if (m.id === 'kmpalm') { const e = env(0, 1, 2, 3); o.puno = { r: 1, cin: [0, 0], sal: [0, 0], tw: [-0.12, -0.18, 0.42, 0.70, e] }; o.palma = [0, e]; }
  if (m.id === 'shrimp') { const e = env(0, 1, 2, 3), g = ss(0, U[1] * 0.55, tt) * (1 - ss(U[2] + (U[3] - U[2]) * 0.45, U[3], tt)); o.camaron = [g, e]; }
  if (m.id === 'stepdrag' || m.id === 'roll') { const q = poseAt(m, 0); rasante(J, joints(q.p, q.root), m.id === 'roll' ? 3 : 4, m.id === 'stepdrag' ? 37 : 0); }
  // manos y pies que el texto nombra: [qué, cuánto, ...]
  const A = o.ajustes = [];
  if (m.id === 'arbol' || m.id === 'guerrero' || m.id === 'saludo') { const n = U.length - 1, i = m.id === 'saludo' ? 12 : m.id === 'arbol' ? 3 : 5; A.push(['manos', 'pecho', Math.max(1 - ss(0, U[1] * 0.45, tt), ss(U[i] - (U[i] - U[i - 1]) * 0.5, U[i], tt))]); void n; }
  if (m.id === 'arbol') { const w = env(0, 1, 2, 3); A.push(['manos', 'arriba', ss(0.45, 1, w)], ['planta', ss(0.35, 1, w)]); }
  if (m.id === 'guerrero') A.push(['manos', 'cadera', ss(U[1] * 0.45, U[1], tt) * (1 - ss(U[1], U[1] + 0.5, tt)) + ss(U[4] - 0.45, U[4], tt) * (1 - ss(U[4], U[4] + 0.5, tt))], ['talon', ss(U[1] * 0.7, U[1], tt) * (1 - ss(U[4], U[4] + 0.35, tt))]);
  if (m.id === 'cobra') A.push(['cobra', env(0, 1, 2, 3), 1, 0.47]);
  if (m.id === 'saludo') A.push(['apoyo', env(4, 5, 6, 7)], ['cobra', ss(U[5], U[6], tt), env(5, 6, 6, 7)]);
  if (m.id === 'nino') A.push(['nino', env(0, 1, 2, 3)]);
  if (m.id === 'grulla') A.push(['manos', 'grulla', env(0, 1, 2, 3)]);
  if (m.id === 'gmm') A.push(['manos', 'abiertas', 1]);
  if (m.id === 'gmt') A.push(['manos', 'frente', 1]);
  if (m.id === 'lunge') A.push(['manos', 'cadera', 1]);
  if (m.id === 'pushup' || m.id === 'sybreathpu') A.push(['flexion']);
  if (m.id === 'highknees') A.push(['braceo']);
  if (m.id === 'syrelax') A.push(['dedos', 'r', 1, ss(U[0] + (U[1] - U[0]) * 0.6, U[1], tt) * (1 - ss(U[2], U[2] + 0.2, tt))]);
  if (m.id === 'ukemi') o.cae = 1;
  if (m.id === 'bridge') o.upa = env(0, 1, 2, 3);
  if (fight) o.guard = kind === 'knee' ? [1 - o.strike.w, 1 - o.strike.w] : kind === 'round' || kind === 'low' ? [1, 1 - 0.75 * o.strike.w] : [1, 1];
  return { J, o, disc, gear: fight && !m.uke && m.id !== 'gmm' ? 'box' : 'wraps', hand: hands || m.uke || m.id === 'gmm' || ABIERTA.includes(disc) || m.id === 'kmpalm' ? 'open' : 'fist' };   // la mano se abre solo para apoyarla en el piso y en yoga
}

// Técnicas con movimiento propio en 3D (el mismo de los videos): para cada fase de la técnica, el instante del movimiento que le toca
const CLIP = { jab: ['jab', 0.04, 0.25, 0.32, 0.56, 0.93], cross: ['cross', 0.06, 0.33, 0.46, 0.72, 1.15], hook: ['hook', 0, 0.34, 0.48, 0.78, 1], upper: ['upper', 0, 0.2, 0.38, 0.5, 0.76, 1], elbow: ['codo', 0, 0.33, 0.45, 0.7, 0.95], hook2: ['gancho2', 0, 0.37, 0.5, 0.8, 1], upper2: ['upper2', 0, 0.2, 0.38, 0.5, 0.78, 1], liver: ['higado', 0, 0.2, 0.4, 0.52, 0.82, 1], overhand: ['volado', 0, 0.22, 0.42, 0.54, 0.88, 1.08], body: ['cuerpo', 0, 0.38, 0.5, 0.8, 1], elbow2: ['codo2', 0, 0.17, 0.36, 0.48, 0.76, 0.95], knee: ['rodilla', 0, 0.18, 0.44, 0.56, 0.78, 1.05],
  frontkick: ['front', 0.04, 0.3, 0.46, 0.52, 0.64, 1], rkick: ['round', 0.04, 0.2, 0.42, 0.48, 0.67, 1.1], sidekick: ['side', 0.04, 0.29, 0.43, 0.49, 0.62, 1.08],
  teep: ['teep', 0, 0.2, 0.37, 0.46, 0.6, 1], check: ['bloqueo', 0, 0.22, 0.48, 0.72, 1], highkick: ['alta', 0.04, 0.2, 0.44, 0.5, 0.68, 1.1], lowkick: ['baja', 0.04, 0.2, 0.42, 0.48, 0.67, 1.1] };
export function clipDe(m, t) { const K = CLIP[m.id], P = K && prep(m); if (!K || P.times.length !== K.length - 1) return null; const x = cl(t, 0, P.T); let i = 1; while (i < P.times.length - 1 && x > P.times[i]) i++;
  const a = P.times[i - 1], b = P.times[i]; return { n: K[0], t: K[i] + (K[i + 1] - K[i]) * cl((x - a) / (b - a || 1e-6), 0, 1), w: ss(0, 0.09, x) * (1 - ss(P.T - 0.24, P.T, x)) }; }
// Agarres: dónde apoya la mano cada uno en el cuerpo del otro. Cada punto se mide en los huesos del que recibe, en sus propios ejes [costado, arriba, frente]
const AG = { // punto(hueso a, hueso b, cuánto, corrimiento), dedos, pulgar, codo, cuánto se cierra la mano
  manga: x => ['lowerarm_', 'hand_', 0.12, [0.05 * x, -0.03, 0.06], [-0.35 * x, 0.1, -1], [0, 1, 0.1], [x, -0.7, 0], 0.6], solapa: x => ['upperarm_', 'neck_01', 0.42, [0, -0.01, 0.13], [-0.15 * x, 0.75, -1], [-x, 0.25, 0], [x, -0.8, 0], 0.35],
  cintura: x => ['spine_01', '', 0, [0.085 * x, 0.03 * x + 0.02, -0.17], [-x, 0, 0.12], [0, 1, 0], [x, -0.25, 0], 0.4], gancho: x => ['spine_03', '', 0, [0.14 * x, -0.05, -0.17], [-0.35 * x, 1, 0.1], [x, 0.3, 0], [x, -1, 0], 0.2],
  sobre: x => ['upperarm_', 'lowerarm_', 0.55, [0.085 * x, 0.02, -0.02], [-0.3 * x, -0.4, -1], [-x * 0.2, 1, -0.3], [x, 0.2, 0], 0.4], hombro: x => ['upperarm_', 'neck_01', 0.35, [0, 0.09, 0.05], [-0.1 * x, -0.15, -1], [-x, 0.1, 0], [x, -0.6, 0], 0.3],
  corva: x => ['calf_', '', 0, [0.085 * x, 0.06, -0.085], [-x, 0, 0.25], [0, 1, 0], [x, -0.1, 0], 0.45], pierna: x => ['calf_l', '', 0, [x > 0 ? 0.085 : -0.085, x > 0 ? 0.09 : -0.03, -0.075], [-x, 0, 0.2], [0, 1, 0], [x, -0.1, 0], 0.45],
  pecho: x => ['spine_03', '', 0, [0.10 * x, -0.03, 0.17], [-0.2 * x, 1, -0.15], [-x, 0, 0], [x, 0, 0.4], 0.1], cadera: x => ['pelvis', '', 0, [0.12 * x, -0.02, 0.15], [-0.2 * x, 1, -0.1], [-x, 0, 0], [x, 0, 0.4], 0.15],
  muneca: x => ['hand_', 'lowerarm_', 0.16, [0.055 * x, -0.05, 0.03], [-0.5 * x, 1, -0.3], [-0.2 * x, 0.3, 1], [x, -0.2, 0.2], 0.6], mano: x => ['hand_', '', 0, [0, -0.05, 0.07], [0, 0.7, -1], [-x, 0.2, 0], [x, 0, -0.3], 0.35],
  lomo: x => ['spine_02', '', 0, [0.15 * x, 0.09, -0.13], [-0.1 * x, -1, 0.25], [-x, 0, -0.2], [x, 0.3, -0.4], 0.2] };
function punto(X, n, s, al) { const x = s === 'l' ? 1 : -1, [a, b, k, o, y, th, pole, c] = AG[n](x), h = q => X.wpos(X.bone(q.endsWith('_') ? q + s : q)), E = X.ejes(), V = v => E.A.clone().multiplyScalar(v[0]).addScaledVector(E.U, v[1]).addScaledVector(E.F, v[2]);
  if (n === 'corva' || n === 'pierna') { const L = n === 'pierna' ? 'l' : s, t = h('thigh_' + L).sub(h('calf_' + L)).normalize(), f = E.F.clone().addScaledVector(t, -E.F.dot(t)).normalize(); E.U = t; E.F = f; E.A = f.clone().cross(t).multiplyScalar(-1); }
  const p = h(a); if (b) p.lerp(h(b), k); return { p: al(p.add(V(o)), 1), y: al(V(y)), th: al(V(th)), pole: al(V(pole)), c }; }
function agarres(m, t, c, u, z, lado) { const { k, u: w } = segAt(m, t), a = m.uke[k - 1] || m.uke[0], b = m.uke[k] || a, al = (v, pos) => { v.z = (pos ? z : 0) - v.z; return v; };
  const deUke = (v, pos) => { al(v, pos); if (pos) v.x += lado; return v; }, deCoach = (v, pos) => { al(v, pos); if (pos) v.x -= lado; return v; };
  const suelta = b.via ? cl(1 - w * 3.2, 0, 1) : 1 - w; const pasa = (quien, otro, K, f) => { for (const [s, q] of [['l', 'F'], ['r', 'N']]) { const A = a[K] && a[K][q], B = b[K] && b[K][q]; if (!A && !B) continue; const G = B ? punto(otro, B, s, f) : punto(otro, A, s, f); if (A && B && A !== B) { const H = punto(otro, A, s, f); for (const n of ['p', 'y', 'th', 'pole']) G[n].lerp(H[n], 1 - w); } quien.agarra(s, G, A && B ? 1 : B ? w : suelta); } };
  for (let i = 0; i < 2; i++) { pasa(u, c, 'ug', deCoach); pasa(c, u, 'tg', deUke); } }
// Sin tirones: en los tramos donde una mano o el cuerpo cambian de lugar de golpe, el recorrido se calcula una sola vez y se reparte en el tiempo. Afuera de esos tramos no toca nada
// técnica: [desde, hasta, cuánto se reparte] en segundos
const SUAVE = { osoto: [[1.43, 1.43], [1.75, 2.07], [3.42, 3.82]], sprawl: [[0.32, 0.42], [0.63, 0.70], [1.35, 1.43]], doubleleg: [[0.37, 0.47], [1.30, 1.38], [1.60, 1.67], [2.67, 2.72], [3.00, 3.05]], singleleg: [[0.37, 0.45], [1.38, 1.47], [1.67, 1.77], [2.77, 2.82], [3.10, 3.15]],
  bodylock: [[1.28, 1.57], [2.57, 2.62], [2.90, 2.95]], podsechka: [[0.83, 0.85], [1.22, 1.43], [2.43, 2.83]], backtrip: [[1.25, 1.32], [1.53, 1.62], [2.62, 2.65], [2.95, 3.00]], burpee: [[1.82, 2.00, 0.05]], maegeri: [[0.10, 0.34, 0.025]], kmgroin: [[0.08, 0.26, 0.025]], dengtui: [[0.20, 0.44, 0.03]], climber: [[0.06, 0.20, 0.03], [0.60, 0.76, 0.03]], techstand: [[2.20, 2.36, 0.04]] };
const LADOS = L => ['_l', '_r'].flatMap(s => L.map(n => n + s)), CUERPO = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', ...LADOS(['clavicle', 'upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot', 'ball'])];
const PISTA = new WeakMap(), PASO = 1 / 40; export const AHORA = { ya: true };   // ya: calcular el tramo entero la primera vez (fotos y videos; fijo lo pide también al dibujar en vivo)
function reparte({ n, N, SIG, cru }) { const G = [...Array(2 * N + 1).keys()].map(k => Math.exp(-0.5 * ((k - N) * PASO / SIG) ** 2)), st = G.reduce((x, y) => x + y);
  cru.forEach((x, k) => k && x.q.forEach((h, c) => h.forEach((q, o) => { const a = cru[k - 1].q[c][o]; if (q[0] * a[0] + q[1] * a[1] + q[2] * a[2] + q[3] * a[3] < 0) for (let d = 0; d < 4; d++) q[d] = -q[d]; })));
  return [...Array(n + 1).keys()].map(k => ({ q: cru[0].q.map((h, c) => h.map((_, o) => { const s = [0, 0, 0, 0]; G.forEach((g, j) => { const q = cru[k + j].q[c][o]; for (let d = 0; d < 4; d++) s[d] += g * q[d]; }); const l = Math.hypot(...s) || 1; return s.map(v => v / l); })),
    v: cru[0].v.map((_, o) => [0, 1, 2].map(d => G.reduce((x, g, j) => x + g * cru[k + j].v[o][d], 0) / st)) })); }
// quien: los personajes que se suavizan; g: el grupo que corre al compañero; pose(t): los pone en el instante t, sin suavizar. Va el cuerpo entero, con los pies en su recorrido
function suaviza(id, t, T, quien, g, pose) { const L = SUAVE[id]; if (!L) return; const mar = o => 2.9 * (o[2] || 0.045), dentro = o => t > o[0] - mar(o) && t < o[1] + mar(o), hs = quien.map(c => CUERPO.map(n => c.bone(n)));
  const ps = [...quien.flatMap(c => [c.bone('pelvis').position, c.root.position]), ...(g ? [g.position] : [])], pie = () => quien.flatMap(c => ['ball_l', 'ball_r'].map(n => c.wpos(c.bone(n))));
  let K = PISTA.get(quien[0]); if (!K) PISTA.set(quien[0], K = {}); const W = K[id] ||= L.map(([a, b, SIG = 0.045]) => ({ a, b, MAR: 2.9 * SIG, n: Math.round((b - a + 5.8 * SIG) / PASO), N: Math.ceil(3 * SIG / PASO), SIG, cru: [], P: null }));
  // en vivo se calcula de a dos instantes por cuadro, empezando por el tramo que viene, para que el teléfono no se trabe; mientras un tramo no está listo, se ve como antes
  const i = L.findIndex(dentro), toca = W.filter(w => !w.P).sort((p, q) => (p.b + p.MAR < t) - (q.b + q.MAR < t) || p.a - q.a)[0], hace = (o, cuantos) => { const { n, N, cru } = o, t0 = o.a - o.MAR; for (; cuantos-- > 0 && cru.length < n + 2 * N + 1;) { pose(cl(t0 + (cru.length - N) * PASO, 0, T - 1e-4)); cru.push({ q: hs.map(h => h.map(b => b.quaternion.toArray())), v: [...ps, ...pie()].map(p => p.toArray()) }); }
    if (cru.length === n + 2 * N + 1) { o.P = reparte(o); o.cru = null; o.espera = !AHORA.ya && t > t0 && t < o.b + o.MAR; } pose(t); };
  if (AHORA.ya) { if (i >= 0 && !W[i].P) hace(W[i], 1e9); } else if (toca) hace(toca, 2);
  W.forEach((o, k) => { if (k !== i) o.espera = false; }); if (i < 0 || !W[i].P || W[i].espera) return; const { P, b, MAR, n } = W[i], t0 = W[i].a - MAR;
  const x = cl((t - t0) / PASO, 0, n), k = Math.min(n - 1, Math.floor(x)), w = ss(0, 0.05, t - t0) * ss(0, 0.05, b + MAR - t), A = P[k], B = P[k + 1], u = x - k, crudo = pie(), V = o => crudo[0].clone().fromArray(A.v[o]).lerp(crudo[0].clone().fromArray(B.v[o]), u);
  hs.forEach((h, c) => h.forEach((o, j) => { const q = o.quaternion.clone().fromArray(A.q[c][j]).slerp(o.quaternion.clone().fromArray(B.q[c][j]), u); o.quaternion.slerp(q, w); })); ps.forEach((p, o) => p.lerp(V(o), w)); if (g) g.updateMatrixWorld(true); quien.forEach(c => c.root.updateMatrixWorld(true));
  const M = crudo.map((p, o) => p.lerp(V(ps.length + o), w)), gp = g && g.position.clone(), gs = g && g.scale.clone(); if (g) { M.slice(2).forEach(p => g.worldToLocal(p)); g.position.set(0, 0, 0); g.scale.set(1, 1, 1); g.updateMatrixWorld(true); }   // el compañero está espejado: sus pies se acomodan antes de volver a espejarlo
  quien.forEach((c, i) => ['l', 'r'].forEach((f, j) => { const q = M[i * 2 + j].sub(c.wpos(c.bone('ball_' + f))); c.pisada(f, q.x, q.y, q.z); })); if (g) { g.position.copy(gp); g.scale.copy(gs); g.updateMatrixWorld(true); } }
// Técnicas en pareja: el rival de los videos hace de compañero. Se posa en el origen y después se lo espeja enfrente del coach
const KU = 0.0098;
export async function pareja(T, base, sc) {
  const { createCoach } = await import('./coach3d.js'), c = await createCoach(T, { base, face: FACE }), g = new T.Group(); g.add(c.root); sc.add(g); await c.setMask(CASCO); c.setGear('wraps');
  c.root.traverse(o => { if (!o.isMesh) return; const f = m => { const n = (o.name + ' ' + (m.name || '')).toLowerCase(), v = m.clone(); if (/short|cord|band|ankle/.test(n)) { const p = v.onBeforeCompile; v.onBeforeCompile = (q, r) => { p && p.call(v, q, r); q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb=diffuseColor.bgr;'); }; v.customProgramCacheKey = () => 'rojo' + n; } if (/body|skin|piel/.test(n)) v.color.multiply(new T.Color(0.80, 0.70, 0.62)); return v; }; o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material); });
  const K = c.RESTW.legLen / 84;
  // apoya el cuerpo y no las manos: la mano que queda por debajo se planta en el piso
  const cuerpo = J => Math.max(J.lN.a[1], J.lF.a[1], J.lN.to[1], J.lF.to[1], J.lN.k[1], J.lF.k[1], J.hip[1] + 5, J.hc[1] + 8);
  const ubica = (m, t) => { const U = ukeAt(m, t), low = GROUND - 3, J0 = joints(U.p, [0, 0]), sube = low - lowest(J0) - U.y, J = joints(U.p, [0, low - cuerpo(J0) - sube]), y = s => J[s === 'l' ? 'aF' : 'aN'].w[1], hw = { l: ss(low - 19, low - 9, y('l')), r: ss(low - 19, low - 9, y('r')) }; c.jointsPose(J, { hands: ['l', 'r'].filter(s => hw[s] > 0).join(''), hw, air: Math.max(0, sube * KU) }); c.handPose(); return U; }, KS = {};
  // dónde apoya cada pie en cada fase, medido en el ring y no en el propio compañero, que se corre de lugar
  const firmes = m => KS[m.id] ||= ukeClaves(m).map(q => { const U = ubica(m, q.t); c.root.updateMatrixWorld(true); return { ...huella(c), dx: U.lado, dz: -U.x * K }; }).map(q => { for (const f of ['l', 'r']) { q[f].x += q.dx; q[f].z += q.dz; } return q; });
  const pone = (m, t, south, coach) => { if (!m.uke) return false; g.position.set(0, 0, 0); g.scale.set(1, 1, 1); g.updateMatrixWorld(true); c.setHand('open'); const F = firmes(m), U = ubica(m, t), { lado } = U, q = ukeSeg(m, t), L = ukeClaves(m); if (L.length > 1) pasea(c, F[q.k - 1], F[q.k], q.u, cl((t - q.a.t) / (q.b.t - q.a.t || 1e-6), 0, 1), q.b.t - q.a.t || 1e-6, { alto: 0.06, dx: -lado, dz: U.x * K, abre: q.b.abre });
    { const h = 0.062 - Math.min(c.wpos(c.bone('calf_l')).y, c.wpos(c.bone('calf_r')).y); if (h > 0) { const pv = c.bone('pelvis'), v = c.wpos(pv); v.y += h; pv.position.copy(pv.parent.worldToLocal(v)); c.root.updateMatrixWorld(true); for (const f of ['l', 'r']) c.pisada(f, 0, -h, 0); } }   // la rodilla se apoya, no se hunde
    if (coach) agarres(m, t, coach, c, U.x * K, lado); g.position.x = south ? -lado : lado; g.position.z = U.x * K; g.scale.z = -1; if (south) g.scale.x = -1; g.updateMatrixWorld(true); return true; };
  return { g, c, pone(m, t, south, coach) { const si = pone(m, t, south, coach); if (si && coach) suaviza(m.id, t, prep(m).T, [coach, c], g, x => { posar(coach, m, x, poseData(m, x, m.d[0], 0), 0); pone(m, x, south, coach); }); return si; } }; }
// Elementos de entrenamiento sobre la lona: soga para rolar, escalera de coordinación, aros que marcan los pasos y la cinta para correr y caminar
export function elementos(T, K) { const ro = new T.MeshStandardMaterial({ color: '#ff3b4e', roughness: 0.6 }), os = new T.MeshStandardMaterial({ color: '#2a2630', roughness: 0.5 }), C = {};
  const caja = (g, m, w, h, d, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); };
  const crea = m => { const g = new T.Group(), pr = m.prop, P = prep(m), J = t => { const q = poseAt(m, t); return joints(q.p, q.root); };
    if (pr.type === 'rope') { const y = (GROUND - J(0).hc[1] - 9) * K, x = -0.23; caja(g, ro, 0.022, 0.022, 5.6, x, y, 1.25); for (const z of [-1.55]) { caja(g, os, 0.05, y + 0.06, 0.05, x, (y + 0.06) / 2, z); caja(g, os, 0.34, 0.03, 0.34, x, 0.015, z); } }
    if (pr.type === 'ladder') { for (const x of [-0.26, 0.26]) caja(g, ro, 0.035, 0.012, 3.3, x, 0.006, 0); for (let z = -1.65; z <= 1.66; z += 0.33) caja(g, ro, 0.52, 0.012, 0.035, 0, 0.007, z); }
    if (pr.type === 'cinta') { const q = MARCHA[m.id], z0 = q.z, L = 1.7, gris = new T.MeshStandardMaterial({ color: '#15131a', roughness: 0.95 }), raya = new T.MeshStandardMaterial({ color: '#4a4654', roughness: 0.9 }), R = g.userData.rayas = [], paso = velCinta(q) * P.T / Math.max(1, Math.round(velCinta(q) * P.T / 0.3));
      caja(g, gris, 0.50, 0.004, L, 0, 0.003, z0); for (const x of [-0.29, 0.29]) { caja(g, os, 0.08, 0.036, L + 0.16, x, 0.018, z0); caja(g, ro, 0.012, 0.005, L + 0.10, x, 0.038, z0); } caja(g, os, 0.66, 0.08, 0.18, 0, 0.04, z0 + L / 2 + 0.09); caja(g, ro, 0.40, 0.010, 0.02, 0, 0.083, z0 + L / 2 + 0.09); caja(g, os, 0.66, 0.036, 0.08, 0, 0.018, z0 - L / 2 - 0.04);
      for (let i = 0; i < Math.floor(L / paso); i++) { caja(g, raya, 0.50, 0.002, 0.028, 0, 0.0062, z0); R.push(g.children[g.children.length - 1]); } const N = R.length * paso; g.userData.mueve = t => R.forEach((o, i) => { o.position.z = z0 + N / 2 - (((i * paso + velCinta(q) * t) % N) + N) % N; }); }
    if (pr.type === 'rings') for (const k of pr.at) { const L = J(P.times[k]).lF, r = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 0.008, 40, 1, true), ro), a = new T.Mesh(new T.CircleGeometry(0.17, 40), new T.MeshBasicMaterial({ color: '#ff3b4e', transparent: true, opacity: 0.4, depthWrite: false })); r.material.side = T.DoubleSide; for (const o of [r, a]) o.position.set(-(L.za + L.zt) / 2 * K, 0.006, (L.a[0] + L.to[0]) / 2 * K); a.rotation.x = -Math.PI / 2; g.add(r, a); }
    return g; };
  const G = new T.Group(); return { g: G, pone(m, south, t = 0) { for (const k in C) C[k].visible = false; if (m && m.prop) { (C[m.id] ||= (() => { const g = crea(m); G.add(g); return g; })()).visible = true; const u = C[m.id].userData; if (u.mueve) u.mueve(t); G.scale.x = south ? -1 : 1; } } }; }
// lo que acompaña al coach en esa técnica (compañero y elementos). Devuelve dónde queda el centro de la escena
function acompana(m, t, south) {
  if (m.prop && !S.el) { S.el = elementos(S.T, S.coach.RESTW.legLen / 84); S.sc.add(S.el.g); } if (S.el) S.el.pone(m, south, t);
  if (m.uke && !S.par && !S.parL) S.parL = pareja(S.T, S.base, S.sc).then(p => { S.par = p; }).catch(e => console.warn('compañero 3D:', e && e.message));
  const mx = S.mir.scale.x; if (m.uke && mx < 0) { S.mir.scale.x = 1; S.mir.updateMatrixWorld(true); } const si = !!(m.uke && S.par && S.par.pone(m, t, south, S.coach)); if (S.mir.scale.x !== mx) { S.mir.scale.x = mx; S.mir.updateMatrixWorld(true); } if (S.par) S.par.g.visible = si; if (!m.uke) return null;
  const z = S.coach.wpos(S.coach.bone('pelvis')).z; return (z + (si ? S.par.g.position.z : z + 0.9)) / 2; }
// Pies firmes: la punta de cada pie de apoyo queda clavada donde estaba en la guardia; el talón gira sobre ella. El pie que patea se suelta apenas despega y vuelve a clavarse al apoyar, levantado unos centímetros para no arrastrarse [pierna, despega, sin freno, llega, clavado], en segundos de la técnica
const PIE = [['l', 0.163, 0.35], ['r', -0.18, -0.377]], VUELA = { teep: ['l', 0.04, 0.09, 0.75, 0.81], check: ['l', 0.03, 0.09, 0.72, 0.8], sidekick: ['l', 0.07, 0.13, 0.74, 0.8], rkick: ['r', 0.09, 0.15, 0.68, 0.75], highkick: ['r', 0.1, 0.16, 0.73, 0.8], lowkick: ['r', 0.08, 0.14, 0.64, 0.7], knee: ['r', 0.22, 0.28, 0.74, 0.81], frontkick: ['r', 0.1, 0.16, 0.7, 0.77] };
function clava(c, id, t) { const V = VUELA[id], sube = (a, b) => t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) ** 2 : 0; for (const [s, x, z] of PIE) { const v = V && V[0] === s, w = v ? Math.max(1 - ss(V[1], V[2], t), ss(V[3], V[4], t)) : 1, y = v ? 0.045 * (sube(V[1] - 0.03, V[2] + 0.05) + sube(V[3] - 0.05, V[4] + 0.03)) : 0; if (w + y < 0.001) continue; const b = c.wpos(c.bone('ball_' + s)); c.pisada(s, (x - b.x) * w, y, (z - b.z) * w); } }
// Patadas de karate, kung fu y Krav Maga: el pie de apoyo se queda en el piso, el cuerpo pasa a cargar sobre él y la otra pierna sube en arco desde atrás, sin arrastrarse.
// [pie de apoyo x, z, alto al salir, alto al patear], [pie que patea z al salir, z con la rodilla arriba], cuánto avanza el cuerpo, alto del arco
const PATEA = { maegeri: [[0.14, 0.46, 0.02, 0.005], [-0.37, 0.52], 0.17, 0.17], kmgroin: [[0.135, 0.25, 0.012, 0.03], [-0.18, 0.42], 0.03, 0.09], dengtui: [[0.14, 0.30, 0.035, 0.005], [-0.21, 0.54], 0.22, 0.10] };
const ADEL = { maegeri: 0.22 };   // cuánto se corre la cámara hacia adelante para que entre el pie que patea
function apoya(c, id) { const [[x, z, y0, y1], [r0, r1], av, arco] = PATEA[id], w = n => c.wpos(c.bone(n)), L = w('ball_l'), R = w('ball_r'), p = cl((R.z - r0) / (r1 - r0), 0, 1), u = ss(0, 1, p);
  const pv = c.bone('pelvis'), q = w('pelvis'), dy = y0 + (y1 - y0) * u - L.y, dz = av * u; q.y += dy; q.z += dz; pv.position.copy(pv.parent.worldToLocal(q)); c.root.updateMatrixWorld(true);
  c.pisada('l', x - L.x, 0, z - L.z - dz); c.pisada('r', 0, -dy + arco * Math.sin(Math.PI * p ** 1.5), 0); }
function base(c, m, t, D, reloj) {
  const k = D.o.fight && (!S || S.clips) ? clipDe(m, t) : null;
  c.setHand(D.hand);
  if (k) { c.combina(k.n, k.t, reloj, k.w); clava(c, m.id, t); } else deDibujo(c, m, D); }
// pose que sale de las articulaciones del dibujo, con los retoques de cada técnica
function deDibujo(c, m, { J, o }) {
  c.jointsPose(J, o); c.handPose();
  if (o.camaron) c.camaron(...o.camaron);
  if (o.upa) c.upa(o.upa);
  if (PATEA[m.id]) apoya(c, m.id);
  if (m.id === 'grulla') c.pisada('r', 0, 0.07 * Math.sin(Math.PI * cl(c.wpos(c.bone('ball_r')).z / 0.36, 0, 1)), 0);
  for (const [f, ...a] of o.ajustes || []) c[f](...a);
  (o.palma || []).forEach((w, i) => c.palma(i ? 'r' : 'l', w)); }
// Pasos de verdad: entre una fase y la otra, el pie que cambia de lugar se levanta y da un paso (primero uno, después el otro) y el que no se mueve queda clavado; la cadera no salta en el camino.
// técnica: [la cadera va pareja de una fase a la otra, alto del paso, { fase: cuántos pasos da cada pie }]
const PASEA = { backtrip: [1, 0.07], doubleleg: [1, 0.07], singleleg: [1, 0.07], bodylock: [1, 0.06], osoto: [1, 0.07], podsechka: [1, 0.05], gongbu: [1, 0.07], roll: [1, 0.03], saludo: [0, 0.08, { 9: 2 }], perro: [0, 0.06], stepdrag: [1, 0.035], sprawl: [0, 0.10], guerrero: [0, 0.09], bridge: [0, 0] }, JUNTOS = { backtrip: [5], sprawl: [2, 5] };   // JUNTOS: fases en las que los dos pies se mueven a la vez (al arrodillarse, o al tirar las piernas atrás de un salto)
// Carrera y caminata sobre la cinta, y rodillas altas y talones al glúteo en el lugar: el pie apoya adelante, viaja hacia atrás a la misma velocidad que la cinta y despega de punta; en el aire vuelve por arriba.
// ap: segundos que cada pie está apoyado · de, a: dónde apoya y dónde despega, respecto de la cadera · cad: cadera [alto medio, cuánto sube y baja, segundo en que está más baja]
// giro: giro del pie en el apoyo [cuánto del apoyo, giro], punta hacia abajo positivo · vuelo: el pie en el aire [cuánto del vuelo, alto del tobillo, giro, cuánto va adelante o atrás] · des: segundos que ya lleva apoyado el izquierdo al empezar · rod: hacia dónde apunta la rodilla
const MARCHA = { run: { ap: 0.25, de: 0.27, a: -0.40, z: 0.10, cad: [0.945, 0.030, 0.12], giro: [[0, -0.12], [0.15, 0], [0.42, 0.04], [1, 0.95]], vuelo: [[0, 0, 0.95], [0.28, 0.46, 1.35], [0.5, 0.44, 0.85], [0.78, 0.22, 0.05], [1, 0, -0.12]] },
  walk: { ap: 0.68, de: 0.40, a: -0.44, z: 0.02, cad: [0.945, 0.013, 0.02], giro: [[0, -0.38], [0.16, 0], [0.5, 0], [1, 0.72]], vuelo: [[0, 0, 0.72], [0.3, 0.17, 0.62], [0.62, 0.12, 0], [1, 0, -0.38]] },
  highknees: { ap: 0.40, de: -0.07, a: -0.07, z: -0.26, des: 0.15, cad: [0.958, 0.012, 0.05], giro: [[0, 0.32], [0.3, 0.16], [0.7, 0.16], [1, 0.45]], vuelo: [[0, 0, 0.45, 0], [0.28, 0.33, 0.5, 0.17], [0.5, 0.53, 0.12, 0.33], [0.72, 0.36, 0.2, 0.22], [1, 0, 0.32, 0]] },
  buttkicks: { ap: 0.40, de: -0.05, a: -0.05, z: 0.15, des: 0.15, rod: -0.6, cad: [0.958, 0.012, 0.05], giro: [[0, 0.32], [0.3, 0.16], [0.7, 0.16], [1, 0.6]], vuelo: [[0, 0, 0.6, 0], [0.26, 0.46, 1.5, -0.27], [0.5, 0.84, 2.45, -0.19], [0.74, 0.46, 1.4, -0.24], [1, 0, 0.32, 0]] } };
const velCinta = q => (q.de - q.a) / q.ap;
// tobillo de un pie plano que se mueve con la cinta, girado sobre el talón (punta arriba) o sobre la punta (talón arriba)
function tobillo(z, g) { const [dy, dz] = g < 0 ? [0.066, 0.052] : [0.066, -0.130], c = Math.cos(g), s = Math.sin(g), Z = z - dz; return [0.010 + dy * c - dz * s, Z + dz * c + dy * s]; }
function marcha(c, m, t) { const q = MARCHA[m.id], T = prep(m).T, V = (a, b, d) => new c.T.Vector3(a, b, d), pv = c.bone('pelvis'), vz = velCinta(q), P = {}, L = c.RESTW.legLen * 0.985;
  for (const [f, l] of [['l', 1], ['r', -1]]) { const x = ((((l > 0 ? t : t + T / 2) + (q.des || 0)) % T) + T) % T; let y, z, g, piso = x <= q.ap;
    if (piso) { const u = x / q.ap; [g] = tramo(q.giro, u); [y, z] = tobillo(q.de - vz * x, g); }
    else { const D = T - q.ap, u = (x - q.ap) / D, A = tobillo(q.a, q.giro[q.giro.length - 1][1]), B = tobillo(q.de, q.giro[0][1]), K = q.vuelo.map((k, i, W) => [k[0], i === 0 ? A[0] : i === W.length - 1 ? B[0] : k[1], k[2], k[3] || 0]), v = tramo(K, u); [y, g] = v;
      const u2 = u * u, u3 = u2 * u, w = -vz * D * 0.8; z = (2 * u3 - 3 * u2 + 1) * A[1] + (u3 - 2 * u2 + u) * w + (3 * u2 - 2 * u3) * B[1] + (u3 - u2) * w + v[2]; }
    P[f] = { p: V(l * 0.115, y, z + q.z), g, piso, l }; }
  const h = V(0, q.cad[0] - q.cad[1] * Math.cos(4 * Math.PI * (t - q.cad[2]) / T), q.z), a = c.wpos(pv); for (const f of ['l', 'r']) if (P[f].piso) { const H = c.wpos(c.bone('thigh_' + f)).sub(a), d = P[f].p, r2 = L * L - (d.z - h.z - H.z) ** 2 - (d.x - H.x) ** 2; h.y = Math.min(h.y, d.y + Math.sqrt(Math.max(0.2, r2)) - H.y); }
  h.x = a.x; pv.position.copy(pv.parent.worldToLocal(h)); c.root.updateMatrixWorld(true);
  for (const f of ['l', 'r']) c.pisa(f, P[f].p, V(P[f].l * 0.06, q.rod ?? 0.45, 1), P[f].g, P[f].l * 0.06, 1); }
// Rolido: el cuerpo pasa por debajo de la soga y sube del otro lado, con los pies en su lugar
function cruza(c, m, t) { const L = [0, 0.5, 1, 1, 0.5, 0, 0], { k, u } = segAt(m, t), s = L[k - 1] + (L[k] - L[k - 1]) * u, pv = c.bone('pelvis'), q = c.wpos(pv), giro = 0.42 * s; if (s < 0.001) return; q.x -= 0.15 * s; pv.position.copy(pv.parent.worldToLocal(q)); c.root.updateMatrixWorld(true);
  const R = a => new c.T.Quaternion().setFromAxisAngle(new c.T.Vector3(0, 0, 1), a); for (const [n, a] of [['spine_01', 0.4], ['spine_02', 0.3], ['spine_03', 0.3], ['head', -0.45]]) { const b = c.bone(n); c.setWorld(b, R(giro * a).multiply(c.wq(b))); c.root.updateMatrixWorld(true); } }
// Levantada técnica: la mano de atrás y el pie de adelante quedan clavados mientras la cadera sube y la otra pierna pasa por debajo
const LEV = { q: [0, 1, 2, 3, 3, 1, 0], cad: [[0, 0.13, -0.31], [1, 0.33, -0.40], [1.5, 0.36, -0.40], [2, 0.60, -0.34], [3, 0.87, -0.22]], pie: [[0, 0.37, 0.65], [0.5, 0.40, 0.55], [1, 0.34, 0.42], [1.5, 0.15, -0.18], [1.8, 0.09, -0.50], [2, 0.02, -0.60], [3, 0.01, -0.57]], incl: [[0, -120], [1, -146], [1.5, -146], [2, -118], [3, -94]] };
const tramo = (L, x) => { let i = 1; while (i < L.length - 1 && x > L[i][0]) i++; const a = L[i - 1], b = L[i], u = cl((x - a[0]) / (b[0] - a[0]), 0, 1); return a.slice(1).map((v, j) => { const p = (q, r) => q && r ? (r[j + 1] - q[j + 1]) / (r[0] - q[0]) : 0, h = b[0] - a[0], ma = p(L[i - 2], b) * h, mb = p(a, L[i + 1]) * h, w = b[j + 1], u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * ma + (3 * u2 - 2 * u3) * w + (u3 - u2) * mb; }); };
const levQ = (m, t) => { const { k, u } = segAt(m, t); return LEV.q[k - 1] + (LEV.q[k] - LEV.q[k - 1]) * u; };
function levanta(c, m, t) { const x = levQ(m, t), V = (a, b, d) => new c.T.Vector3(a, b, d), w = n => c.wpos(c.bone(n)), [y, z] = tramo(LEV.cad, x), [fy, fz] = tramo(LEV.pie, x), pv = c.bone('pelvis'), bajo = ss(0.9, 1.5, x) * (1 - ss(1.6, 2.1, x)), mano = 1 - ss(1.55, 2.0, x);
  pv.position.copy(pv.parent.worldToLocal(V(0, y, z))); c.root.updateMatrixWorld(true);
  const lado = 0.32 * ss(0, 1, x) * (1 - ss(1.5, 2.2, x)), R = new c.T.Quaternion().setFromAxisAngle(new c.T.Vector3(0, 0, 1), lado * 0.5); for (const n of ['spine_01', 'spine_02']) { const b = c.bone(n); c.setWorld(b, R.clone().multiply(c.wq(b))); c.root.updateMatrixWorld(true); }
  let p = w('ball_l'); c.pisada('l', 0.15 - p.x, 0.012 - p.y, 0.37 - p.z);
  c.pisa('r', V(-0.15 - 0.10 * bajo, fy + 0.07, fz - 0.10), V(-0.10 - 1.1 * bajo, 0.45, 1 - 0.6 * bajo), x < 1 ? -0.5 : -0.5 + 1.1 * ss(1, 2, x), -0.12, 1);
  p = w('ball_r'); if (p.y < 0.012) c.pisada('r', 0, 0.012 - p.y, 0);
  if (mano > 0.01) c.agarra('r', { p: V(-0.26, 0.055, -0.74), y: V(-0.25, 0, -1), th: V(-1, 0, 0.2), pole: V(-0.5, 0.1, -1), c: 0.05 }, mano); }
// Burpee: los pies quedan clavados mientras baja a apoyar las manos y mientras se levanta; las manos, desde que tocan el piso hasta que los pies vuelven
const BUR = new WeakMap();
function burpi(c, m, t) { const U = prep(m).times, pv = c.bone('pelvis'), pie = () => ['l', 'r'].map(f => c.wpos(c.bone('ball_' + f)).z), corre = d => { const q = c.wpos(pv); q.z += d; pv.position.copy(pv.parent.worldToLocal(q)); c.root.updateMatrixWorld(true); };
  let K = BUR.get(c); if (!K) { const z = U.map(x => { base(c, m, x, poseData(m, x, 'fu'), 0); c.root.updateMatrixWorld(true); return pie(); }); BUR.set(c, K = { z0: (z[0][0] + z[0][1]) / 2, a: (z[1][0] + z[1][1]) / 2, l: z[0] }); base(c, m, t, poseData(m, t, 'fu'), 0); c.root.updateMatrixWorld(true); }
  if (t > U[3] && t < U[4]) { const h = 0.05 * Math.sin(Math.PI * (t - U[3]) / (U[4] - U[3])) ** 0.7; for (const f of ['l', 'r']) c.pisada(f, 0, h, 0); }
  const z = pie(), md = (z[0] + z[1]) / 2, piso = t < U[1] || (t >= U[4] && t < U[5]); corre(piso ? K.z0 - md : t < U[4] ? K.z0 - K.a : 0);
  ['l', 'r'].forEach((f, i) => { const d = piso ? K.z0 - (K.z0 - md) - z[i] : t >= U[5] ? K.z0 - K.l[i] : 0; if (d) c.pisada(f, 0, 0, d); }); }
// Ejercicios en el lugar: la cadera sigue un recorrido propio y las puntas de los pies no se mueven mientras están apoyadas. En los saltos se toma impulso, se despega de punta, se vuela lo que dura la caída y se frena con las rodillas
// cad: [momento, alto, z] de la cadera · tal: [momento, cuánto levanta el talón] · pie: [separación, giro, z del tobillo] · sale: alto de la cadera al despegar · fase: el momento es la fase y no el segundo · desde: segundo en que empieza a mandar
const SENTADO = [[0, 0.965, -0.05], [1, 0.585, -0.34], [2, 0.585, -0.34], [3, 0.965, -0.05], [4, 0.965, -0.05]], SITIO = { squat: { fase: 1, cad: SENTADO, pie: [0.185, 0.36, -0.05] }, sybreathsq: { fase: 1, cad: SENTADO, pie: [0.185, 0.36, -0.05] },
  hinge: { fase: 1, cad: [[0, 0.965, -0.05], [1, 0.905, -0.25], [2, 0.905, -0.25], [3, 0.965, -0.05], [4, 0.965, -0.05]], pie: [0.125, 0.10, -0.05] },
  jumpsquat: { cad: [[0, 0.965, -0.05], [0.3, 0.80, -0.20], [0.6, 0.585, -0.34], [0.72, 0.66, -0.30], [0.9, 1.035, -0.06], [0.985, 1.142, -0.05], [1.07, 1.177, -0.05], [1.155, 1.142, -0.05], [1.24, 1.035, -0.06], [1.33, 0.86, -0.15], [1.42, 0.78, -0.21], [1.6, 0.90, -0.11], [1.75, 0.965, -0.05], [1.9, 0.965, -0.05]], tal: [[0, 0], [0.72, 0], [0.9, 0.95], [1.07, 1], [1.24, 0.65], [1.34, 0.08], [1.42, 0], [1.9, 0]], pie: [0.185, 0.36, -0.05], sale: 1.035 },
  burpee: { desde: 1.4, cad: [[1.4, 0.44, -0.355], [1.6, 0.60, -0.31], [1.8, 0.84, -0.17], [1.93, 1.035, -0.08], [2.015, 1.142, -0.07], [2.1, 1.177, -0.07], [2.185, 1.142, -0.07], [2.27, 1.035, -0.08], [2.36, 0.87, -0.16], [2.45, 0.80, -0.20], [2.6, 0.92, -0.09], [2.7, 0.965, -0.05]], tal: [[1.4, 0], [1.78, 0], [1.93, 0.95], [2.1, 1], [2.27, 0.65], [2.37, 0.08], [2.45, 0], [2.7, 0]], pie: [0.13, 0.12, -0.08], sale: 1.035 } };
const recta = (L, x) => {
  let i = 1;
  while (i < L.length - 1 && x > L[i][0]) i++;
  const a = L[i - 1], b = L[i], u = cl((x - a[0]) / (b[0] - a[0]), 0, 1); return a.slice(1).map((v, j) => v + (b[j + 1] - v) * u); };
const cadera = (c, x, y, z) => { const pv = c.bone('pelvis'); pv.position.copy(pv.parent.worldToLocal(new c.T.Vector3(x, y, z))); c.root.updateMatrixWorld(true); };
function enSitio(c, m, t) { const q = SITIO[m.id], w = q.desde ? ss(q.desde, q.desde + 0.12, t) : 1;
  if (w < 0.001) return;
  const { k, u } = segAt(m, t), [y, z] = q.fase ? recta(q.cad, k - 1 + u) : tramo(q.cad, t), [g] = q.tal ? recta(q.tal, t) : [0], [an, gi, z0] = q.pie, [ty, tz] = tobillo(z0, g), v = Math.max(0, y - (q.sale || 9)), p = c.wpos(c.bone('pelvis'));
  cadera(c, p.x, p.y + (y - p.y) * w, p.z + (z - p.z) * w); for (const [f, l] of [['l', 1], ['r', -1]]) c.pisa(f, new c.T.Vector3(l * an, ty + v, tz), new c.T.Vector3(l * (Math.sin(gi) + 0.01), 0.15, Math.cos(gi)), g, l * gi, w); }
// Salto en un pie: carga la rodilla, vuela hasta la otra marca y frena doblando la pierna, con la cadera sobre el pie de apoyo [segundo, x, alto, z]
const SALTO = { cad: [[0, 0, 0.94, 0.04], [0.16, 0.07, 0.93, 0.09], [0.28, 0.08, 0.86, 0.10], [0.38, 0.08, 0.985, 0.15], [0.48, 0.08, 1.035, 0.29], [0.58, 0.08, 0.985, 0.42], [0.70, 0.08, 0.82, 0.43], [0.92, 0.08, 0.90, 0.42], [1.08, 0.08, 0.89, 0.42], [1.15, 0.08, 0.86, 0.42], [1.24, 0.08, 0.985, 0.37], [1.34, 0.08, 1.035, 0.24], [1.44, 0.08, 0.985, 0.11], [1.56, 0.08, 0.82, 0.10], [1.78, 0.08, 0.92, 0.10], [1.92, 0.04, 0.94, 0.06], [2.07, 0, 0.94, 0.04]],
  tal: [[0, 0.1], [0.27, 0.1], [0.38, 0.75], [0.48, 0.7], [0.58, 0.45], [0.68, 0.06], [1.13, 0.06], [1.24, 0.75], [1.34, 0.7], [1.44, 0.45], [1.54, 0.06], [1.8, 0.1], [2.07, 0.1]] };
function saltito(c, t) { const V = (a, b, d) => new c.T.Vector3(a, b, d), r0 = ss(0.04, 0.2, t) * (1 - ss(1.87, 2.05, t)), [x, y, z] = tramo(SALTO.cad, t), [g] = recta(SALTO.tal, t), v = Math.max(0, y - 0.985), av = 0.32 * (ss(0.36, 0.60, t) - ss(1.22, 1.46, t)), [ty, tz] = tobillo(0.13 + av, g);
  cadera(c, x, y, z); c.pisa('l', V(0.17, ty + v, tz), V(0.25, 0.15, 1), g, 0.15, 1); const p = c.wpos(c.bone('ball_r')); c.pisada('r', (-0.22 - p.x) * (1 - r0), (0.02 - p.y) * (1 - r0) + 0.07 * Math.sin(Math.PI * r0), (-0.19 - p.z) * (1 - r0)); }
// Escalera: los pies van y vienen en el lugar, en punta y adentro de un casillero, sin pisar los peldaños
function casillero(c, m, t) { const T = prep(m).T, a = Math.PI * t / T; cadera(c, 0, 0.955 + 0.010 * Math.cos(4 * a), -0.02); for (const [f, l] of [['l', 1], ['r', -1]]) { const s = l > 0 ? Math.sin(a) ** 2 : Math.cos(a) ** 2, h = Math.max(0, (s - 0.35) / 0.65), k = h * h * (3 - 2 * h), g = 0.30 + 0.25 * k, [y, z] = tobillo(0.03, g); c.pisa(f, new c.T.Vector3(l * 0.12, y + 0.10 * k, z), new c.T.Vector3(l * 0.2, 0.2, 1), g, l * 0.08, 1); } }
const CLAVES = new WeakMap();
// Caída hacia atrás: se agacha, rueda con la espalda sobre la lona y palmea con los dos brazos abiertos a unos 45 grados; después vuelve rodando
const CAE = { cad: [[0, 0.97, -0.08], [1, 0.37, -0.27], [2, 0.115, -0.47], [3, 0.105, -0.52]], incl: [[0, -90], [1, -52], [2, -114], [3, -189]], tob: [[0, 0.08, -0.08], [1, 0.085, -0.08], [1.8, 0.095, -0.08], [2.4, 0.30, 0.10], [3, 0.72, 0.02]], punta: [[0, 0], [1.6, 0], [2.4, -0.9], [3, -1.8]],
  mano: [[0, 0.05, 0.35, 0.94], [1, 0.05, 0.15, 1], [2, 0.08, 0.20, 1], [2.45, 0.30, 0.65, 0.72], [2.8, 0.62, 0.30, 0.70], [3, 0.70, -0.20, 0.70]] };
function caeQ(m, t) { const U = prep(m).times, s = (a, b) => cl((t - U[a]) / (U[b] - U[a]), 0, 1), e = s(1, 3); return t < U[1] ? ss(0, 1, s(0, 1)) : t < U[4] ? 1 + 2 * e * e * (1.6 - 0.6 * e) : t < U[6] ? 3 - 2 * ss(0, 1, s(4, 6)) : 1 - ss(0, 1, s(6, 7)); }
function cae(c, m, t) { const x = caeQ(m, t), V = (a, b, d) => new c.T.Vector3(a, b, d), w = n => c.wpos(c.bone(n)), [y, z] = tramo(CAE.cad, x), [ty, tz] = tramo(CAE.tob, x), [pu] = tramo(CAE.punta, x), pv = c.bone('pelvis');
  pv.position.copy(pv.parent.worldToLocal(V(0, y, z))); c.root.updateMatrixWorld(true);
  const suelo = 0.045, piso = ss(2.75, 3, x); for (const [s, l] of [['l', 1], ['r', -1]]) { c.pisa(s, V(l * 0.12, ty, tz), V(l * (0.12 + 0.1 * ss(0, 1, x)), 0.45, 1), pu, l * 0.12, 1);
    const d = V(...tramo(CAE.mano, x)).normalize(), S = w('upperarm_' + s), p = S.clone().addScaledVector(V(l * d.x, d.y, d.z), c.RESTW.armLen * 0.97); p.y = Math.max(suelo, p.y + (suelo - p.y) * piso); const f = p.clone().sub(S).normalize(); f.y *= 1 - piso;
    c.agarra(s, { p, y: f, th: V(-l * f.z, 0, l * f.x * l), pole: V(l, -0.6 * (1 - piso) + 0.3 * piso, 0), c: 0.05 }, 1); } }
const huella = c => { const v = n => c.wpos(c.bone(n)), rod = f => { const P = c.pierna(f).P; return P.length() < 0.09 ? new c.T.Vector3(0, 0.6, 1) : P; };   // con la pierna casi estirada, la rodilla mira al frente
  return { l: v('ball_l'), r: v('ball_r'), y: v('pelvis').y, P: { l: rod('l'), r: rod('r') } }; };
function claves(c, m, disc) {
  let K = CLAVES.get(c);
  if (!K) { K = {}; CLAVES.set(c, K); }
  if (!K[m.id]) {
    const H = prep(m).times.map(t => { base(c, m, t, poseData(m, t, disc), 0); c.root.updateMatrixWorld(true); return huella(c); }), f = HUELLA[m.id];
    K[m.id] = f ? H.map((h, i, L) => f(h, i, L, c)) : H; }
  return K[m.id]; }
// huellas retocadas: en el puente los pies no se mueven, y en la zancadilla la pierna de atrás se cruza por detrás de las del compañero
const HUELLA = { stepdrag: parejo, bridge: (h, i, L) => ({ ...h, l: L[0].l, r: L[0].r }), backtrip: (h, i, L, c) => (i === 3 || i === 4 ? { ...h, r: h.r.clone().add(new c.T.Vector3(-0.18, 0, 0)) } : h) };
// Paso y arrastre: cada pie se mueve una sola vez por vuelta, y mientras uno viaja el otro queda clavado
function parejo(h, i, L) { const V = (p, z) => { const q = p.clone(); q.z = z; q.y = 0.01; return q; }, a = L[0], b = L[2], l = i > 0 && i < 5, r = i > 1 && i < 4; return { ...h, y: L[2].y, l: V(a.l, l ? b.l.z : a.l.z), r: V(a.r, r ? b.r.z : a.r.z) }; }
function camina(c, m, t, K) { const [par, alto, N] = PASEA[m.id], { k, u } = segAt(m, t), U = prep(m).times, T = U[k] - U[k - 1] || 1e-6; pasea(c, K[k - 1], K[k], u, cl((t - U[k - 1]) / T, 0, 1), T, { par, alto, n: (N && N[k]) || 1, junto: (JUNTOS[m.id] || []).includes(k) }); }
// abre: pierna que pasa por abajo del cuerpo, con la rodilla hacia afuera a mitad de camino
// a, b: huellas al empezar y al terminar la fase; u, s: cuánto va de la fase, con y sin aceleración; T: cuánto dura; dx, dz: corrimiento del que se mueve entero
function pasea(c, a, b, u, s, T, { par, alto, n = 1, dx = 0, dz: cz = 0, abre, junto }) { const w = q => c.wpos(c.bone(q)), ease = x => x * x * (3 - 2 * x), piso = x => x.y < 0.13, uke = par === undefined; if (uke) par = ['l', 'r'].every(f => piso(a[f]) && piso(b[f]));
  if (par) { const pv = c.bone('pelvis'), q = w('pelvis'); q.y = a.y + (b.y - a.y) * u; pv.position.copy(pv.parent.worldToLocal(q)); c.root.updateMatrixWorld(true); }
  const d = f => Math.hypot(b[f].x - a[f].x, b[f].z - a[f].z), dz = b.l.z - a.l.z + b.r.z - a.r.z, da = { l: piso(a.l) && piso(b.l) && d('l') > 0.04, r: piso(a.r) && piso(b.r) && d('r') > 0.04 }, dos = da.l && da.r && !junto, primero = (a.l.z - a.r.z) * dz >= 0 ? 'l' : 'r';
  const lado = abre === 'l' ? 0.26 : -0.26;   // la pierna que se abre rodea la cadera por afuera
  for (const f of ['l', 'r']) { const p = w('ball_' + f); if (!(piso(a[f]) && piso(b[f]))) { if (p.y < 0.006) c.pisada(f, 0, 0.006 - p.y, 0); continue; }
    let q = u, y = 0; if (da[f]) { const an = Math.min(dos ? 0.5 : 1, (dos ? 0.45 : 0.55) * n / T), i0 = dos ? 0.5 - an : 0.5 - an / 2, L = dos ? 2 * an : an, x = cl((s - i0) / L, 0, 1) * n, j = Math.min(n - 1, Math.floor(x)), z = x - j, g = dos ? cl(f === primero ? z / 0.52 : (z - 0.48) / 0.52, 0, 1) : z;
      q = (j + ease(g)) / n; y = Math.min(abre === f ? 0.07 : alto, 0.025 + 0.12 * d(f) / n) * Math.sin(Math.PI * g); }
    const rodea = abre === f ? lado * Math.sin(Math.PI * q) : 0, rodilla = abre === f ? lado * 6.15 * Math.sin(Math.PI * u) : 0;
    c.pisada(f, a[f].x + (b[f].x - a[f].x) * q + dx - p.x + rodea, a[f].y + (b[f].y - a[f].y) * q + y - p.y, a[f].z + (b[f].z - a[f].z) * q + cz - p.z, par ? a.P[f].clone().normalize().lerp(b.P[f].clone().normalize(), u).add(new c.T.Vector3(rodilla, 0, 0)) : null); } }
export function posar(c, m, t, D, reloj) { posar0(c, m, t, D, reloj); if (SUAVE[m.id] && !m.uke) suaviza(m.id, t, prep(m).T, [c], null, x => posar0(c, m, x, poseData(m, x, m.d[0], 0), 0)); }
// movimiento propio de una técnica, encima de la pose base
const PROPIO = { burpee: burpi, hop: (c, m, t) => saltito(c, t), ladder: casillero, techstand: levanta, ukemi: cae };
function posar0(c, m, t, D, reloj) {
  const K = PASEA[m.id] && claves(c, m, D.disc);
  base(c, m, t, D, reloj);
  if (m.id === 'roll') cruza(c, m, t);
  if (K) camina(c, m, t, K);
  if (MARCHA[m.id]) marcha(c, m, t);
  if (PROPIO[m.id]) PROPIO[m.id](c, m, t);
  if (SITIO[m.id]) enSitio(c, m, t); }

// ---------- Dibujo ----------
const VH = 2.35, VW = 2.15, FOV = 26;   // lo que tiene que entrar en cada vista, en metros
let L = null, S = null, broken = false, host = null;
export const webgl2 = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };
export const status = () => broken ? 'no' : S ? 'listo' : L ? 'cargando' : 'espera';
// carga una sola vez, recién cuando hace falta
export function load(base = './3d/') {
  if (S || broken) return Promise.resolve(S); if (L) return L;
  if (!webgl2()) { broken = true; return Promise.resolve(null); }
  return (L = (async () => {
    const T = await import('./3d/three-lite.js'), { createCoach } = await import('./coach3d.js'), { createArena } = await import('./arena3d.js');
    const cv = document.createElement('canvas'); cv.className = 'c3d'; cv.setAttribute('aria-hidden', 'true');
    const R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.setScissorTest(true); R.autoClear = false;
    const sc = new T.Scene(); sc.background = new T.Color('#0d0b12'); const arena = await createArena(T, sc, { base, renderer: R }), coach = await createCoach(T, { base, face: FACE }), mir = new T.Group(); mir.add(coach.root); sc.add(mir);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); drop(); });
    const cams = [0, 1].map(() => new T.PerspectiveCamera(FOV, 1, 0.1, 40));
    coach.prepare().then(() => { if (S) { S.clips = true; S.bagKey = ''; } }).catch(e => console.warn('movimientos 3D:', e && e.message));
    return (S = { T, base, cv, R, sc, arena, coach, mir, cams, pr: Math.min(globalThis.devicePixelRatio || 1, 2), w: 0, h: 0, slow: 0, n: 0, last: 0, key: '', pose: null });
  })().catch(e => { console.warn('coach 3D:', e && e.message); broken = true; return null; })); }
let mask = 0; export const setMask = on => { mask = on ? CASCO : 0; };   // casco de gallo
// Fotos fijas de cada fase para la guía paso a paso, con el recorrido del golpe proyectado encima. Usa el mismo lienzo y lo deja como estaba.
export async function stills(m, disc, times, { yaw = 32, south = false, w = 320, h = 252 } = {}) {
  if (!supports(m, disc) || !(await load())) return null; south = espejo(m, south); if (m.uke) { acompana(m, 0, south); await S.parL; }
  const c = S.coach, T = S.T; if (S.bag) S.bag.g.visible = false; if (S.mask !== mask) S.mask = mask; await c.setMask(mask); if (broken) return null;
  const cam = new T.PerspectiveCamera(FOV, w / h, 0.1, 40), r = yaw * Math.PI / 180, d = Math.max(2.2 / 2, 2.5 / 2 / (w / h)) / Math.tan(FOV * Math.PI / 360);
  cam.position.set(-Math.cos(r) * d, 1.25, Math.sin(r) * d); cam.lookAt(new T.Vector3(0, 0.93, 0)); cam.updateMatrixWorld(true);
  const pose = t => { const D = poseData(m, t, disc); if (c.gear !== D.gear) c.setGear(D.gear); S.mir.scale.x = 1; S.mir.updateMatrixWorld(true); posar(c, m, t, D, 0.2); S.mir.scale.x = south ? -1 : 1; S.mir.updateMatrixWorld(true); };
  const ends = ['hand_l', 'hand_r', 'foot_l', 'foot_r'], at = n => { const v = c.wpos(c.bone(n)), q = v.clone().project(cam); return [v, (q.x + 1) / 2 * w, (1 - q.y) / 2 * h]; };
  S.R.setPixelRatio(1); S.R.setSize(w * 2, h * 2, false); S.R.shadowMap.autoUpdate = true; const out = [];
  try { times.forEach((t, i) => {
    let path = null;
    if (i) { const N = 10, tr = ends.map(() => []); for (let k = 0; k <= N; k++) { pose(times[i - 1] + (t - times[i - 1]) * k / N); ends.forEach((n, j) => tr[j].push(at(n))); }
      const far = tr.map(a => Math.hypot(a[N][1] - a[0][1], a[N][2] - a[0][2]) < w * 0.05 ? 0 : a[N][0].distanceTo(a[0][0])), j = far.indexOf(Math.max(...far)); if (far[j] > 0.16) { const p = [0, N / 2, N].map(k => [tr[j][k][1], tr[j][k][2]]); path = [p[0], [2 * p[1][0] - (p[0][0] + p[2][0]) / 2, 2 * p[1][1] - (p[0][1] + p[2][1]) / 2], p[2]]; } }
    pose(t); { let z = acompana(m, t, south); const k = z === null ? 1 : 1.18; if (z === null) z = ADEL[m.id] || 0; if (!i) { cam.position.set(-Math.cos(r) * d * k, 1.25, (z || 0) + Math.sin(r) * d * k); cam.lookAt(new T.Vector3(0, 0.93, z || 0)); cam.updateMatrixWorld(true); } } S.R.setViewport(0, 0, w * 2, h * 2); S.R.setScissor(0, 0, w * 2, h * 2); S.arena.update(cam, c); S.R.clear(); S.R.render(S.sc, cam); out.push({ src: S.cv.toDataURL('image/jpeg', 0.86), path, w, h }); }); }
  finally { S.w = 0; S.pose = null; if (host && S.again) S.again(); }
  return out; }
// Bolsa del tutorial: se mide dónde llega el golpe de esa técnica y se la cuelga ahí; cada vuelta del movimiento la golpea
const PT = (c, n) => n.startsWith('tibia') ? c.wpos(c.bone('calf' + n.slice(5))).lerp(c.wpos(c.bone('foot' + n.slice(5))), 0.5) : c.wpos(c.bone(n));
function bolsa(m, disc, t, south) {
  const n = FIGHT.includes(disc) && m.hits && conBolsa[m.id], c = S.coach; if (!n) { if (S.bag) S.bag.g.visible = false; S.bagKey = ''; S.bagOk = false; return; }
  if (!S.bag) { S.bag = createBolsa(S.T, S.base); S.sc.add(S.bag.g); S.imp = createImpacto(S.T); S.sc.add(S.imp.g); }
  const P = prep(m), th = P.times[m.hits[0].f], key = m.id + (south ? 's' : 'o');
  if (S.bagKey !== key) { S.bagKey = key; const D = (x) => { posar(c, m, x, poseData(m, x, disc), S.last); }; let bn = n; if (n === 'lowerarm') { D(th - 0.08); const a = ['l', 'r'].map(s => PT(c, 'lowerarm_' + s)); D(th); const b = ['l', 'r'].map((s, i) => PT(c, 'lowerarm_' + s).distanceTo(a[i])); bn = 'lowerarm_' + (b[0] > b[1] ? 'l' : 'r'); }
    if (/^(ball|tibia|calf)$/.test(n)) { D(th); bn = n + (PT(c, 'foot_l').y > PT(c, 'foot_r').y ? '_l' : '_r'); }   // la pierna que está en el aire
    D(th - 0.05); const a = PT(c, bn); D(th); const p = PT(c, bn), d = p.clone().sub(/^(hook|hook2|elbow|rkick|highkick)$/.test(m.id) ? a : c.wpos(c.bone('pelvis'))); d.y = 0; if (d.lengthSq() < 1e-6) d.set(0, 0, 1); d.normalize(); p.addScaledVector(d, /^(hand|ball)/.test(bn) ? 0.09 : 0.05); if (south) { p.x *= -1; d.x *= -1; } S.bagOk = S.bag.ubicar(p, d); S.imp.limpiar(); S.impP = p.clone().addScaledVector(d, 0.03); S.impD = d.clone(); S.bagT = t; }
  if (S.bagOk && S.bagT < th && t >= th && t - S.bagT < 0.3) { S.bag.golpe(S.last); if ((S.q ?? 1) > 0.6) S.imp.golpe(S.last, S.impP, S.impD); } S.bagT = t; S.bag.g.visible = S.bagOk; if (S.bagOk) S.bag.update(S.last);
}
export function drop() { broken = true; unmount(); }
export function unmount() { if (host) { host.classList.remove('is3d'); host = null; } if (S && S.cv.parentNode) S.cv.remove(); }
function size(el) { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return false; if (w !== S.w || h !== S.h || S.prNow !== S.pr) { S.w = w; S.h = h; S.prNow = S.pr; S.R.setPixelRatio(S.pr); S.R.setSize(w, h, false); } return true; }
// El: contenedor .split; yaws: ángulo de cámara de cada panel (0 = de costado, 90 = de frente). Devuelve true si dibujó.
export function draw(el, m, t, disc, { yaws = [32, 74], south = false, bag = false, now = performance.now() / 1000 } = {}) {
  if (!S || broken || !supports(m, disc)) { if (host === el) unmount(); return false; } south = espejo(m, south);
  if (host !== el) { unmount(); host = el; el.appendChild(S.cv); el.classList.add('is3d'); S.w = 0; S.last = 0; }
  if (!size(el)) return true;
  S.again = () => draw(el, m, t, disc, { yaws, south, bag, now });
  const dt = S.last ? now - S.last : 0; S.last = now;
  // si el teléfono no llega, primero saca público y efectos, después baja la resolución y si no alcanza vuelve al coach dibujado
  if (dt > 0 && dt < 0.5) { S.slow = S.slow * 0.95 + dt * 0.05; if (++S.n > 50) { if (S.slow > 0.030 && (S.q ?? 1) > 0.35) { S.q = (S.q ?? 1) > 0.6 ? 0.55 : 0.3; S.arena.setQuality(S.q); S.n = 0; } else if (S.slow > 0.034 && S.pr > 1) { S.pr = Math.max(1, S.pr - 0.35); S.n = 0; } else if (S.slow > 0.075) { S.n = 0; S.slowHits = (S.slowHits || 0) + 1; if (S.slowHits > 2) { drop(); return false; } } } }
  const c = S.coach, D = poseData(m, t, disc, now), bones = c.skel.bones, pel = c.bone('pelvis');
  const prev = S.pose;
  if (c.gear !== D.gear) c.setGear(D.gear); if (S.band !== disc) { S.band = disc; c.setBand(true); }
  if (S.mask !== mask) { S.mask = mask; c.setMask(mask); }
  S.mir.scale.x = 1; S.mir.updateMatrixWorld(true); if (bag) bolsa(m, disc, t, south); else if (S.bag) S.bag.g.visible = false; AHORA.ya = !!AHORA.fijo; posar(c, m, t, D, now);
  // suavizado de unos 25 ms entre cuadros: saca los tirones al cambiar de técnica o de fase sin atrasar el golpe
  if (prev && dt > 0 && dt < 0.5) { const w = 1 - Math.exp(-dt * (S.key === m.id ? 40 : 14)); if (S.key !== m.id && now - (S.keyT || 0) > 0.25) { S.keyT = now; S.nextKey = m.id; } if (S.nextKey === m.id && now - S.keyT > 0.2) S.key = m.id;
    bones.forEach((b, i) => { b.quaternion.copy(prev.q[i].slerp(b.quaternion, w)); }); pel.position.copy(prev.p.lerp(pel.position, w)); c.root.updateMatrixWorld(true); S.pose = prev; }
  else { S.key = m.id; S.pose = { q: bones.map(b => b.quaternion.clone()), p: pel.position.clone() }; }
  if (south) { S.mir.scale.x = -1; S.mir.updateMatrixWorld(true); }
  const zc = acompana(m, t, south); AHORA.ya = true;
  const n = yaws.length, gap = n > 1 ? 3 : 0, col = S.h > S.w * 1.15, pw = col ? S.w : (S.w - gap * (n - 1)) / n, ph = col ? (S.h - gap * (n - 1)) / n : S.h, a = pw / ph, tan = Math.tan(FOV * Math.PI / 360), d = Math.max(VH / 2 / tan, VW / 2 / (tan * a));
  yaws.forEach((y, i) => { if (bag && !i && !south && (m.id === 'hook' || m.id === 'elbow')) y = 180 - y; if (bag && !i && m.id === 'elbow2') y = 6; const r = y * Math.PI / 180,   // el codo ascendente se ve de perfil; el gancho y el codazo cruzan hacia la cámara: se los mira del otro lado para que la bolsa no tape
     cam = S.cams[i], cz = bag && S.bagOk && i === 0 ? cl(S.bag.g.position.z * 0.42, 0, 0.55) : ADEL[m.id] || 0; cam.aspect = a; cam.updateProjectionMatrix(); const zz = zc === null ? cz : zc, dd = Math.min(d * (zc !== null ? 1.16 : cz ? 1.08 : 1), 7.4); cam.position.set(-Math.cos(r) * dd, 1.25, zz + Math.sin(r) * dd); if (dd < d) cam.fov = 2 * Math.atan(tan * d / dd) * 180 / Math.PI; else cam.fov = FOV; cam.updateProjectionMatrix(); cam.lookAt(new S.T.Vector3(0, 0.98, zz));
    const x = col ? 0 : i * (pw + gap), yy = col ? (n - 1 - i) * (ph + gap) : 0; S.R.setViewport(x, yy, pw, ph); S.R.setScissor(x, yy, pw, ph); S.arena.update(cam, c); if (S.bag && bag) S.bag.g.visible = !!S.bagOk && i === 0; if (S.imp) { S.imp.g.visible = !!bag && !!S.bagOk && i === 0; if (S.imp.g.visible) S.imp.update(S.last, cam); } S.R.shadowMap.autoUpdate = i === 0; S.R.clear(); S.R.render(S.sc, cam); });
  return true; }
