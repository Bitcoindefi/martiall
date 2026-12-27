// Guiones de las combinaciones del ring: tres golpes encadenados. Mismo formato que guiones.js, con un paso por golpe y después "Todo junto, lento" contra el rival.
// golpes: [cuál de GOLPE, título del paso, bajada, marca, dónde pega]. cruce: con cuál de los tres se muestra el error y el "así sí".
// frases: título, miralo, los tres golpes, todo junto, el error, así sí, ahora vos, la cuenta de tres y el cierre.
const FIN = ['¡Uno!', '¡Dos!', '¡Tres!', '¡Muy bien! Entrená con tu coach.'];
// movimiento de coach3d.js, mano que pega, hueso que toca, instante del impacto y duración. cuerpo: pega abajo, y el rival se dobla
export const GOLPE = {
  jab: { mov: 'jab', mano: 'l', punto: 'hand_l', imp: 0.32, dur: 0.93 }, directo: { mov: 'cross', mano: 'r', punto: 'hand_r', imp: 0.46, dur: 1.15 }, gancho: { mov: 'hook', mano: 'l', punto: 'hand_l', imp: 0.34, dur: 1.0 }, uppercut: { mov: 'upper', mano: 'r', punto: 'hand_r', imp: 0.38, dur: 1.0 },
  gancho2: { mov: 'gancho2', mano: 'r', punto: 'hand_r', imp: 0.37, dur: 1.0 }, upper2: { mov: 'upper2', mano: 'l', punto: 'hand_l', imp: 0.38, dur: 1.0 }, higado: { mov: 'higado', mano: 'l', punto: 'hand_l', imp: 0.4, dur: 1.0, cuerpo: 1 }, volado: { mov: 'volado', mano: 'r', punto: 'hand_r', imp: 0.42, dur: 1.08 },
  cuerpo: { mov: 'cuerpo', mano: 'r', punto: 'hand_r', imp: 0.38, dur: 1.0, cuerpo: 1 }, codo2: { mov: 'codo2', mano: 'r', punto: 'lowerarm_r', imp: 0.36, dur: 0.95 }, rodilla: { mov: 'rodilla', mano: 'r', punto: 'calf_r', imp: 0.44, dur: 1.05, cuerpo: 1 },
};
export const COMBOS = {
  combo4: { lado: 32, cruce: 1, titulo: 'ABAJO Y ARRIBA', baja: 'Baja la guardia y entra el gancho', ve: 'Jab, directo al cuerpo y gancho',
    golpes: [['jab', 'Jab', 'Le sube la guardia', 'Mano de adelante', 'Cara'], ['cuerpo', 'Directo al cuerpo', 'Bajá vos, no solo la mano', 'Mano de atrás', 'Estómago'], ['gancho', 'Gancho', 'La cara quedó libre', 'Mano de adelante', 'Mandíbula']],
    error: ['No bajes la otra mano', 'Abajo también te contestan'], bien: ['Así sí', 'Una pega y la otra cuida'],
    frases: ['Abajo y arriba. Baja la guardia, y entra el gancho.', 'Mirá: jab, directo al cuerpo, y gancho.', 'Uno: el jab a la cara. Le sube la guardia.', 'Dos: doblá las rodillas, y directo al estómago.', 'Tres: baja las manos, y el gancho entra solo.', 'Todo junto, lento. Cara, estómago, y mandíbula.', 'Ojo: si bajás la otra mano, te contestan a la cara.', 'Así sí. Una pega, y la otra cuida.', 'Ahora vos. ¡Tres series!', ...FIN] },
  combo5: { lado: 148, cruce: 1, titulo: 'HÍGADO Y GANCHO', baja: 'Dos veces con la misma mano', ve: 'Directo, hígado y gancho',
    golpes: [['directo', 'Directo', 'Carga la cadera', 'Mano de atrás', 'Cara'], ['higado', 'Gancho al hígado', 'Debajo de las costillas', 'Mano de adelante', 'Hígado'], ['gancho', 'Gancho arriba', 'Con la misma mano', 'La misma mano', 'Mandíbula']],
    error: ['No bajes la mano de atrás', 'Te contestan arriba'], bien: ['Así sí', 'La de atrás, en el mentón'],
    frases: ['Hígado y gancho. Dos veces, con la misma mano.', 'Mirá: directo, hígado, y gancho.', 'Uno: el directo a la cara. La cadera queda cargada.', 'Dos: bajá, y gancho debajo de las costillas.', 'Tres: subí, y gancho arriba con la misma mano.', 'Todo junto, lento. Cara, hígado, y mandíbula.', 'Ojo: si bajás la mano de atrás, te contestan arriba.', 'Así sí. La de atrás, pegada al mentón.', 'Ahora vos. ¡Tres series!', ...FIN] },
  combo6: { lado: 148, cruce: 1, titulo: 'UNO, CINCO, DOS', baja: 'El uppercut abre, el directo entra', ve: 'Jab, uppercut de adelante y directo',
    golpes: [['jab', 'Jab', 'Medís la distancia', 'Mano de adelante', 'Cara'], ['upper2', 'Uppercut de adelante', 'Le levanta la cabeza', 'La misma mano', 'Mentón'], ['directo', 'Directo', 'Con toda la cadera', 'Mano de atrás', 'Cara']],
    error: ['No bajes la otra mano', 'Entre golpe y golpe quedás abierto'], bien: ['Así sí', 'La de atrás espera en el mentón'],
    frases: ['Uno, cinco, dos. El uppercut abre, y el directo entra.', 'Mirá: jab, uppercut de adelante, y directo.', 'Uno: el jab, para medir la distancia.', 'Dos: la misma mano sube por el medio, al mentón.', 'Tres: el directo, con toda la cadera.', 'Todo junto, lento. Cara, mentón, y cara.', 'Ojo: si bajás la otra mano, quedás abierto.', 'Así sí. La de atrás espera en el mentón.', 'Ahora vos. ¡Tres series!', ...FIN] },
  combo7: { lado: 32, cruce: 2, titulo: 'SEIS, TRES, CUATRO', baja: 'Tres golpes de cerca, con la cadera', ve: 'Uppercut, gancho y gancho de atrás',
    golpes: [['uppercut', 'Uppercut', 'Por el medio de la guardia', 'Mano de atrás', 'Mentón'], ['gancho', 'Gancho', 'La cadera vuelve', 'Mano de adelante', 'Mandíbula'], ['gancho2', 'Gancho de atrás', 'La cadera gira otra vez', 'Mano de atrás', 'Mandíbula']],
    error: ['No bajes la otra mano', 'De cerca, todo llega'], bien: ['Así sí', 'Cada mano vuelve al mentón'],
    frases: ['Seis, tres, cuatro. Tres golpes de cerca, con la cadera.', 'Mirá: uppercut, gancho, y gancho de atrás.', 'Uno: el uppercut, por el medio de la guardia.', 'Dos: la cadera vuelve, y sale el gancho.', 'Tres: gira otra vez, y gancho de atrás.', 'Todo junto, lento. Mentón, mandíbula, y mandíbula.', 'Ojo: si bajás la otra mano, de cerca todo llega.', 'Así sí. Cada mano vuelve al mentón.', 'Ahora vos. ¡Tres series!', ...FIN] },
  combo8: { lado: 32, cruce: 1, titulo: 'VOLADO Y ABAJO', baja: 'Uno por arriba, otro al hígado', ve: 'Jab, volado y gancho al hígado',
    golpes: [['jab', 'Jab', 'Le tapa la vista', 'Mano de adelante', 'Cara'], ['volado', 'Volado', 'Pasa por arriba de la guardia', 'Mano de atrás', 'Cara'], ['higado', 'Gancho al hígado', 'Sube la guardia y queda libre', 'Mano de adelante', 'Hígado']],
    error: ['No bajes la otra mano', 'Te esperan con el jab'], bien: ['Así sí', 'La de adelante cuida la cara'],
    frases: ['Volado y abajo. Uno por arriba, y otro al hígado.', 'Mirá: jab, volado, y gancho al hígado.', 'Uno: el jab a la cara. Le tapa la vista.', 'Dos: el volado pasa por arriba de la guardia.', 'Tres: se cubre arriba, y queda libre el hígado.', 'Todo junto, lento. Cara, cara, e hígado.', 'Ojo: si bajás la otra mano, te esperan con el jab.', 'Así sí. La de adelante cuida la cara.', 'Ahora vos. ¡Tres series!', ...FIN] },
  combo9: { lado: 12, cruce: 1, titulo: 'CODO Y RODILLA', baja: 'Entrás con el jab y terminás de cerca', ve: 'Jab, codo ascendente y rodillazo',
    golpes: [['jab', 'Jab', 'Para entrar', 'Mano de adelante', 'Cara'], ['codo2', 'Codo ascendente', 'Por el medio, al mentón', 'Codo de atrás', 'Mentón'], ['rodilla', 'Rodillazo', 'La cadera va adelante', 'Rodilla de atrás', 'Estómago']],
    error: ['No bajes la otra mano', 'De cerca, todo llega'], bien: ['Así sí', 'La otra mano cubre el mentón'],
    frases: ['Codo y rodilla. Entrás con el jab, y terminás de cerca.', 'Mirá: jab, codo ascendente, y rodillazo.', 'Uno: el jab, para entrar.', 'Dos: el codo sube por el medio, al mentón.', 'Tres: la cadera va adelante, y sube la rodilla.', 'Todo junto, lento. Cara, mentón, y estómago.', 'Ojo: no bajes la otra mano. De cerca, todo llega.', 'Así sí. La otra mano cubre el mentón.', 'Ahora vos. ¡Tres series!', ...FIN] },
};

