import test from 'node:test'; import assert from 'node:assert/strict';
import { crearPelea, RIVALES, ORDEN, ROUNDS, SEG, PAUSA, LAG, DANO, BONO, BONO_JUSTO, LADO, multDe, abierto, siguiente, tecnicasDe, aCorregir, consejo, ZONA, ATAQUE, DEFENSA } from '../pelea-motor.js';
import { M } from '../moves.js'; import '../moves2.js';
const azar = s => () => (s = (s * 16807) % 2147483647) / 2147483647, dt = 1 / 30;
// avanza hasta que pase algo de ese tipo y lo devuelve; mientras tanto 'cada' deja jugar
const hasta = (p, k, cada = () => {}, max = 30 * 400) => { for (let i = 0; i < max; i++) { cada(p); p.tick(dt); const e = p.eventos().find(x => x.k === k); if (e) return e; } return null; };
// la defensa que pide una marca, hecha para el lado que pide
const hecha = d => ({ [d.pide]: true, ...(d.pide === 'esquiva' ? { [d.lado === 'libre' ? 'der' : d.lado]: true } : {}) });
const pegaTodo = s => p => { for (const m of p.abiertas()) p.punto(m.n, s); };
const defiende = bien => p => { const d = p.E.cola.find(m => m.k === 'defensa'); p.defensa(d && bien && p.E.tr >= d.at - 0.1 ? hecha(d) : {}); };
// jugador simulado: técnica media q (las patadas le cuestan más) y acierta la defensa con probabilidad h
const DIF = { rkick: 0.1, lowkick: 0.08, teep: 0.1, knee: 0.08, elbow: 0.05, upper: 0.05, hook: 0.03 };
function juega({ rival, q, h, seed, practica = false }) {
  const r2 = azar(seed * 3 + 1), p = crearPelea({ rival, rng: azar(seed), practica }), plan = {};
  for (let i = 0; i < 30 * 400 && p.E.fase !== 'fin'; i++) {
    for (const m of p.abiertas()) if (m.s == null) p.punto(m.n, Math.max(0, Math.min(1, q - (DIF[m.id] || 0) + (r2() - 0.5) * 0.5)));
    const d = p.E.cola.find(m => m.k === 'defensa'), def = {}; if (d) { if (!(d.n in plan)) plan[d.n] = r2() < h; if (plan[d.n] && p.E.tr >= d.at - 0.1) Object.assign(def, hecha(d)); }
    p.defensa(def); p.tick(dt); p.eventos();
  }
  return p.E;
}
const gana = o => { let g = 0; const n = 150; for (let i = 1; i <= n; i++) g += juega({ ...o, seed: i * 7919 }).gana === 'vos'; return g / n; };

