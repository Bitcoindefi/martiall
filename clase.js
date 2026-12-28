// Clase con el coach: el instructor de Martiall explica un movimiento con su voz (ElevenLabs),
// lo muestra paso a paso en cámara lenta y a velocidad real. Los videos se graban con el coach 3D a partir de estos guiones.
import { M } from './moves.js';
import { STANCES } from './moves2.js';
import { joints, poseAt } from './coach.js';
import * as VO from './voice.js';

const esc = x => String(x ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };

// Cada clase: la voz (un mp3 con tiempos), los encuadres de la cámara, lo que hace el coach y lo que dice en los globos.
// Tiempos en segundos de la narración.
const SENT_PATADAS = [[0.0, 5.88], [6.16, 10.16], [10.64, 14.68], [14.8, 16.88], [17.28, 22.44], [22.56, 24.88], [25.2, 29.52], [29.55, 33.84], [33.92, 36.72], [36.8, 40.16], [40.2, 41.92]];

export const CLASES = {
  rkick: {
    id: 'rkick', tech: 'rkick', disc: 'mt', scene: 'ring', voice: 'clase-rkick', dur: 25,
    title: 'Patada circular', sub: 'Muay Thai · 4 pasos', endChips: ['GUARDIA', 'PIVOTE', 'IMPACTO'],
    cams: (() => {
      const WIDE = [-58, -130, 200, 355.6], UPPER = [-50, -125, 175, 311.1], FEET = [-30, -10, 150, 266.7], MID = [-55, -105, 195, 346.7], SHIN = [-38, -40, 140, 248.9], END = [-105, -150, 210, 373.3];
      return [[0, WIDE], [3.1, WIDE], [4.1, UPPER], [6.7, UPPER], [7.5, FEET], [10.8, FEET], [11.6, MID], [13.5, MID], [14.2, SHIN], [15.5, SHIN], [16.2, WIDE], [21.7, WIDE], [22.9, END], [25, END]];
    })(),
    // [desde, hasta, tiempo de la técnica al empezar, al terminar]: fuera de estos tramos, guardia
    moves: [[1.9, 2.8, 0, 0.9], [7.6, 9.6, 0, 0.17], [9.6, 11.4, 0.17, 0.17], [11.4, 13.4, 0.17, 0.32], [13.4, 15.8, 0.32, 0.32], [15.8, 17.4, 0.32, 0.9], [18.3, 19.2, 0, 0.9], [19.8, 20.7, 0, 0.9]],
    yaw: t => (t >= 19.5 && t < 21.6 ? 20 : 32 + 7 * Math.sin(t * 0.22)), pads: [[0, 'rkick']],
    steps: [[2.9, 6.6, '1 · Guardia'], [6.6, 10.7, '2 · Pivote'], [10.7, 15.5, '3 · Impacto'], [15.5, 17.85, '4 · Regreso']],
    says: [
      [-1, 1.95, '¿Tu patada circular no tiene fuerza?'], [2.0, 2.9, 'Mirá esto.'],
      [3.05, 6.6, 'Primero, guardia: manos arriba, cubriendo la cara.'],
      [6.8, 10.7, 'Subí a la punta del pie de apoyo y girá el talón hacia el objetivo.'],
      [10.85, 12.85, 'La cadera gira primero.'], [12.9, 15.5, 'Golpeá con la espinilla, no con el empeine.'],
      [15.6, 17.85, 'Y volvé a la guardia por el mismo camino.'],
      [17.9, 19.45, 'Ahora, todo junto.'], [19.55, 21.6, 'Practicala conmigo en Martiall.'],
    ],
    end: 21.6, practice: [['rkick', 'la patada circular']],
  },
};