// ---------- tiempos ----------
export const RITMO = 0.68;   // segundos entre un golpe y el siguiente, a velocidad real
export const JUNTO = { ini: 0.3, paso: 1.85, va: 0.7, queda: 0.5 };   // en lento: cuándo arranca cada golpe, cuánto tarda en llegar y cuánto se sostiene
export const SERIE = [0, 1, 2].map(n => 0.62 + n * RITMO), VER = [0, 1, 2].map(n => 1.0 + n * RITMO), VER2 = VER.map(x => x + 3.1);
// los tramos usan los mismos números que guiones.js: 0 título, 1 miralo, 2 a 4 un golpe cada uno, 6 todo junto, 7 error, 8 así sí, 9 ahora vos, 10 a 12 las series, 15 el cierre
const TRAMO = [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 15], MIN = [3.7, 6.9, 5.7, 5.7, 5.7, 6.6, 6.6, 5.6, 4.4, 2.9, 2.9, 3.2, 4.0];
export function armarCombo(c, voz) {
  let t = 0; const sec = voz.map(([a, b], j) => { const i = TRAMO[j], serie = i > 9 && i < 15, d = Math.max(MIN[j], b - a + (serie ? 0.3 : 1.0)), antes = { 0: 0.5 }[i] ?? (serie ? 0.05 : 0.25), s = { i, t, d, voz: t + antes, a, b }; t += d; return s; });
  // impactos: [segundo, a qué, fuerza, cuál de los tres golpes]
  const H = [], de = i => sec.find(s => s.i === i).t, tres = (t0, L, q, k) => L.forEach((x, n) => H.push([t0 + x, q, k, n]));
  H.push([1.35, 'bolsa', 1, 2]); tres(de(1), VER, 'bolsa', 1); tres(de(1), VER2, 'bolsa', 1);
  for (const n of [0, 1, 2]) H.push([de(2 + n) + 0.9, 'bolsa', 1, n]);
  tres(de(6), [0, 1, 2].map(n => JUNTO.ini + n * JUNTO.paso + JUNTO.va), 'rival', 0.6);
  for (const [i, a] of [[7, 'cara'], [8, 'guante']]) H.push([de(i) + 1.0, 'rival', 0.8, c.cruce], [de(i) + 1.75, a, 1], [de(i) + (i === 7 ? 4.3 : 3.7), a, 0.8]);
  for (const i of [10, 11, 12]) tres(de(i), SERIE, 'bolsa', 1);
  return { dur: t, sec, golpes: H.sort((x, y) => x[0] - y[0]) };
}
