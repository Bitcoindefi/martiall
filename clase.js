// Clase con el coach: el instructor de Martiall explica un movimiento con su voz (ElevenLabs),
// lo muestra paso a paso en cámara lenta y a velocidad real, con globos de texto y número de paso.
// "Crear reel con voz" graba la misma clase (imagen + voz) en un video vertical listo para compartir.
import { M } from './moves.js';
import { STANCES } from './moves2.js';
import { renderCoach, partnerOpts } from './fx.js';
import { VIEW, GROUND, joints, figure, svgOf, poseAt, project, prep, applySteps } from './coach.js';
import { sceneBack, LOGO } from './scenes.js';
import * as VO from './voice.js';

const esc = x => String(x ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const W = 1080, H = 1920, K = W / 1080;          // el guion está escrito en un cuadro de 1080 × 1920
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
    title: 'Jab, directo y gancho', sub: 'Los tres golpes básicos con los focos',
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



function camAt(c, t) {
  const L = c.cams;
  for (let i = 0; i < L.length - 1; i++) {
    const [a, A] = L[i], [b, B] = L[i + 1];
    if (t >= a && t <= b) { const k = A === B ? 0 : ease((t - a) / (b - a)); return A.map((v, j) => v + (B[j] - v) * k); }
  }
  return L[L.length - 1][1];
}
function moveAt(c, t) {
  for (const mv of c.moves) { const [a, b] = mv, [id, m0, m1] = mv.length === 5 ? mv.slice(2) : [c.tech, mv[2], mv[3]]; if (t >= a && t <= b) return [id, m0 + (m1 - m0) * (b > a ? (t - a) / (b - a) : 0)]; }
  return [c.tech, 0];
}

// ---------- dibujo ----------
function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function wrap(x, text, maxW) {
  const out = []; let line = '';
  for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); return out;
}
const pop = k => { const c = 1.6; k = clamp(k); return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };

