// Biblioteca de técnicas: poses (vista lateral, mirando a la derecha), fases, puntos clave y criterios de cámara.
// Ángulos absolutos en grados: 0 = adelante, 90 = abajo, -90 = arriba. N = lado cercano (pierna/brazo trasero en guardia diestra), F = lado lejano (adelantado).
// Claves de cámara: L = lado adelantado, R = lado trasero, S = lado más visible, X = cualquiera de los dos (se toma el mejor), N = nariz.
const P = (b, o = {}) => ({ ...b, ...o });

export const GUARD = { t: -93, h: -88, aF: [30, -75], aN: [40, -95], lF: [72, 96, 0], lN: [108, 100, 12] };
export const STAND = { t: -90, h: -90, aF: [94, 96], aN: [86, 84], lF: [87, 92, 0], lN: [93, 90, 0] };

const JAB = P(GUARD, { t: -90, h: -86, aF: [-6, -3] });
const CROSS = P(GUARD, { t: -80, h: -82, aN: [-4, -2], aF: [42, -100], lN: [114, 106, 32], lF: [70, 95, 0] });
const HOOK = P(GUARD, { t: -86, h: -86, aF: [28, 90], lF: [74, 98, -12], ab: { aF: [86, -90] } });
const UPL = P(GUARD, { t: -88, aN: [62, -100], lN: [110, 112, 15], lF: [62, 108, 0] });
const UPP = P(GUARD, { t: -80, h: -84, aN: [75, -55], aF: [38, -100], lN: [114, 106, 32], lF: [64, 102, 0] });
const TCH = P(GUARD, { t: -100, h: -90, lF: [-12, 88, 10], lN: [94, 92, 8] });
const TEX = P(GUARD, { t: -110, h: -94, lF: [-8, -6, -80], lN: [96, 90, 8], aF: [35, -85], aN: [40, -98] });
const RKL = P(GUARD, { t: -105, h: -92, lN: [30, 128, 40], lF: [92, 94, 25], aN: [80, 40], aF: [10, -80] });
const RKI = P(GUARD, { t: -125, h: -100, lN: [-6, -8, 5], lF: [96, 90, 30], aN: [125, 130], aF: [0, -88] });
const LKI = P(RKI, { t: -112, h: -95, lN: [38, 34, 15], aN: [110, 120] });
const HKL = P(RKL, { t: -108, h: -94, lN: [8, 112, 40] });
const HKI = P(RKI, { t: -128, h: -102, lN: [-34, -38, -24], lF: [102, 96, 30], aN: [130, 140] });
const CLI = P(GUARD, { t: -95, aF: [-12, 42], aN: [-8, 46] });
const KNE = P(GUARD, { t: -112, h: -92, lN: [-42, 108, 72], lF: [98, 92, 32], aF: [-12, 42], aN: [-8, 46] });
const ELB = P(GUARD, { t: -80, h: -84, aN: [38, 162], aF: [28, -102], lN: [114, 106, 32], lF: [70, 95, 0], ab: { aN: [-88, 90] } });
const CHK = P(GUARD, { t: -96, h: -90, lF: [-25, 98, 15], lN: [96, 92, 10], aF: [20, -95], aN: [38, -98] });
const FCH = P(GUARD, { t: -100, lN: [-12, 88, 10], lF: [94, 92, 10] });
const FEX = P(GUARD, { t: -110, h: -94, lN: [-8, -6, -80], lF: [96, 90, 10] });
const SCH = P(GUARD, { t: -115, h: -100, lF: [-25, 125, 0], lN: [98, 92, 15] });
const SEX = P(GUARD, { t: -142, h: -118, lF: [-4, -4, -95], lN: [100, 92, 15], aF: [60, -30], aN: [40, -98] });

