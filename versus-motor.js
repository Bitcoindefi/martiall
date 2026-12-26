// Reglas del modo Versus, sin pantalla ni cámara ni red: dos personas hacen la misma canción de golpes al mismo tiempo, cada una con su teléfono, y gana quien suma más puntos.
// Las notas caen al compás por una pista, como en Guitar Hero. Los dos teléfonos arman la misma canción a partir de la misma semilla. Se prueba con node (tests/versus.test.mjs).
import { grade, GOLPES } from './track.js';
import { LAG, multDe } from './pelea-motor.js';

export const PUNTOS = { p: 100, b: 70, o: 40, f: 0 };
export const INTRO = 8; // pulsos de entrada antes de la primera nota
const NOTA = 2,
  PIERNA = 3,
  COMPAS = 4; // pulsos que ocupa un golpe de puño y uno de pierna; cada frase empieza en un compás
// bpm: velocidad de la música. pulsos: cuánto dura. frases: las combinaciones que se van sorteando
export const NIVELES = {
  facil: {
    n: 'Fácil',
    pide: 'Jab y directo',
    bpm: 80,
    pulsos: 100,
    frases: [
      ['jab', 'jab', 'jab', 'cross'],
      ['jab', 'cross', 'jab', 'cross'],
      ['jab', 'jab', 'cross', 'cross'],
      ['cross', 'jab', 'cross', 'jab']
    ]
  },
  medio: {
    n: 'Medio',
    pide: 'Suma gancho y uppercut',
    bpm: 100,
    pulsos: 124,
    frases: [
      ['jab', 'cross', 'hook', 'cross'],
      ['jab', 'cross', 'hook', 'upper'],
      ['hook', 'upper', 'hook', 'cross'],
      ['jab', 'jab', 'cross', 'hook'],
      ['jab', 'upper', 'hook', 'cross']
    ]
  },
  dificil: {
    n: 'Difícil',
    pide: 'Suma codo y rodilla, más rápido',
    bpm: 120,
    pulsos: 148,
    cuerpo: true,
    frases: [
      ['jab', 'cross', 'hook', 'cross'],
      ['jab', 'cross', 'knee'],
      ['elbow', 'hook', 'cross', 'hook'],
      ['knee', 'cross', 'hook'],
      ['hook', 'upper', 'hook', 'elbow'],
      ['jab', 'elbow', 'knee']
    ]
  }
};
// números al azar que salen iguales en los dos teléfonos con la misma semilla
export const azarDe = semilla => {
  let s = (Math.abs(Math.trunc(semilla)) % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
const esPierna = id => GOLPES[id].startsWith('pierna');
export const tecnicasDe = nivel => [...new Set(NIVELES[nivel].frases.flat())];
// por qué lado de la pista cae cada golpe, como se ve en el espejo de la pantalla: la mano izquierda a la izquierda y las piernas al medio
export function carrilDe(id, zurdo = false) {
  if (esPierna(id)) return 'medio';
  return GOLPES[id].endsWith('L') === !zurdo ? 'izq' : 'der';
}

// La canción entera, armada de antemano: las dos personas reciben exactamente las mismas notas.
export function componer(nivel, rng = Math.random) {
  const N = NIVELES[nivel],
    beat = 60 / N.bpm,
    notas = [],
    ultimo = N.pulsos - COMPAS;
  let pulso = INTRO,
    antes = null,
    n = 0;
  for (;;) {
    const otras = N.frases.filter(f => f !== antes),
      f = otras[Math.floor(rng() * otras.length) % otras.length],
      largo = f.reduce((a, id) => a + (esPierna(id) ? PIERNA : NOTA), 0);
    if (pulso + largo > ultimo) break;
    let p = pulso;
    for (const id of f) {
      notas.push({ n: ++n, id, pulso: p, at: p * beat });
      p += esPierna(id) ? PIERNA : NOTA;
    }
    antes = f;
    pulso = Math.ceil(p / COMPAS) * COMPAS;
  }
  const final = notas[Math.floor(notas.length * 0.75)].at; // el último cuarto vale doble: hasta el final se puede dar vuelta
  for (const m of notas) m.doble = m.at >= final;
  return { notas, beat, dur: N.pulsos * beat, final };
}

const jugador = () => ({ puntos: 0, combo: 0, mult: 1, st: { p: 0, b: 0, o: 0, f: 0, notas: 0, mejor: 0, suma: 0, tec: {} } });
// La persona 0 es la de este teléfono y la 1 es el amigo. remoto: las notas del amigo llegan ya puntuadas por la red, con recibe(), y se las espera.
const GRACIA = 4; // segundos que se espera, al final, a que lleguen las últimas notas del amigo
export function crearVersus({ nivel = 'facil', rng = Math.random, remoto = false } = {}) {
  const C = componer(nivel, rng),
    hw = Math.min(0.45, C.beat * NOTA * 0.42),
    ev = [];
  const E = { nivel, t: 0, dur: C.dur, beat: C.beat, hw, notas: C.notas, final: C.final, enFinal: false, fase: 'juega', J: [jugador(), jugador()], lider: null, gana: null };
  const hechas = [new Map(), new Map()]; // por persona: lo mejor que se vio de cada nota, y si ya se cerró
  const manda = (k, x) => ev.push({ k, ...x });
  const lee = (j, n) => {
    let h = hechas[j].get(n);
    if (!h) {
      h = { s: null, msg: '', lista: false };
      hechas[j].set(n, h);
    }
    return h;
  };
  const abierta = m => Math.abs(E.t - (m.at + LAG)) <= hw + 1e-9;
  function cierra(j, m) {
    const h = lee(j, m.n),
      P = E.J[j],
      S = P.st,
      s = h.s ?? 0,
      [txt, , k] = grade(s),
      T = S.tec[m.id] || (S.tec[m.id] = { n: 0, sum: 0 });
    h.lista = true;
    S[k]++;
    S.notas++;
    S.suma += s;
    T.n++;
    T.sum += s;
    P.combo = k === 'p' || k === 'b' ? P.combo + 1 : 0;
    P.mult = multDe(P.combo);
    S.mejor = Math.max(S.mejor, P.combo);
    const pts = Math.round(PUNTOS[k] * P.mult * (m.doble ? 2 : 1));
    P.puntos += pts;
    manda('nota', { j, n: m.n, id: m.id, g: k, txt, pts, combo: P.combo, mult: P.mult, s, visto: h.s != null, msg: k === 'p' ? '' : h.msg });
  }
  function adelante() {
    const [a, b] = E.J.map(x => x.puntos);
    if (a === b) return 'empate';
    return a > b ? 0 : 1;
  }
  // las notas que ya pasaron sin respuesta quedan como Fallo. Las del amigo las cierra su teléfono
  const propias = remoto ? [0] : [0, 1];
  function vencidas() {
    for (const m of E.notas) {
      if (E.t <= m.at + LAG + hw) break;
      for (const j of propias) if (!lee(j, m.n).lista) cierra(j, m);
    }
  }
  function termina() {
    const falta = remoto && E.t < E.dur + GRACIA && E.J[1].st.notas < E.notas.length;
    if (E.t < E.dur || falta) return;
    E.fase = 'fin';
    E.gana = adelante();
    manda('fin', { quien: E.gana });
  }
  function mideLider() {
    const g = adelante(),
      quien = g === 'empate' ? E.lider : g;
    if (quien !== E.lider) {
      const primero = E.lider == null;
      E.lider = quien;
      if (!primero) manda('pasa', { j: quien });
    }
  }
  return {
    E,
    // notas que esa persona puede pegar ahora
    abiertas(j) {
      return E.fase === 'juega' ? E.notas.filter(m => abierta(m) && !lee(j, m.n).lista) : [];
    },
    // s de 0 a 1: qué tan bien se vio el golpe en este cuadro. Queda el mejor; un Perfecto se canta en el momento
    punto(j, n, s, msg = '') {
      const m = E.notas.find(x => x.n === n);
      if (!m || s == null || E.fase !== 'juega' || !abierta(m)) return;
      const h = lee(j, n);
      if (h.lista || (h.s != null && s <= h.s)) return;
      h.s = cl(s, 0, 1);
      h.msg = msg;
      if (grade(h.s)[2] === 'p') {
        cierra(j, m);
        mideLider();
      }
    },
    // una nota del amigo, puntuada en su teléfono
    recibe(n, s) {
      const m = E.notas.find(x => x.n === n);
      if (!m || E.fase !== 'juega' || !Number.isFinite(s)) return;
      const h = lee(1, n);
      if (h.lista) return;
      h.s = cl(s, 0, 1);
      cierra(1, m);
      mideLider();
    },
    estado(j, n) {
      return hechas[j].get(n)?.lista || false;
    },
    // de -1 (gana la izquierda por mucho) a 1 (gana la derecha)
    ventaja() {
      const [a, b] = E.J.map(x => x.puntos);
      return cl((b - a) / (0.25 * (a + b) + 400), -1, 1);
    },
    tick(dt) {
      if (E.fase !== 'juega') return;
      E.t += dt;
      vencidas();
      mideLider();
      if (!E.enFinal && E.t >= E.final - 2 * E.beat) {
        E.enFinal = true;
        manda('final');
      }
      termina();
    },
    eventos() {
      return ev.splice(0);
    }
  };
}
// lo que más le conviene practicar a esa persona: la técnica con peor nota media, si no llegó a Perfecto
export function peorTecnica(st) {
  const T = Object.entries(st.tec)
    .map(([id, t]) => ({ id, media: t.sum / t.n }))
    .filter(x => x.media < 0.85)
    .sort((a, b) => a.media - b.media);
  return T[0] || null;
}
