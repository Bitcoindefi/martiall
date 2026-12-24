// Reglas de la pelea, sin pantalla ni cámara: vida, aguante, rounds y la cabeza del rival. Se prueba con node (tests/pelea.test.mjs).
export const NIVEL = {
  facil: { n: 'Fácil', aviso: 1.45, espera: [1.9, 3.0], dano: 0.6, vida: 95, combo: 0.1 },
  normal: { n: 'Normal', aviso: 1.1, espera: [1.4, 2.4], dano: 1, vida: 150, combo: 0.3 },
  dificil: { n: 'Difícil', aviso: 0.85, espera: [1.0, 1.9], dano: 1.25, vida: 190, combo: 0.5 }
};
// Lo que tira el rival. 'rec' es el tiempo desde que sale el golpe hasta que llega; con qué se evita bien cada uno
export const ATAQUE = { jab: { n: 'Jab', d: 8, rec: 0.3, pide: 'esquiva' }, cross: { n: 'Directo', d: 14, rec: 0.42, pide: 'esquiva' }, hook: { n: 'Gancho', d: 12, rec: 0.4, pide: 'cubre' } };
export const GOLPE = { jab: { d: 1.5, c: 7 }, cross: { d: 3, c: 12 } }, ENTRE = 0.3;   // entre dos golpes tuyos tiene que pasar un tercio de segundo: nadie pega más rápido;
export const ROUNDS = 3, SEG = 45, PAUSA = 20;
const cl = (x, a, b) => Math.max(a, Math.min(b, x));