const SQ = { t: -55, h: -72, aF: [-4, -4], aN: [0, 0], lF: [12, 112, 0], lN: [16, 112, 0] };
const PUT = { t: -19.5, h: -22, aF: [98, 98], aN: [100, 100], lF: [160.5, 160.5, 100], lN: [160.5, 160.5, 100] };
const PUB = { t: -5.8, h: -10, aF: [183, 77, 0.85], aN: [185, 75, 0.85], lF: [174, 174, 100], lN: [174, 174, 100] };
const PLK = { t: -8, h: -10, aF: [88, -2], aN: [90, 0], lF: [172, 172, 100], lN: [172, 172, 100] };
const LUT = { t: -90, h: -90, aF: [95, 95], aN: [85, 85], lF: [55, 62, 0], lN: [125, 118, 50] };
const LUB = { t: -88, h: -88, aF: [95, 95], aN: [85, 85], lF: [2, 92, 0], lN: [98, 178, 150] };
const DWN = { t: -35, h: -50, aF: [95, 90], aN: [92, 88], lF: [-12, 112, 0], lN: [-8, 112, 0] };
const JMP = P(STAND, { aF: [-80, -82], aN: [-84, -86], lF: [88, 92, 60], lN: [92, 90, 60], r: [0, -28] });
const CLN = P(PUT, { lN: [-5, 95, 15] });
const CLF = P(PUT, { lF: [-5, 95, 15] });
const JSQ = P(STAND, { aF: [-68, -76], aN: [-72, -80], lF: [88, 92, 60], lN: [92, 90, 60], r: [0, -26] });
const HIN = { t: -15, h: -30, aF: [92, 92], aN: [88, 88], lF: [95, 85, 0], lN: [97, 87, 0] };
const RMID = P(STAND, { t: -87, lN: [88, 94, 10], lF: [92, 90, 10], aN: [92, 0], aF: [88, 0] });
const HKN = P(STAND, { t: -88, lN: [-8, 92, 30], lF: [92, 90, 15], aN: [125, 35], aF: [55, -40] });
const HKF = P(STAND, { t: -88, lF: [-8, 92, 30], lN: [92, 90, 15], aF: [125, 35], aN: [55, -40] });
const BKN = P(STAND, { t: -86, lN: [100, 250, 210], lF: [90, 90, 15], aN: [125, 35], aF: [55, -40] });
const BKF = P(STAND, { t: -86, lF: [100, 250, 210], lN: [90, 90, 15], aF: [125, 35], aN: [55, -40] });
const RC1 = { t: -82, h: -86, lF: [66, 90, -5], lN: [124, 160, 140], aN: [50, -40], aF: [128, 40] };
const RM1 = { t: -82, h: -86, lF: [92, 96, 10], lN: [72, 162, 125], aN: [88, 5], aF: [96, 10], r: [0, -2] };
const RC2 = { t: -82, h: -86, lN: [66, 90, -5], lF: [124, 160, 140], aF: [50, -40], aN: [128, 40] };
const RM2 = { t: -82, h: -86, lN: [92, 96, 10], lF: [72, 162, 125], aF: [88, 5], aN: [96, 10], r: [0, -2] };
const WK1 = { t: -88, h: -88, lF: [70, 80, -20], lN: [112, 108, 40], aN: [45, -45], aF: [120, 60] };
const WM1 = { t: -88, h: -88, lF: [90, 90, 0], lN: [84, 122, 25], aN: [88, 15], aF: [92, 15] };
const WK2 = { t: -88, h: -88, lN: [70, 80, -20], lF: [112, 108, 40], aF: [45, -45], aN: [120, 60] };
const WM2 = { t: -88, h: -88, lN: [90, 90, 0], lF: [84, 122, 25], aF: [88, 15], aN: [92, 15] };

const G = (d = 0.3) => ({ p: GUARD, d });
const guardL = { k: 'guard', p: 'Lw', w: 1.2, m: 'La mano adelantada protege la cara' };
const guardR = { k: 'guard', p: 'Rw', w: 1.5, m: 'Mano trasera pegada a la mejilla' };

