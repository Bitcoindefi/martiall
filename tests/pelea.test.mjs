import test from 'node:test'; import assert from 'node:assert/strict';
import { crearPelea, NIVEL, ROUNDS, consejo } from '../pelea-motor.js';
const azar = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// jugador simulado: acierta la defensa con probabilidad h, pega con técnica q cuando queda abierto y 'apuro' veces contra la guardia
export function juega({ nivel, h, q, apuro = 0.2, seed, lag = 0.15 }) {
  const rng = azar(seed), p = crearPelea({ nivel, rng }), dt = 1 / 30; let plan = null, prox = 0, tipo = 'jab';   // tarda 0,3 s en reaccionar a la apertura
  for (let i = 0; i < 30 * 400 && p.E.fase !== 'fin'; i++) {
    p.tick(dt); prox -= dt;
    for (const e of p.eventos()) { if (e.k === 'aviso') plan = rng() < h ? { pide: e.pide, en: p.E.t + e.dur - 0.1 + lag } : null; if (e.k === 'llega') plan = null; if (e.k === 'abre') prox = Math.max(prox, 0.3); }
    const on = plan && p.E.t >= plan.en; p.defensa({ guardia: true, esquiva: !!on && plan.pide === 'esquiva', cubre: !!on && plan.pide === 'cubre' });
    if (prox <= 0 && p.E.fase === 'pelea' && !on && ((p.E.est === 'abierto' && p.E.abre > 1) || (p.E.est === 'guardia' && rng() < apuro * dt * 3))) { p.golpe({ tipo, q }); tipo = tipo === 'jab' ? 'cross' : 'jab'; prox = 0.6; }
  }
  return p.E;
}
const gana = o => { let g = 0; const n = 200; for (let i = 1; i <= n; i++) g += juega({ ...o, seed: i * 7919 }).gana === 'vos'; return g / n; };
test('la pelea siempre termina y la vida no se sale de rango', () => { for (const nivel in NIVEL) for (let s = 1; s < 60; s++) { const E = juega({ nivel, h: 0.5, q: 0.6, seed: s }); assert.equal(E.fase, 'fin'); assert.ok(E.vos >= 0 && E.vos <= 100 && E.rival >= 0 && E.round <= ROUNDS); } });
test('quedarse quieto pierde', () => { const p = crearPelea({ rng: azar(3) }); for (let i = 0; i < 9000; i++) p.tick(1 / 30); assert.equal(p.E.gana, 'rival'); });
test('esquivar anula jab y directo, pero no el gancho', () => { const v = {}; for (let s = 1; s < 40; s++) { const p = crearPelea({ rng: azar(s * 31) }); p.defensa({ esquiva: true, cubre: false, guardia: true }); for (let i = 0; i < 300; i++) { p.tick(1 / 30); for (const e of p.eventos()) if (e.k === 'llega') (v[e.tipo] ||= new Set()).add(e.res); } } assert.deepEqual([...v.jab], ['esquive']); assert.deepEqual([...v.cross], ['esquive']); assert.deepEqual([...v.hook], ['guardia']); });
test('una defensa vista tarde, dentro de la tolerancia, cuenta', () => { const p = crearPelea({ rng: () => 0.1, tolerancia: 0.3 }); let sale = null, res; for (let i = 0; i < 400 && !res; i++) { p.tick(1 / 60); for (const e of p.eventos()) { if (e.k === 'sale') sale = p.E.t; if (e.k === 'llega') res = e.res; } p.defensa({ esquiva: sale !== null && p.E.t - sale > 0.3 + 0.2, cubre: false, guardia: false }); } assert.equal(res, 'esquive'); });
test('la técnica cambia el daño y pegar abierto rinde más que contra la guardia', () => { const d = (q, est) => { const p = crearPelea({ rng: azar(5) }); p.E.est = est; p.E.abre = 2; p.golpe({ tipo: 'cross', q }); return p.eventos().find(e => e.k === 'pega').d; }; assert.ok(d(1, 'guardia') > 2 * d(0.1, 'guardia')); assert.ok(d(0.8, 'abierto') > 5 * d(0.8, 'guardia')); });
test('repetir siempre el mismo golpe: el rival lo lee', () => { const p = crearPelea({ rng: azar(9) }); p.E.dur = 99; for (let i = 0; i < 5; i++) { p.golpe({ tipo: 'jab' }); p.tick(0.31); } assert.ok(p.eventos().some(e => e.k === 'leido')); });
test('dificultad: sube con el nivel y mejora con la habilidad', () => {
  const T = {}; for (const nivel in NIVEL) T[nivel] = [[0.3, 0.45], [0.6, 0.65], [0.85, 0.85]].map(([h, q]) => gana({ nivel, h, q })); console.log(T);
  for (const n in T) assert.ok(T[n][0] <= T[n][1] && T[n][1] <= T[n][2]); assert.ok(T.facil[0] > T.dificil[0]); assert.ok(T.normal[2] > 0.8); assert.ok(T.dificil[0] < 0.2); assert.ok(T.facil[1] > 0.6);
});
test('apretar muy rápido no suma golpes', () => { const p = crearPelea({ rng: azar(2) }); for (let i = 0; i < 10; i++) { p.golpe({ tipo: i % 2 ? 'jab' : 'cross' }); p.tick(0.05); } assert.equal(p.E.st.tirados, 2); });
test('el consejo sale de lo que pasó', () => assert.match(consejo({ tirados: 10, sinGuardia: 6, ataques: 5, comidos: 1, contras: 5, qs: 7 }), /otra mano en 6 de 10/));