// Clase de las tres circulares: los tiempos salen de las frases de la narración ([inicio, fin] de cada una)
function patadas(S) {
  const s = i => S[i][0], e = i => S[i][1];
  const WIDE = [-58, -130, 190, 337.8], UPPER = [-45, -117, 150, 266.7], KICK = [-55, -100, 195, 346.7], SHIN = [-40, -45, 150, 266.7], HIGH = [-60, -140, 215, 382.2], END = [-105, -150, 210, 373.3];
  const k0 = e(9) - 0.1, k1 = k0 + 1.15, k2 = k1 + 1.15, fin = k2 + 1.3;
  const cams = [[0, WIDE], [e(0), WIDE], [s(1) + 0.3, UPPER], [e(1), UPPER], [s(2) + 0.2, KICK], [e(3), KICK], [s(4) + 0.2, KICK], [s(5), KICK], [s(5) + 0.7, SHIN], [e(5), SHIN], [s(6) + 0.2, HIGH], [e(8), HIGH], [s(9) + 0.3, WIDE], [fin, WIDE], [fin + 1.2, END], [fin + 3.6, END]];
  const moves = [
    [s(2) + 0.6, e(2), 'lowkick', 0, 0.3], [e(2), e(3), 'lowkick', 0.3, 0.3], [e(3), e(3) + 0.6, 'lowkick', 0.3, 0.86],
    [s(4) + 0.6, e(4), 'rkick', 0, 0.32], [e(4), e(5), 'rkick', 0.32, 0.32], [e(5), e(5) + 0.6, 'rkick', 0.32, 0.9],
    [s(6) + 0.5, e(6), 'highkick', 0, 0.19], [e(6), s(7), 'highkick', 0.19, 0.19], [s(7), s(7) + 1.6, 'highkick', 0.19, 0.36], [s(7) + 1.6, s(8), 'highkick', 0.36, 0.36], [s(8), e(8), 'highkick', 0.36, 0.96],
    [k0, k0 + 0.86, 'lowkick', 0, 0.86], [k1, k1 + 0.9, 'rkick', 0, 0.9], [k2, k2 + 0.96, 'highkick', 0, 0.96],
  ];
  const T = ['Hoy aprendemos las tres patadas circulares del Muay Thai: low kick, middle kick y high kick.', 'Siempre arrancás igual: guardia arriba y el peso en el pie de adelante.', 'Low kick: girás la cadera y la espinilla baja en diagonal al muslo.', 'Como un hacha, cortando hacia abajo.', 'Middle kick: el mismo giro, pero la pierna sale casi recta, a la altura de las costillas.', 'Golpeá con la espinilla, no con el empeine.', 'High kick: girá todavía más el pie de apoyo, e inclinate hacia atrás.', 'La espinilla sube a la altura de la cabeza, y la mano de adelante te cubre la cara.', 'Y siempre volvés a la guardia por el mismo camino.', 'Ahora las tres seguidas: baja, media y alta.', 'Practicalas conmigo en Martiall.'];
  const says = T.map((x, i) => [i ? s(i) - 0.08 : -1, i < T.length - 1 ? s(i + 1) - 0.12 : Math.max(e(i) + 0.4, fin - 0.2), x]);
  return {
    id: 'patadas', tech: 'rkick', disc: 'mt', scene: 'ring', voice: 'clase-patadas', dur: fin + 3.6,
    title: 'Low, middle y high kick', sub: 'Muay Thai · las tres circulares',
    cams, moves,
    // la cámara gira despacio alrededor de los dos para que se lea la profundidad; en cada impacto congelado se abre casi de costado
    yaw: t => { const orb = (a, b) => (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0), o = Math.max(orb(e(2), e(3) + 0.6), orb(e(4), e(5) + 0.6), orb(s(7) + 1.6, s(8) + 0.4));
      return (t >= k0 - 0.3 && t < fin ? 24 : 32 + 7 * Math.sin(t * 0.22)) * (1 - o) + 8 * o; },
    pads: [[0, 'rkick'], [s(2) - 0.4, 'lowkick'], [s(4) - 0.4, 'rkick'], [s(6) - 0.4, 'highkick'], [k0 - 0.4, 'lowkick'], [k1 - 0.35, 'rkick'], [k2 - 0.35, 'highkick'], [fin, 'rkick']],
    endChips: ['LOW KICK', 'MIDDLE KICK', 'HIGH KICK'], endSub: 'Clase con el coach · Muay Thai', endCta: 'Practicalas en martiall.vercel.app',
    steps: [[s(2), e(3) + 0.3, 'Low kick'], [s(4), e(5) + 0.3, 'Middle kick'], [s(6), e(8), 'High kick'], [k0 - 0.2, fin, '3 seguidas']],
    says, end: fin,
    practice: [['lowkick', 'low kick'], ['rkick', 'middle kick'], ['highkick', 'high kick']],
  };
}
CLASES.patadas = patadas(SENT_PATADAS);

// ---------- utilidades para las clases nuevas ----------
// Una técnica local hecha de poses clave: [segundo en que llega, pose, duración de la transición]
function seqTech(id, keys, T) {
  const f = [{ p: keys[0][1] }]; let t = 0;
  for (let i = 1; i < keys.length; i++) {
    const [tk, p, d = 0.45] = keys[i], st = Math.max(t, tk - d);
    if (st > t + 0.001) f.push({ p: f[f.length - 1].p, d: st - t });
    f.push({ p, d: Math.max(0.05, tk - st) }); t = tk;
  }
  if (T > t) f.push({ p: f[f.length - 1].p, d: T - t });
  return { id, n: id, d: ['bx'], f, pl: null, fx: null, hits: [] };
}
const yawKeys = (Y, b = 0.9) => t => { let v = Y[0][1]; for (let i = 1; i < Y.length; i++) { const [tk, y] = Y[i]; if (t >= tk - b) v += (y - Y[i - 1][1]) * ease((t - tk + b) / b); } return v; };
const markList = MK => t => { for (const [a, b, side] of MK) if (t > a - 0.3 && t < b + 0.3) return [side, clamp((t - a + 0.3) / 0.3) * clamp((b + 0.3 - t) / 0.3)]; return null; };
const ramps = (L, t) => L.reduce((s, [a, b, v]) => s + v * (t <= a ? 0 : t >= b ? 1 : ease((t - a) / (b - a))), 0);
const sayList = (T, S, fin) => T.map((x, i) => [i ? S[i][0] - 0.08 : -1, i < T.length - 1 ? S[i + 1][0] - 0.12 : Math.max(S[i][1] + 0.4, fin - 0.2), x]);
const ST = STANCES, G0 = ST.GUARD;
// encuadres del coach solo (centrado en x = 0): todo el cuerpo, medio, piernas y manos
const SOLO = { BODY: [-72, -22, 144, 256], WIDE: [-100, -150, 200, 355.6], MID: [-82, -90, 164, 291.6], LEGS: [-58, 50, 116, 206.2], UPPER: [-62, -78, 124, 220.4], END: [-112, -165, 224, 398.2] };