export function crearPelea({ nivel = 'normal', rng = Math.random, tolerancia = 0.2 } = {}) {
  const N = NIVEL[nivel] || NIVEL.normal, ev = [];
  const E = { fase: 'pelea', round: 1, t: 0, reloj: SEG, vos: 100, rival: N.vida, max: N.vida, aguante: 100, est: 'guardia', et: 0, dur: 1.8, at: null, abre: 0, hechos: [], tolerancia,
    st: { tirados: 0, llegaron: 0, qs: 0, sinGuardia: 0, ataques: 0, esquives: 0, cubiertos: 0, comidos: 0, dano: 0, recibido: 0, contras: 0 }, gana: null, por: '' };
  let def = { esquiva: false, cubre: false, guardia: false }, cola = 0, desde = -9, ultG = -9;
  const r = (a, b) => a + (b - a) * rng(), manda = (k, x = {}) => ev.push({ k, ...x }), pasa = (e, d) => { E.est = e; E.et = 0; E.dur = d; };
  const enGuardia = () => pasa('guardia', r(...N.espera) * (1 - 0.1 * (E.round - 1)));
  function ataca(rapido) {
    const x = rng(); E.at = x < 0.42 ? 'jab' : x < 0.72 ? 'cross' : 'hook'; E.st.ataques++;
    pasa('aviso', N.aviso * (rapido ? 0.75 : 1)); manda('aviso', { tipo: E.at, dur: E.dur + ATAQUE[E.at].rec, pide: ATAQUE[E.at].pide });
  }
  function termina(quien, por) { E.fase = 'fin'; E.gana = quien; E.por = por; manda('fin', { quien, por }); }
  function llega() {   // el golpe del rival llegó: se decide con lo que estabas haciendo
    const a = ATAQUE[E.at], S = E.st; let res, k;
    if (def.esquiva && a.pide === 'esquiva') { res = 'esquive'; k = 0; S.esquives++; }
    else if (def.cubre) { res = 'cubre'; k = a.pide === 'cubre' ? 0 : 0.2; S.cubiertos++; }
    else { res = def.guardia ? 'guardia' : 'limpio'; k = def.guardia ? 0.5 : 1; S.comidos++; }
    const d = a.d * k * N.dano; E.vos = cl(E.vos - d, 0, 100); S.recibido += d; manda('llega', { tipo: E.at, res, d });
    const bien = res === 'esquive' || (res === 'cubre' && a.pide === 'cubre');
    if (E.vos <= 0) return termina('rival', 'KO');
    if (cola > 0 && !bien) { cola--; return ataca(true); }
    cola = 0; E.abre = res === 'esquive' ? 2 : bien ? 1.7 : 1; pasa('abierto', res === 'esquive' ? 1.25 : bien ? 1.0 : 0.35); if (bien) manda('abre', { dur: E.dur });
  }
  return {
    E, defensa(d) { def = d; }, tolerancia(x) { E.tolerancia = cl(x, 0, 0.45); },
    // tu golpe: tipo 'jab' o 'cross', q de 0 a 1 es la técnica, otra = la otra mano quedó arriba
    golpe({ tipo, q = 0.7, otra = true }) {
      if (E.fase !== 'pelea') return; const G = GOLPE[tipo], S = E.st; if (!G || E.t - ultG < ENTRE) return; ultG = E.t;
      S.tirados++; S.qs += q; if (!otra) S.sinGuardia++;
      const cansado = E.aguante < 20; E.aguante = cl(E.aguante - G.c, 0, 100); desde = 0;
      E.hechos.push(tipo); if (E.hechos.length > 5) E.hechos.shift();
      // te lee: si repetís siempre lo mismo contra su guardia, lo esquiva y contesta
      if (E.est === 'guardia' && E.hechos.length === 5 && E.hechos.filter(x => x === tipo).length === 5) { E.hechos = []; manda('leido', { tipo }); return pasa('esquiva', 0.7); }
      const k = E.est === 'abierto' ? E.abre : E.est === 'aviso' ? 0.8 : E.est === 'golpe' ? 0.6 : E.est === 'esquiva' ? 0 : 0.3;
      if (!k) return manda('aire', { tipo });
      const d = G.d * (0.4 + 0.8 * q) * k * (cansado ? 0.5 : 1); E.rival = cl(E.rival - d, 0, E.max); S.llegaron++; S.dano += d; if (E.est === 'abierto' && k > 1) S.contras++;
      manda('pega', { tipo, d, q, mult: k, cansado, otra }); if (E.rival <= 0) termina('vos', 'KO');
    },
    seguir() { if (E.fase === 'descanso') E.reloj = Math.min(E.reloj, 3); },
    tick(dt) {
      if (E.fase === 'fin') return; E.t += dt; E.reloj -= dt; E.et += dt; desde += dt;
      if (E.fase === 'descanso') { E.aguante = cl(E.aguante + 12 * dt, 0, 100); if (E.reloj <= 0) { E.fase = 'pelea'; E.round++; E.reloj = SEG; enGuardia(); manda('round', { n: E.round }); } return; }
      if (desde > 0.35) E.aguante = cl(E.aguante + (def.guardia || def.cubre ? 17 : 9) * dt, 0, 100);
      if (E.est === 'guardia' && E.et >= E.dur) { cola = rng() < N.combo + 0.1 * (E.round - 1) ? 1 : 0; ataca(false); }
      else if (E.est === 'esquiva' && E.et >= E.dur) ataca(true);
      else if (E.est === 'aviso' && E.et >= E.dur) { pasa('golpe', ATAQUE[E.at].rec); manda('sale', { tipo: E.at }); }
      // la cámara llega tarde: si todavía no se vio la defensa se espera un poco antes de contar el golpe
      else if (E.est === 'golpe' && E.et >= E.dur) { const p = ATAQUE[E.at].pide, ya = p === 'esquiva' ? def.esquiva : def.cubre; if (ya || E.et >= E.dur + E.tolerancia) llega(); }
      else if (E.est === 'abierto' && E.et >= E.dur) enGuardia();
      if (E.fase === 'pelea' && E.reloj <= 0 && E.est !== 'golpe') {
        if (E.round >= ROUNDS) { const a = E.st.dano / E.max, b = E.st.recibido / 100; termina(Math.abs(a - b) < 0.03 ? 'empate' : a > b ? 'vos' : 'rival', 'puntos'); }
        else { E.fase = 'descanso'; E.reloj = PAUSA; E.vos = cl(E.vos + 15, 0, 100); cola = 0; pasa('guardia', 2); manda('descanso', { n: E.round }); }
      }
    },
    eventos() { return ev.splice(0); }
  };
}
// qué conviene corregir, a partir de lo que pasó
export function consejo(S) {
  if (S.tirados >= 5 && S.sinGuardia / S.tirados > 0.35) return `Bajaste la otra mano en ${S.sinGuardia} de ${S.tirados} golpes. Mientras una pega, la otra cuida la cara.`;
  if (S.ataques >= 4 && S.comidos / S.ataques > 0.5) return 'Te llegaron más de la mitad de los golpes. Mirá el cartel: amarillo es esquivar, azul es cubrirte.';
  if (S.tirados >= 8 && S.contras / S.tirados < 0.25) return 'Tiraste mucho contra su guardia. Esperá, esquivá y pegá cuando queda abierto: ahí vale el doble.';
  if (S.tirados && S.qs / S.tirados < 0.6) return 'Estirá los golpes más rápido y a la altura de tu hombro.';
  return S.tirados < 5 ? 'Tirá más golpes: después de cada esquive tenés una ventana para pegar.' : 'Buena pelea. Probá el nivel siguiente.';
}