export const MOVES = [
  { id: 'jab', n: 'Jab', num: '1', d: ['mt', 'kb'], lv: 1, pl: 'N', fx: 'wF', sum: 'El golpe recto de la mano adelantada: mide la distancia y abre todo lo demás.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Impacto', p: JAB, d: 0.17, e: 'o' }, { p: JAB, d: 0.08 }, { n: 'Regreso', p: GUARD, d: 0.22 }, G()],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Ls', 'Le', 'Lw'], min: 155, tol: 35, w: 2, m: 'Estirá por completo el brazo adelantado' }, { k: 'ang', p: ['Lh', 'Ls', 'Le'], v: 90, tol: 35, w: 1, m: 'Lanzá el jab a la altura del hombro' }, guardR] }],
    how: ['Desde la guardia, el puño adelantado sale recto, sin bajar la mano ni abrir el codo antes de lanzar.', 'Girá el puño al final: nudillos arriba y palma hacia el suelo.', 'Subí el hombro adelantado para cubrir la barbilla.', 'La mano trasera no se separa de la mejilla.', 'Regresá por el mismo camino, tan rápido como salió.'],
    err: ['Bajar la mano antes de lanzar: avisás el golpe.', 'Dejar el brazo estirado después del impacto.', 'Bajar la mano trasera mientras lanzás.'] },
  { id: 'cross', n: 'Directo', num: '2', d: ['mt', 'kb'], lv: 1, pl: 'F', fx: 'wN', sum: 'La mano trasera, recta y con todo el cuerpo detrás: el golpe de potencia.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Impacto', p: CROSS, d: 0.2, e: 'o' }, { p: CROSS, d: 0.08 }, { n: 'Regreso', p: GUARD, d: 0.25 }, G()],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Rs', 'Re', 'Rw'], min: 155, tol: 35, w: 2, m: 'Extendé el directo por completo' }, { k: 'ang', p: ['Rh', 'Rs', 'Re'], v: 90, tol: 35, w: 1, m: 'Lanzá a la altura del hombro' }, guardL] }],
    how: ['Empujá desde el pie trasero y girá el talón hacia afuera.', 'Cadera y hombro trasero giran hacia adelante; el peso pasa al pie delantero.', 'El brazo sale recto y la barbilla queda escondida tras el hombro.', 'La mano adelantada vuelve a la cara mientras golpeás.', 'Recogé rápido y volvé a la guardia.'],
    err: ['Golpear solo con el brazo, sin girar cadera ni pie.', 'Inclinarte tanto que la cabeza pasa la rodilla delantera.', 'Levantar el mentón.'] },
  { id: 'hook', n: 'Gancho adelantado', num: '3', d: ['mt', 'kb'], lv: 2, pl: 'N', fx: 'wF', sum: 'Golpe curvo corto con la mano adelantada, girando el cuerpo entero.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Impacto', p: HOOK, d: 0.2, e: 'o' }, { p: HOOK, d: 0.08 }, { n: 'Regreso', p: GUARD, d: 0.25 }, G()],
    hits: [{ f: 1, c: [{ k: 'level', p: ['Le', 'Ls'], tol: 0.2, w: 2.5, m: 'Subí el codo a la altura del hombro' }, { k: 'ang', p: ['Ls', 'Le', 'Lw'], v: 95, tol: 45, w: 1, m: 'Brazo doblado cerca de 90°' }, guardR] }],
    how: ['Codo a la altura del puño: brazo en ángulo de unos 90°.', 'Girá sobre la bola del pie adelantado y rotá la cadera; el brazo viaja con el torso.', 'Corto y cerrado: el puño no sale más allá de tu hombro.', 'La mano trasera cubre la cara.'],
    err: ['Abrir el brazo en un golpe largo y lento.', 'No girar el pie adelantado.', 'Bajar la mano trasera.'] },
  { id: 'upper', n: 'Uppercut trasero', num: '6', d: ['mt', 'kb'], lv: 2, pl: 'F', fx: 'wN', sum: 'Golpe vertical de abajo hacia arriba, a corta distancia.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Carga', p: UPL, d: 0.18 }, { n: 'Impacto', p: UPP, d: 0.16, e: 'o' }, { p: UPP, d: 0.08 }, { n: 'Regreso', p: GUARD, d: 0.25 }, G()],
    hits: [{ f: 2, c: [{ k: 'ang', p: ['Rs', 'Re', 'Rw'], v: 60, tol: 45, w: 2, m: 'Codo doblado: golpe corto y vertical' }, { k: 'above', p: ['Rw', 'Re'], v: -0.2, tol: 0.35, w: 1, m: 'El puño sube por encima del codo' }, guardL] }],
    how: ['Bajá un poco doblando las rodillas, no la cintura.', 'Empujá con la pierna trasera y girá la cadera: el puño sube vertical, palma hacia vos.', 'El codo queda cerca del cuerpo, en unos 90°.', 'La otra mano protege la cara.'],
    err: ['Bajar la mano antes de lanzar.', 'Lanzar desde muy abajo, con el brazo estirado.', 'Inclinarte hacia adelante.'] },
  { id: 'teep', n: 'Teep', num: 'T', d: ['mt'], lv: 1, pl: 'N', fx: 'aF', sum: 'La patada de empuje: el "jab" de las piernas en Muay Thai.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Cargá de rodilla', p: TCH, d: 0.2 }, { n: 'Empuje', p: TEX, d: 0.15, e: 'o' }, { p: TEX, d: 0.1 }, { n: 'Recoger', p: TCH, d: 0.15 }, G(0.3)],
    hits: [{ f: 2, c: [{ k: 'ang', p: ['Lh', 'Lk', 'La'], min: 150, tol: 40, w: 2, m: 'Extendé la pierna por completo' }, { k: 'above', p: ['La', 'Lh'], v: 0.1, tol: 0.5, w: 2, m: 'Pie a la altura de la cadera' }, { ...guardR, m: 'Guardia arriba mientras pateás' }] }],
    how: ['Subí la rodilla adelantada hacia el pecho: esa es la carga.', 'Extendé la pierna como un pistón y empujá con la bola del pie a través del objetivo.', 'Meté la cadera y echá un poco el torso atrás para equilibrarte; guardia arriba.', 'Recogé la pierna rápido y volvé a la guardia.'],
    err: ['Patear sin cargar la rodilla: sale sin potencia.', 'Bajar las manos.', 'Quedarte colgado de la patada y perder el equilibrio.'] },
  { id: 'rkick', n: 'Patada circular', num: 'K', d: ['mt', 'kb'], lv: 1, pl: 'F', fx: 'aN', sum: 'La patada de Muay Thai: golpea con la espinilla, con todo el giro del cuerpo.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Pivote', p: RKL, d: 0.17 }, { n: 'Impacto', p: RKI, d: 0.15, e: 'o' }, { p: RKI, d: 0.08 }, { n: 'Regreso', p: RKL, d: 0.2 }, G(0.3)],
    hits: [{ f: 2, c: [{ k: 'ang', p: ['Rh', 'Rk', 'Ra'], min: 140, tol: 40, w: 1.5, m: 'Pierna casi recta: golpeá con la espinilla' }, { k: 'above', p: ['Ra', 'Rh'], v: 0.1, tol: 0.5, w: 2, m: 'Subí la patada a la altura de la cadera' }, guardL] }],
    how: ['Subí a la bola del pie de apoyo y girá el talón hacia el objetivo (unos 45° o más).', 'La cadera gira primero; la pierna la sigue casi recta, como un bate.', 'Golpeá con la espinilla, no con el empeine.', 'El brazo del mismo lado baja hacia atrás para dar giro; la otra mano cubre la cara.', 'Regresá a la guardia por el mismo camino.'],
    err: ['Chasquear la patada con la rodilla, como en otros estilos.', 'No pivotar el pie de apoyo: la cadera queda cerrada.', 'Bajar las dos manos.'] },
  { id: 'highkick', n: 'Patada alta', num: 'HK', d: ['mt', 'kb'], lv: 3, pl: 'F', fx: 'aN', sum: 'La circular a la cabeza: más giro, más inclinación y la espinilla arriba.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Pivote', p: HKL, d: 0.19 }, { n: 'Impacto', p: HKI, d: 0.17, e: 'o' }, { p: HKI, d: 0.08 }, { n: 'Regreso', p: HKL, d: 0.22 }, G(0.3)],
    hits: [{ f: 2, c: [{ k: 'ang', p: ['Rh', 'Rk', 'Ra'], min: 140, tol: 40, w: 1.5, m: 'Pierna casi recta: golpeá con la espinilla' }, { k: 'above', p: ['Ra', 'Rs'], v: 0, tol: 0.6, w: 2, m: 'Subí la patada a la altura de la cabeza' }, guardL] }],
    how: ['Girá el pie de apoyo todavía más: el talón apunta al objetivo.', 'Incliná el torso hacia atrás para que la pierna suba.', 'La espinilla llega a la altura de la cabeza.', 'La mano de adelante cubre la cara todo el tiempo.'],
    err: ['Levantar la pierna sin girar la cadera.', 'Bajar la guardia al patear.'] },
  { id: 'lowkick', n: 'Patada baja', num: 'LK', d: ['mt', 'kb'], lv: 2, pl: 'F', fx: 'aN', sum: 'Circular al muslo: corta hacia abajo como un hacha.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Pivote', p: RKL, d: 0.16 }, { n: 'Impacto', p: LKI, d: 0.14, e: 'o' }, { p: LKI, d: 0.08 }, { n: 'Regreso', p: RKL, d: 0.18 }, G(0.3)],
    hits: [{ f: 2, c: [{ k: 'ang', p: ['Rh', 'Rk', 'Ra'], min: 130, tol: 40, w: 1.5, m: 'Pierna casi recta al impactar' }, { k: 'above', p: ['Ra', 'Lk'], v: 0, tol: 0.5, w: 1.5, m: 'Apuntá a la altura del muslo' }, guardL] }],
    how: ['Mismo giro que la circular, pero la pierna baja en diagonal hacia el muslo.', 'Apuntá con la rodilla donde querés que llegue la espinilla.', 'No te inclines de más: guardia arriba.'],
    err: ['Patear con el pie en lugar de la espinilla.', 'Quedarte de frente sin girar.', 'Bajar la guardia.'] },
  { id: 'knee', n: 'Rodilla recta', num: 'R', d: ['mt'], lv: 1, pl: 'F', fx: 'kN', sum: 'Khao: la rodilla sube recta con la cadera metida, desde el clinch.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Clinch', p: CLI, d: 0.2 }, { n: 'Impacto', p: KNE, d: 0.17, e: 'o' }, { p: KNE, d: 0.1 }, { n: 'Regreso', p: CLI, d: 0.2 }, G(0.3)],
    hits: [{ f: 2, c: [{ k: 'above', p: ['Rk', 'Rh'], v: -0.05, tol: 0.4, w: 2, m: 'Subí la rodilla por encima de la cadera' }, { k: 'ang', p: ['Rs', 'Rh', 'Rk'], max: 100, tol: 40, w: 1.5, m: 'Meté la cadera hacia adelante' }, { k: 'ang', p: ['Rh', 'Rk', 'Ra'], max: 90, tol: 40, w: 1, m: 'Rodilla bien doblada, punta del pie estirada' }] }],
    how: ['Agarrá en clinch (o adelantá las manos) y tirá hacia abajo.', 'Subí a la bola del pie de apoyo y empujá la cadera hacia adelante.', 'La rodilla sube recta, con la punta del pie estirada hacia abajo.', 'Torso un poco atrás: la potencia sale de la cadera.'],
    err: ['Subir la rodilla sin meter la cadera.', 'Quedarte plano sobre el pie de apoyo.', 'Encorvar la espalda.'] },
  { id: 'elbow', n: 'Codo horizontal', num: 'C', d: ['mt'], lv: 2, pl: 'F', fx: 'eN', sum: 'Sok: corte corto con la punta del codo, girando como en el directo.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Impacto', p: ELB, d: 0.2, e: 'o' }, { p: ELB, d: 0.08 }, { n: 'Regreso', p: GUARD, d: 0.25 }, G()],
    hits: [{ f: 1, c: [{ k: 'level', p: ['Re', 'Rs'], tol: 0.3, w: 2, m: 'Codo a la altura del hombro' }, { k: 'ang', p: ['Rs', 'Re', 'Rw'], max: 55, tol: 40, w: 1.5, m: 'Cerrá el brazo: golpeá con la punta del codo' }, guardL] }],
    how: ['Girá cadera y hombro como en el directo.', 'El codo sube a la altura del hombro y corta en horizontal; el antebrazo queda casi paralelo al suelo.', 'Golpeá con la punta del codo, a muy corta distancia.', 'La otra mano protege la cara.'],
    err: ['Abrir el brazo y golpear con el antebrazo.', 'No girar la cadera.', 'Dejar la cara descubierta.'] },
  { id: 'check', n: 'Chequeo', num: 'B', d: ['mt', 'kb'], lv: 2, pl: 'N', fx: 'kF', sum: 'Bloqueo de patada con la espinilla levantada.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Bloqueo', p: CHK, d: 0.18, e: 'o' }, { p: CHK, d: 0.25 }, { n: 'Regreso', p: GUARD, d: 0.22 }, G()],
    hits: [{ f: 1, c: [{ k: 'above', p: ['Lk', 'Lh'], v: 0.15, tol: 0.4, w: 2, m: 'Subí más la rodilla adelantada' }, { k: 'ang', p: ['Ls', 'Lh', 'Lk'], max: 115, tol: 40, w: 1, m: 'Rodilla hacia el codo: cerrá el hueco' }, guardR] }],
    how: ['Subí la rodilla adelantada hacia afuera, unos 45°, para recibir con la espinilla.', 'Rodilla y codo del mismo lado casi se tocan.', 'Pie de apoyo firme, torso recto, guardia alta.'],
    err: ['Bloquear con el pie o el muslo.', 'Echarte hacia atrás.', 'Bajar las manos.'] },
  { id: 'frontkick', n: 'Patada frontal', num: 'F', d: ['kb'], lv: 1, pl: 'F', fx: 'aN', sum: 'Patada recta con la pierna trasera, empujando con la planta.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Carga', p: FCH, d: 0.2 }, { n: 'Impacto', p: FEX, d: 0.15, e: 'o' }, { p: FEX, d: 0.1 }, { n: 'Recoger', p: FCH, d: 0.15 }, G(0.3)],
    hits: [{ f: 2, c: [{ k: 'ang', p: ['Rh', 'Rk', 'Ra'], min: 150, tol: 40, w: 2, m: 'Extendé la pierna por completo' }, { k: 'above', p: ['Ra', 'Rh'], v: 0.1, tol: 0.5, w: 2, m: 'Pie a la altura de la cadera' }, guardL] }],
    how: ['Cargá la rodilla trasera al pecho.', 'Extendé y empujá con la planta, cadera adelante.', 'Recogé la pierna antes de apoyarla.'],
    err: ['Patear sin cargar.', 'Echar el torso muy atrás.', 'Bajar las manos.'] },
  { id: 'sidekick', n: 'Patada lateral', num: 'L', d: ['kb'], lv: 3, pl: 'N', fx: 'aF', sum: 'Patada de talón en línea, con el cuerpo de perfil.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Carga', p: SCH, d: 0.2 }, { n: 'Impacto', p: SEX, d: 0.16, e: 'o' }, { p: SEX, d: 0.1 }, { n: 'Recoger', p: SCH, d: 0.18 }, G(0.3)],
    hits: [{ f: 2, c: [{ k: 'ang', p: ['Lh', 'Lk', 'La'], min: 155, tol: 40, w: 2, m: 'Pierna estirada en línea' }, { k: 'above', p: ['La', 'Lh'], v: 0.1, tol: 0.5, w: 2, m: 'Talón a la altura de la cadera' }, { k: 'tilt', min: 35, tol: 30, w: 1, m: 'Incliná el torso atrás en línea con la pierna' }] }],
    how: ['Girá el pie de apoyo hasta casi dar la espalda al objetivo.', 'Cargá la rodilla al pecho.', 'Extendé con el talón por delante; torso, cadera y pierna en una línea.', 'Recogé antes de bajar.'],
    err: ['Golpear con la punta del pie.', 'No girar el pie de apoyo.', 'Abrir la cadera hacia arriba.'] },

  { id: 'squat', n: 'Sentadilla', d: ['ca'], lv: 1, pl: 'N', fx: 'hip', stand: 1, sum: 'La base de la fuerza de piernas.',
    f: [{ n: 'Arriba', p: STAND }, { n: 'Abajo', p: SQ, d: 0.9 }, { p: SQ, d: 0.15 }, { n: 'Subida', p: STAND, d: 0.8 }, { p: STAND, d: 0.25 }],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Sh', 'Sk', 'Sa'], max: 100, tol: 40, w: 2, m: 'Bajá más: muslo paralelo al suelo' }, { k: 'ang', p: ['Ss', 'Sh', 'Sk'], max: 105, tol: 40, w: 1, m: 'Llevá la cadera atrás' }, { k: 'tilt', max: 45, tol: 30, w: 1, m: 'Pecho arriba, no te dobles tanto' }] }],
    how: ['Pies al ancho de los hombros, puntas un poco hacia afuera.', 'Cadera atrás y abajo, como para sentarte; las rodillas siguen la dirección de las puntas.', 'Bajá hasta que el muslo quede paralelo al suelo, con los talones apoyados.', 'Pecho arriba y espalda neutra; subí empujando el suelo.'],
    err: ['Levantar los talones.', 'Meter las rodillas hacia adentro.', 'Redondear la espalda.'] },
  { id: 'pushup', n: 'Flexión', d: ['ca'], lv: 1, pl: 'N', fx: 'sh', sum: 'Empuje de pecho, hombros y tríceps con el cuerpo en bloque.',
    f: [{ n: 'Arriba', p: PUT }, { n: 'Abajo', p: PUB, d: 0.9 }, { p: PUB, d: 0.15 }, { n: 'Empuje', p: PUT, d: 0.75 }, { p: PUT, d: 0.25 }],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Ss', 'Se', 'Sw'], max: 100, tol: 40, w: 2, m: 'Bajá hasta doblar el codo a 90°' }, { k: 'ang', p: ['Ss', 'Sh', 'Sa'], min: 160, tol: 30, w: 2, m: 'Cuerpo recto: no hundas ni subas la cadera' }] }],
    how: ['Manos algo más abiertas que los hombros.', 'Cuerpo en línea recta de la cabeza a los talones: apretá glúteos y abdomen.', 'Codos a unos 45° del cuerpo; bajá hasta casi tocar el suelo con el pecho.', 'Empujá el suelo y bloqueá arriba sin hundir la cadera.'],
    err: ['Hundir la cadera.', 'Abrir los codos en cruz.', 'Bajar solo la cabeza.'] },
  { id: 'lunge', n: 'Zancada', d: ['ca'], lv: 1, pl: 'F', fx: 'hip', sum: 'Pierna a pierna: fuerza, equilibrio y cadera estable.',
    f: [{ n: 'Arriba', p: LUT }, { n: 'Abajo', p: LUB, d: 0.9 }, { p: LUB, d: 0.15 }, { n: 'Subida', p: LUT, d: 0.8 }, { p: LUT, d: 0.25 }],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Lh', 'Lk', 'La'], v: 95, tol: 40, w: 1.5, m: 'Las dos rodillas a unos 90°' }, { k: 'ang', p: ['Rh', 'Rk', 'Ra'], v: 95, tol: 40, w: 1.5, m: 'Bajá la rodilla de atrás casi al suelo' }, { k: 'tilt', max: 20, tol: 25, w: 1, m: 'Torso recto' }] }],
    how: ['Paso largo y bajá en vertical.', 'Rodilla delantera sobre el tobillo, a unos 90°.', 'La rodilla de atrás casi roza el suelo.', 'Torso recto y abdomen firme.'],
    err: ['Paso corto: la rodilla pasa la punta del pie.', 'Inclinarte hacia adelante.', 'Rodilla delantera hacia adentro.'] },
  { id: 'plank', n: 'Plancha', d: ['ca', 'fu'], lv: 1, pl: 'N', fx: null, hold: 1, sum: 'Core en bloque: aguanta la línea recta.',
    f: [{ n: 'Plancha', p: PLK }, { p: PLK, d: 6 }],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Ss', 'Sh', 'Sa'], min: 165, tol: 25, w: 2, m: 'Mantené la línea: cadera alineada' }, { k: 'tilt', min: 60, tol: 30, w: 1, m: 'Cuerpo horizontal' }] }],
    how: ['Antebrazos bajo los hombros.', 'Línea recta de cabeza a talones.', 'Apretá glúteos y abdomen; respirá con calma.'],
    err: ['Cadera hundida.', 'Cadera muy alta.', 'Aguantar la respiración.'] },
  { id: 'burpee', n: 'Burpee', d: ['fu'], lv: 2, pl: 'N', fx: 'hip', sum: 'De pie al suelo y al salto: cardio y fuerza en uno.',
    f: [{ n: 'De pie', p: STAND }, { n: 'Manos al suelo', p: DWN, d: 0.45 }, { n: 'Plancha', p: PUT, d: 0.4, pl: 'WN' }, { p: PUT, d: 0.15, pl: 'WN' }, { n: 'Pies a las manos', p: DWN, d: 0.4, pl: 'WN' }, { n: 'Se levanta', p: STAND, d: 0.4, pl: 'N' }, { n: 'Salto', p: JMP, d: 0.3, e: 'o', air: 1 }, { n: 'Aterrizá suave', p: STAND, d: 0.6 }],
    hits: [{ f: 2, c: [{ k: 'ang', p: ['Ss', 'Sh', 'Sa'], min: 155, tol: 35, w: 2, m: 'Plancha recta en el suelo' }, { k: 'tilt', min: 55, tol: 30, w: 2, m: 'Llevá los pies atrás hasta la plancha' }] }, { f: 6, c: [{ k: 'ang', p: ['Ss', 'Sh', 'Sk'], min: 160, tol: 35, w: 1, m: 'Extendé todo el cuerpo al saltar' }, { k: 'above', p: ['Sw', 'N'], v: -0.2, tol: 0.6, w: 1, m: 'Brazos arriba en el salto' }] }],
    how: ['Agachate y apoyá las manos delante de los pies.', 'Llevá los pies atrás a una plancha recta.', 'Volvé los pies a las manos.', 'Saltá extendiendo el cuerpo con los brazos arriba.'],
    err: ['Hundir la cadera en la plancha.', 'Caer rígido: aterrizá suave.', 'Saltar sin extender la cadera.'] },
  { id: 'climber', n: 'Escalador', d: ['fu'], lv: 1, pl: 'WN', fx: 'kN', sum: 'Rodillas al pecho desde la plancha alta, rápido y estable.',
    f: [{ n: 'Plancha alta', p: PUT }, { n: 'Rodilla derecha', p: CLN, d: 0.3, e: 'o' }, { p: PUT, d: 0.25 }, { n: 'Rodilla izquierda', p: CLF, d: 0.3, e: 'o' }, { p: PUT, d: 0.25 }],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Xs', 'Xh', 'Xk'], max: 95, tol: 40, w: 2, m: 'Llevá la rodilla al pecho' }, { k: 'ang', p: ['Ss', 'Se', 'Sw'], min: 150, tol: 40, w: 1, m: 'Brazos estirados bajo los hombros' }] }, { f: 3, c: [{ k: 'ang', p: ['Xs', 'Xh', 'Xk'], max: 95, tol: 40, w: 2, m: 'Llevá la rodilla al pecho' }] }],
    how: ['Plancha alta con las manos bajo los hombros.', 'Llevá una rodilla al pecho sin subir la cadera.', 'Alterná a ritmo constante.'],
    err: ['Subir la cadera.', 'Hombros por detrás de las manos.', 'Rebotar sin control.'] },
  { id: 'jumpsquat', n: 'Sentadilla con salto', d: ['fu'], lv: 2, pl: 'N', fx: 'hip', sum: 'Potencia de piernas para patadas y desplazamientos.',
    f: [{ n: 'Arriba', p: STAND }, { n: 'Abajo', p: SQ, d: 0.6 }, { n: 'Salto', p: JSQ, d: 0.47, e: 'o', air: 1 }, { n: 'Aterrizá suave', p: STAND, d: 0.68 }, { p: STAND, d: 0.15 }],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Sh', 'Sk', 'Sa'], max: 105, tol: 40, w: 2, m: 'Bajá a paralelo antes de saltar' }, { k: 'tilt', max: 45, tol: 30, w: 1, m: 'Pecho arriba' }] }],
    how: ['Bajá a sentadilla con el pecho arriba.', 'Explotá hacia arriba extendiendo tobillos, rodillas y cadera.', 'Aterrizá suave y encadená la siguiente.'],
    err: ['Aterrizar con las piernas rectas.', 'Rodillas hacia adentro.', 'Saltar sin bajar.'] },
  { id: 'hinge', n: 'Bisagra de cadera', d: ['fu'], lv: 1, pl: 'N', fx: 'sh', sum: 'El patrón del peso muerto y el swing: cadera atrás, espalda neutra.',
    f: [{ n: 'Arriba', p: STAND }, { n: 'Cadera atrás', p: HIN, d: 0.9 }, { p: HIN, d: 0.15 }, { n: 'Cadera adelante', p: STAND, d: 0.7 }, { p: STAND, d: 0.25 }],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Ss', 'Sh', 'Sk'], max: 110, tol: 40, w: 2, m: 'Llevá la cadera más atrás' }, { k: 'ang', p: ['Sh', 'Sk', 'Sa'], min: 140, tol: 35, w: 1.5, m: 'Rodillas apenas dobladas: no es una sentadilla' }] }],
    how: ['Rodillas ligeramente flexionadas.', 'Empujá la cadera atrás manteniendo la espalda neutra.', 'Bajá hasta sentir los isquios; subí empujando la cadera adelante.'],
    err: ['Redondear la espalda.', 'Convertirlo en sentadilla.', 'Hiperextender arriba.'] },

  { id: 'highknees', n: 'Rodillas altas', d: ['ru'], lv: 1, pl: 'F', fx: 'kN', sum: 'Técnica de carrera en el sitio: rodilla arriba y apoyo en la bola del pie.',
    f: [{ n: 'Rodilla derecha', p: HKN }, { p: HKN, d: 0.1 }, { p: RMID, d: 0.13 }, { n: 'Rodilla izquierda', p: HKF, d: 0.15, pl: 'N' }, { p: HKF, d: 0.1, pl: 'N' }, { p: RMID, d: 0.13, pl: 'N' }, { p: HKN, d: 0.15 }],
    hits: [{ f: 0, c: [{ k: 'above', p: ['Xk', 'Xh'], v: 0.05, tol: 0.4, w: 2, m: 'Rodillas a la altura de la cadera' }] }, { f: 3, c: [{ k: 'above', p: ['Xk', 'Xh'], v: 0.05, tol: 0.4, w: 2, m: 'Rodillas a la altura de la cadera' }] }],
    how: ['Rodilla a la altura de la cadera.', 'Apoyá en la bola del pie, bajo la cadera.', 'Brazos a 90°, opuestos a las piernas.'],
    err: ['Echarte hacia atrás.', 'Apoyar el talón con fuerza.', 'Brazos cruzando el cuerpo.'] },
  { id: 'buttkicks', n: 'Talones al glúteo', d: ['ru'], lv: 1, pl: 'F', fx: 'aN', sum: 'Recogida rápida del talón, como en la fase aérea de la zancada.',
    f: [{ n: 'Talón derecho', p: BKN }, { p: BKN, d: 0.1 }, { p: RMID, d: 0.13 }, { n: 'Talón izquierdo', p: BKF, d: 0.15, pl: 'N' }, { p: BKF, d: 0.1, pl: 'N' }, { p: RMID, d: 0.13, pl: 'N' }, { p: BKN, d: 0.15 }],
    hits: [{ f: 0, c: [{ k: 'ang', p: ['Xh', 'Xk', 'Xa'], max: 50, tol: 40, w: 2, m: 'Llevá el talón al glúteo' }] }, { f: 3, c: [{ k: 'ang', p: ['Xh', 'Xk', 'Xa'], max: 50, tol: 40, w: 2, m: 'Llevá el talón al glúteo' }] }],
    how: ['Talón hacia el glúteo, rodilla apuntando al suelo.', 'Ritmo rápido y apoyos cortos.', 'Torso alto.'],
    err: ['Rodilla adelantada.', 'Inclinarte adelante.', 'Pasos pesados.'] },
  { id: 'run', n: 'Técnica de carrera', d: ['ru'], lv: 1, pl: null, fx: null, loop: 1, nocam: 1, prop: { type: 'cinta' }, sum: 'Pie bajo la cadera, cadencia ágil y brazos a 90°.',
    f: [{ n: 'Apoyo', p: RC1 }, { n: 'Vuelo', p: RM1, d: 0.17 }, { n: 'Apoyo contrario', p: RC2, d: 0.17 }, { p: RM2, d: 0.17 }, { p: RC1, d: 0.17 }],
    hits: [],
    how: ['Aterrizá con el pie bajo la cadera, no por delante: evitá la sobrezancada.', 'Cadencia: la mayoría corre entre 150 y 190 pasos por minuto según ritmo y altura; si estás por debajo de 160, subila un 5–10 % de a poco.', 'Torso alto con una leve inclinación desde los tobillos.', 'Brazos a 90°, adelante y atrás sin cruzar el cuerpo; hombros relajados.'],
    err: ['Zancada larga con el talón muy por delante.', 'Rebotar hacia arriba.', 'Hombros tensos y brazos cruzados.'] },
  { id: 'walk', n: 'Caminata rápida', d: ['ru'], lv: 1, pl: null, fx: null, loop: 1, nocam: 1, prop: { type: 'cinta' }, sum: 'Pasos cortos y rápidos con los brazos bombeando.',
    f: [{ n: 'Talón', p: WK1 }, { n: 'Paso', p: WM1, d: 0.28 }, { n: 'Talón contrario', p: WK2, d: 0.28 }, { p: WM2, d: 0.28 }, { p: WK1, d: 0.28 }],
    hits: [],
    how: ['Paso vivo: unos 6–7 km/h, talón, planta y punta.', 'Brazos doblados a 90°, bombeando atrás.', 'Pasos cortos y frecuentes, no largos.', 'Abdomen activo y mirada al frente.'],
    err: ['Zancadas largas que frenan.', 'Brazos estirados y quietos.', 'Mirar al suelo.'] }
];
export const M = Object.fromEntries(MOVES.map(m => [m.id, m]));