// ---------- Clase: guardias de Muay Thai, boxeo y MMA (y ortodoxa / zurda) ----------
const SENT_GUARDIAS = [[0.0, 5.52], [5.92, 7.76], [8.08, 11.84], [12.08, 16.0], [16.48, 20.64], [20.88, 26.4], [26.44, 29.84], [30.32, 33.8], [33.92, 38.56], [39.04, 43.64], [43.76, 48.16], [48.4, 49.2], [49.44, 51.2]];
function guardias(S) {
  const s = i => S[i][0], e = i => S[i][1], fin = e(12) + 0.4, { WIDE, MID, BODY, UPPER, END } = SOLO;
  const keys = [[0, G0], [s(2) + 0.3, G0], [s(3) + 0.9, ST.SWG, 0.7], [s(4) - 0.1, ST.MTG, 0.6], [s(7) + 0.2, ST.BXG, 0.6], [s(9) + 0.2, ST.MMG, 0.6],
    [s(11) + 0.3, ST.MTG, 0.4], [s(11) + 1.1, ST.BXG, 0.4], [s(12) + 0.4, ST.MMG, 0.4], [fin - 0.2, G0, 0.5]];
  const seq = seqTech('g-seq', keys, fin + 4);
  const cams = [[0, WIDE], [e(0), WIDE], [s(1) + 0.3, BODY], [e(3), BODY], [s(4) + 0.3, MID], [e(4), MID], [s(5) + 0.3, BODY], [e(5), BODY], [s(6) + 0.3, UPPER], [e(6), UPPER],
    [s(7) + 0.3, MID], [e(7), MID], [s(8) + 0.3, UPPER], [e(8), UPPER], [s(9) + 0.3, MID], [e(9), MID], [s(10) + 0.3, UPPER], [e(10), UPPER], [s(11) + 0.2, WIDE], [fin, WIDE], [fin + 1.2, END], [fin + 3.6, END]];
  // de frente se ve si la cadera mira al rival (Muay Thai) o se pone de perfil (boxeo); de costado, el peso y la altura
  const Y = [[0, 30], [s(1), 30], [s(2), 38], [s(4), 72], [s(5), 22], [s(6), 45], [s(7), 74], [s(8), 24], [s(9), 40], [s(10), 58], [s(11), 32], [fin + 4, 32]];
  const yaw = yawKeys(Y);
  const T = ['Hoy aprendemos las guardias: cómo pararte para pelear en Muay Thai, en boxeo y en MMA.', 'Primero, qué pie va adelante.', 'Si sos diestro, adelante va el izquierdo: es la guardia ortodoxa.', 'Si sos zurdo, al revés: el derecho adelante, la guardia zurda.',
    'Guardia de Muay Thai: alta y de frente, con la cadera mirando al rival.', 'El peso casi todo atrás y el pie de adelante liviano, listo para chequear o tirar el teep.', 'Las manos altas, a la altura de la frente, y los codos cerrados.',
    'Guardia de boxeo: más de perfil, para ofrecer menos blanco.', 'El peso repartido, en la punta de los pies, el mentón abajo y las manos en la cara.', 'Guardia de MMA: más baja y más abierta, con las rodillas flexionadas.',
    'Las manos un poco adelante y abiertas, para frenar golpes y defender derribos.', 'Probá las tres.', 'Practicalas conmigo en Martiall.'];
  return {
    id: 'guardias', tech: 'gbx', disc: 'bx', scene: 'ring', voice: 'clase-guardias', dur: fin + 3.6, partner: false, local: { 'g-seq': seq },
    title: 'Guardias: Muay Thai, boxeo y MMA', sub: 'Las tres guardias y la zurda',
    cams, moves: [[-1, fin + 5, 'g-seq', 0, fin + 6]], yaw, mark: markList([[s(2) + 0.3, s(3) + 0.5, 'lF'], [s(3) + 1.0, s(4) - 0.4, 'lN'], [s(5) + 0.4, e(5), 'lF']]),
    endChips: ['MUAY THAI', 'BOXEO', 'MMA'], endSub: 'Clase con el coach · Guardias', endCta: 'Practicalas en martiall.vercel.app',
    steps: [[s(2), s(3) + 0.6, 'Ortodoxa'], [s(3) + 0.6, s(4), 'Zurda'], [s(4), s(7), 'Muay Thai'], [s(7), s(9), 'Boxeo'], [s(9), s(11), 'MMA']],
    says: sayList(T, S, fin), end: fin,
    practice: [['gmt', 'guardia de Muay Thai'], ['gbx', 'guardia de boxeo'], ['gmm', 'guardia de MMA'], ['zurda', 'guardia zurda']],
  };
}
CLASES.guardias = guardias(SENT_GUARDIAS);

