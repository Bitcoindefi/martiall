import test from 'node:test'; import assert from 'node:assert/strict'; 
import { crearVersus, componer, azarDe, carrilDe, tecnicasDe, peorTecnica, NIVELES, PUNTOS, INTRO } from '../versus-motor.js';
import { LAG, multDe } from '../pelea-motor.js'; import { M } from '../moves.js'; import '../moves2.js';
import { crearReloj, nuevoCodigo, limpiaCodigo, CODIGO } from '../sala.js';
const azar = azarDe, dt = 1 / 30;
// juega una canción entera; q[j] es la nota que saca cada persona en cada golpe
function juega(q, { nivel = 'facil', seed = 3 } = {}) {
  const V = crearVersus({ nivel, rng: azar(seed) }), ev = [];
  for (let i = 0; i < 30 * 200 && V.E.fase !== 'fin'; i++) { for (const j of [0, 1]) for (const m of V.abiertas(j)) { const s = typeof q[j] === 'function' ? q[j](m) : q[j]; if (s != null) V.punto(j, m.n, s); } V.tick(dt); ev.push(...V.eventos()); }
  return { V, E: V.E, ev };
}

test('las notas caen a compás, con lugar entre una y otra, y la canción dura poco más de un minuto', () => {
  for (const nivel of Object.keys(NIVELES)) for (let s = 1; s < 30; s++) {
    const C = componer(nivel, azar(s * 7919)); assert.ok(C.dur > 60 && C.dur < 90, `${nivel} ${C.dur}`); assert.ok(C.notas.length >= 30, `${nivel} ${C.notas.length}`); assert.equal(C.notas[0].pulso, INTRO);
    C.notas.forEach((m, i) => { assert.ok(Math.abs(m.at - m.pulso * C.beat) < 1e-9); assert.ok(M[m.id].hits[0].c.length); if (i) assert.ok(m.at - C.notas[i - 1].at >= 0.99, 'al menos un segundo entre golpes'); });
    assert.ok(C.notas.at(-1).at + LAG + 0.45 < C.dur, 'la última nota entra antes del final'); assert.ok(C.notas.some(m => m.doble) && !C.notas[0].doble);
  }
});
test('las dos personas reciben las mismas notas: si juegan igual, empatan', () => {
  const { E, ev } = juega([0.7, 0.7]); assert.equal(E.gana, 'empate'); assert.equal(E.J[0].puntos, E.J[1].puntos); assert.ok(E.J[0].puntos > 0);
  const de = j => ev.filter(e => e.k === 'nota' && e.j === j).map(e => e.n); assert.deepEqual(de(0), E.notas.map(m => m.n)); assert.deepEqual(de(1), de(0));
});
test('gana quien pega mejor, de cualquiera de los dos lados', () => { assert.equal(juega([0.95, 0.7]).E.gana, 0); assert.equal(juega([0.5, 0.95]).E.gana, 1); assert.equal(juega([null, 0.5]).E.gana, 1); });
test('puntos: la nota por el combo, y doble en el final', () => {
  const { E, ev } = juega([0.95, 0.5]); let c = 0; for (const e of ev.filter(x => x.k === 'nota' && x.j === 0)) { c++; const doble = E.notas[e.n - 1].doble; assert.equal(e.pts, Math.round(PUNTOS.p * multDe(c) * (doble ? 2 : 1))); }
  assert.ok(ev.filter(e => e.k === 'nota' && e.j === 1).every(e => e.combo === 0)); assert.equal(ev.filter(e => e.k === 'final').length, 1);
});
test('un Perfecto se canta en el momento; lo demás espera a que cierre la ventana', () => {
  const V = crearVersus({ rng: azar(3) }); while (!V.abiertas(0).length) V.tick(dt); const m = V.abiertas(0)[0];
  V.punto(0, m.n, 0.7); assert.equal(V.eventos().length, 0); V.punto(0, m.n, 0.9); const [e] = V.eventos(); assert.equal(e.g, 'p'); V.punto(0, m.n, 1); assert.equal(V.eventos().length, 0, 'no se cobra dos veces'); assert.equal(V.abiertas(0).length, 0); assert.equal(V.abiertas(1).length, 1, 'la otra persona sigue teniendo su nota');
});
test('fuera de la ventana no cuenta', () => { const V = crearVersus({ rng: azar(3) }); V.tick(dt); V.punto(0, 1, 1); assert.equal(V.eventos().length, 0); assert.equal(V.E.J[0].puntos, 0); });
test('avisa cuando alguien pasa al frente', () => { const { ev } = juega([m => m.n < 8 ? 0.95 : 0.1, 0.7]); const p = ev.filter(e => e.k === 'pasa'); assert.ok(p.length >= 1); assert.equal(p.at(-1).j, 1); });
test('la ventaja va de un lado al otro', () => { const a = juega([0.95, 0.1]).V.ventaja(), b = juega([0.1, 0.95]).V.ventaja(); assert.equal(a, -1); assert.equal(b, 1); assert.equal(juega([0.7, 0.7]).V.ventaja(), 0); });
test('cada mano cae de su lado, y a una persona zurda se le da vuelta', () => { assert.equal(carrilDe('jab'), 'izq'); assert.equal(carrilDe('cross'), 'der'); assert.equal(carrilDe('jab', true), 'der'); assert.equal(carrilDe('cross', true), 'izq'); assert.equal(carrilDe('knee'), 'medio'); assert.ok(!tecnicasDe('medio').some(id => carrilDe(id) === 'medio')); });
test('dice qué técnica practicar', () => { const { E } = juega([m => m.id === 'cross' ? 0.45 : 0.95, 0.95]); assert.equal(peorTecnica(E.J[0].st).id, 'cross'); assert.equal(peorTecnica(E.J[1].st), null); });


