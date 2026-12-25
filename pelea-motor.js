// Reglas del modo Pelea, sin pantalla ni cámara: vida, daño por nota, combo, turnos, rounds y rivales. Se prueba con node (tests/pelea.test.mjs).
// La pelea es una lista de marcas que llegan al ritmo: en tu turno, técnicas que tenés que hacer justo cuando llegan; en el turno del rival, ataques que piden una defensa.
// La pantalla le cuenta al motor qué vio la cámara (punto() para las técnicas, defensa() para las defensas) y dibuja lo que el motor avisa en eventos().
import { grade } from './track.js';

export const ROUNDS = 3, SEG = 60, PAUSA = 15, LAG = 0.15;   // LAG: lo que tarda la cámara en ver el golpe, igual que en el juego de siempre
export const DANO = { p: 10, b: 7, o: 4, f: 0 };
export const multDe = c => c >= 8 ? 3 : c >= 5 ? 2 : c >= 3 ? 1.5 : 1;   // el mismo multiplicador que los puntos del juego
export const BONO = 1.5;   // después de una buena defensa, el próximo golpe pega más fuerte
// dónde recibe el rival cada técnica, y cuánto lugar necesita en el ritmo (una patada tarda más que un jab)
export const ZONA = { jab: 'cara', cross: 'cara', hook: 'cara', upper: 'cara', elbow: 'cara', highkick: 'cara', knee: 'cuerpo', teep: 'cuerpo', rkick: 'cuerpo', frontkick: 'cuerpo', lowkick: 'pierna' };
const PESO = { knee: 1.35, teep: 1.4, rkick: 1.5, lowkick: 1.45, frontkick: 1.4, highkick: 1.6, upper: 1.1, elbow: 1.1 };
// lo que tira el rival: 'rec' es lo que tarda el golpe desde que sale hasta que llega, 'pide' la defensa que lo frena y 'mov' su movimiento 3D
export const ATAQUE = {
  jab: { n: 'jab', rec: 0.27, mov: 'jab', mano: 'l' }, cross: { n: 'directo', rec: 0.35, mov: 'cross', mano: 'r' }, hook: { n: 'gancho', rec: 0.36, mov: 'hook', mano: 'l' },
  upper: { n: 'uppercut', rec: 0.38, mov: 'upper', mano: 'r' }, elbow: { n: 'codazo', rec: 0.35, mov: 'codo', mano: 'r' },
  rkick: { n: 'patada', rec: 0.45, mov: 'round', mano: 'foot_r' }, lowkick: { n: 'patada baja', rec: 0.45, mov: 'baja', mano: 'foot_r' }, knee: { n: 'rodillazo', rec: 0.45, mov: 'rodilla', mano: 'foot_r' }
};
export const DEFENSA = { cubre: { n: 'Bloqueo', orden: 'CUBRITE', como: 'Los dos guantes a la cara', foto: 'gbx' }, esquiva: { n: 'Esquiva', orden: 'ESQUIVÁ', como: 'Tronco a un costado, o agachate', foto: 'roll' }, check: { n: 'Bloqueo de patada', orden: 'LEVANTÁ LA RODILLA', como: 'Rodilla adelantada arriba: frená la patada', foto: 'check' } };
// Los tres rivales. beat: segundos entre marcas. aviso: cuánto antes avisa su ataque. dano: lo que te saca un golpe sin defender.
// frases: cuántas combinaciones seguidas te deja tirar antes de atacar. doble: qué tan seguido ataca dos veces. cuerpo: si la cámara te tiene que ver las piernas.
export const RIVALES = {
  principiante: { n: 'Principiante', nombre: 'Beto', vida: 100, ritmo: 'lento', pide: 'jab, directo y guardia', beat: 1.5, aviso: 1.8, dano: 10, frases: 2, doble: 0,
    combos: [['jab'], ['cross'], ['jab', 'cross'], ['jab', 'jab'], ['jab', 'cross', 'jab']], ataques: [['jab', 'cubre'], ['cross', 'cubre']] },
  boxeador: { n: 'Boxeador', nombre: 'Ramos', vida: 150, ritmo: 'medio', pide: 'ganchos, uppercut y esquiva', beat: 1.2, aviso: 1.35, dano: 16, frases: 2, doble: 0.35, abre: 'principiante',
    combos: [['jab', 'cross'], ['hook'], ['upper'], ['jab', 'cross', 'hook'], ['hook', 'upper'], ['cross', 'hook', 'cross'], ['jab', 'upper'], ['jab', 'jab', 'cross']], ataques: [['jab', 'esquiva'], ['cross', 'esquiva'], ['hook', 'cubre'], ['upper', 'cubre']] },
  muaythai: { n: 'Muay Thai', nombre: 'Niran', vida: 200, ritmo: 'rápido', pide: 'patadas, rodillas, codos y bloqueo de patada', beat: 1.0, aviso: 1.1, dano: 20, frases: 2, doble: 0.6, abre: 'boxeador', cuerpo: true,
    combos: [['jab', 'cross', 'rkick'], ['teep'], ['rkick'], ['knee'], ['elbow'], ['jab', 'knee'], ['cross', 'elbow'], ['jab', 'hook', 'lowkick'], ['teep', 'cross'], ['lowkick'], ['cross', 'rkick'], ['elbow', 'knee']],
    ataques: [['rkick', 'check'], ['lowkick', 'check'], ['rkick', 'check'], ['cross', 'esquiva'], ['elbow', 'cubre'], ['hook', 'cubre']] }
};
export const ORDEN = Object.keys(RIVALES);
// progreso: qué rivales están abiertos y a cuál le sigue cada uno
export const abierto = (id, ganados = {}) => !RIVALES[id].abre || !!ganados[RIVALES[id].abre];
export const siguiente = id => ORDEN.find(k => RIVALES[k].abre === id) || null;
export const tecnicasDe = id => [...new Set(RIVALES[id].combos.flat())];
const cl = (x, a, b) => Math.max(a, Math.min(b, x));