// ---------- Clase: desplazamientos (adelante, atrás, costados y pivote) ----------
const SENT_PASOS = [[0.0, 5.68], [6.16, 10.88], [10.96, 15.6], [15.68, 19.92], [20.24, 22.48], [22.8, 24.64], [25.04, 29.36], [29.39, 34.48], [34.64, 37.44], [37.6, 41.36], [41.4, 43.52]];
function pasos(S) {
  const s = i => S[i][0], e = i => S[i][1], fin = e(10) + 0.4, { WIDE, MID, BODY, END } = SOLO;
  const footOf = (p, side) => { const J = joints(p, [0, 0]), L = J[side]; return [(L.a[0] + L.to[0]) / 2, (L.za + L.zt) / 2]; };
  // poses de cada paso: el pie que sale primero se estira hacia donde vas; el otro lo sigue (se arrastra) mientras el cuerpo se traslada
  const FWD = { ...G0, lF: [46, 100, 0] }, BCK = { ...G0, lN: [134, 100, 14] }, LFT = { ...G0, ab: { lF: 24 } }, RGT = { ...G0, ab: { lN: 24 } }, PIV = { ...G0, lF: [74, 94, 32] };
  const dF = footOf(FWD, 'lF')[0] - footOf(G0, 'lF')[0], dB = footOf(BCK, 'lN')[0] - footOf(G0, 'lN')[0];
  const dL = footOf(LFT, 'lF')[1] - footOf(G0, 'lF')[1], dR = footOf(RGT, 'lN')[1] - footOf(G0, 'lN')[1];
  const keys = [[0, G0]], X = [], Z = [];
  const step = (t0, pose, list, dist) => { keys.push([t0 + 0.2, pose, 0.2], [t0 + 0.46, G0, 0.2]); list.push([t0 + 0.26, t0 + 0.46, dist]); };
  [s(2) + 1.3, s(2) + 2.5].forEach(t => step(t, FWD, X, dF)); [s(3) + 1.6, s(3) + 2.8].forEach(t => step(t, BCK, X, dB));
  [s(4) + 0.6, s(4) + 1.4].forEach(t => step(t, LFT, Z, dL)); [s(5) + 0.4, s(5) + 1.1].forEach(t => step(t, RGT, Z, dR));
  [s(6) + 0.9, s(6) + 2.6].forEach(t => step(t, FWD, X, dF)); [s(6) + 1.7, s(6) + 3.4].forEach(t => step(t, BCK, X, dB));
  [s(9) + 0.6, s(9) + 1.4].forEach(t => step(t, FWD, X, dF)); [s(9) + 2.0, s(9) + 2.8].forEach(t => step(t, BCK, X, dB));
  // pivote: sube a la punta del pie de adelante, gira ~55° y el pie de atrás barre; luego vuelve
  const p0 = 32.62, p1 = p0 + 0.85, q0 = s(8) + 1.0, q1 = q0 + 0.75, TURN = 55;
  keys.push([s(7) + 1.4, PIV, 0.4], [q1 + 0.3, G0, 0.4]); keys.sort((a, b) => a[0] - b[0]);
  const seq = seqTech('p-seq', keys, fin + 4);
  const turn = t => TURN * (t <= p0 ? 0 : t < p1 ? ease((t - p0) / (p1 - p0)) : t < q0 ? 1 : t < q1 ? 1 - ease((t - q0) / (q1 - q0)) : 0);
  // el pie de adelante queda clavado mientras gira el cuerpo: se compensa la posición del coach
  const q = poseAt(seq, p0 - 0.05), JJ = joints(q.p, q.root), FT = [(JJ.lF.a[0] + JJ.lF.to[0]) / 2, (JJ.lF.za + JJ.lF.zt) / 2];
  const piv = (t, ox, oz) => { const r = turn(t) * Math.PI / 180; if (!r) return [ox, oz]; const wx = FT[0] + ox, wz = FT[1] + oz, c0 = Math.cos(r), s0 = Math.sin(r); return [wx * c0 + wz * s0 - FT[0], -wx * s0 + wz * c0 - FT[1]]; };
  const cams = [[0, WIDE], [e(0), WIDE], [s(1) + 0.3, MID], [e(1), MID], [s(2) + 0.2, BODY], [e(3), BODY], [s(4) - 0.1, MID], [e(5), MID], [s(6) + 0.2, BODY], [e(8), BODY], [s(9) + 0.2, MID], [e(9), MID], [s(10), WIDE], [fin, WIDE], [fin + 1.2, END], [fin + 3.6, END]];
  const Y = [[0, 30], [s(2), 30], [s(4) - 0.3, 72], [s(6), 32], [s(7), 36], [s(9), 30], [s(10), 30], [fin + 4, 30]];
  const yaw = yawKeys(Y, 0.8);
  const T = ['Hoy aprendemos a movernos en guardia: adelante, atrás, a los costados y el pivote.', 'La regla de oro: se mueve primero el pie que está más cerca de donde querés ir.', 'Para avanzar, sale el pie de adelante con un paso corto, y el de atrás lo sigue.',
    'Para retroceder, al revés: primero el pie de atrás, después el de adelante.', 'Hacia la izquierda, primero el pie izquierdo.', 'Hacia la derecha, primero el derecho.', 'Nunca cruces ni juntes los pies: perdés la base y el equilibrio.',
    'Y el pivote: apoyado en la punta del pie de adelante, girá y barré con el de atrás.', 'Así cambiás el ángulo y salís de la línea del rival.', 'Pasos cortos, manos arriba, y siempre volvés a tu guardia.', 'Practicalos conmigo en Martiall.'];
  return {
    id: 'pasos', tech: 'stepdrag', disc: 'bx', scene: 'ring', voice: 'clase-pasos', dur: fin + 3.6, partner: false, local: { 'p-seq': seq },
    title: 'Desplazamientos', sub: 'Adelante, atrás, costados y pivote',
    cams, moves: [[-1, fin + 5, 'p-seq', 0, fin + 6]], yaw, turn,
    mark: markList([[s(2) + 0.9, e(2), 'lF'], [s(3) + 1.2, e(3), 'lN'], [s(4) + 0.2, e(4), 'lF'], [s(5) + 0.1, e(5), 'lN'], [s(7) + 1.0, e(8) - 0.4, 'lF']]),
    ox: t => piv(t, ramps(X, t), ramps(Z, t))[0], oz: t => piv(t, ramps(X, t), ramps(Z, t))[1],
    endChips: ['ADELANTE', 'ATRÁS', 'LADOS', 'PIVOTE'], endSub: 'Clase con el coach · Desplazamientos', endCta: 'Practicalos en martiall.vercel.app',
    steps: [[s(2), s(3), 'Adelante'], [s(3), s(4), 'Atrás'], [s(4), s(5), 'Izquierda'], [s(5), s(6), 'Derecha'], [s(7), e(8), 'Pivote']],
    says: sayList(T, S, fin), end: fin,
    practice: [['stepdrag', 'paso y arrastre'], ['gbx', 'guardia de boxeo']],
  };
}
CLASES.pasos = pasos(SENT_PASOS);