export const DISC = {
  mt: { n: 'Muay Thai', c: '#d9302a', sub: 'El arte de las ocho armas: puños, codos, rodillas y patadas.' },
  kb: { n: 'Kickboxing', c: '#2453c9', sub: 'Boxeo y patadas por encima de la cintura y al muslo.' },
  ca: { n: 'Calistenia', c: '#0a8fa6', sub: 'Fuerza con tu propio peso, repetición a repetición.' },
  fu: { n: 'Funcional', c: '#d99400', sub: 'Potencia y resistencia para pelear y para la vida.' },
  ru: { n: 'Correr y caminar', c: '#6b3fc9', sub: 'Técnica de carrera, cadencia y caminata rápida.' }
};

export const SESSIONS = [
  { id: 'mt-1', d: 'mt', n: 'Primer round', lv: 1, items: [{ m: 'jab', n: 6 }, { m: 'cross', n: 6 }, { c: ['jab', 'cross'], n: 4 }, { m: 'teep', n: 5 }, { m: 'rkick', n: 6 }] },
  { id: 'mt-2', d: 'mt', n: 'Ocho armas', lv: 2, items: [{ c: ['jab', 'cross'], n: 3 }, { m: 'rkick', n: 5 }, { m: 'knee', n: 6 }, { m: 'elbow', n: 5 }, { c: ['jab', 'cross', 'rkick'], n: 4 }, { m: 'check', n: 4 }] },
  { id: 'mt-3', d: 'mt', n: 'Clinch y remates', lv: 3, items: [{ m: 'knee', n: 8 }, { c: ['elbow', 'knee'], n: 5 }, { c: ['teep', 'cross', 'rkick'], n: 4 }, { c: ['jab', 'hook', 'lowkick'], n: 4 }] },
  { id: 'kb-1', d: 'kb', n: 'Boxeo y patada', lv: 1, items: [{ m: 'jab', n: 6 }, { m: 'cross', n: 6 }, { m: 'hook', n: 5 }, { c: ['jab', 'cross', 'hook'], n: 4 }, { m: 'frontkick', n: 5 }, { m: 'rkick', n: 5 }] },
  { id: 'kb-2', d: 'kb', n: 'Patadas de kickboxing', lv: 2, items: [{ m: 'frontkick', n: 5 }, { m: 'rkick', n: 5 }, { m: 'lowkick', n: 5 }, { m: 'sidekick', n: 4 }, { c: ['jab', 'cross', 'lowkick'], n: 4 }] },
  { id: 'ca-1', d: 'ca', n: 'Base de calistenia', lv: 1, items: [{ m: 'squat', n: 10 }, { m: 'pushup', n: 8 }, { m: 'lunge', n: 8 }, { m: 'plank', n: 3 }] },
  { id: 'fu-1', d: 'fu', n: 'Funcional de peleador', lv: 2, items: [{ m: 'hinge', n: 8 }, { m: 'jumpsquat', n: 8 }, { m: 'climber', n: 8 }, { m: 'burpee', n: 6 }, { m: 'plank', n: 2 }] },
  { id: 'ru-1', d: 'ru', n: 'Técnica de carrera en el sitio', lv: 1, items: [{ m: 'highknees', n: 12 }, { m: 'buttkicks', n: 12 }, { m: 'highknees', n: 12 }] }
];

export const COMBOS = {
  mt: [['jab'], ['jab', 'cross'], ['teep'], ['rkick'], ['jab', 'cross', 'rkick'], ['check', 'rkick'], ['knee'], ['jab', 'knee'], ['elbow'], ['teep', 'cross'], ['jab', 'hook', 'lowkick'], ['cross', 'elbow', 'knee']],
  kb: [['jab'], ['jab', 'cross'], ['jab', 'cross', 'hook'], ['frontkick'], ['rkick'], ['jab', 'cross', 'rkick'], ['hook', 'upper'], ['jab', 'cross', 'lowkick'], ['sidekick'], ['jab', 'sidekick'], ['cross', 'hook', 'cross']]
};