test('el daño sale de la nota: Perfecto 10, Bien 7, OK 4 y Fallo 0', () => {
  for (const [s, k] of [[0.95, 'p'], [0.7, 'b'], [0.5, 'o'], [0.1, 'f']]) { const p = crearPelea({ rng: azar(4) }), e = hasta(p, 'nota', pegaTodo(s)); assert.equal(e.g, k); assert.equal(e.d, DANO[k]); assert.equal(p.E.rival, 100 - DANO[k]); }
  assert.deepEqual(DANO, { p: 10, b: 7, o: 4, f: 0 });
});
test('si la cámara no vio nada es un Fallo, y lo dice', () => { const p = crearPelea({ rng: azar(4) }), e = hasta(p, 'nota'); assert.equal(e.g, 'f'); assert.equal(e.d, 0); assert.match(e.msg, /No te vi/); });
test('el combo multiplica el daño por 1,5, 2 y 3, y un Fallo lo corta', () => {
  assert.deepEqual([0, 2, 3, 5, 8, 20].map(multDe), [1, 1, 1.5, 2, 3, 3]);
  const p = crearPelea({ rival: 'muaythai', rng: azar(11) }), d = []; let s = 0.95;
  const cada = q => { pegaTodo(s)(q); defiende(true)(q); };
  for (let i = 0; i < 8; i++) d.push(hasta(p, 'nota', cada));
  assert.deepEqual(d.map(e => e.combo), [1, 2, 3, 4, 5, 6, 7, 8]); assert.deepEqual(d.map(e => e.mult), [1, 1, 1.5, 1.5, 2, 2, 2, 3]);
  d.forEach(e => assert.equal(e.d, 10 * e.mult * e.bx));
  s = 0.1; const f = hasta(p, 'nota', cada); assert.equal(f.combo, 0); assert.equal(p.E.mult, 1); s = 0.5; assert.equal(hasta(p, 'nota', cada).combo, 0, 'un OK no suma combo');
});
test('la técnica se puntúa solo en su ventana, y queda la mejor lectura', () => {
  const p = crearPelea({ rng: azar(4) }), m = p.E.cola[0] || (p.tick(dt), p.E.cola[0]); p.punto(m.n, 1); assert.equal(m.s, undefined, 'antes de tiempo no cuenta');
  while (!p.abiertas().length) p.tick(dt); p.punto(m.n, 0.5, 'a'); p.punto(m.n, 0.9, 'b'); p.punto(m.n, 0.3, 'c'); assert.equal(m.s, 0.9); assert.equal(m.msg, 'b');
  assert.ok(Math.abs(p.E.tr - (m.at + LAG)) <= p.E.hw + dt);
});
test('el rival avisa antes de pegar, y con tiempo para reaccionar', () => {
  for (const rival of ORDEN) { const p = crearPelea({ rival, rng: azar(7) }); let av = null, n = 0;
    for (let i = 0; i < 30 * 70; i++) { p.tick(dt); for (const e of p.eventos()) { if (e.k === 'aviso') { av = { t: p.E.tr, e }; assert.ok(e.dur >= 0.9, `${rival}: avisa ${e.dur.toFixed(2)} s antes`); assert.ok(DEFENSA[e.pide] && ATAQUE[e.tipo]); } if (e.k === 'llega') { assert.ok(av && av.e.n === e.n && p.E.tr - av.t >= 0.9); n++; } } }
    assert.ok(n >= 2, rival + ' ataca en el primer round'); }
});
test('si no defendés, tu vida baja y se corta el combo', () => {
  const p = crearPelea({ rng: azar(4) }); hasta(p, 'nota', pegaTodo(0.95)); hasta(p, 'nota', pegaTodo(0.95)); const c = p.E.combo; assert.ok(c >= 2);
  const e = hasta(p, 'llega', pegaTodo(0.95)); assert.equal(e.res, 'limpio'); assert.equal(e.d, RIVALES.principiante.dano); assert.equal(p.E.vos, 100 - e.d); assert.equal(p.E.combo, 0);
});
test('una buena defensa no cuesta vida y el próximo golpe pega más fuerte', () => {
  const p = crearPelea({ rng: azar(4) }), e = hasta(p, 'llega', defiende(true)); assert.equal(e.res, 'bien'); assert.equal(p.E.vos, 100); assert.equal(p.E.bono, e.pide === 'esquiva' ? BONO_JUSTO : BONO); const b = p.E.bono;
  const n = hasta(p, 'nota', pegaTodo(0.7)); assert.ok(n.bono); assert.equal(n.d, 7 * b); assert.equal(p.E.bono, 1); assert.equal(hasta(p, 'nota', pegaTodo(0.7)).bono, false);
});
test('la defensa equivocada frena la mitad, y una defensa vista tarde pero dentro del margen cuenta', () => {
  const p = crearPelea({ rival: 'boxeador', rng: azar(5) }), otra = q => { const d = q.E.cola.find(m => m.k === 'defensa'); q.defensa(d ? { [d.pide === 'cubre' ? 'esquiva' : 'cubre']: true } : {}); };
  const e = hasta(p, 'llega', otra); assert.equal(e.res, 'medias'); assert.equal(e.d, RIVALES.boxeador.dano / 2);
  const t = crearPelea({ rng: azar(4), tolerancia: 0.3 }), tarde = q => { const d = q.E.cola.find(m => m.k === 'defensa'); q.defensa(d && q.E.tr >= d.at + 0.2 ? { [d.pide]: true } : {}); }; assert.equal(hasta(t, 'llega', tarde).res, 'bien');
  const u = crearPelea({ rng: azar(4), tolerancia: 0.05 }); assert.equal(hasta(u, 'llega', tarde).res, 'limpio');
});
test('son 3 rounds de 60 segundos con 15 de descanso, y ninguna marca queda cortada por la campana', () => {
  assert.deepEqual([ROUNDS, SEG, PAUSA], [3, 60, 15]);
  const p = crearPelea({ rng: azar(9) }), log = []; let tr = 0, desc = 0;
  for (let i = 0; i < 30 * 300 && p.E.fase !== 'fin'; i++) { defiende(true)(p); p.tick(dt); if (p.E.fase === 'descanso') desc += dt; for (const m of p.E.cola) assert.ok(m.at <= SEG, 'marca fuera del round'); for (const e of p.eventos()) if (['round', 'descanso', 'fin'].includes(e.k)) log.push(e.k + (e.n || '')); tr = p.E.t; }
  assert.deepEqual(log, ['round1', 'descanso1', 'round2', 'descanso2', 'round3', 'fin']); assert.ok(Math.abs(desc - 2 * PAUSA) < 0.2); assert.ok(tr > 3 * SEG + 2 * PAUSA - 0.2 && tr < 3 * SEG + 2 * PAUSA + 1.5);
});
test('por tiempo gana quien conserva más vida; sin pegar ni recibir es empate', () => {
  const a = crearPelea({ rng: azar(9) }); const f = hasta(a, 'fin', defiende(true)); assert.equal(f.por, 'decision'); assert.equal(f.quien, 'empate');
  const b = crearPelea({ rival: 'muaythai', rng: azar(9) }); let uno = false; const g = hasta(b, 'fin', q => { defiende(true)(q); if (!uno) for (const m of q.abiertas()) { q.punto(m.n, 0.5); uno = true; } }); assert.equal(g.quien, 'vos'); assert.equal(b.E.round, 3);
});
test('K.O.: el rival cae cuando su vida llega a 0, y vos si no te defendés', () => {
  const a = crearPelea({ rng: azar(3) }), f = hasta(a, 'fin', q => { pegaTodo(0.95)(q); defiende(true)(q); }); assert.deepEqual([f.quien, f.por], ['vos', 'KO']); assert.equal(a.E.rival, 0); assert.equal(a.E.cola.length, 0);
  const b = crearPelea({ rival: 'muaythai', rng: azar(3) }), g = hasta(b, 'fin'); assert.deepEqual([g.quien, g.por], ['rival', 'KO']); assert.equal(b.E.vos, 0);
  b.tick(1); assert.equal(b.eventos().length, 0, 'después del final no pasa nada más');
});
test('la pelea siempre termina y la vida no se sale de rango', () => { for (const rival of ORDEN) for (let s = 1; s < 40; s++) { const E = juega({ rival, q: 0.3 + (s % 7) / 10, h: (s % 5) / 4, seed: s * 131 }); assert.equal(E.fase, 'fin'); assert.ok(E.vos >= 0 && E.vos <= 100 && E.rival >= 0 && E.rival <= E.max && E.round <= ROUNDS); assert.equal(E.st.p + E.st.b + E.st.o + E.st.f, E.st.notas); } });
test('los tres rivales: vida 100, 150 y 200, cada vez más rápidos, y cada uno pide lo suyo', () => {
  assert.deepEqual(ORDEN.map(k => RIVALES[k].vida), [100, 150, 200]); assert.ok(RIVALES.principiante.beat > RIVALES.boxeador.beat && RIVALES.boxeador.beat > RIVALES.muaythai.beat);
  assert.deepEqual(tecnicasDe('principiante').sort(), ['cross', 'jab']); for (const id of ['hook', 'upper']) assert.ok(tecnicasDe('boxeador').includes(id)); for (const id of ['rkick', 'knee', 'elbow', 'lowkick', 'teep']) assert.ok(tecnicasDe('muaythai').includes(id));
  const pide = k => [...new Set(RIVALES[k].ataques.map(a => a[1]))].sort(); assert.deepEqual(pide('principiante'), ['cubre', 'esquiva']); assert.ok(pide('boxeador').includes('esquiva')); assert.ok(pide('muaythai').includes('check'));
  // todo lo que se pide existe en la biblioteca de técnicas y la cámara lo sabe puntuar
  for (const k of ORDEN) { for (const id of tecnicasDe(k)) { assert.ok(M[id] && M[id].hits && M[id].hits[0].c.length, id); assert.ok(ZONA[id], id); } for (const [a, d] of RIVALES[k].ataques) assert.ok(ATAQUE[a] && DEFENSA[d]); }
});
test('ganarle a uno abre el siguiente', () => {
  assert.deepEqual(ORDEN.map(k => abierto(k, {})), [true, false, false]); assert.deepEqual(ORDEN.map(k => abierto(k, { principiante: 1 })), [true, true, false]); assert.deepEqual(ORDEN.map(k => abierto(k, { principiante: 1, boxeador: 1 })), [true, true, true]);
  assert.deepEqual(ORDEN.map(siguiente), ['boxeador', 'muaythai', null]);
});
test('dificultad: sube con el rival y baja con la habilidad', () => {
  const T = {}; for (const rival of ORDEN) T[rival] = [[0.3, 0.3], [0.5, 0.5], [0.62, 0.6], [0.88, 0.9]].map(([q, h]) => gana({ rival, q, h })); console.log(T);
  for (const k of ORDEN) for (let i = 1; i < 4; i++) assert.ok(T[k][i] >= T[k][i - 1]); for (let i = 0; i < 4; i++) assert.ok(T.principiante[i] >= T.boxeador[i] && T.boxeador[i] >= T.muaythai[i]);
  assert.ok(T.principiante[1] > 0.9); assert.ok(T.principiante[0] < 0.4); assert.ok(T.boxeador[1] > 0.25 && T.boxeador[1] < 0.85); assert.ok(T.muaythai[1] < 0.15); assert.ok(T.muaythai[3] > 0.95);
});
test('práctica sin cámara: la pelea corre entera, sin notas ni daño', () => {
  const E = juega({ rival: 'boxeador', q: 0.9, h: 0, seed: 5, practica: true }); assert.equal(E.por, 'practica'); assert.equal(E.gana, 'nadie'); assert.equal(E.vos, 100); assert.equal(E.rival, 150); assert.equal(E.st.notas, 0); assert.equal(E.round, 3);
});
test('el resultado dice qué técnica corregir y da un consejo', () => {
  const st = { tec: { jab: { n: 4, sum: 3.6, msgs: {} }, cross: { n: 3, sum: 1.2, msgs: { 'Extendé el directo por completo': 2, 'Lanzá a la altura del hombro': 1 } } }, def: { cubre: { n: 4, ok: 1 } }, notas: 7, f: 1, mejor: 2 };
  { const c = aCorregir(st); assert.deepEqual([c.id, c.n, c.msg, +c.a.toFixed(3)], ['cross', 3, 'Extendé el directo por completo', 0.4]); } assert.equal(aCorregir({ tec: { jab: { n: 2, sum: 1.9, msgs: {} } } }), null);
  assert.match(consejo(st), /3 de 4 ataques que pedían bloqueo/); assert.match(consejo({ ...st, def: {} }), /Extendé el directo/);
});
// lleva la pelea hasta el primer ataque que cumpla la condición, defendiendo bien los anteriores, y hace lo que diga 'como' con ese
const esquivando = (rival, cual, como) => {
  for (let s = 1; s < 60; s++) {
    const p = crearPelea({ rival, rng: azar(s * 97), tolerancia: 0.05 }); let e = null, m = null;
    for (let i = 0; i < 30 * 60 && !e; i++) { const d = p.E.cola.find(x => x.k === 'defensa'); p.defensa(d ? (cual(d) ? (m = d, como(d, p.E.tr) || {}) : p.E.tr >= d.at - 0.1 ? hecha(d) : {}) : {}); p.tick(dt); e = p.eventos().find(x => x.k === 'llega' && m && x.n === m.n); }
    if (e) return { e, p };
  }
  assert.fail('no apareció ese ataque');
};
test('Beto pide esquivar en el primer round, para cualquier lado', () => {
  for (let s = 1; s <= 40; s++) { const p = crearPelea({ rng: azar(s * 31) }), v = new Set(); hasta(p, 'descanso', q => { for (const m of q.E.cola) if (m.k === 'defensa') v.add(m.pide); }); assert.ok(v.has('esquiva') && v.has('cubre'), 'semilla ' + s); }
  for (const lado of ['izq', 'der', 'abajo']) assert.equal(esquivando('principiante', d => d.pide === 'esquiva', (d, tr) => tr >= d.at - 0.2 && { esquiva: true, [lado]: true }).e.res, 'bien');
});
test('Ramos y Niran piden el lado correcto; para el otro lado frena la mitad', () => {
  for (const rival of ['boxeador', 'muaythai']) for (const [tipo, , lado] of RIVALES[rival].ataques.filter(a => a[1] === 'esquiva')) {
    assert.ok(LADO[lado] && lado !== 'libre'); const cual = d => d.id === tipo && d.lado === lado;
    for (const va of ['izq', 'der', 'abajo']) { const { e } = esquivando(rival, cual, (d, tr) => tr >= d.at - 0.2 && { esquiva: true, [va]: true }); assert.equal(e.res, va === lado ? 'bien' : 'medias', `${rival} ${tipo} ${va}`); assert.equal(!!e.otro, va !== lado); }
  }
});
test('esquivar justo duplica el próximo golpe; esquivar temprano y aguantar da el bono de siempre', () => {
  const cual = d => d.pide === 'esquiva', justo = esquivando('boxeador', cual, (d, tr) => tr >= d.at - 0.3 && hecha(d)), antes = esquivando('boxeador', cual, (d, tr) => tr >= d.at - 1 && hecha(d));
  assert.deepEqual([justo.e.justo, justo.p.E.bono, justo.p.E.st.justos], [true, BONO_JUSTO, 1]); assert.deepEqual([antes.e.res, antes.e.justo, antes.p.E.bono], ['bien', false, BONO]);
});