// ---------- Clase: jab, directo y gancho contra los focos ----------
const SENT_GOLPES = [[0.0, 5.24], [5.44, 7.68], [8.08, 12.96], [13.04, 16.24], [16.48, 20.56], [20.64, 24.08], [24.56, 28.32], [28.36, 31.6], [32.0, 35.36], [35.44, 36.96], [37.0, 38.8]];
function golpes(S) {
  const s = i => S[i][0], e = i => S[i][1], fin = e(10) + 0.4;
  const WIDE = [-50, -130, 190, 337.8], UPPER = [-30, -95, 165, 293.3], PUNCH = [-18, -70, 150, 266.7], END = [-100, -150, 210, 373.3];
  const I = { jab: 0.17, cross: 0.2, hook: 0.2 }, R = { jab: 0.77, cross: 0.83, hook: 0.83 };
  // golpe a velocidad real que impacta en el segundo `at`; golpe lento: llega al impacto en `a..b`, lo sostiene y vuelve
  const real = (id, at) => [at - I[id], at - I[id] + R[id], id, 0, R[id]];
  const slow = (id, a, b, hold) => [[a, b, id, 0, I[id]], [b, b + hold, id, I[id], I[id]], [b + hold, b + hold + 0.7, id, I[id], R[id]]];
  const moves = [
    ...slow('jab', s(2) + 0.9, s(2) + 2.4, 1.2), real('jab', e(2) - 0.2), real('jab', s(3) + 1.0), real('jab', s(3) + 1.45),
    ...slow('cross', s(4) + 1.0, s(4) + 2.6, 1.0), real('cross', s(5) + 1.2), real('cross', s(5) + 2.4),
    ...slow('hook', s(6) + 1.0, s(6) + 2.6, 0.9), real('hook', 29.98), real('hook', 31.1),
    real('jab', 33.58), real('cross', 34.2), real('hook', 34.84),
  ];
  const yaw = t => { const orb = (a, b) => (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0), o = Math.max(orb(s(2) + 2.2, s(2) + 3.8), orb(s(4) + 2.4, s(4) + 3.8), orb(s(6) + 2.4, s(6) + 3.7));
    return (32 + 6 * Math.sin(t * 0.22)) * (1 - o) + 10 * o; };
  const cams = [[0, WIDE], [e(0), WIDE], [s(1) + 0.3, UPPER], [e(1), UPPER], [s(2) + 0.3, PUNCH], [e(3), PUNCH], [s(4) + 0.3, PUNCH], [e(5), PUNCH], [s(6) + 0.3, PUNCH], [e(7), PUNCH], [s(8) + 0.1, UPPER], [e(9), UPPER], [s(10), WIDE], [fin, WIDE], [fin + 1.2, END], [fin + 3.6, END]];
  const pads = [[0, 'jab'], [s(4) - 0.5, 'cross'], [s(6) - 0.5, 'hook'], [s(8) + 0.2, 'jab'], [34.0, 'cross'], [34.62, 'hook'], [35.6, 'jab']];
  const T = ['Hoy aprendemos los tres golpes básicos con las manos: jab, directo y gancho.', 'Arrancás en guardia, con las manos en la cara.', 'El jab: la mano de adelante sale recta y rápida, y el puño gira al final.', 'Es el golpe que mide la distancia y abre todo lo demás.',
    'El directo: la mano de atrás, con el giro de la cadera y del pie trasero.', 'Es tu golpe de potencia: el cuerpo entero va detrás del puño.', 'El gancho: la mano de adelante, con el codo a la altura del hombro.', 'Girá el pie y la cadera, y golpeá de costado, corto.',
    'Ahora la combinación: jab, directo, gancho.', 'Siempre volvés a la guardia.', 'Practicalos conmigo en Martiall.'];
  return {
    id: 'golpes', tech: 'jab', disc: 'bx', scene: 'ring', voice: 'clase-golpes', dur: fin + 3.6,
    title: 'Jab, directo y gancho', sub: 'Los tres golpes básicos, contra un rival',
    cams, moves, yaw, pads,
    endChips: ['JAB', 'DIRECTO', 'GANCHO'], endSub: 'Clase con el coach · Golpes', endCta: 'Practicalos en martiall.vercel.app',
    steps: [[s(2), s(4), 'Jab'], [s(4), s(6), 'Directo'], [s(6), s(8), 'Gancho'], [s(8), e(8) + 0.3, '1 · 2 · 3']],
    says: sayList(T, S, fin), end: fin,
    practice: [['jab', 'jab'], ['cross', 'directo'], ['hook', 'gancho']],
  };
}
CLASES.golpes = golpes(SENT_GOLPES);

// ---------- utilidades para clases con cortes de cámara ----------
// keys: [segundo, encuadre, corte?]: con corte, la cámara salta; sin corte, viaja desde el encuadre anterior
const camSeq = (keys, fin) => { const L = []; keys.forEach(([t, A, cut], i) => { if (i && cut) L.push([t - 0.02, L[L.length - 1][1]]); else if (i) L.push([t - 0.9, L[L.length - 1][1]]); L.push([t, A]); }); L.push([fin, L[L.length - 1][1]], [fin + 1.2, SOLO.END], [fin + 3.6, SOLO.END]); return L; };
// giro de cámara: [segundo, grados, segundos de transición (0 = corte)]
const yawSeq = Y => t => { let v = Y[0][1]; for (let i = 1; i < Y.length; i++) { const [tk, y, b = 0.9] = Y[i], d = y - Y[i - 1][1]; if (!b) { if (t >= tk) v += d; } else if (t >= tk - b) v += d * ease((t - tk + b) / b); } return v; };
const noFx = ids => Object.fromEntries(ids.map(id => [id, { ...M[id], fx: null }]));
const FLOOR = [-100, -118, 200, 355.6];