// ---------- dos teléfonos ----------
// cada teléfono juega lo suyo y le manda sus notas al otro con demora
function dosTelefonos(q, demora, pierde = () => false) {
  const T = [0, 1].map(() => crearVersus({ nivel: 'medio', rng: azarDe(77), remoto: true })), cola = [];
  for (let i = 0; i < 30 * 120 && T.some(v => v.E.fase !== 'fin'); i++) {
    T.forEach((v, k) => { for (const m of v.abiertas(0)) v.punto(0, m.n, q[k](m)); v.tick(dt); for (const e of v.eventos()) if (e.k === 'nota' && e.j === 0 && !pierde(k, e)) cola.push({ en: i + demora, para: 1 - k, n: e.n, s: e.s }); });
    while (cola[0] && cola[0].en <= i) { const c = cola.shift(); T[c.para].recibe(c.n, c.s); }
  }
  return T.map(v => v.E);
}
test('con la misma semilla los dos teléfonos arman la misma canción', () => { assert.deepEqual(componer('dificil', azarDe(12345)).notas, componer('dificil', azarDe(12345)).notas); assert.notDeepEqual(componer('dificil', azarDe(1)).notas.map(m => m.id), componer('dificil', azarDe(2)).notas.map(m => m.id)); });
test('los dos teléfonos llegan al mismo resultado aunque la red demore', () => {
  for (const demora of [1, 12, 60]) { const [a, b] = dosTelefonos([m => m.n % 5 ? 0.95 : 0.3, m => 0.7], demora); assert.equal(a.J[0].puntos, b.J[1].puntos); assert.equal(a.J[1].puntos, b.J[0].puntos); assert.equal(a.J[1].st.notas, a.notas.length); assert.notEqual(a.gana, 'empate'); assert.equal(a.gana, 1 - b.gana); }
});
test('si se pierde la última nota del amigo, el final no queda colgado', () => { const [a] = dosTelefonos([() => 0.7, () => 0.7], 2, (k, e) => k === 1 && e.n > 20); assert.equal(a.fase, 'fin'); assert.equal(a.gana, 0); });
test('una nota rara de la red no rompe nada ni se cobra dos veces', () => { const V = crearVersus({ rng: azarDe(3), remoto: true }); V.recibe(999, 1); V.recibe(1, NaN); V.recibe('x', 1); assert.equal(V.E.J[1].puntos, 0); V.recibe(1, 50); V.recibe(1, 1); assert.equal(V.E.J[1].puntos, 100); });

test('el reloj se pone en hora con el otro teléfono y le cree a la respuesta más rápida', () => {
  let yo = 1000; const R = crearReloj(() => yo), otro = 500000;   // el otro reloj va 500000 ms adelantado
  R.anota(1000, 1000 + otro + 150, 1160); assert.ok(Math.abs(R.corrimiento - otro) <= 80); R.anota(2000, 2000 + otro + 10, 2020); assert.equal(R.corrimiento, otro); R.anota(3000, 3000 + otro + 400, 3500); assert.equal(R.corrimiento, otro); yo = 5000; assert.equal(R.ahora(), 5000 + otro);
});
test('el código de la sala es largo, se lee fácil y se puede escribir de cualquier forma', () => { const c = nuevoCodigo(); assert.match(c, CODIGO); assert.notEqual(c, nuevoCodigo()); assert.equal(limpiaCodigo(` ${c.toLowerCase().slice(0, 4)}-${c.slice(4)} `), c); assert.equal(limpiaCodigo('hola'), null); assert.equal(limpiaCodigo('<script>'), null); });