function overlay(x, c, t, logoImg) {
  const s = K;
  // número de paso
  const st = c.steps.find(([a, b]) => t >= a && t < b);
  const say = c.says.find(([a, b]) => t >= a && t < b);
  const low = say && say[3] === 'low';
  let y = (low ? 690 : 96) * s;
  if (st) {
    const k = clamp((t - st[0]) / 0.22) * clamp((st[1] - t) / 0.18);
    x.save(); x.globalAlpha = k; x.font = `${58 * s}px Anton, Impact, sans-serif`;
    const w = x.measureText(st[2]).width + 56 * s, hh = 92 * s, px = (low ? 620 : 560) * s;
    x.fillStyle = '#d9302a'; rr(x, px, y, w, hh, hh / 2); x.fill();
    x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(st[2], px + 28 * s, y + hh / 2 + 2 * s); x.restore();
    y += hh + 18 * s;
  } else y += 110 * s;
  if (say) {
    const k = clamp((t - say[0]) / 0.22), o = clamp((say[1] - t) / 0.18), px = (low ? 620 : 560) * s, maxW = (1080 - 44) * s - px - 72 * s;
    x.save(); x.font = `700 ${54 * s}px Barlow, system-ui, sans-serif`;
    const lines = wrap(x, say[2], maxW), lh = 62 * s, bw = Math.max(...lines.map(l => x.measureText(l).width)) + 72 * s, bh = lines.length * lh + 60 * s;
    x.globalAlpha = Math.min(k, o); x.translate(px, y + bh * 0.4); x.scale(0.86 + 0.14 * pop(k), 0.86 + 0.14 * pop(k)); x.translate(-px, -(y + bh * 0.4));
    x.shadowColor = 'rgba(14,13,18,.35)'; x.shadowBlur = 40 * s; x.shadowOffsetY = 18 * s;
    x.fillStyle = '#fff'; rr(x, px, y, bw, bh, 42 * s); x.fill(); x.shadowColor = 'transparent';
    x.beginPath(); x.moveTo(px + 2, y + 56 * s); x.lineTo(px - 38 * s, y + 76 * s); x.lineTo(px + 2, y + 96 * s); x.fill();
    x.fillStyle = '#17151c'; x.textBaseline = 'top'; lines.forEach((l, i) => x.fillText(l, px + 36 * s, y + 30 * s + i * lh)); x.restore();
  }
  // cierre: el escenario se oscurece, entra el logo con brillo, el nombre sobre una franja roja,
  // qué se aprendió (tres chips) y el llamado a practicar; cada cosa entra escalonada
  if (t >= c.end) endCard(x, c, t - c.end, logoImg, s);
}
function endCard(x, c, u, logoImg, s) {
  const a = k => clamp((u - k) / 0.5), up = k => (1 - ease(a(k))) * 40 * s;
  x.save();
  // viñeta: oscurece todo menos abajo, donde siguen el coach y la sparring
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(12,10,16,${0.86 * a(0)})`); g.addColorStop(0.58, `rgba(12,10,16,${0.7 * a(0)})`); g.addColorStop(0.8, `rgba(12,10,16,${0.15 * a(0)})`); g.addColorStop(1, 'rgba(12,10,16,0)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const cxm = W / 2;
  // logo con halo
  const lk = a(0.15), ls = (0.7 + 0.3 * ease(lk)) * 230 * s, ly = 230 * s;
  x.globalAlpha = lk;
  const halo = x.createRadialGradient(cxm, ly + ls / 2, 10, cxm, ly + ls / 2, ls); halo.addColorStop(0, 'rgba(245,184,46,.45)'); halo.addColorStop(1, 'rgba(245,184,46,0)');
  x.fillStyle = halo; x.beginPath(); x.arc(cxm, ly + ls / 2, ls, 0, Math.PI * 2); x.fill();
  if (logoImg) x.drawImage(logoImg, cxm - ls / 2, ly + (230 * s - ls) / 2, ls, ls);
  // nombre sobre franja roja inclinada
  x.globalAlpha = a(0.45); const ny = 520 * s + up(0.45);
  x.save(); x.translate(cxm, ny + 95 * s); x.rotate(-0.035); x.fillStyle = '#d9302a'; rr(x, -400 * s, -88 * s, 800 * s, 176 * s, 18 * s); x.fill(); x.fillStyle = '#a8201b'; x.fillRect(-400 * s, 70 * s, 800 * s, 18 * s); x.restore();
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = `${170 * s}px Anton, Impact, sans-serif`;
  x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 18 * s; x.shadowOffsetY = 6 * s; x.fillText('MARTIALL', cxm, ny + 98 * s); x.shadowColor = 'transparent';
  // subtítulo
  x.globalAlpha = a(0.7); x.fillStyle = '#f5b82e'; x.font = `700 ${46 * s}px Barlow, system-ui, sans-serif`; x.fillText(c.endSub || 'Clase con el coach · Muay Thai', cxm, 760 * s + up(0.7));
  // chips de lo aprendido
  const chips = c.endChips || [], cy2 = 850 * s; x.font = `${46 * s}px Anton, Impact, sans-serif`;
  const ws = chips.map(t2 => x.measureText(t2).width + 56 * s), gap = 18 * s, tot = ws.reduce((p, q) => p + q, 0) + gap * (chips.length - 1);
  let cx0 = cxm - tot / 2;
  chips.forEach((t2, i) => { const k = a(0.9 + i * 0.15); x.globalAlpha = k; const yy = cy2 + (1 - ease(k)) * 30 * s; x.fillStyle = 'rgba(255,255,255,.12)'; rr(x, cx0, yy, ws[i], 78 * s, 39 * s); x.fill(); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2 * s; rr(x, cx0, yy, ws[i], 78 * s, 39 * s); x.stroke(); x.fillStyle = '#fff'; x.fillText(t2, cx0 + ws[i] / 2, yy + 41 * s); cx0 += ws[i] + gap; });
  // llamado a practicar
  const bk = a(1.5), by = 980 * s + (1 - ease(bk)) * 30 * s; x.globalAlpha = bk;
  x.font = `700 ${44 * s}px Barlow, system-ui, sans-serif`; const bt = c.endCta || 'Practicala en martiall.vercel.app', bw = x.measureText(bt).width + 90 * s;
  x.fillStyle = '#f5b82e'; rr(x, cxm - bw / 2, by, bw, 100 * s, 50 * s); x.fill(); x.fillStyle = '#17151c'; x.fillText(bt, cxm, by + 52 * s);
  x.restore();
}

// ---------- 2.5D: el ring como plano en el piso, el sparring con focos ----------
const f1 = v => Math.round(v * 10) / 10;
const poly = (pts, fill, extra = '') => `<polygon points="${pts.map(p => f1(p[0]) + ',' + f1(p[1])).join(' ')}" fill="${fill}"${extra}/>`;
const PR = (x, y, z, yaw) => project(x, y, z, yaw);
function arena(yaw) {
  const X0 = -250, X1 = 330, Z0 = -290, Z1 = 290, A = 40, r = yaw * Math.PI / 180, dep = (x, z) => x * Math.sin(r) + z * Math.cos(r);
  const L = (p, q, col, w, ex = '') => `<line x1="${f1(p[0])}" y1="${f1(p[1])}" x2="${f1(q[0])}" y2="${f1(q[1])}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"${ex}/>`;
  let o = `<defs><radialGradient id="arSpot" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe6a8" stop-opacity=".55"/><stop offset="1" stop-color="#ffe6a8" stop-opacity="0"/></radialGradient>
    <linearGradient id="arBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".42"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></linearGradient>
    <linearGradient id="arWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0f1a"/><stop offset=".55" stop-color="#3a1418"/><stop offset="1" stop-color="#7a1d1a"/></linearGradient></defs>`;
  // estadio a oscuras: pared, estructura de luces, público y haces de luz (se corren con el giro: paralaje)
  const px = -yaw * 2.4;
  o += `<rect x="-400" y="-500" width="800" height="1000" fill="url(#arWall)"/>`;
  const FL = 34;
  o += poly([PR(X0 - 400, GROUND + FL, Z0 - 130, yaw), PR(X1 + 400, GROUND + FL, Z0 - 130, yaw), PR(X1 + 400, GROUND + FL, Z1 + 300, yaw), PR(X0 - 400, GROUND + FL, Z1 + 300, yaw)], '#1a1018');
  for (let i = -4; i <= 4; i++) o += L([px * 0.6 + i * 46 - 30, -150], [px * 0.6 + i * 46 + 30, -150], '#2a2230', 3) + L([px * 0.6 + i * 46, -150], [px * 0.6 + i * 46, -140], '#2a2230', 2);
  for (let i = -3; i <= 3; i++) { const x = px * 0.6 + i * 62; o += poly([[x - 7, -148], [x + 7, -148], [x + 4, -140], [x - 4, -140]], '#ffe6a8') + poly([[x - 6, -140], [x + 6, -140], [x + 70 + i * 6, 200], [x - 70 + i * 6, 200]], 'url(#arBeam)'); }
  // público: siluetas sin cara, en filas que suben
  const rows = [[60, '#22141f', 7], [42, '#2d1824', 6.2], [26, '#3b1d27', 5.4]];
  rows.forEach(([lift, col, rr], ri) => { const y0 = PR(0, GROUND - lift, Z0 - 150 - ri * 40, yaw)[1]; for (let i = -14; i <= 14; i++) { const x = px * (0.75 + ri * 0.08) + i * (rr * 2.3) + (ri % 2) * rr; o += poly([[x - rr * 1.1, y0 + 12], [x - rr * 0.9, y0 + 3], [x + rr * 0.9, y0 + 3], [x + rr * 1.1, y0 + 12]], col) + `<circle cx="${f1(x)}" cy="${f1(y0 - 1.5)}" r="${f1(rr * 0.62)}" fill="${col}"/>`; } });
  // base del ring (con faldón rojo y filete dorado), lona y foco de luz en el centro
  const apron = [PR(X0 - A, GROUND, Z0 - A, yaw), PR(X1 + A, GROUND, Z0 - A, yaw), PR(X1 + A, GROUND, Z1 + A, yaw), PR(X0 - A, GROUND, Z1 + A, yaw)];
  const skirt = [[X0 - A, Z1 + A], [X1 + A, Z1 + A], [X1 + A, Z0 - A]].filter(() => true);
  for (let i = 0; i < skirt.length - 1; i++) { const [a, b] = [skirt[i], skirt[i + 1]]; if (dep((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) > 0 && false) o += poly([PR(a[0], GROUND, a[1], yaw), PR(b[0], GROUND, b[1], yaw), PR(b[0], GROUND + 16, b[1], yaw), PR(a[0], GROUND + 16, a[1], yaw)], '#a8201b'); }
  // el ring es una plataforma: el piso del estadio está más abajo y se ve el borde del ring del lado de atrás
  const far = [[X0 - A, Z0 - A], [X1 + A, Z0 - A], [X1 + A, Z1 + A], [X0 - A, Z1 + A]];
  for (let i = 0; i < 4; i++) { const a = far[i], b = far[(i + 1) % 4]; if (dep((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) < 0) o += poly([PR(a[0], GROUND, a[1], yaw), PR(b[0], GROUND, b[1], yaw), PR(b[0], GROUND + FL, b[1], yaw), PR(a[0], GROUND + FL, a[1], yaw)], '#a8201b') + poly([PR(a[0], GROUND + 3, a[1], yaw), PR(b[0], GROUND + 3, b[1], yaw), PR(b[0], GROUND + 6, b[1], yaw), PR(a[0], GROUND + 6, a[1], yaw)], '#f5b82e'); }
  o += poly(apron, '#1b2f6b') + poly(apron, 'none', ' stroke="#f5b82e" stroke-width="1.6"');
  const mat = [PR(X0, GROUND, Z0, yaw), PR(X1, GROUND, Z0, yaw), PR(X1, GROUND, Z1, yaw), PR(X0, GROUND, Z1, yaw)];
  o += poly(mat, '#2b4fa0');
  for (let x = X0 + 42; x < X1; x += 42) o += L(PR(x, GROUND, Z0, yaw), PR(x, GROUND, Z1, yaw), '#3a62bd', 0.7);
  for (let z = Z0 + 42; z < Z1; z += 42) o += L(PR(X0, GROUND, z, yaw), PR(X1, GROUND, z, yaw), '#3a62bd', 0.7);
  // emblema hexagonal de Martiall pintado en la lona
  const hex = R => Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 6 + i * Math.PI / 3; return PR(40 + Math.cos(a) * R, GROUND, Math.sin(a) * R, yaw); });
  o += poly(hex(92), '#24448f') + poly(hex(92), 'none', ' stroke="#f5b82e" stroke-width="1.4" stroke-opacity=".7"') + poly(hex(60), '#d9302a', ' fill-opacity=".55"');
  const sp = PR(40, GROUND, 0, yaw); o += `<ellipse cx="${f1(sp[0])}" cy="${f1(sp[1])}" rx="150" ry="${f1(150 * Math.sin((VIEW.pitch || 16) * Math.PI / 180) * 1.4)}" fill="url(#arSpot)"/>`;
  // esquineros acolchados y cuerdas gruesas con brillo (solo los de atrás: la cámara está dentro del ring)
  const C = [[X0, Z1, '#d9302a'], [X1, Z1, '#f3efe6'], [X1, Z0, '#2346c8'], [X0, Z0, '#f3efe6']];
  const sides = [[0, 1], [1, 2], [2, 3], [3, 0]].filter(([a, b]) => dep((C[a][0] + C[b][0]) / 2, (C[a][1] + C[b][1]) / 2) < -20);
  const cols = [['#d9302a', '#ff6b5f'], ['#f3efe6', '#ffffff'], ['#2346c8', '#5b7ff0']];
  for (const [a, b] of sides) { [[0.33, 0], [0.66, 0]].forEach(([k]) => { const x = C[a][0] + (C[b][0] - C[a][0]) * k, z = C[a][1] + (C[b][1] - C[a][1]) * k; o += L(PR(x, GROUND - 150, z, yaw), PR(x, GROUND - 44, z, yaw), '#f3efe6', 2, ' stroke-opacity=".85"'); }); }
  for (const [a, b] of sides) [[148, 0], [114, 1], [80, 2], [46, 0]].forEach(([h, k]) => { const p = PR(C[a][0], GROUND - h, C[a][1], yaw), q = PR(C[b][0], GROUND - h, C[b][1], yaw); o += L(p, q, cols[k][0], 4.4) + L([p[0], p[1] - 1.1], [q[0], q[1] - 1.1], cols[k][1], 1.3, ' stroke-opacity=".8"'); });
  for (const [x, z, pc] of C) if (dep(x, z) < -20) {
    const w = 9, pts = (y) => [PR(x - w, y, z - w, yaw), PR(x + w, y, z - w, yaw), PR(x + w, y, z + w, yaw), PR(x - w, y, z + w, yaw)];
    const bot = pts(GROUND), top = pts(GROUND - 162);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; o += poly([bot[i], bot[j], top[j], top[i]], i % 2 ? '#17151c' : '#2a2630'); }
    const cb = pts(GROUND - 40), ct = pts(GROUND - 156);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; o += poly([cb[i], cb[j], ct[j], ct[i]], i % 2 ? shadeHex(pc, 0.78) : pc); }
    o += poly(ct, shadeHex(pc, 1.1));
  }
  return o;
}
// ---------- salas para las clases que no son en el ring: gimnasio, estudio de yoga y dojo ----------
// Dos paredes del fondo (la de atrás en z = Z0 y la de la izquierda en x = X0), piso con su textura, objetos de la sala y la luz.
function room(yaw, kind) {
  const X0 = -280, X1 = 330, Z0 = -230, Z1 = 300, H = 330, G = GROUND, r = yaw * Math.PI / 180, S = Math.sin(r), C = Math.cos(r);
  const L = (p, q, col, w, ex = '') => `<line x1="${f1(p[0])}" y1="${f1(p[1])}" x2="${f1(q[0])}" y2="${f1(q[1])}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"${ex}/>`;
  const back = (x0, x1, y0, y1) => [PR(x0, G - y0, Z0, yaw), PR(x1, G - y0, Z0, yaw), PR(x1, G - y1, Z0, yaw), PR(x0, G - y1, Z0, yaw)];
  const left = (z0, z1, y0, y1) => [PR(X0, G - y0, z0, yaw), PR(X0, G - y0, z1, yaw), PR(X0, G - y1, z1, yaw), PR(X0, G - y1, z0, yaw)];
  const flo = (x0, x1, z0, z1, y = 0) => [PR(x0, G - y, z0, yaw), PR(x1, G - y, z0, yaw), PR(x1, G - y, z1, yaw), PR(x0, G - y, z1, yaw)];
  // caja con las caras que ve la cámara (arriba, +x y +z)
  const box = (x0, x1, z0, z1, h, col) => poly([PR(x1, G, z0, yaw), PR(x1, G, z1, yaw), PR(x1, G - h, z1, yaw), PR(x1, G - h, z0, yaw)], shadeHex(col, 0.72)) + poly([PR(x0, G, z1, yaw), PR(x1, G, z1, yaw), PR(x1, G - h, z1, yaw), PR(x0, G - h, z1, yaw)], shadeHex(col, 0.88)) + poly(flo(x0, x1, z0, z1, h), shadeHex(col, 1.12));
  const T = {
    gym: { sky: '#14171c', wb: '#3d4655', wl: '#333b48', fl: '#22262c', ln: '#2c3139', mat: ['#3a3f47', '#4a505a'], light: '#cfe3ff' },
    yoga: { sky: '#2b2119', wb: '#efe2cf', wl: '#e2d1b8', fl: '#b8854f', ln: '#9c6c3c', mat: ['#2f8f86', '#45aaa0'], light: '#fff0c8' },
    dojo: { sky: '#1f1710', wb: '#f1e8d2', wl: '#e4d8bd', fl: '#cfc08a', ln: '#7a6b3c', mat: null, light: '#fff3d6' },
  }[kind];
  const XL = X1 + 420, ZL = Z1 + 420;
  let o = `<defs><radialGradient id="rmLight" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${T.light}" stop-opacity=".38"/><stop offset="1" stop-color="${T.light}" stop-opacity="0"/></radialGradient>
    <linearGradient id="rmWin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe6f4"/><stop offset="1" stop-color="#fff6e2"/></linearGradient>
    <linearGradient id="rmMir" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6d7f95"/><stop offset=".5" stop-color="#9fb2c8"/><stop offset="1" stop-color="#5b6c80"/></linearGradient></defs>`;
  o += `<rect x="-400" y="-500" width="800" height="1000" fill="${T.sky}"/>`;
  o += poly(left(Z0, ZL, 0, H), T.wl) + poly(back(X0, XL, 0, H), T.wb);
  o += poly(flo(X0, XL, Z0, ZL), T.fl);
  if (kind === 'gym') {
    for (let x = X0 + 60; x < XL; x += 60) o += L(PR(x, G, Z0, yaw), PR(x, G, ZL, yaw), T.ln, 1);
    for (let z = Z0 + 60; z < ZL; z += 60) o += L(PR(X0, G, z, yaw), PR(XL, G, z, yaw), T.ln, 1);
    o += poly(back(X0, XL, 0, 14), '#252a32') + poly(left(Z0, ZL, 0, 14), '#20252c');
    o += poly(back(X0, XL, 150, 172), '#d9302a') + poly(left(Z0, ZL, 150, 172), '#b8241f');
    // espejo con reflejos en diagonal, barra de dominadas en la pared izquierda, pesas rusas y un cajón
    o += poly(back(-150, 170, 26, 138), '#2a3038') + poly(back(-144, 164, 30, 134), 'url(#rmMir)');
    [[-110, -60], [10, 50], [100, 120]].forEach(([a, b]) => { o += poly([PR(a, G - 30, Z0, yaw), PR(a + 30, G - 30, Z0, yaw), PR(b + 30, G - 134, Z0, yaw), PR(b, G - 134, Z0, yaw)], '#ffffff', ' fill-opacity=".1"'); });
    const bz = [-150, 60]; bz.forEach(z => { o += L(PR(X0, G - 236, z, yaw), PR(X0 + 34, G - 236, z, yaw), '#1c2027', 4); });
    o += L(PR(X0 + 34, G - 236, bz[0], yaw), PR(X0 + 34, G - 236, bz[1], yaw), '#c9ced6', 4.5) + L(PR(X0 + 34, G - 237.5, bz[0], yaw), PR(X0 + 34, G - 237.5, bz[1], yaw), '#ffffff', 1.2, ' stroke-opacity=".7"');
    [[-230, '#1c1f24'], [-190, '#d9302a'], [-150, '#1c1f24']].forEach(([x, col]) => { const p = PR(x, G - 13, Z0 + 26, yaw); o += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="13" fill="${col}"/><circle cx="${f1(p[0] - 4)}" cy="${f1(p[1] - 4)}" r="4" fill="#ffffff" fill-opacity=".18"/><path d="M${f1(p[0] - 8)} ${f1(p[1] - 9)} Q${f1(p[0])} ${f1(p[1] - 26)} ${f1(p[0] + 8)} ${f1(p[1] - 9)}" fill="none" stroke="${col}" stroke-width="4"/>`; });
    o += box(200, 262, Z0 + 20, Z0 + 76, 52, '#d9302a');
  } else if (kind === 'yoga') {
    for (let z = Z0 + 24; z < ZL; z += 24) o += L(PR(X0, G, z, yaw), PR(XL, G, z, yaw), T.ln, 0.9);
    for (let z = Z0, k = 0; z < ZL; z += 24, k++) for (let x = X0 + (k % 3) * 70; x < XL; x += 210) o += L(PR(x, G, z, yaw), PR(x, G, z + 24, yaw), T.ln, 0.9);
    o += poly(back(X0, XL, 0, 10), '#d8c6ab') + poly(left(Z0, ZL, 0, 10), '#cdb99c');
    // ventanal con luz de mañana y su reflejo en el piso; plantas en macetas
    o += poly(back(-130, 210, 58, 262), '#fbf6ee') + poly(back(-122, 202, 66, 254), 'url(#rmWin)');
    [-41, 40, 121].forEach(x => { o += L(PR(x, G - 66, Z0, yaw), PR(x, G - 254, Z0, yaw), '#fbf6ee', 5); }); o += L(PR(-122, G - 160, Z0, yaw), PR(202, G - 160, Z0, yaw), '#fbf6ee', 5);
    o += poly([PR(-122, G, Z0, yaw), PR(202, G, Z0, yaw), PR(262, G, Z0 + 230, yaw), PR(-62, G, Z0 + 230, yaw)], '#fff4d6', ' fill-opacity=".22"');
    const plant = (x, z, s) => { const b = PR(x, G, z, yaw), t = PR(x, G - 30 * s, z, yaw); let g = poly([[b[0] - 13 * s, t[1]], [b[0] + 13 * s, t[1]], [b[0] + 9 * s, b[1]], [b[0] - 9 * s, b[1]]], '#c8643b') + poly([[b[0] - 14 * s, t[1] - 3 * s], [b[0] + 14 * s, t[1] - 3 * s], [b[0] + 13 * s, t[1] + 2 * s], [b[0] - 13 * s, t[1] + 2 * s]], '#a84f2c');
      [[-30, 52, '#3f8a4a'], [-8, 74, '#57a55c'], [18, 60, '#3f8a4a'], [34, 44, '#6bbd6b'], [-40, 36, '#57a55c']].forEach(([a, l, col]) => { const ang = (a - 90) * Math.PI / 180, tip = [t[0] + Math.cos(ang) * l * s, t[1] + Math.sin(ang) * l * s], nx = -Math.sin(ang) * 6 * s, ny = Math.cos(ang) * 6 * s, mid = [(t[0] + tip[0]) / 2, (t[1] + tip[1]) / 2];
        g += poly([[t[0], t[1] - 2], [mid[0] + nx, mid[1] + ny], tip, [mid[0] - nx, mid[1] - ny]], col); }); return g; };
    o += plant(X0 + 34, Z0 + 40, 1.15) + plant(250, Z0 + 34, 0.95);
  } else {
    // tatamis de 90 × 180 con borde oscuro, alternando la orientación
    for (let x = X0, i = 0; x < XL; x += 180, i++) for (let z = Z0, j = 0; z < ZL; z += 90, j++) { const q = flo(x, x + 180, z, z + 90); o += poly(q, (i + j) % 2 ? '#d3c592' : '#c8b984') + poly(q, 'none', ` stroke="${T.ln}" stroke-width="1.4"`); }
    o += poly(back(X0, XL, 0, 72), '#5b3a21') + poly(left(Z0, ZL, 0, 72), '#4d3019');
    for (let x = X0; x < XL; x += 46) o += L(PR(x, G - 72, Z0, yaw), PR(x, G - H, Z0, yaw), '#4a3020', 2.2);
    for (let z = Z0; z < ZL; z += 46) o += L(PR(X0, G - 72, z, yaw), PR(X0, G - H, z, yaw), '#4a3020', 2.2);
    for (let y = 72; y <= H; y += 38) o += L(PR(X0, G - y, Z0, yaw), PR(XL, G - y, Z0, yaw), '#4a3020', 1.6) + L(PR(X0, G - y, Z0, yaw), PR(X0, G - y, ZL, yaw), '#4a3020', 1.6);
    o += L(PR(X0, G - 72, Z0, yaw), PR(XL, G - 72, Z0, yaw), '#3a2414', 4) + L(PR(X0, G - 72, Z0, yaw), PR(X0, G - 72, ZL, yaw), '#3a2414', 4);
    // pergamino colgado con un círculo de tinta (enso) y una repisa de madera
    const sc = back(10, 82, 108, 268); o += poly(back(4, 88, 262, 272), '#3a2414') + poly(sc, '#f7f0df') + poly(sc, 'none', ' stroke="#8a6a3a" stroke-width="2"');
    const cc = PR(46, G - 190, Z0, yaw); o += `<path d="M${f1(cc[0] + 20)} ${f1(cc[1] - 14)} A 26 26 0 1 0 ${f1(cc[0] + 24)} ${f1(cc[1] + 6)}" fill="none" stroke="#1d1712" stroke-width="5.5" stroke-linecap="round"/>`;
    o += box(-210, -110, Z0, Z0 + 26, 34, '#6b4527');
  }
  if (T.mat) { const m = flo(-120, 140, -34, 34, 0.5); o += poly(m, T.mat[0]) + poly(flo(-114, 134, -28, 28, 0.6), T.mat[1], ' fill-opacity=".35"'); }
  const sp = PR(20, G, 0, yaw); o += `<ellipse cx="${f1(sp[0])}" cy="${f1(sp[1])}" rx="170" ry="${f1(170 * Math.sin((VIEW.pitch || 16) * Math.PI / 180) * 1.4)}" fill="url(#rmLight)"/>`;
  return o;
}
const shadeHex = (h, k) => { const n = parseInt(h.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k)))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };
// El sparring sostiene los focos (paos) en los antebrazos, como en el Muay Thai: verticales y juntos para la patada
// a las costillas, arriba junto a la cabeza para la alta, y colgando sobre el muslo para la baja.
const STANDP = { t: -92, h: -90, lF: [76, 96, 0], lN: [104, 98, 8] };
const HOLD = {
  lowkick: { ...STANDP, t: -80, lF: [62, 110, 0], lN: [110, 86, 8], aN: [98, 96], aF: [38, -92] },
  rkick: { ...STANDP, aN: [60, 92], aF: [56, 94] },
  highkick: { ...STANDP, aN: [55, -90], aF: [50, -94] },
};
// golpes de puño: el sparring sube los focos a la altura de la cara, planos hacia el coach; para el gancho gira el foco de la mano que recibe hacia adentro
HOLD.jab = { ...STANDP, aN: [58, -96], aF: [8, -58] };
HOLD.cross = { ...STANDP, aN: [10, -58], aF: [56, -98] };
HOLD.hook = { ...STANDP, aN: [58, -96], aF: [34, -84] };
// qué brazo del sparring recibe (aN: el cercano a la cámara; aF: el lejano) y cuánto gira su foco
const ARM = { jab: 'aF', cross: 'aN', hook: 'aF' }, TW = { hook: -0.95 };
const AT = { lowkick: [1.75, 0.62], rkick: [0.6, 0.62], highkick: [0.65, 0.62], jab: [0.62, 0.62], cross: [0.62, 0.62], hook: [0.62, 0.62] };   // el foco tapa la mano (calzado en el antebrazo)   // dónde va el centro del foco en cada antebrazo
const IMP = { lowkick: 0.3, rkick: 0.32, highkick: 0.36, jab: 0.17, cross: 0.2, hook: 0.2 };
// punto de impacto: la espinilla en las patadas, el puño (con el guante) en los golpes
const FIST = { jab: 'aF', cross: 'aN', hook: 'aF' };
const shinAt = (() => { const cache = {}; return id => cache[id] || (cache[id] = (() => { const q = poseAt(M[id], IMP[id]), J = applySteps(M[id], IMP[id], joints(q.p, q.root));
  if (FIST[id]) { const A = J[FIST[id]], d = [A.w[0] - A.e[0], A.w[1] - A.e[1]], L = Math.hypot(...d) || 1; return [A.w[0] + d[0] / L * 7, A.w[1] + d[1] / L * 7, A.zw]; }
  const k = J.lN.k, a = J.lN.a, u = 0.62; return [k[0] + (a[0] - k[0]) * u, k[1] + (a[1] - k[1]) * u, (J.lN.zk + (J.lN.za - J.lN.zk) * u)]; })()); })();
const lerpP = (A, B, u) => Object.fromEntries(Object.keys(A).map(k => [k, Array.isArray(A[k]) ? A[k].map((v, i) => v + (B[k][i] - v) * u) : A[k] + (B[k] - A[k]) * u]));
function padAt(c, t) {
  const L = c.pads || [[0, c.tech]]; let i = 0; for (let j = 0; j < L.length; j++) if (L[j][0] <= t) i = j;
  const cur = L[i][1], prev = L[Math.max(0, i - 1)][1], u = ease((t - L[i][0]) / 0.35), mix = (A, B) => A.map((v, k) => v + (B[k] - v) * u);
  return { pose: lerpP(HOLD[prev], HOLD[cur], u), at: mix(AT[prev], AT[cur]), target: mix(shinAt(prev), shinAt(cur)), arm: ARM[cur] || 'aN', tw: (TW[prev] ?? 0.45) + ((TW[cur] ?? 0.45) - (TW[prev] ?? 0.45)) * u, punch: !!FIST[cur] };
}
const PAD = { L: 36, W: 17, T: 10 };
// un foco: bloque con el frente acolchado (biselado), banda blanca, correa negra y manija; caras ocultas descartadas
function padMesh(cx, cy, cz, ax, yaw, toWorld, dims = PAD, pal = ['#d9302a', '#ef4b3c', '#a8201b', '#7e1712'], band = true, tw = 0.45) {
  const [dx, dy] = ax, fx = dy, fy = -dx, f = fx > 0 ? [fx, fy] : [-fx, -fy];   // eje largo (a lo largo del antebrazo) y frente (hacia el coach)
  const r = yaw * Math.PI / 180, cp = Math.cos(16 * Math.PI / 180), sp = Math.sin(16 * Math.PI / 180), V = [Math.sin(r) * cp, -sp, Math.cos(r) * cp];
  // el foco se gira ~35° sobre el antebrazo hacia la cámara, como lo inclina un entrenador: así se ve su cara acolchada
  const ct = Math.cos(tw), st = Math.sin(tw);
  const P = (l, w, t) => toWorld([cx + dx * l + f[0] * (t * ct - w * st), cy + dy * l + f[1] * (t * ct - w * st), cz + t * st + w * ct]);
  const { L, W, T } = dims, l2 = L / 2, w2 = W / 2, bev = 3;
  const F = [], C0 = P(0, 0, 0).w;
  const quad = (pts3, col) => { const p = pts3.map(q => q.w); const e1 = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], e2 = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]]; const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const L2 = Math.hypot(...n) || 1, fc = [0, 1, 2].map(k => p.reduce((s, q) => s + q[k], 0) / p.length), og = [fc[0] - C0[0], fc[1] - C0[1], fc[2] - C0[2]], sg = (n[0] * og[0] + n[1] * og[1] + n[2] * og[2]) < 0 ? -1 : 1; if (sg * (n[0] * V[0] + n[1] * V[1] + n[2] * V[2]) / L2 <= 0.01) return; F.push([p.reduce((s, q) => s + q[0] * V[0] + q[2] * V[2], 0) / p.length, pts3.map(q => q.s), col]); };
  // caja: atrás (contra el brazo), frente biselado hacia el coach
  const B = (sl, sw) => P(sl * l2, sw * w2, -T / 2), Fr = (sl, sw) => P(sl * (l2 - bev), sw * (w2 - bev), T / 2), M = (sl, sw) => P(sl * l2, sw * w2, T / 2 - bev);
  const [red, redL, redD, redDD] = pal;
  quad([B(-1, -1), B(1, -1), B(1, 1), B(-1, 1)], redDD);
  quad([B(-1, -1), B(-1, 1), M(-1, 1), M(-1, -1)], redD); quad([B(1, 1), B(1, -1), M(1, -1), M(1, 1)], redD);
  quad([B(1, -1), B(-1, -1), M(-1, -1), M(1, -1)], redD); quad([B(-1, 1), B(1, 1), M(1, 1), M(-1, 1)], redD);
  quad([M(-1, -1), M(-1, 1), Fr(-1, 1), Fr(-1, -1)], red); quad([M(1, 1), M(1, -1), Fr(1, -1), Fr(1, 1)], red);
  quad([M(1, -1), M(-1, -1), Fr(-1, -1), Fr(1, -1)], redD); quad([M(-1, 1), M(1, 1), Fr(1, 1), Fr(-1, 1)], redL);
  quad([Fr(-1, -1), Fr(-1, 1), Fr(1, 1), Fr(1, -1)], redL);
  if (!band) return F;
  // banda blanca al frente y correa negra que rodea el antebrazo
  const Fb = (l, sw) => P(l, sw * (w2 - bev), T / 2 + 0.25);
  quad([Fb(-3, -1), Fb(-3, 1), Fb(3, 1), Fb(3, -1)], '#f3efe6');
  const Bs = (l, sw, t) => P(l, sw * (w2 + 0.4), t);
  quad([Bs(-l2 * 0.55 - 2.5, -1, -T / 2 - 0.3), Bs(-l2 * 0.55 - 2.5, 1, -T / 2 - 0.3), Bs(-l2 * 0.55 + 2.5, 1, -T / 2 - 0.3), Bs(-l2 * 0.55 + 2.5, -1, -T / 2 - 0.3)], '#1d1b20');
  quad([Bs(-l2 * 0.55 - 2.5, 1, -T / 2), Bs(-l2 * 0.55 - 2.5, 1, T / 2 - bev), Bs(-l2 * 0.55 + 2.5, 1, T / 2 - bev), Bs(-l2 * 0.55 + 2.5, 1, -T / 2)], '#1d1b20');
  quad([Bs(-l2 * 0.55 + 2.5, -1, -T / 2), Bs(-l2 * 0.55 + 2.5, -1, T / 2 - bev), Bs(-l2 * 0.55 - 2.5, -1, T / 2 - bev), Bs(-l2 * 0.55 - 2.5, -1, -T / 2)], '#1d1b20');
  return F;
}
function sparring(c, t, yaw, ch, opts) {
  const { pose, at, target, arm: RA, tw, punch } = padAt(c, t), J = joints(pose, [0, 0]);
  const feet = Math.max(J.lN.a[1], J.lF.a[1], J.lN.to[1], J.lF.to[1]), oyy = GROUND - 3 - feet;
  // centro del foco del brazo cercano (en el cuerpo del sparring) -> se ubica al sparring para que el foco reciba la espinilla
  const arm = A => ({ e: A.e, w: A.w, ze: A.ze ?? 0, zw: A.zw ?? 0 });
  const aN = arm(J.aN), aF = arm(J.aF), ctr = (A, u) => [A.e[0] + (A.w[0] - A.e[0]) * u, A.e[1] + (A.w[1] - A.e[1]) * u, A.ze + (A.zw - A.ze) * u];
  const cN = RA === 'aF' ? ctr(aF, at[1]) : ctr(aN, at[0]), ox = target[0] + (punch ? 2 : 7) + cN[0] + PAD.T / 2 + 2;
  const toWorld = p => { const w = [ox - p[0], p[1] + oyy, p[2]]; return { w, s: PR(w[0], w[1], w[2], yaw) }; };
  let o = `<ellipse cx="${f1(PR(ox, GROUND, 0, yaw)[0])}" cy="${f1(PR(ox, GROUND, 0, yaw)[1] - 1)}" rx="26" ry="${f1(5 + VIEW.pitch * 0.35)}" fill="rgba(8,10,40,.26)"/>`;
  o += svgOf(figure(J, ch === 'kai' ? 'nia' : 'kai', { ...partnerOpts({ ...opts, gloves: false, mongkol: false }), yaw, mir: true, ox, oy: oyy }), { outline: '#2a1a26', outlineW: 2 });
  const faces = [];
  // protector de abdomen del entrenador
  faces.push(...padMesh(9, -14, 0, [0, -1], yaw, toWorld, { L: 30, W: 30, T: 8 }, ['#26242b', '#3a3742', '#1b1a1f', '#121116'], false, 0));
  for (const [A, u, k] of [[aF, at[1], 'aF'], [aN, at[0], 'aN']]) {
    const d = [A.w[0] - A.e[0], A.w[1] - A.e[1]], L = Math.hypot(...d) || 1, c3 = ctr(A, u);
    faces.push(...padMesh(c3[0], c3[1], c3[2], [d[0] / L, d[1] / L], yaw, toWorld, PAD, undefined, true, k === RA ? tw : 0.45));
  }
  faces.sort((p, q) => p[0] - q[0]).forEach(([, pts, col]) => { o += poly(pts, col, ' stroke="' + col + '" stroke-width="0.4" stroke-linejoin="round"'); });
  return o;
}

// aro amarillo en la lona bajo el pie que importa (el que va adelante, o el que se mueve primero)
function footMark(c, t, m, mt, yaw) {
  const mk = c.mark && c.mark(t); if (!mk || !m) return '';
  const [side, k] = mk; if (k <= 0.01) return '';
  const q = poseAt(m, mt), J = joints(q.p, q.root), L = J[side], fx = (L.a[0] + L.to[0]) / 2 + (c.ox ? c.ox(t) : 0), fz = (L.za + L.zt) / 2 + (c.oz ? c.oz(t) : 0);
  const yc = yaw + (c.turn ? c.turn(t) : 0), ring = (r) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2; return project(fx + Math.cos(a) * r * 1.25, GROUND - 1, fz + Math.sin(a) * r, yc); });
  const pts = P => P.map(p => f1(p[0]) + ',' + f1(p[1])).join(' ');
  return `<g opacity="${f1(k * 100) / 100}"><polygon points="${pts(ring(22))}" fill="rgba(245,184,46,.28)"/><polygon points="${pts(ring(17))}" fill="none" stroke="#f5b82e" stroke-width="2.6"/></g>`;
}
// El cuadro: fondo y coach en SVG (el mismo dibujo de la app), pasado a imagen; encima los globos en canvas.
export function makeRenderer(c, ch, opts, withText = true) {
  const stage = {};
  let busy = false;
  return (x, t, logoImg) => new Promise(res => {
    if (busy) return res(false); busy = true;
    const vb = camAt(c, t), [mid, mt] = moveAt(c, t), m = (c.local && c.local[mid]) || M[mid];
    const yaw = c.yaw(t), pitch0 = VIEW.pitch; VIEW.pitch = 16;
    let body; try { body = (c.room ? room(yaw, c.room) : arena(yaw)) + footMark(c, t, m, mt, yaw) + (c.partner === false ? '' : sparring(c, t, yaw, ch, opts)) + renderCoach(stage, m, mt, ch, opts, { yaw: yaw + (c.turn ? c.turn(t) : 0), oz: c.oz ? c.oz(t) : 0, ox: c.ox ? c.ox(t) : 0 }); } finally { VIEW.pitch = pitch0; }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${vb.map(v => v.toFixed(2)).join(' ')}" preserveAspectRatio="xMidYMid slice">${body}</svg>`;
    const img = new Image();
    img.onload = () => { x.drawImage(img, 0, 0, W, H); if (withText) overlay(x, c, t, logoImg); busy = false; res(true); };
    img.onerror = () => { busy = false; res(false); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

// ---------- tutoriales en video (con la voz del coach, unidos en el build) ----------
export const TUTV = ['patadas', 'guardias', 'pasos', 'golpes', 'calistenia', 'yoga', 'karate'];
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

// ---------- la página ----------
let RUN = null;
export function stopClase() { if (RUN) { RUN.stop(); RUN = null; } }

export function clase(view, id, hooks) {
  stopClase();
  const c = CLASES[id]; if (!c) { location.hash = '#inicio'; return; }
  const others = Object.values(CLASES).filter(x => x.id !== id);
  view.innerHTML = `<section class="sec clase">
    <a class="back" href="#t/${c.tech}">← ${esc(c.title)}</a>
    <h1>Clase con el coach</h1>
    <p class="lead">${esc(c.title)} · ${esc(c.sub)}. El coach te lo explica con su voz y te lo muestra paso a paso.</p>
    <div class="clStage"><canvas id="clC" width="${W}" height="${H}"></canvas><button class="clPlay" id="clPlay" aria-label="Reproducir la clase"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor"/></svg></button><div class="clBar"><i id="clBar"></i></div></div>
    <div class="row clCtl"><button class="btn" id="clGo">Reproducir clase</button><button class="btn alt" id="clRec">Crear reel con voz</button></div>
    <p class="vhint" id="clMsg">Subí el volumen. El reel se graba solo mientras el coach da la clase (${Math.round(c.dur)} s) y queda listo para compartir.</p>
    <div id="clOut"></div>
    ${TUTV.includes(id) ? `<div class="clVid" id="clVid" hidden><h2>Tutorial en video</h2><p class="vhint">El mismo tutorial, ya grabado con la voz del coach: miralo, compartilo o guardalo.</p><video controls playsinline preload="none" poster="videos/${id}.jpg" src="videos/${id}.mp4"></video><div class="row clCtl">${navigator.share ? '<button class="btn" id="clVShare">Compartir</button>' : ''}<a class="btn alt" href="videos/${id}.mp4" download="Martiall - ${esc(c.title)}.mp4">Guardar video</a></div></div>` : ''}
    <div class="clNext" id="clNext" hidden><h2>¿Te animás?</h2><p>Ahora hacela vos frente a la cámara: el coach cuenta las repeticiones y te corrige.</p>${c.practice.map(([id, n]) => `<a class="btn" href="#t/${id}">Practicar ${esc(n)}</a>`).join('')}</div>
    ${others.length ? `<h2>Más clases</h2><div class="clList">${others.map(o => `<a class="chip" href="#clase/${o.id}">${esc(o.title)}</a>`).join('')}</div>` : ''}
  </section>`;
  tutVideos().then(ok => { const box = view.querySelector('#clVid'); if (box && ok.includes(id)) box.hidden = false; });
  const vs = view.querySelector('#clVShare'); if (vs) vs.onclick = () => shareTut(id, c.title);
  const cv = view.querySelector('#clC'), x = cv.getContext('2d'), draw = makeRenderer(c, hooks.ch, hooks.opts);
  const logoImg = new Image(); logoImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(LOGO.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" '));
  const fontsReady = Promise.all(['58px Anton', '700 54px Barlow', '600 44px Barlow'].map(f => document.fonts?.load(f).catch(() => {}))).catch(() => {});
  fontsReady.then(() => draw(x, 0.4, logoImg));
  const bar = view.querySelector('#clBar'), msg = view.querySelector('#clMsg'), go = view.querySelector('#clGo'), recB = view.querySelector('#clRec'), big = view.querySelector('#clPlay');

  let st = null;   // { t0, src | el, raf, rec }
  const clock = () => !st ? 0 : st.el ? st.el.currentTime : st.ac.currentTime - st.t0;
  function stop(keep) {
    if (!st) return; cancelAnimationFrame(st.raf);
    try { st.src?.stop(); } catch (e) {} try { st.el?.pause(); } catch (e) {}
    const s = st; st = null; go.textContent = 'Reproducir clase'; big.hidden = false; recB.disabled = false;
    if (s.rec && s.rec.state !== 'inactive') { if (keep) s.rec.stop(); else { s.rec.ondataavailable = null; s.rec.onstop = null; s.rec.stop(); } }
  }
  RUN = { stop: () => stop(false) };

  async function start(record) {
    stop(false); VO.stop(); await fontsReady;
    const ac = VO.unlock(); let buf = null;
    if (ac && !ac.fake) { try { buf = await VO.load(c.voice); } catch (e) {} }
    st = { ac, raf: 0 };
    let dest = null;
    if (buf && ac.state === 'running') {
      const src = ac.createBufferSource(); src.buffer = buf; src.connect(ac.destination);
      if (record) { dest = ac.createMediaStreamDestination(); src.connect(dest); }
      st.src = src; st.t0 = ac.currentTime + 0.05; src.start(st.t0);
    } else {
      // plan B (iPhone en silencio, o sin motor de audio): la voz suena con un <audio>
      const el = new Audio(`voice/${c.voice}.mp3`); el.setAttribute('playsinline', ''); st.el = el;
      try { await el.play(); } catch (e) { msg.textContent = 'No se pudo reproducir la voz: revisá el volumen y probá de nuevo.'; }
      if (record && ac && !ac.fake) { try { const n = ac.createMediaElementSource(el); n.connect(ac.destination); dest = ac.createMediaStreamDestination(); n.connect(dest); } catch (e) {} }
    }
    go.textContent = 'Detener'; big.hidden = true; recB.disabled = true; view.querySelector('#clNext').hidden = true;
    if (record) {
      const vs = cv.captureStream ? cv.captureStream(30) : null;
      if (!vs || !window.MediaRecorder) { msg.textContent = 'Este navegador no puede grabar video. Probá con Chrome o Safari actualizado.'; stop(false); return; }
      const tracks = [...vs.getVideoTracks(), ...(dest ? dest.stream.getAudioTracks() : [])];
      const type = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
      const rec = new MediaRecorder(new MediaStream(tracks), type ? { mimeType: type, videoBitsPerSecond: 5_000_000 } : {}), chunks = [];
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      rec.onstop = () => done(new Blob(chunks, { type: rec.mimeType || type || 'video/webm' }), !!dest);
      rec.start(500); st.rec = rec; msg.textContent = 'Grabando la clase… no cambies de pantalla.';
    } else msg.textContent = 'Clase en curso.';
    const loop = async () => {
      if (!st) return;
      const t = clock(); bar.style.width = Math.min(100, t / c.dur * 100) + '%';
      if (t >= c.dur) { const r = !!st.rec; stop(true); view.querySelector('#clNext').hidden = false; if (!r) msg.textContent = 'Fin de la clase. ¿La practicás?'; else msg.textContent = 'Preparando tu reel…'; return; }
      await draw(x, Math.max(0, t), logoImg);
      if (st) st.raf = requestAnimationFrame(loop);
    };
    st.raf = requestAnimationFrame(loop);
  }

  function done(blob, withVoice) {
    const ext = /mp4/.test(blob.type) ? 'mp4' : 'webm', name = `martiall-clase-${c.id}.${ext}`, url = URL.createObjectURL(blob);
    const file = new File([blob], name, { type: blob.type });
    const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
    view.querySelector('#clOut').innerHTML = `<div class="clReel"><video src="${url}" controls playsinline></video>
      <div class="row">${canShare ? '<button class="btn" id="clShare">Compartir en redes</button>' : ''}<a class="btn alt" href="${url}" download="${name}">Guardar video</a>${hooks.publish ? '<button id="clPub">Publicar en la comunidad</button>' : ''}</div></div>`;
    msg.textContent = withVoice ? 'Tu reel está listo, con la voz del coach.' : 'Tu reel está listo, pero sin voz: este navegador no dejó grabar el audio.';
    const sh = view.querySelector('#clShare'); if (sh) sh.onclick = async () => { try { await navigator.share({ files: [file], title: `Clase: ${c.title}`, text: `${c.title} con el coach de #Martiall` }); } catch (e) {} };
    const pb = view.querySelector('#clPub'); if (pb) pb.onclick = () => hooks.publish(file, { title: `Clase: ${c.title}`, disc: c.disc, kind: 'clase' });
  }

  go.onclick = () => (st ? stop(false) : start(false));
  big.onclick = () => start(false);
  recB.onclick = () => start(true);
  return RUN;
}