// ---------- Clase: calistenia (sentadilla, flexión y plancha), en el gimnasio ----------
const SENT_CALI = [[0.0, 4.64], [5.12, 9.6], [9.64, 14.24], [14.32, 18.96], [19.0, 23.84], [23.95, 25.92], [25.96, 28.56], [28.68, 31.2], [31.24, 36.56], [36.6, 39.6], [39.64, 41.36]];
function calistenia(S) {
  const s = i => S[i][0], e = i => S[i][1], fin = e(10) + 0.4, { WIDE, MID } = SOLO;
  const moves = [[-1, s(2) + 0.6, 'squat', 0, 0], [s(2) + 0.6, s(2) + 3.4, 'squat', 0, 0.9], [s(2) + 3.4, s(3) + 1.2, 'squat', 0.9, 0.9], [s(3) + 1.2, s(3) + 2.6, 'squat', 1.05, 2.1], [s(3) + 2.6, s(4) - 0.05, 'squat', 0, 2.1],
    [s(4), s(5) + 0.3, 'pushup', 0, 0], [s(5) + 0.3, s(6) + 1.5, 'pushup', 0, 0.9], [s(6) + 1.5, s(7) + 0.05, 'pushup', 0.9, 1.05], [s(7) + 0.05, s(7) + 1.0, 'pushup', 1.05, 2.05], [s(7) + 1.0, s(8) - 0.05, 'pushup', 0, 2.05],
    [s(8), s(10), 'plank', 0, 0], [s(10), fin + 5, 'squat', 0, 0]];
  const cams = camSeq([[0, WIDE], [s(1), MID], [s(2), MID], [s(4), FLOOR, 1], [s(8), FLOOR, 1], [s(10), WIDE, 1]], fin);
  const yaw = yawSeq([[0, 32], [s(1), 70], [s(2), 18], [s(3) + 2.6, 34], [s(4), 16, 0], [s(7), 26], [s(8), 14, 0], [s(9), 46, 3], [s(10), 32, 0]]);
  const T = ['Hoy entrenamos la base de la calistenia: sentadilla, flexión y plancha.', 'La sentadilla: pies al ancho de los hombros y las puntas un poco hacia afuera.', 'Llevá la cadera atrás y abajo, como para sentarte, con los talones apoyados.', 'Bajá hasta que el muslo quede paralelo al piso, y subí empujando el suelo.',
    'La flexión: manos un poco más abiertas que los hombros, y el cuerpo en línea recta.', 'Codos a unos 45 grados.', 'Bajá hasta casi tocar el piso con el pecho.', 'Empujá fuerte, sin hundir la cadera.', 'La plancha: antebrazos debajo de los hombros, en línea recta de la cabeza a los talones.', 'Apretá glúteos y abdomen, y respirá con calma.', 'Practicalas conmigo en Martiall.'];
  return {
    id: 'calistenia', tech: 'squat', disc: 'ca', room: 'gym', voice: 'clase-calistenia', dur: fin + 3.6, partner: false, local: noFx(['squat', 'pushup', 'plank']),
    title: 'Sentadilla, flexión y plancha', sub: 'La base de la calistenia', cams, moves, yaw,
    mark: markList([[s(1) + 0.3, e(1), 'lF']]),
    endChips: ['SENTADILLA', 'FLEXIÓN', 'PLANCHA'], endSub: 'Clase con el coach · Calistenia', endCta: 'Practicalas en martiall.vercel.app',
    steps: [[s(1), s(4), 'Sentadilla'], [s(4), s(8), 'Flexión'], [s(8), s(10), 'Plancha']],
    says: sayList(T, S, fin), end: fin, practice: [['squat', 'sentadilla'], ['pushup', 'flexión'], ['plank', 'plancha']],
  };
}
CLASES.calistenia = calistenia(SENT_CALI);

// ---------- Clase: yoga (perro boca abajo, guerrero I, árbol y cobra), en el estudio ----------
const SENT_YOGA = [[0.0, 6.16], [6.64, 11.76], [12.0, 15.44], [15.92, 20.32], [20.56, 22.04], [22.16, 26.04], [26.32, 29.92], [29.96, 34.32], [34.8, 39.6], [39.68, 43.44], [43.52, 45.6], [45.64, 47.68]];
function yoga(S) {
  const s = i => S[i][0], e = i => S[i][1], fin = e(11) + 0.4, { WIDE, MID } = SOLO, YF = [-138, -150, 240, 426.7];
  const moves = [[-1, s(1), 'guerrero', 0, 0],
    [s(1), s(1) + 1.4, 'perro', 0, 0], [s(1) + 1.4, s(1) + 4.4, 'perro', 0, 1.4], [s(1) + 4.4, s(3), 'perro', 1.4, 3.8],
    [s(3), s(3) + 0.9, 'guerrero', 0, 0], [s(3) + 0.9, s(3) + 3.6, 'guerrero', 0, 1.2], [s(3) + 3.6, s(5) + 0.2, 'guerrero', 1.2, 1.2], [s(5) + 0.2, s(5) + 2.4, 'guerrero', 1.2, 2.3], [s(5) + 2.4, s(6), 'guerrero', 2.3, 3.6],
    [s(6), s(6) + 1.0, 'arbol', 0, 0], [s(6) + 1.0, s(7) + 2.2, 'arbol', 0, 1.3], [s(7) + 2.2, s(8), 'arbol', 1.3, 3.9],
    [s(8), s(9), 'cobra', 0, 0], [s(9), s(9) + 2.4, 'cobra', 0, 1.4], [s(9) + 2.4, s(10) + 0.8, 'cobra', 1.4, 3.2], [s(10) + 0.8, s(11) + 0.4, 'cobra', 3.2, 5.1],
    [s(11) + 0.4, fin + 5, 'guerrero', 0, 0]];
  const cams = camSeq([[0, WIDE], [s(1), YF, 1], [s(3), MID, 1], [s(5), WIDE], [s(6), WIDE, 1], [s(8), [-112, -150, 240, 426.7], 1], [s(11) + 0.4, WIDE, 1]], fin);
  const yaw = yawSeq([[0, 40], [s(1), 10, 0], [s(2), 18, 2], [s(3), 24, 0], [s(4), 72], [s(5) + 1.2, 44], [s(6), 58, 0], [s(8), 12, 0], [s(10), 24, 2], [s(11) + 0.4, 40, 0]]);
  const T = ['Hoy hacemos cuatro posturas de yoga para empezar: perro boca abajo, guerrero, árbol y cobra.', 'Perro boca abajo: desde manos y rodillas, exhalá y llevá la cadera arriba y atrás.', 'Espalda larga, talones hacia el piso, y el cuello relajado.', 'Guerrero I: un paso largo atrás, con la rodilla de adelante sobre el tobillo.', 'La cadera mira al frente.',
    'Inhalá y subí los brazos, con los hombros lejos de las orejas.', 'El árbol: el peso en un pie, y la mirada en un punto fijo.', 'La planta del otro pie va al muslo o a la pantorrilla, nunca sobre la rodilla.', 'La cobra: boca abajo, manos debajo de los hombros y codos pegados al cuerpo.', 'Inhalá y despegá el pecho, con la cadera apoyada en el piso.', 'Respirá despacio en cada postura.', 'Practicalas conmigo en Martiall.'];
  return {
    id: 'yoga', tech: 'perro', disc: 'yo', room: 'yoga', voice: 'clase-yoga', dur: fin + 3.6, partner: false, local: noFx(['perro', 'guerrero', 'arbol', 'cobra']),
    title: 'Cuatro posturas de yoga', sub: 'Perro, guerrero, árbol y cobra', cams, moves, yaw,
    endChips: ['PERRO', 'GUERRERO', 'ÁRBOL', 'COBRA'], endSub: 'Clase con el coach · Yoga', endCta: 'Practicalas en martiall.vercel.app',
    steps: [[s(1), s(3), 'Perro boca abajo'], [s(3), s(6), 'Guerrero I'], [s(6), s(8), 'El árbol'], [s(8), s(11), 'La cobra']],
    says: sayList(T, S, fin), end: fin, practice: [['perro', 'perro boca abajo'], ['guerrero', 'guerrero I'], ['arbol', 'el árbol'], ['cobra', 'la cobra']],
  };
}
CLASES.yoga = yoga(SENT_YOGA);

