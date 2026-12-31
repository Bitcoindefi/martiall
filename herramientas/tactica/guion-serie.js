// Guiones de la serie "entrenar en casa". Cada video es una lista de datos; armar() corta las tomas donde la voz dice cada frase (voces/<id>.js).
// ejs: ej = ejercicio; pistas = cartel verde de cada frase; ring = frase donde empieza "para qué te sirve"; cam = [giro, altura, distancia, mira, giro final, altura final, distancia final]
import { CICLO as C1 } from './guion-casa.js'; import { CICLO2 } from './ejercicios.js';
export const VOZ0 = 0.25, CICLO = { ...C1, ...CICLO2 };
const R1 = [12, 6, 6.6, [0, 0.98, 0.35], 2, 5, 6.2], RP = [18, 7, 7.4, [0, 1.05, 0.55], 8, 6, 7.0], RR = [10, 6, 6.6, [0, 1.0, 0.1], 0, 5, 6.1], RH = [-34, 8, 6.4, [0, 1.0, 0.2], -46, 7, 6.0];
const PISO = [[24, 9, 7.6, [0, 0.42, 0], 16, 8, 7.2], [36, 8, 4.6, [0, 0.38, 0.35], 24, 6, 4.3]], PIE = [[36, 7, 7.6, [0, 0.95, 0], 24, 5, 7.1], [-24, 7, 7.4, [0, 0.95, 0], -12, 6, 7.0]];
export const VIDEOS = {
  abdomen: { chico: 'ABDOMEN DE PELEADOR', l1: '¿QUERÉS PEGAR MÁS FUERTE?', l2: 'ENTRENÁ EL ABDOMEN QUIETO.', cinta: '4 EJERCICIOS EN CASA', pregunta: '¿CUÁL TE HACE TEMBLAR?', plan: ['ABDOMEN', 'DE PELEADOR.'],
    abre: [['codos', 1.2, PISO[0]], ['mano', 0.1, PISO[0]]], cajas: [['CADA AGUANTE', '10 SEGUNDOS', 0], ['POR SEMANA', '4 DÍAS', 2]],
    fuente: ['Hacé 5 aguantes, descansá, después 4, 3, 2 y 1.', 'Basado en Lee y McGill (2016): 6 semanas, 12 peleadores de Muay Thai.'],
    ejs: [
      { ej: 'codos', nombre: 'PLANCHA.', pistas: ['CUERPO EN UNA LÍNEA.', 'APRETÁ ABDOMEN Y GLÚTEOS.'], ring: 3, dosis: '10 s', fila: '5-4-3-2-1', unidad: '5 · 4 · 3 · 2 · 1 VECES', cams: PISO, sirve: ['LA FUERZA DE LAS PIERNAS', 'LLEGA AL PUÑO.'], golpes: [['cross', 0.75], ['cross', 1.82], ['cross', 2.89]], linea: 'cadena', camR: R1 },
      { ej: 'lateral', nombre: 'PLANCHA DE COSTADO.', pistas: ['CADERA BIEN ALTA.', 'QUE NO SE CAIGA.'], ring: 3, dosis: '10 s', fila: '5-4-3-2-1', unidad: 'DE CADA LADO', cams: [[18, 9, 7.6, [0, 0.5, 0], 6, 8, 7.2], [-14, 6, 5.2, [0, 0.45, 0.1], -4, 5, 4.9]], sirve: ['TE SOSTIENE', 'CUANDO GIRÁS EL GANCHO.'], golpes: [['hook', 0.8], ['hook', 1.95]], linea: 'costado', camR: RH },
      { ej: 'pajaro', x0: -2.1, nombre: 'BRAZO Y PIERNA CONTRARIOS.', pistas: ['ESTIRÁ LOS DOS.', 'LA ESPALDA NO SE MUEVE.'], ring: 2, dosis: '10 s', fila: '5-4-3-2-1', unidad: 'DE CADA LADO', cams: [[20, 9, 7.6, [0, 0.45, 0], 12, 8, 7.2], [-22, 9, 6.6, [0, 0.42, 0.1], -10, 7, 6.2]], sirve: ['TE DEJA FIRME', 'CUANDO PATEÁS.'], golpes: [['round', 0.95]], linea: 'pateo', camR: RP },
      { ej: 'mano', x0: -1.8, nombre: 'PLANCHA CON UNA MANO.', pistas: ['LEVANTÁ UNA MANO.', 'LA CADERA NO GIRA.'], ring: 2, dosis: '10 s', fila: '5-4-3-2-1', unidad: '5 · 4 · 3 · 2 · 1 VECES', cams: PISO, sirve: ['EL BRAZO SALE,', 'EL CUERPO QUEDA FIRME.'], golpes: [['jab', 0.8], ['jab', 1.87], ['jab', 2.94]], linea: 'panza', camR: R1 } ] },
  cardio: { chico: 'CARDIO DE PELEADOR', l1: '¿TE QUEDÁS SIN AIRE?', l2: 'ONCE MINUTOS EN CASA.', cinta: '5 EJERCICIOS, SIN NADA', pregunta: '¿LLEGÁS AL QUINTO?', plan: ['11 MINUTOS', 'DE CARDIO.'],
    abre: [['altas', 0, PIE[0]], ['sentadilla', 0.1, PIE[0]]], cajas: [['ENTRE CADA UNO', 'CAMINÁ 1 MIN', 0], ['POR SEMANA', '3 DÍAS', 1]],
    fuente: ['Sumá 1 minuto suave para entrar en calor y 1 para aflojar.', 'Basado en Archila y otros (2021): 6 semanas, 19 adultos sedentarios.'],
    ejs: [
      { ej: 'burpee', x0: 0.35, nombre: 'BURPEE SIN FLEXIÓN.', pistas: ['MANOS AL PISO, PIES ATRÁS.', 'A TU RITMO.'], ring: 3, dosis: '1 MIN', unidad: 'SIN PARAR', cams: [[30, 8, 8.2, [0, 0.9, 0], 20, 6, 7.8], [-26, 8, 9.2, [0, 0.9, 0], -16, 7, 9.0]], sirve: ['SEGUÍS TIRANDO', 'AUNQUE ESTÉS CANSADO.'], golpes: [['jab', 0.4], ['cross', 0.82], ['jab', 1.35], ['cross', 1.77], ['jab', 2.3], ['cross', 2.72]], camR: R1 },
      { ej: 'altas', nombre: 'RODILLAS ALTAS.', pistas: ['CORRÉ EN EL LUGAR.', 'RODILLA A LA CINTURA.'], ring: 2, dosis: '1 MIN', unidad: 'SIN PARAR', cams: PIE, sirve: ['ES LA MISMA RODILLA', 'QUE METÉS EN LA PELEA.'], golpes: [['rodilla', 0.8], ['rodilla', 2.0]], camR: RP },
      { ej: 'zancada', nombre: 'ZANCADA CON SALTO.', pistas: ['BAJÁ Y SALTÁ.', 'CAMBIÁ EN EL AIRE.'], ring: 2, dosis: '1 MIN', unidad: 'SIN PARAR', cams: [[14, 7, 7.8, [0, 0.9, 0], 6, 5, 7.3], [-30, 7, 7.4, [0, 0.85, 0], -18, 6, 7.0]], sirve: ['PIERNAS PARA', 'ENTRAR Y SALIR.'], golpes: [['jab', 0.85], ['jab', 2.1]], entra: 1, linea: 'piernas', camR: [12, 6, 7.2, [0, 0.95, 0.2], 4, 5, 6.8] },
      { ej: 'altasg', nombre: 'RODILLAS ALTAS.', pistas: ['CON LA GUARDIA ARRIBA.'], ring: 1, dosis: '1 MIN', unidad: 'SIN PARAR', cams: PIE, sirve: ['CUANDO TE CANSÁS,', 'NO BAJES LAS MANOS.'], golpes: [['jab', 0.8], ['jab', 1.9], ['jab', 3.0]], rival: 1, linea: 'guardia', ringo: 'MANOS ARRIBA', camR: RR },
      { ej: 'sentadilla', nombre: 'SENTADILLA CON SALTO.', pistas: ['EXPLOTÁ.', 'CAÉ SUAVE.'], ring: 2, dosis: '1 MIN', unidad: 'SIN PARAR', cams: PIE, sirve: ['TE QUEDA PATADA', 'EN EL ÚLTIMO ROUND.'], golpes: [['round', 0.95]], ringo: 'ÚLTIMO ROUND', camR: RP } ] },
  pies: { chico: 'PIES RÁPIDOS', l1: '¿SIN SOGA?', l2: 'SALTÁ IGUAL.', cinta: '4 SALTOS DE BOXEADOR', pregunta: '¿CON CUÁL TE ENREDÁS?', plan: ['PIES RÁPIDOS', 'SIN SOGA.'],
    abre: [['rebote', 0, PIE[0]], ['costado', 0, [10, 8, 7.6, [0, 0.9, 0], 4, 7, 7.2]]], cajas: [['PARA EMPEZAR', '2 SERIES', 0], ['POR SEMANA', '3 DÍAS', 1]],
    fuente: ['Cada semana sumá una serie o unos saltos más.', 'Basado en Chottidao y otros (2022): 8 semanas, 24 boxeadores juveniles.'],
    ejs: [
      { ej: 'rebote', nombre: 'REBOTE EN EL LUGAR.', pistas: ['SALTÁ CON LOS TOBILLOS.', 'RODILLAS CASI QUIETAS.'], ring: 2, dosis: '2 × 8', unidad: 'SERIES × SALTOS', cams: [PIE[0], [34, 5, 3.9, [0, 0.32, 0], 24, 4, 3.6]], sirve: ['EL REBOTE CON EL QUE', 'TE MOVÉS EN EL RING.'], golpes: [['jab', 1.5]], rebota: 1, linea: 'piernas', camR: R1 },
      { ej: 'costado', nombre: 'SALTOS AL COSTADO.', pistas: ['DE UN LADO AL OTRO.', 'TOCÁ APENAS EL PISO.'], ring: 2, dosis: '2 × 8', unidad: 'SERIES × SALTOS', cams: [[62, 8, 7.4, [0, 0.9, 0], 54, 7, 7.0], [66, 9, 4.2, [0, 0.35, 0], 58, 8, 3.9]], sirve: ['SALÍS RÁPIDO', 'DE LA LÍNEA DEL GOLPE.'], golpes: [['jab', 0.85], ['jab', 2.05]], rival: 1, esquiva: 1, linea: 'piernas', ringo: 'AL AIRE', camR: [30, 8, 6.4, [0, 1.0, 0.1], 22, 7, 6.0] },
      { ej: 'unapie', nombre: 'EN UNA SOLA PIERNA.', pistas: ['SALTOS CORTOS.', 'EN PUNTA DE PIE.'], ring: 2, dosis: '2 × 8', unidad: 'CON CADA PIERNA', cams: PIE, sirve: ['LA PIERNA QUE TE SOSTIENE', 'CUANDO PATEÁS.'], golpes: [['round', 0.95]], linea: 'apoyo', camR: RP },
      { ej: 'alto', nombre: 'SALTO ALTO.', pistas: ['SUBÍ CON LOS BRAZOS.', 'CAÉ SUAVE.'], ring: 2, dosis: '2 × 6', unidad: 'SERIES × SALTOS', cams: [[36, 6, 8.4, [0, 1.1, 0], 24, 5, 8.0], [-24, 6, 9.2, [0, 1.1, 0], -12, 5, 9.0]], sirve: ['DE ESE EMPUJE', 'SALE TU DIRECTO.'], golpes: [['cross', 0.8], ['cross', 1.87], ['cross', 2.94]], linea: 'cadena', camR: R1 } ] },
  patada: { chico: 'PATADA ALTA', l1: '¿TU PATADA NO SUBE?', l2: 'HACÉ ESTO EN TU CASA.', cinta: '4 EJERCICIOS', pregunta: '¿HASTA DÓNDE LLEGA HOY?', plan: ['PATADA', 'MÁS ALTA.'],
    abre: [['balanceo', 0, PIE[0]], ['cosaca', 0.2, [26, 8, 7.4, [0, 0.7, 0], 18, 7, 7.0]]], cajas: [['ELONGÁ', '10 MINUTOS', 0], ['POR SEMANA', 'REPARTIDOS', 0]],
    fuente: ['Los minutos son por cada zona que elongás. Si duele, aflojá.', 'Elongación: Ingram y otros (2025), revisión de estudios en Sports Medicine.'],
    ejs: [
      { ej: 'balanceo', nombre: 'BALANCEO DE PIERNA.', pistas: ['CADA VEZ MÁS ALTO.', 'SIN FORZAR.'], ring: 2, dosis: '2 × 10', unidad: 'CON CADA PIERNA', cams: [[14, 6, 7.8, [0, 0.95, 0], 6, 5, 7.4], [-30, 6, 7.6, [0, 0.95, 0], -20, 5, 7.2]], sirve: ['CADERA SUELTA', 'ANTES DE PATEAR.'], golpes: [['round', 0.95]], camR: RP },
      { ej: 'cosaca', nombre: 'SENTADILLA DE COSTADO.', pistas: ['UNA PIERNA ESTIRADA.', 'FUERZA Y CADERA A LA VEZ.'], ring: 3, dosis: '2 × 8', unidad: 'DE CADA LADO', cams: [[58, 8, 7.6, [0, 0.7, 0], 48, 7, 7.2], [40, 8, 6.4, [0, 0.6, 0], 32, 7, 6.0]], sirve: ['ES LO QUE PIDE', 'TU PATADA.'], golpes: [['round', 0.75]], camR: RP },
      { ej: 'sostenida', nombre: 'PATADA SOSTENIDA.', pistas: ['ESTIRÁ LA PIERNA.', 'AGUANTÁ SIN CAERTE.'], ring: 2, dosis: '10 s', unidad: '3 VECES CON CADA PIERNA', cams: [[20, 6, 7.8, [0, 1.0, 0.2], 12, 5, 7.4], [-26, 6, 7.6, [0, 1.0, 0.2], -14, 5, 7.2]], sirve: ['FLEXIBLE NO ALCANZA:', 'HAY QUE SOSTENERLA.'], golpes: [['alta', 1.0], ['alta', 2.6]], camR: RP },
      { ej: 'sentado', nombre: 'ELONGÁ AL FINAL.', pistas: ['PECHO ADELANTE.', 'QUIETO, SIN REBOTAR.'], ring: 3, dosis: '30 s', unidad: '4 VECES', cams: [[48, 12, 7.0, [0, 0.4, 0], 38, 10, 6.6], [24, 10, 5.6, [0, 0.4, 0], 14, 9, 5.2]], sirve: ['LOS CENTÍMETROS', 'QUE TE FALTAN.'], golpes: [['alta', 0.95]], camR: RP } ] },
};
// con la placa de series abajo, el que está parado se ve más arriba
const sube = e => { const c = [...e.cams[1]], y = c[3][1]; if (y > 0.65) c[3] = [0, y - 0.26, c[3][2]]; return c; };
const VEL = { codos: 1, lateral: 1 };
export async function armar(id) {
  const C = VIDEOS[id]; if (!C) throw new Error('no existe el video ' + id); const P = (await import(`./voces/${id}.js`)).default, n = C.ejs.length, r2 = x => Math.round(x * 1000) / 1000;
  const TRAMOS = P.map((F, i) => { const a = Math.max(0, F[0][0] - 0.03), b = F.at(-1)[1] + 0.06, fr = F.map(([x, y]) => [r2(x - a + VOZ0), r2(y - a + VOZ0)]), s = { voz: [a, b], F: fr, dur: r2(b - a + VOZ0 + 0.12) };
    const corre = (q, x0) => [[q.a, x0], [q.a + 20, x0 + 20 * (VEL[q.ej] || 1)]], casa = (t, ej, x0, cam) => { const q = { a: r2(t), en: 'casa', ej, cam }; q.ritmo = corre(q, x0); return q; };
    if (i === 0) { s.dur += 0.1; const m = fr[1][0] - 0.05, L = C.abre; return { id: 'gancho', ...s, tomas: [casa(0, 'guardia', 0, PIE[0]), casa(m * 0.52, ...[L[0][0], L[0][1], L[0][2]]), casa(m, L[1][0], L[1][1], L[1][2])] }; }
    if (i <= n) { const e = C.ejs[i - 1], g0 = fr[e.ring][0] - 0.12; if (s.dur - g0 < 2.0) s.dur = r2(g0 + 2.0); const giro = e.golpes.filter(([, t]) => t < s.dur - g0 - 0.25), ring = { a: r2(g0), en: 'ring', ej: e.rival ? 'jab-rival' : 'golpe', ritmo: [[0, 0], [99, 99]], golpes: giro.map(([m, t]) => [m, r2(g0 + t)]), cam: e.camR, linea: e.linea, entra: e.entra, rebota: e.rebota, esquiva: e.esquiva };
      const PI = e.pistas.map((_, k) => e.ring > 2 ? fr[k + 1][0] : k ? (fr[1][0] + g0) / 2 : e.ring === 1 ? g0 * 0.45 : fr[1][0]), corte = e.pistas.length > 1 ? r2(PI[1] - 0.05) : r2(g0 * 0.5), x0 = e.x0 || 0, x1 = corte, C2 = CICLO[e.ej];
      return { id: 'e' + i, n: i, e, P: PI, placa: Math.max(corte + 0.2, g0 - 1.9), ...s, tomas: [casa(0, e.ej, x0, e.cams[0]), casa(corte, e.ej, C2 < 3 && !e.x0 ? Math.ceil(x1 / C2) * C2 : x1 + x0, sube(e)), ring] }; }
    if (i === n + 1) { s.dur = Math.max(s.dur, 4.6); return { id: 'plan', ...s, tomas: [casa(0, 'guardia', 0, PIE[0])] }; }
    const fin = r2(fr.at(-1)[1] + 0.35); return { id: 'cierre', ...s, fin, dur: r2(fin + 2.15), tomas: [casa(0, C.ejs[0].ej, 1.2, C.ejs[0].cams[0])] }; });
  let t0 = 0; for (const s of TRAMOS) { s.t = t0; t0 = r2(t0 + s.dur); } return { TRAMOS, DUR: t0, C };
}
export { tomaEn, accion } from './guion-casa.js';
// segundos del tramo en que la acción de una toma pasa por un punto del ciclo (para los sonidos)
export const pasadas = (s, q, fase) => { const L = [], C = CICLO[q.ej], fin = (s.tomas[s.tomas.indexOf(q) + 1] || { a: s.dur }).a; if (!C) return L; const [[a, x]] = q.ritmo; for (let k = Math.ceil((x - fase) / C - 1e-9); a + k * C + fase - x < fin; k++) { const u = a + k * C + fase - x; if (u >= q.a) L.push(u); } return L; };