// practica: sin cámara no hay notas ni daño; la pelea corre igual para seguirla
export function crearPelea({ rival = 'principiante', rng = Math.random, tolerancia = 0.2, practica = false } = {}) {
  const R = RIVALES[rival] || RIVALES.principiante, ev = [], hw = Math.min(0.45, R.beat * 0.42), HORIZ = 6;
  const E = { rival: R.vida, max: R.vida, vos: 100, fase: 'pelea', round: 1, t: 0, tr: 0, reloj: SEG, combo: 0, mult: 1, bono: 1, turno: 'vos', cola: [], practica, tolerancia, hw, beat: R.beat, gana: null, por: '',
    st: { p: 0, b: 0, o: 0, f: 0, notas: 0, mejor: 0, dano: 0, recibido: 0, ataques: 0, frenados: 0, medias: 0, tec: {}, def: {} } };
  let prox = R.beat * 2, turno = 'vos', hechas = 0, cerrado = false, n = 0, ult = null, def = {};
  const manda = (k, x = {}) => ev.push({ k, ...x }), elige = a => a[Math.floor(rng() * a.length) % a.length];
  function termina(quien, por) { E.fase = 'fin'; E.gana = quien; E.por = por; E.cola = []; manda('fin', { quien, por }); }
  // arma lo que viene: tus combinaciones y, entre ellas, los ataques del rival. Nada queda a medias al sonar la campana
  function planifica() {
    while (!cerrado && prox < E.tr + HORIZ) {
      if (turno === 'vos') {
        let c = elige(R.combos); if (c === ult && R.combos.length > 1) c = R.combos[(R.combos.indexOf(c) + 1) % R.combos.length]; ult = c;
        let t = prox; const marcas = c.map(id => { const m = { n: ++n, k: 'golpe', id, at: t, zona: ZONA[id] || 'cuerpo', frase: c }; t += R.beat * (PESO[id] || 1); return m; });
        if (marcas[marcas.length - 1].at + LAG + hw > SEG - 0.1) { cerrado = true; break; }
        E.cola.push(...marcas); prox = t + R.beat * 0.6;
        if (++hechas >= R.frases) { hechas = 0; turno = 'rival'; }
      } else {
        const veces = rng() < R.doble + 0.1 * (E.round - 1) * (R.doble ? 1 : 0) ? 2 : 1;
        for (let i = 0; i < veces && !cerrado; i++) {
          const [tipo, pide] = elige(R.ataques), A = ATAQUE[tipo], aviso = R.aviso * (i ? 0.7 : 1), at = prox + aviso + A.rec;
          if (at + 0.5 > SEG - 0.1) { cerrado = true; break; }
          E.cola.push({ n: ++n, k: 'defensa', id: tipo, pide, aviso: prox, sale: at - A.rec, at }); prox = at + R.beat * 0.8;
        }
        turno = 'vos'; prox += R.beat * 0.9;
      }
    }
  }
  function nota(m) {   // se cerró la ventana de una técnica: nota, combo y daño
    const S = E.st; E.cola.splice(E.cola.indexOf(m), 1);
    if (practica) return manda('nota', { n: m.n, id: m.id, zona: m.zona, g: null, d: 0 });
    const visto = m.s != null, s = visto ? m.s : 0, g = grade(s), k = g[2], T = S.tec[m.id] || (S.tec[m.id] = { n: 0, sum: 0, msgs: {} });
    S[k]++; S.notas++; T.n++; T.sum += s; const msg = !visto ? 'No te vi bien: entrá entero en el cuadro' : s < 0.85 && m.msg ? m.msg : ''; if (msg && visto) T.msgs[msg] = (T.msgs[msg] || 0) + 1;
    E.combo = k === 'p' || k === 'b' ? E.combo + 1 : 0; E.mult = multDe(E.combo); S.mejor = Math.max(S.mejor, E.combo);
    const bono = DANO[k] ? E.bono : 1, d = DANO[k] * E.mult * bono; if (DANO[k]) E.bono = 1;
    E.rival = cl(E.rival - d, 0, E.max); S.dano += d;
    manda('nota', { n: m.n, id: m.id, zona: m.zona, g: k, txt: g[0], s, d, mult: E.mult, combo: E.combo, bono: bono > 1, msg });
    if (E.rival <= 0) termina('vos', 'KO');
  }
  function llega(m) {   // el golpe del rival llegó: se decide con la defensa que se vio
    const S = E.st, D = S.def[m.pide] || (S.def[m.pide] = { n: 0, ok: 0 }); E.cola.splice(E.cola.indexOf(m), 1);
    if (practica) return manda('llega', { n: m.n, tipo: m.id, pide: m.pide, res: 'practica', d: 0 });
    S.ataques++; D.n++;
    if (m.ok) { S.frenados++; D.ok++; E.bono = BONO; return manda('llega', { n: m.n, tipo: m.id, pide: m.pide, res: 'bien', d: 0 }); }
    const d = R.dano * (m.algo ? 0.5 : 1); if (m.algo) S.medias++; E.vos = cl(E.vos - d, 0, 100); S.recibido += d; E.combo = 0; E.mult = 1;
    manda('llega', { n: m.n, tipo: m.id, pide: m.pide, res: m.algo ? 'medias' : 'limpio', d });
    if (E.vos <= 0) termina('rival', 'KO');
  }
  manda('round', { n: 1 });
  return {
    E, R,
    // técnicas con la ventana abierta ahora: la pantalla las puntúa con la cámara y avisa con punto()
    abiertas() { return E.fase === 'pelea' ? E.cola.filter(m => m.k === 'golpe' && Math.abs(E.tr - (m.at + LAG)) <= hw) : []; },
    // s de 0 a 1: qué tan bien se vio la técnica en este cuadro; queda el mejor de la ventana. msg: qué corregir
    punto(num, s, msg = '') { const m = E.cola.find(x => x.n === num); if (!m || m.k !== 'golpe' || s == null || Math.abs(E.tr - (m.at + LAG)) > hw + 1e-9) return; if (m.s == null || s > m.s) { m.s = cl(s, 0, 1); m.msg = msg; } },
    // lo que estás haciendo ahora: { cubre, esquiva, check }
    defensa(d) { def = d || {}; },
    tolerancia(x) { E.tolerancia = cl(x, 0, 0.45); },
    seguir() { if (E.fase === 'descanso') E.reloj = Math.min(E.reloj, 3); },
    tick(dt) {
      if (E.fase === 'fin') return; E.t += dt;
      if (E.fase === 'descanso') { E.reloj -= dt; if (E.reloj <= 0) { E.fase = 'pelea'; E.round++; E.tr = 0; E.reloj = SEG; prox = R.beat * 2; turno = 'vos'; hechas = 0; cerrado = false; manda('round', { n: E.round }); } return; }
      E.tr += dt; E.reloj = Math.max(0, SEG - E.tr); planifica();
      for (const m of E.cola.slice()) {
        if (E.fase !== 'pelea') break;
        if (m.k === 'golpe') { if (E.tr > m.at + LAG + hw) nota(m); continue; }
        if (!m.avisado && E.tr >= m.aviso) { m.avisado = true; manda('aviso', { n: m.n, tipo: m.id, pide: m.pide, dur: m.at - E.tr }); }
        if (!m.salio && E.tr >= m.sale) { m.salio = true; manda('sale', { n: m.n, tipo: m.id }); }
        // cuenta la defensa hecha un poco antes de que llegue el golpe, y la cámara tiene un margen después: siempre va atrasada
        if (E.tr >= m.at - 0.45) { if (def[m.pide]) m.ok = true; else if (def.cubre || def.esquiva || def.check) m.algo = true; }
        if (E.tr >= m.at && (m.ok || E.tr >= m.at + E.tolerancia)) llega(m);
      }
      if (E.fase !== 'pelea') return;
      const t = E.cola[0] ? (E.cola[0].k === 'golpe' ? 'vos' : 'rival') : E.turno; if (t !== E.turno) { E.turno = t; manda('turno', { de: t }); }
      if (E.tr >= SEG && !E.cola.length) {
        if (E.round >= ROUNDS) { const a = E.vos / 100, b = E.rival / E.max; termina(practica ? 'nadie' : Math.abs(a - b) < 0.005 ? 'empate' : a > b ? 'vos' : 'rival', practica ? 'practica' : 'decision'); }
        else { E.fase = 'descanso'; E.reloj = PAUSA; E.turno = 'vos'; manda('descanso', { n: E.round }); }
      }
    },
    eventos() { return ev.splice(0); }
  };
}
// la técnica que más conviene corregir: la de peor nota media, con el aviso que más se repitió
export function aCorregir(st) {
  let peor = null; for (const [id, T] of Object.entries(st.tec)) { if (!T.n) continue; const a = T.sum / T.n; if (a < 0.85 && (!peor || a < peor.a)) peor = { id, a, n: T.n, msg: (Object.entries(T.msgs).sort((x, y) => y[1] - x[1])[0] || [''])[0] }; }
  return peor;
}
// un consejo corto para el descanso y el final, a partir de lo que pasó
export function consejo(st) {
  const flojo = Object.entries(st.def).filter(([, D]) => D.n >= 2 && D.ok / D.n < 0.5).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n)[0];
  if (flojo) return `Te entraron ${flojo[1].n - flojo[1].ok} de ${flojo[1].n} ataques que pedían ${DEFENSA[flojo[0]].n.toLowerCase()}. ${DEFENSA[flojo[0]].como}.`;
  if (st.notas >= 4 && st.f / st.notas > 0.4) return 'Muchos golpes no llegaron a tiempo. Mirá la marca: la técnica va justo cuando el dibujo entra en el círculo.';
  const c = aCorregir(st); if (c && c.msg) return c.msg + '.';
  if (st.notas >= 6 && st.mejor < 3) return 'Encadená golpes bien hechos: con tres seguidos el daño se multiplica.';
  return st.notas ? 'Buena pelea. Mantené el ritmo y la guardia arriba.' : 'Seguí las marcas: cada técnica va cuando su dibujo entra en el círculo.';
}