// ---------- Clase: karate (zenkutsu-dachi, gyaku-zuki y mae-geri), en el dojo ----------
const SENT_KARATE = [[0.0, 4.96], [5.08, 7.84], [7.92, 12.24], [12.64, 16.88], [16.92, 20.8], [20.84, 25.6], [25.64, 29.84], [30.04, 34.16], [34.28, 38.24], [38.32, 41.36], [41.4, 43.12]];
function karate(S) {
  const s = i => S[i][0], e = i => S[i][1], fin = e(10) + 0.4, { WIDE, MID } = SOLO, KV = [-66, -100, 176, 312.9];
  const DUR = { gyaku: 0.94, maegeri: 0.93 }, real = (id, at, imp) => [at - imp, at - imp + DUR[id], id, 0, DUR[id]];
  const moves = [[-1, s(3) + 0.8, 'gyaku', 0, 0], [s(3) + 0.8, s(3) + 3.0, 'gyaku', 0, 0.22], [s(3) + 3.0, s(5) + 0.4, 'gyaku', 0.22, 0.22], [s(5) + 0.4, s(5) + 1.2, 'gyaku', 0.34, 0.94],
    real('gyaku', s(5) + 2.0, 0.22), real('gyaku', s(5) + 3.4, 0.22), [s(5) + 4.2, s(6) + 0.8, 'maegeri', 0, 0],
    [s(6) + 0.8, s(6) + 3.0, 'maegeri', 0, 0.22], [s(6) + 3.0, s(7) + 0.3, 'maegeri', 0.22, 0.22], [s(7) + 0.3, s(7) + 2.0, 'maegeri', 0.22, 0.37], [s(7) + 2.0, s(8) + 0.1, 'maegeri', 0.37, 0.45],
    [s(8) + 0.1, s(8) + 1.7, 'maegeri', 0.45, 0.63], [s(8) + 1.7, s(8) + 2.6, 'maegeri', 0.63, 0.93], real('maegeri', s(8) + 3.3, 0.37),
    real('maegeri', 40.06, 0.37), real('gyaku', 40.86, 0.22), [40.86 - 0.22 + 0.94, fin + 5, 'gyaku', 0, 0]];
  const cams = camSeq([[0, WIDE], [s(1), MID], [s(3), MID], [s(6), KV, 1], [s(9), KV, 1], [s(10), WIDE]], fin);
  const yaw = yawSeq([[0, 30], [s(1), 18], [s(3), 30], [s(4) + 0.4, 62, 1.6], [s(5), 32], [s(6), 14, 0], [s(8) + 1.6, 28], [s(9), 34, 0], [s(10), 30]]);
  const T = ['Hoy aprendemos dos técnicas básicas de karate: gyaku-zuki y mae-geri.', 'Primero, la posición: zenkutsu-dachi.', 'Paso largo, la rodilla de adelante sobre el pie, y la pierna de atrás estirada.', 'Gyaku-zuki: el puño de atrás sale recto, mientras gira la cadera.', 'La otra mano vuelve a la cadera con la misma fuerza: es el hikite.',
    'En el impacto, kime: apretá todo el cuerpo un instante, y soltá.', 'Mae-geri: subí la rodilla de atrás bien alta, por delante del cuerpo.', 'Extendé la pierna y golpeá con la bola del pie, con los dedos hacia atrás.', 'Recogé la pierna antes de bajarla, y las manos siempre en guardia.', 'Ahora las dos seguidas: mae-geri y gyaku-zuki.', 'Practicalas conmigo en Martiall.'];
  return {
    id: 'karate', tech: 'gyaku', disc: 'ka', room: 'dojo', voice: 'clase-karate', dur: fin + 3.6, partner: false,
    title: 'Karate: gyaku-zuki y mae-geri', sub: 'Zenkutsu-dachi, puño y patada', cams, moves, yaw,
    mark: markList([[s(2) + 0.3, e(2), 'lF']]),
    endChips: ['ZENKUTSU', 'GYAKU-ZUKI', 'MAE-GERI'], endSub: 'Clase con el coach · Karate', endCta: 'Practicalas en martiall.vercel.app',
    steps: [[s(1), s(3), 'Zenkutsu-dachi'], [s(3), s(6), 'Gyaku-zuki'], [s(6), s(9), 'Mae-geri'], [s(9), e(9) + 0.3, 'Las dos']],
    says: sayList(T, S, fin), end: fin, practice: [['gyaku', 'gyaku-zuki'], ['maegeri', 'mae-geri']],
  };
}
CLASES.karate = karate(SENT_KARATE);



// ---------- tutoriales en video (con la voz del coach, unidos en el build) ----------
// solo se muestran las clases ya grabadas con el coach 3D; las demás vuelven al sumarlas a esta lista (y a la de build.mjs)
export const TUTV = ['patadas', 'rkick', 'guardias', 'pasos', 'golpes', 'calistenia', 'yoga', 'karate'];
for (const id in CLASES) if (!TUTV.includes(id)) delete CLASES[id];
// tutorial del día: rota uno por día (fecha local)
const dayN = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); };
export const tutOfDay = (ok = TUTV) => { const L = TUTV.filter(id => ok.includes(id)); return L.length ? L[dayN() % L.length] : null; };
// técnicas que tienen tutorial, y el tutorial que mejor cubre una lista de técnicas
const techsOf = id => [CLASES[id].tech, ...CLASES[id].practice.map(p => p[0])];
export const tutTechs = () => new Set(TUTV.flatMap(techsOf));
export function claseFor(ids) { let best = null, n = 0; for (const id of TUTV) { const set = new Set(techsOf(id)), k = ids.filter(x => set.has(x)).length; if (k > n) { n = k; best = CLASES[id]; } } return best; }
let tutP = null;
export const tutVideos = () => tutP || (tutP = fetch('videos/status.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : { ok: [] }).then(j => j.ok || []).catch(() => []));
export async function shareTut(id, title) {
  const text = `${title}: tutorial del coach de #Martiall`, url = new URL(`videos/${id}.mp4`, location.href).href;
  try {
    const b = await (await fetch(`videos/${id}.mp4`)).blob(), file = new File([b], `Martiall - ${title}.mp4`, { type: 'video/mp4' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) return await navigator.share({ files: [file], title, text });
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.share({ title, text, url }); } catch (e) {}
}

// ---------- la página: el video de la clase, grabado con el coach 3D y su voz ----------
let RUN = null;
export function stopClase() { if (RUN) { RUN.stop(); RUN = null; } }

export function clase(view, id, hooks) {
  stopClase();
  const c = CLASES[id]; if (!c) { location.hash = '#inicio'; return; }
  const others = Object.values(CLASES).filter(x => x.id !== id), src = `videos/${id}.mp4`;
  view.innerHTML = `<section class="sec clase">
    <a class="back" href="#t/${c.tech}">← ${esc(c.title)}</a>
    <h1>Clase con el coach</h1>
    <p class="lead">${esc(c.title)} · ${esc(c.sub)}. El coach te lo explica con su voz y te lo muestra paso a paso.</p>
    <div class="clStage"><video id="clV" playsinline preload="metadata" poster="videos/${id}.jpg" src="${src}"></video><button class="clPlay" id="clPlay" aria-label="Reproducir la clase"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor"/></svg></button></div>
    <div class="row clCtl">${navigator.share ? '<button class="btn" id="clVShare">Compartir</button>' : ''}<a class="btn alt" href="${src}" download="Martiall - ${esc(c.title)}.mp4">Guardar video</a>${hooks.publish ? '<button id="clPub">Publicar en la comunidad</button>' : ''}</div>
    <p class="vhint" id="clMsg" role="status">Subí el volumen: dura ${Math.round(c.dur)} segundos.</p>
    <div class="clNext" id="clNext" hidden><h2>¿Te animás?</h2><p>Ahora hacela vos frente a la cámara: el coach cuenta las repeticiones y te corrige.</p>${c.practice.map(([id, n]) => `<a class="btn" href="#t/${id}">Practicar ${esc(n)}</a>`).join('')}</div>
    ${others.length ? `<h2>Más clases</h2><div class="clList">${others.map(o => `<a class="chip" href="#clase/${o.id}">${esc(o.title)}</a>`).join('')}</div>` : ''}
  </section>`;
  const v = view.querySelector('#clV'), big = view.querySelector('#clPlay'), msg = view.querySelector('#clMsg'), next = view.querySelector('#clNext');
  big.onclick = () => { VO.stop(); v.controls = true; big.hidden = true; const p = v.play(); if (p && p.catch) p.catch(() => { big.hidden = false; }); };
  v.onended = () => { next.hidden = false; big.hidden = false; v.controls = false; msg.textContent = 'Fin de la clase. ¿La practicás?'; };
  v.onerror = () => { big.hidden = true; msg.textContent = 'No se pudo cargar el video. Revisá la conexión y volvé a entrar.'; };
  const vs = view.querySelector('#clVShare'); if (vs) vs.onclick = () => shareTut(id, c.title);
  const pb = view.querySelector('#clPub'); if (pb) pb.onclick = async () => { pb.disabled = true; msg.textContent = 'Preparando el video…';
    try { const r = await fetch(src); if (!r.ok) throw new Error('video'); hooks.publish(new File([await r.blob()], `martiall-clase-${c.id}.mp4`, { type: 'video/mp4' }), { title: `Clase: ${c.title}`, disc: c.disc, kind: 'clase' }); msg.textContent = ''; }
    catch (e) { msg.textContent = 'No se pudo preparar el video. Probá de nuevo.'; } pb.disabled = false; };
  return (RUN = { stop: () => { try { v.pause(); } catch (e) {} } });
}
