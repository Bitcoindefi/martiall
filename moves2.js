// Nuevas disciplinas: karate, judo, krav maga y systema. Se suman a la biblioteca de moves.js.
import { MOVES, M, DISC, SESSIONS, COMBOS, GUARD, STAND } from './moves.js';
const P = (b, o = {}) => ({ ...b, ...o });
import { duo, body, armTo as reach } from './duo.js';

const ZK0 = { t: -90, h: -90, aF: [15, 5], aN: [120, -10], lF: [40, 95, 0], lN: [125, 125, 5] };
const ZK1 = P(ZK0, { t: -88, aN: [2, 2], aF: [120, -10] });
const MGC = P(ZK0, { lN: [-30, 95, 30], aF: [60, -60], aN: [120, -10] });
const MGE = P(MGC, { lN: [-5, -8, -60], t: -96 });
const SH = { t: -90, h: -88, aF: [-15, 30], aN: [-5, 40], lF: [88, 92, 0], lN: [94, 90, 0] };
const OS1 = P(SH, { t: -96, aF: [-25, -10], aN: [10, -60], lN: [-25, 70, 10] });
const OS2 = P(SH, { t: -45, h: -60, lN: [150, 160, 120], aF: [-10, 20], aN: [40, -20] });
// uke (compañero): agarra, pierde el equilibrio hacia atrás y cae cuando le siegan la pierna
const UK0 = { t: -90, h: -88, aF: [-15, 30], aN: [-5, 40], lF: [88, 92, 0], lN: [94, 90, 0] };
const UK1 = { t: -104, h: -98, aF: [-30, 10], aN: [-20, 20], lF: [96, 98, 0], lN: [100, 95, 0] };
const UK2 = { t: -135, h: -120, aF: [-40, -20], aN: [-60, -40], lF: [-10, 10, 0], lN: [110, 100, 0] };
const UK3 = { t: -162, h: -150, aF: [-80, -60], aN: [-95, -70], lF: [-30, -10, 0], lN: [-5, 20, 0] };
const U0 = { t: -90, h: -88, aF: [-30, -30], aN: [-25, -25], lF: [90, 90, 0], lN: [90, 90, 0] };
const U1 = { t: -60, h: -50, aF: [-20, -20], aN: [-15, -15], lF: [-5, 110, 0], lN: [0, 112, 0], r: [-27, 48] };
const U2 = { t: -130, h: -60, aF: [-20, -10], aN: [-15, -5], lF: [-40, 20, 0], lN: [-35, 25, 0], r: [-40, 80] };
const U3 = { t: -168, h: -115, aF: [14, 14], aN: [20, 20], lF: [-55, -40, -40], lN: [-50, -36, -40], r: [-45, 80] };
const CROSS = P(GUARD, { t: -80, h: -82, aN: [-4, -2], aF: [42, -100], lN: [114, 106, 32], lF: [70, 95, 0] });
const PALM = P(CROSS, { aN: [-12, -8] });
const GK1 = P(GUARD, { t: -98, lN: [20, 120, 30], lF: [92, 92, 20] });
const GK2 = P(GUARD, { t: -104, lN: [15, -10, 10], lF: [94, 90, 25] });
const SY0 = { t: -90, h: -90, aF: [80, 70], aN: [95, 80], lF: [80, 92, 0], lN: [100, 92, 5] };
const SY1 = P(SY0, { t: -86, aN: [0, 5] });
const SQ = { t: -55, h: -72, aF: [-4, -4], aN: [0, 0], lF: [12, 112, 0], lN: [16, 112, 0] };
const PUT = { t: -19.5, h: -22, aF: [98, 98], aN: [100, 100], lF: [160.5, 160.5, 100], lN: [160.5, 160.5, 100] };
const PUB = { t: -5.8, h: -10, aF: [183, 77, 0.85], aN: [185, 75, 0.85], lF: [174, 174, 100], lN: [174, 174, 100] };
const G = (p, d = 0.3) => ({ p, d });

// ---------- O-soto-gari detallado, fase por fase ----------
const OS_T0 = body({ t: -90, hip: [0, -81], fN: [6, 0], fF: [-6, 0] }), OS_U0 = body({ t: -90, hip: [0, -81], fN: [6, 0], fF: [-6, 0] }), GR = { N: 'manga', F: 'solapa' };
const OS_UL = o => body({ t: -180, h: -162, hip: [0, -10], lN: [-30, -10, 0], lF: [-22, -4, 0], aN: [-75, -85], aF: [28, 14], ...o });
// El compañero se levanta por partes: se sienta con una mano atrás, pasa a una rodilla y recién ahí se para
const LEVANTA = [{ s: 0.32, p: body({ t: -122, h: -100, hip: [0, -10], fN: [44, 0], fF: [34, 0], aN: [100, 98], aF: [20, -10] }) }, { s: 0.74, abre: 'l', dx: 9, p: body({ t: -78, h: -78, hip: [0, -42], fN: [32, 0], lF: [84, 178, 0], aN: [70, 40], aF: [40, 10] }) }];
const OSK = duo([
  { n: 'Kumikata: agarre de manga y solapa', t: OS_T0, u: OS_U0, x: 74, tg: GR, ug: GR },
  { n: 'Kuzushi: tirá de la manga y empujá la solapa', d: 0.55, t: body({ t: -94, hip: [4, -80], fN: [8, 0], fF: [-4, 0] }), u: body({ t: -110, h: -104, hip: [-8, -79], fN: [6, 0, -18], fF: [-6, 0] }), x: 76, tg: GR, ug: GR },
  { n: 'Tsukuri: paso al lado de su pie', d: 0.45, t: body({ t: -96, hip: [38, -79], fF: [54, 0], fN: [22, -4, 25] }), u: body({ t: -116, h: -108, hip: [-10, -78], fN: [6, 0, -22], fF: [-8, 0] }), x: 78, tg: GR, ug: GR },
  { n: 'La pierna pasa por detrás de la suya', d: 0.35, t: body({ t: -86, hip: [40, -80], fF: [54, 0], lN: [45, 75, 20] }), u: body({ t: -120, h: -112, hip: [-10, -78], fN: [6, 0, -22], fF: [-8, 0] }), x: 78, tg: GR, ug: GR },
  { n: 'Siega: barré hacia atrás con el muslo', d: 0.3, e: 'o', t: body({ t: -52, h: -64, hip: [44, -74], fF: [54, 0], lN: [168, 176, 160] }), u: body({ t: -142, h: -128, hip: [0, -78], lN: [-24, 2, 0], lF: [74, 84, 0] }), x: 80, up: 6, tg: GR, ug: GR },
  { n: 'Proyección: cae de espaldas', d: 0.3, t: body({ t: -42, h: -52, hip: [44, -72], fF: [54, 0], lN: [196, 200, 180] }), u: body({ t: -176, h: -160, hip: [0, -60], lN: [-40, -26, 0], lF: [-22, -8, 0], aN: [-60, -70], aF: [60, 80] }), x: 84, up: 34, tg: GR },
  { n: 'Ukemi: el compañero palmea el suelo', d: 0.3, e: 'o', t: body({ t: -62, h: -70, hip: [40, -76], fF: [54, 0], lN: [128, 100, 60], aF: [30, -40] }), u: OS_UL(), x: 88, tg: { N: 'manga' }, g3: { N: 'muneca' }, u3: { N: 'mano' } },
  { n: 'Control: sostené la manga', d: 0.45, t: body({ t: -62, h: -68, hip: [38, -77], fF: [54, 0], fN: [20, 0], aF: [40, -60] }), u: OS_UL({ aF: [30, 20] }), x: 88, tg: { N: 'manga' }, g3: { N: 'muneca' }, u3: { N: 'mano' } },
  { d: 0.5, t: body({ t: -62, h: -70, hip: [38, -77], fF: [54, 0], fN: [20, 0], aF: [40, -60] }), u: OS_UL({ aF: [30, 20] }), x: 88, tg: { N: 'manga' }, g3: { N: 'muneca' }, u3: { N: 'mano' } },
  { n: 'El compañero se levanta', d: 1.3, via: LEVANTA, t: body({ t: -90, hip: [12, -81], fN: [18, 0], fF: [4, 0], aN: [70, -10], aF: [60, -20] }), u: body({ t: -100, h: -95, hip: [0, -46], fN: [28, 0], lF: [100, 182, 0], aN: [40, -20], aF: [30, -30] }), x: 86 },
  { n: 'Vuelven a agarrarse', d: 0.7, t: OS_T0, u: OS_U0, x: 74, tg: GR, ug: GR },
  { d: 0.3, t: OS_T0, u: OS_U0, x: 74, tg: GR, ug: GR }
]);

const NEW = [
  { id: 'gyaku', n: 'Gyaku-zuki', num: 'GZ', d: ['ka'], lv: 1, pl: 'F', fx: 'wN', sum: 'Puñetazo inverso desde zenkutsu-dachi: la cadera lanza el puño.',
    f: [{ n: 'Zenkutsu-dachi', p: ZK0 }, { n: 'Impacto (kime)', p: ZK1, d: 0.22, e: 'o' }, { p: ZK1, d: 0.12 }, { n: 'Regreso', p: ZK0, d: 0.3 }, G(ZK0)],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Rs', 'Re', 'Rw'], min: 155, tol: 35, w: 2, m: 'Extendé el brazo por completo' }, { k: 'ang', p: ['Rh', 'Rs', 'Re'], v: 80, tol: 35, w: 1, m: 'Golpeá a la altura del plexo' }, { k: 'ang', p: ['Lh', 'Lk', 'La'], max: 125, tol: 35, w: 1, m: 'Flexioná más la rodilla delantera' }, { k: 'ang', p: ['Rh', 'Rk', 'Ra'], min: 160, tol: 30, w: 1, m: 'Pierna de atrás estirada' }] }],
    how: ['Zenkutsu-dachi: paso largo, rodilla delantera sobre el pie y pierna trasera estirada.', 'Girá la cadera hacia adelante y lanzá el puño trasero en línea recta, girándolo al final.', 'La otra mano vuelve a la cadera (hikite) a la vez: tirá con la misma fuerza.', 'Kime: apretá todo el cuerpo un instante en el impacto y soltá.'],
    err: ['Golpear solo con el brazo sin girar la cadera.', 'Levantar el talón de atrás.', 'Dejar la mano de hikite suelta.'] },
  { id: 'maegeri', n: 'Mae-geri', num: 'MG', d: ['ka'], lv: 1, pl: 'F', fx: 'aN', sum: 'Patada frontal de karate con la bola del pie.',
    f: [{ n: 'Zenkutsu-dachi', p: ZK0 }, { n: 'Cargá de rodilla', p: MGC, d: 0.22 }, { n: 'Impacto', p: MGE, d: 0.15, e: 'o' }, { p: MGE, d: 0.08 }, { n: 'Recoger', p: MGC, d: 0.18 }, G(ZK0)],
    hits: [{ f: 2, c: [{ k: 'ang', p: ['Rh', 'Rk', 'Ra'], min: 150, tol: 40, w: 2, m: 'Extendé la pierna por completo' }, { k: 'above', p: ['Ra', 'Rh'], v: 0.1, tol: 0.5, w: 2, m: 'Pie a la altura de la cadera' }, { k: 'tilt', max: 30, tol: 25, w: 1, m: 'Torso erguido' }] }],
    how: ['Subí la rodilla trasera alta, por delante del cuerpo.', 'Extendé la pierna y golpeá con la bola del pie, dedos hacia atrás.', 'Recogé la pierna a la misma altura antes de bajarla.', 'Las manos se quedan en guardia.'],
    err: ['Golpear con los dedos.', 'Inclinarse hacia atrás.', 'Bajar la pierna sin recoger.'] },
  { id: 'osoto', n: 'O-soto-gari', num: 'OS', d: ['ju'], lv: 2, pl: null, fx: 'aN', sum: 'Gran siega exterior: desequilibrá hacia atrás y segá la pierna.',
    f: OSK.f, uke: OSK.uke,
    hits: [{ f: 4, c: [{ k: 'ang', p: ['Rs', 'Rh', 'Rk'], min: 150, tol: 40, w: 2, m: 'Llevá la pierna atrás en línea con el torso' }, { k: 'above', p: ['Ra', 'Rk'], v: 0, tol: 0.4, w: 1.5, m: 'Talón alto al segar' }, { k: 'tilt', min: 30, tol: 25, w: 1, m: 'Incliná el torso adelante' }] }],
    how: ['Kuzushi: tirá de la manga y empujá la solapa para desequilibrar hacia atrás.', 'Pie de apoyo al lado del pie del compañero, cuerpo pegado.', 'Pasá la pierna por fuera y segá hacia atrás con la parte de atrás del muslo.', 'El torso baja hacia adelante mientras la pierna sube: como un balancín.'],
    err: ['Segar sin desequilibrar antes.', 'Quedarse lejos del compañero.', 'Echar el torso atrás.'] },
  { id: 'ukemi', n: 'Ushiro ukemi', num: 'UK', d: ['ju'], lv: 1, pl: null, fx: null, sum: 'Caída hacia atrás: la base para practicar judo sin lesiones.',
    f: [{ n: 'De pie', p: U0 }, { n: 'Agacharse', p: U1, d: 0.5 }, { n: 'Rodar atrás', p: U2, d: 0.5 }, { n: 'Palmada', p: U3, d: 0.35, e: 'o' }, { p: U3, d: 0.4 }, { p: U2, d: 0.45 }, { p: U1, d: 0.5 }, { n: 'Arriba', p: U0, d: 0.6 }],
    hits: [{ f: 3, c: [{ k: 'tilt', min: 60, tol: 30, w: 1.5, m: 'Rodá hasta quedar de espaldas' }, { k: 'ang', p: ['Ss', 'Se', 'Sw'], min: 150, tol: 40, w: 1.5, m: 'Brazos estirados al golpear el suelo' }, { k: 'above', p: ['N', 'Ss'], v: -0.05, tol: 0.4, w: 1, m: 'Barbilla al pecho: la cabeza no toca el suelo' }] }],
    how: ['Brazos al frente y barbilla pegada al pecho.', 'Agachate hasta sentarte cerca de los talones.', 'Rodá hacia atrás con la espalda redonda.', 'Golpeá el suelo con los brazos estirados a unos 45° del cuerpo, palmas abajo, para repartir el impacto.'],
    err: ['Soltar la barbilla y golpear la cabeza.', 'Caer con la espalda recta.', 'Apoyar las manos detrás en lugar de palmear.'] },
  { id: 'kmpalm', n: 'Golpe de palma', num: 'GP', d: ['km'], lv: 1, pl: 'F', fx: 'wN', sum: 'Golpe con la base de la palma a la cara: directo y seguro para la mano.',
    f: [{ n: 'Guardia pasiva', p: GUARD }, { n: 'Impacto', p: PALM, d: 0.18, e: 'o' }, { p: PALM, d: 0.08 }, { n: 'Regreso', p: GUARD, d: 0.22 }, G(GUARD)],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Rs', 'Re', 'Rw'], min: 150, tol: 35, w: 2, m: 'Extendé el brazo a través del objetivo' }, { k: 'ang', p: ['Rh', 'Rs', 'Re'], v: 100, tol: 35, w: 1, m: 'Apuntá a la altura de la cara' }, { k: 'guard', p: 'Lw', w: 1.2, m: 'La otra mano protege la cara' }] }],
    how: ['Manos abiertas a la altura de la cara: postura de calma, lista para actuar.', 'Girá la cadera y empujá con la base de la palma, dedos hacia arriba.', 'Golpeá a través del objetivo, no sobre él.', 'Recogé rápido y seguí con más golpes o salí de la situación.'],
    err: ['Golpear con los dedos estirados hacia adelante.', 'Echar el codo afuera.', 'Quedarse quieto tras el golpe.'] },
  { id: 'kmgroin', n: 'Patada a la ingle', num: 'PI', d: ['km'], lv: 1, pl: 'F', fx: 'aN', sum: 'Patada corta con el empeine o la espinilla, hacia arriba.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Carga', p: GK1, d: 0.15 }, { n: 'Impacto', p: GK2, d: 0.12, e: 'o' }, { p: GK2, d: 0.08 }, { n: 'Recoger', p: GK1, d: 0.15 }, G(GUARD)],
    hits: [{ f: 2, c: [{ k: 'ang', p: ['Rh', 'Rk', 'Ra'], min: 140, tol: 40, w: 2, m: 'Estirá la pierna en el impacto' }, { k: 'above', p: ['Ra', 'Rh'], v: 0.35, tol: 0.5, w: 1.5, m: 'Subí el pie hasta la altura de la ingle' }, { k: 'guard', p: 'Lw', w: 1, m: 'Manos arriba' }] }],
    how: ['Desde la guardia, subí la rodilla trasera un poco.', 'Lanzá el pie hacia arriba, como un péndulo, con el empeine o la espinilla.', 'Recogé rápido y plantá el pie en guardia.'],
    err: ['Patear alto y lento.', 'Bajar las manos.', 'Perder el equilibrio hacia atrás.'] },
  { id: 'syrelax', n: 'Golpe relajado', num: 'GR', d: ['sy'], lv: 1, pl: 'F', fx: 'wN', sum: 'Golpe de Systema: brazo suelto y peso del cuerpo, sin tensión.',
    f: [{ n: 'Postura natural', p: SY0 }, { n: 'Impacto', p: SY1, d: 0.3, e: 'o' }, { p: SY1, d: 0.1 }, { n: 'Soltar', p: SY0, d: 0.45 }, G(SY0, 0.4)],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Rs', 'Re', 'Rw'], min: 150, tol: 40, w: 2, m: 'Dejá que el brazo se extienda por completo' }, { k: 'tilt', max: 20, tol: 25, w: 1, m: 'Columna recta, sin inclinarte' }] }],
    how: ['De pie, relajado, rodillas sueltas y respiración tranquila.', 'Exhalá al golpear: el brazo cae hacia el objetivo con el peso del cuerpo.', 'Sin apretar el puño hasta el último instante.', 'Soltá y volvé a la postura natural.'],
    err: ['Tensar hombros y brazo.', 'Contener la respiración.', 'Inclinar el torso para llegar.'] },
  { id: 'sybreathsq', n: 'Sentadilla con respiración', d: ['sy'], lv: 1, pl: 'N', fx: 'hip', sum: 'Inhalá arriba, exhalá al bajar: movimiento lento y continuo.',
    f: [{ n: 'Inhalá arriba', p: STAND }, { n: 'Exhalá al bajar', p: SQ, d: 2 }, { p: SQ, d: 0.4 }, { n: 'Inhalá al subir', p: STAND, d: 2 }, { p: STAND, d: 0.4 }],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Sh', 'Sk', 'Sa'], max: 105, tol: 40, w: 2, m: 'Bajá hasta paralelo, despacio' }, { k: 'tilt', max: 45, tol: 30, w: 1, m: 'Espalda recta' }] }],
    how: ['Inhalá por la nariz de pie.', 'Exhalá por la boca mientras bajás, al mismo ritmo que el movimiento.', 'Subí inhalando, sin pausas bruscas.'],
    err: ['Aguantar el aire.', 'Ir rápido y perder el ritmo de la respiración.', 'Encorvar la espalda.'] },
  { id: 'sybreathpu', n: 'Flexión con respiración', d: ['sy'], lv: 2, pl: 'N', fx: 'sh', sum: 'Flexión lenta guiada por la respiración, con el cuerpo en bloque.',
    f: [{ n: 'Inhalá arriba', p: PUT }, { n: 'Exhalá al bajar', p: PUB, d: 2 }, { p: PUB, d: 0.4 }, { n: 'Inhalá al subir', p: PUT, d: 2 }, { p: PUT, d: 0.4 }],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Ss', 'Se', 'Sw'], max: 100, tol: 40, w: 2, m: 'Bajá hasta doblar el codo a 90°' }, { k: 'ang', p: ['Ss', 'Sh', 'Sa'], min: 160, tol: 30, w: 2, m: 'Cuerpo recto' }] }],
    how: ['Plancha alta, cuerpo recto.', 'Exhalá despacio mientras bajás.', 'Inhalá mientras subís; el movimiento dura lo que dura la respiración.'],
    err: ['Hundir la cadera.', 'Respirar a destiempo.', 'Rebotar abajo.'] }
];

// ---------- Jiu-Jitsu: movimientos base de suelo (en solitario) ----------
const D2R = Math.PI / 180, dir = a => [Math.cos(a * D2R), Math.sin(a * D2R)];
// pierna: ángulos [muslo, tibia] para poner el pie en (fx, fy) desde la cadera r, rodilla hacia delante/arriba
function legTo(r, fx, fy = 0, ft = 0) { const dx = fx - r[0], dy = fy - r[1], d = Math.min(83.6, Math.hypot(dx, dy)), b = Math.atan2(dy, dx) / D2R, h = Math.acos(d / 84) / D2R; return [b - h, b + h, ft]; }
// brazo: ángulos [brazo, antebrazo] para poner la mano en (hx, hy) con el torso en ángulo t
function armTo(r, t, hx, hy, out = 1) { const s = [r[0] + 54 * dir(t)[0], r[1] + 54 * dir(t)[1]], dx = hx - s[0], dy = hy - s[1], d = Math.min(57.5, Math.hypot(dx, dy)), b = Math.atan2(dy, dx) / D2R;
  const a1 = Math.acos((900 + d * d - 784) / (60 * d)) / D2R, ua = b + out * a1, e = [s[0] + 30 * dir(ua)[0], s[1] + 30 * dir(ua)[1]]; return [ua, Math.atan2(hy - e[1], hx - e[0]) / D2R]; }
const R0 = [0, -5], R1 = [-30, -6];
const SHR0 = { t: 180, h: 200, aN: [-60, -20], aF: [-52, -12], lF: legTo(R0, 50), lN: legTo(R0, 44), r: R0 };
const SHR1 = { t: 194, h: 202, aN: [8, 14], aF: [2, 10], lF: legTo(R1, 50), lN: legTo(R1, 44), r: R1 };
const B1 = [10, -34];
const BR0 = { t: 180, h: 200, aN: [-70, -150], aF: [-78, -160], lF: legTo(R0, 56), lN: legTo(R0, 51), r: R0 };
const BR1 = { t: 150, h: 205, aN: [-90, -165], aF: [-98, -172], lF: legTo(B1, 56), lN: legTo(B1, 51), r: B1 };
const T0 = [0, -5], T1 = [-8, -36], T2 = [-4, -56], T3 = [8, -77];
const TS0 = { t: -120, h: -105, aN: armTo(T0, -120, -62, 0, -1), aF: [10, -60], lF: legTo(T0, 52), lN: [-25, -15, 0], r: T0 };
const TS1 = { t: -148, h: -112, aN: armTo(T1, -148, -62, 0, -1), aF: [0, -60], lF: legTo(T1, 52), lN: [120, 200, 0], r: T1 };
const TS2 = { t: -118, h: -100, aN: [70, -40], aF: [20, -70], lF: legTo(T2, 52), lN: legTo(T2, -40), r: T2 };
const TS3 = { t: -94, h: -88, aN: [40, -95], aF: [30, -75], lF: legTo(T3, 52), lN: legTo(T3, -38, 0, 12), r: T3 };
NEW.push(
  { id: 'shrimp', n: 'Camarón', num: 'CA', d: ['bj'], lv: 1, pl: null, fx: null, sum: 'Escape de cadera: empujá con el pie y sacá la cadera hacia atrás para crear espacio.',
    f: [{ n: 'De espaldas, pies plantados', p: SHR0 }, { n: 'Empujá y sacá la cadera', p: SHR1, d: 0.55, e: 'o' }, { p: SHR1, d: 0.2 }, { n: 'Recogé los pies', p: SHR0, d: 0.55 }, { p: SHR0, d: 0.25 }],
    hits: [{ f: 1, c: [{ k: 'tilt', min: 60, tol: 30, w: 1.5, m: 'Hacelo tumbado en el suelo' }, { k: 'ang', p: ['Sh', 'Sk', 'Sa'], min: 140, tol: 40, w: 2, m: 'Empujá con el pie hasta estirar la pierna' }] }],
    how: ['Túmbate de espaldas con las rodillas dobladas y los pies apoyados.', 'Girá hacia un costado y empujá con el pie del suelo.', 'Sacá la cadera hacia atrás mientras las manos empujan hacia los pies, como un marco.', 'Volvé a recoger los pies y repetí hacia el mismo lado.'],
    err: ['Quedarse plano de espaldas sin girar.', 'Mover solo los hombros y no la cadera.', 'Brazos doblados pegados al pecho.'] },
  { id: 'bridge', n: 'Puente (upa)', num: 'UP', d: ['bj'], lv: 1, pl: null, fx: 'hip', sum: 'Puente explosivo desde abajo para desequilibrar a quien está encima.',
    f: [{ n: 'De espaldas, talones cerca', p: BR0 }, { n: 'Cadera arriba', p: BR1, d: 0.4, e: 'o' }, { p: BR1, d: 0.3 }, { n: 'Bajá controlado', p: BR0, d: 0.5 }, { p: BR0, d: 0.2 }],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Ss', 'Sh', 'Sk'], min: 150, tol: 35, w: 2, m: 'Subí la cadera hasta alinear hombros, cadera y rodillas' }, { k: 'tilt', min: 60, tol: 35, w: 1, m: 'Hombros apoyados en el suelo' }] }],
    how: ['De espaldas, rodillas dobladas y talones cerca de la cadera.', 'Empujá con los pies y subí la cadera de golpe, apoyado en los hombros.', 'Mirá y empujá por encima de un hombro, como para tirar a alguien de encima.', 'Bajá con control y repetí.'],
    err: ['Pies demasiado lejos de la cadera.', 'Empujar con la cabeza o el cuello.', 'Subir despacio, sin explosión.'] },
  { id: 'techstand', n: 'Levantada técnica', num: 'LT', d: ['bj'], lv: 2, pl: null, fx: null, sum: 'Ponerse de pie desde el suelo sin perder la guardia ni dar la espalda.',
    f: [{ n: 'Sentado: mano atrás, pie plantado', p: TS0 }, { n: 'Cadera arriba (trípode)', p: TS1, d: 0.5 }, { n: 'Pierna atrás por debajo', p: TS2, d: 0.45 }, { n: 'De pie en guardia', p: TS3, d: 0.45, e: 'o' }, { p: TS3, d: 0.5 }, { n: 'Volvé a sentarte', p: TS1, d: 0.6 }, { p: TS0, d: 0.45 }],
    hits: [{ f: 3, c: [{ k: 'tilt', max: 30, tol: 25, w: 1.5, m: 'Terminá de pie con el torso erguido' }, { k: 'guard', p: 'Lw', w: 1, m: 'Manos arriba al levantarte' }] }],
    how: ['Sentado, apoyá una mano detrás y plantá el pie del lado contrario.', 'La otra mano y la otra pierna se quedan delante, protegiendo.', 'Empujá con la mano y el pie y levantá la cadera.', 'Pasá la pierna libre por debajo hacia atrás y levantate en guardia, lejos del rival.'],
    err: ['Levantarse hacia delante, hacia el rival.', 'Apoyar las dos manos y bajar la guardia.', 'Pasar la pierna por delante en lugar de por debajo.'] }
);

// ---------- MMA: guardia baja y abierta, defensa de derribo (sprawl) y derribo a dos piernas ----------
const MS = P(GUARD, { t: -97, h: -88, aF: [45, -62], aN: [55, -85], lF: [60, 104, 0], lN: [120, 104, 12] });
const SPR = { t: -38, h: -12, aF: [70, 98], aN: [64, 92], lF: [172, 172, 100], lN: [175, 175, 100], r: [-18, 0] };
const DL1 = { t: -74, h: -92, aF: [40, -5], aN: [32, 0], lF: [38, 112, 0], lN: [128, 96, 30] };
const DL2 = { t: -48, h: -74, aF: [22, 12], aN: [14, 8], lF: [12, 96, 0], lN: [112, 178, 175], r: [36, 0] };
const DL3 = { t: -62, h: -80, aF: [55, -25], aN: [45, -20], lF: [36, 100, 0], lN: [82, 112, 10], r: [58, 0] };
const UKS = P(MS, { aF: [40, -60], aN: [50, -80] });
const UKL = { t: -100, h: -96, aF: [-10, -40], aN: [0, -50], lF: [92, 96, 0], lN: [104, 92, 0] };
const UKF = { t: -150, h: -140, aF: [-60, -80], aN: [-80, -100], lF: [-30, -20, 0], lN: [-10, 10, 0] };
NEW.push(
  { id: 'sprawl', n: 'Sprawl', num: 'SP', d: ['mm'], lv: 1, pl: null, fx: 'hip', sum: 'Defensa de derribo: piernas atrás y cadera contra el piso.',
    f: [{ n: 'Guardia de MMA', p: MS }, { n: 'Piernas atrás, cadera abajo', p: SPR, d: 0.28, e: 'o' }, { p: SPR, d: 0.3 }, { n: 'Volvé a la guardia', p: MS, d: 0.45 }, G(MS, 0.25)],
    hits: [{ f: 1, c: [{ k: 'tilt', min: 50, tol: 30, w: 2, m: 'Tirá las piernas atrás y bajá la cadera al piso' }, { k: 'ang', p: ['Ss', 'Sh', 'Sa'], min: 140, tol: 40, w: 1.5, m: 'Piernas estiradas hacia atrás, en puntas de pie' }] }],
    how: ['Guardia de MMA: un poco más baja y abierta que la de boxeo, rodillas flexionadas.', 'Cuando te tiran a las piernas, pateá las dos piernas hacia atrás de golpe.', 'Clavá la cadera contra el piso, en puntas de pie y con las piernas abiertas: el peso cae sobre la espalda del rival.', 'Pecho pesado, cabeza arriba y manos controlando; luego volvé rápido a la guardia.'],
    err: ['Caer de rodillas en lugar de tirar las piernas atrás.', 'Dejar la cadera alta: el rival todavía alcanza tus piernas.', 'Juntar los pies: es fácil que te tomen una pierna.'],
    src: 'Evolve MMA, What Is Sprawling In MMA; BJJ Fanatics, sprawl con Ben Askren' },
  { id: 'doubleleg', n: 'Derribo a dos piernas', num: 'DL', d: ['mm'], lv: 2, pl: null, fx: 'sh', sum: 'Cambio de nivel y paso de penetración para abrazar las dos piernas y derribar.',
    f: [{ n: 'Guardia de MMA', p: MS }, { n: 'Bajá el nivel', p: DL1, d: 0.35 }, { n: 'Paso de penetración', p: DL2, d: 0.3, e: 'o' }, { p: DL2, d: 0.15 }, { n: 'Subí la pierna y empujá', p: DL3, d: 0.35 }, { p: DL3, d: 0.2 }, { n: 'Volvé a la guardia', p: MS, d: 0.55 }, G(MS, 0.2)],
    uke: [{ p: UKS, x: 104 }, { p: UKS, x: 104 }, { p: UKL, x: 106 }, { p: UKL, x: 108 }, { p: UKF, x: 128 }, { p: UKF, x: 132 }, { p: UKS, x: 104 }, { p: UKS, x: 104 }],
    hits: [{ f: 2, c: [{ k: 'tilt', min: 30, tol: 25, w: 1.5, m: 'Incliná el torso con la espalda recta y la cabeza arriba' }, { k: 'ang', p: ['Lh', 'Lk', 'La'], v: 95, tol: 40, w: 1.5, m: 'Rodilla de adelante doblada a unos 90°' }, { k: 'ang', p: ['Rh', 'Rk', 'Ra'], max: 120, tol: 40, w: 1, m: 'Bajá la rodilla de atrás casi al piso' }] }],
    how: ['Desde la guardia (nunca de frente cuadrado), bajá el nivel: rodillas dobladas, cadera abajo, espalda recta y cabeza arriba.', 'Paso de penetración: la pierna de adelante entra profundo entre los pies del rival y la rodilla de atrás casi toca el piso.', 'Abrazá detrás de las rodillas con la cabeza pegada a su costado.', 'Subí la pierna de atrás y empujá con el hombro hacia adelante y en ángulo para derribar.'],
    err: ['Agacharse doblando la espalda en lugar de bajar la cadera.', 'Paso corto: te quedás lejos y tenés que estirarte.', 'Bajar la cabeza: perdés postura y te pueden hacer sprawl.'],
    src: 'Evolve MMA, penetration step y double leg; BJJ Fanatics, Henry Cejudo' }
);

// ---------- Wrestling, lucha grecorromana y sambo ----------
const WS = { t: -78, h: -96, aF: [62, -22], aN: [72, -32], lF: [56, 108, 0], lN: [124, 100, 15] };
const SL2 = { t: -50, h: -68, aF: [34, 46], aN: [24, 38], lF: [12, 96, 0], lN: [112, 178, 175], r: [36, 0] };
const SL3 = { t: -84, h: -90, aF: [62, -42], aN: [52, -52], lF: [70, 100, 0], lN: [104, 96, 10], r: [40, 0] };
const SL4 = { t: -56, h: -70, aF: [40, -10], aN: [30, -14], lF: [40, 100, 0], lN: [128, 104, 30], r: [58, 0] };
const UWS = P(WS, { t: -84 });
const UKSL = { t: -98, h: -92, aF: [-20, -40], aN: [-10, -50], lF: [18, 40, 0], lN: [92, 94, 0] };
const PGA = { N: 'gancho', F: 'sobre' }, PGB = { N: 'sobre', F: 'gancho' };
const PM0 = { t: -86, h: -84, aN: [-22, -78], aF: [16, 72], lF: [70, 100, 0], lN: [110, 96, 10] };
const PM1 = { t: -86, h: -84, aN: [16, 72], aF: [-22, -78], lF: [70, 100, 0], lN: [110, 96, 10] };
const BL1 = { t: -80, h: -78, aN: [8, 22], aF: [2, 18], lF: [62, 106, 0], lN: [116, 100, 12], r: [10, 0] };
const BL2 = { t: -102, h: -98, aN: [-14, 4], aF: [-20, 0], lF: [80, 96, 0], lN: [102, 94, 6], r: [12, 0] };
const BL3 = { t: -124, h: -132, aN: [-40, -20], aF: [-46, -26], lF: [72, 108, 0], lN: [108, 100, 6], r: [6, 0] };
const UBL = { t: -80, h: -70, aN: [10, 30], aF: [4, 26], lF: [100, 100, 0], lN: [84, 92, 0] };
const SB = { t: -90, h: -88, aF: [-12, 10], aN: [0, 22], lF: [84, 92, 0], lN: [96, 90, 0] };
const PS1 = { t: -95, h: -90, aF: [40, -20], aN: [30, -10], lF: [88, 94, 0], lN: [104, 92, 10] };
const PS2 = { t: -100, h: -92, aF: [62, -8], aN: [82, 2], lF: [94, 96, 0], lN: [22, 42, -12] };
const BT1 = { t: -80, h: -84, aF: [-6, -4], aN: [-12, 2], lF: [44, 100, 0], lN: [120, 100, 20], r: [30, 0] };
const BT2 = { t: -62, h: -70, aF: [-22, -12], aN: [-28, -6], lF: [66, 112, 0], lN: [-6, 80, 0], r: [34, 0] };
const UFL = { t: -125, h: -118, aF: [-40, -60], aN: [-55, -75], lF: [-28, -8, 0], lN: [100, 96, 0] };
const UF2 = { t: -160, h: -150, aF: [-70, -90], aN: [-90, -110], lF: [-40, -20, 0], lN: [-10, 10, 0] };
NEW.push(
  { id: 'singleleg', n: 'Derribo a una pierna', num: 'SL', d: ['wr'], lv: 2, pl: null, fx: 'sh', sum: 'Paso de penetración a la pierna adelantada, cabeza adentro, y terminar empujando hacia el costado.',
    f: [{ n: 'Guardia de lucha', p: WS }, { n: 'Bajá el nivel', p: DL1, d: 0.35 }, { n: 'Paso de penetración', p: SL2, d: 0.3, e: 'o' }, { p: SL2, d: 0.15 }, { n: 'Levantate con la pierna', p: SL3, d: 0.4 }, { n: 'Empujá al costado', p: SL4, d: 0.35 }, { p: SL4, d: 0.15 }, { n: 'Volvé a la guardia', p: WS, d: 0.55 }, G(WS, 0.2)],
    uke: [{ p: UWS, x: 104 }, { p: UWS, x: 104 }, { p: UKL, x: 106 }, { p: UKL, x: 106 }, { p: UKSL, x: 98 }, { p: UKF, x: 126 }, { p: UKF, x: 130 }, { p: UWS, x: 104 }, { p: UWS, x: 104 }],
    hits: [{ f: 2, c: [{ k: 'tilt', min: 30, tol: 25, w: 1.5, m: 'Espalda recta y cabeza arriba al entrar' }, { k: 'ang', p: ['Lh', 'Lk', 'La'], v: 95, tol: 40, w: 1.5, m: 'Rodilla de adelante doblada a unos 90°' }, { k: 'ang', p: ['Rh', 'Rk', 'Ra'], max: 120, tol: 40, w: 1, m: 'Bajá la rodilla de atrás casi al piso' }] }],
    how: ['Guardia de lucha: baja, rodillas dobladas y manos adelante.', 'Bajá el nivel y da un paso de penetración profundo hacia la pierna adelantada del rival.', 'Cabeza adentro y arriba, espalda recta y cadera pegada: abrazá la pierna con las dos manos.', 'Levantate con la pierna entre las tuyas y empujá con la cabeza y el hombro hacia un costado para derribar.'],
    err: ['Agacharse doblando la espalda.', 'Dejar la cabeza afuera de la pierna: te pueden encerrar el cuello.', 'Tirar de la pierna sin acercar la cadera.'],
    src: 'USA Wrestling (Erin Vandiver, vía Dick’s Pro Tips); Evolve MMA; BJJ Fanatics (Rustam Chsiev)' },
  { id: 'pummel', n: 'Pummeling', num: 'PU', d: ['gr'], lv: 1, pl: 'F', fx: 'wN', sum: 'Lucha por los ganchos: un brazo por debajo y otro por encima, alternando.',
    f: [{ n: 'Gancho derecho', p: PM0 }, { n: 'Cambiá', p: PM1, d: 0.38 }, { p: PM1, d: 0.12 }, { n: 'Cambiá otra vez', p: PM0, d: 0.38 }, { p: PM0, d: 0.12 }],
    uke: [{ p: PM1, x: 52, tg: PGA, ug: PGB, lado: 0.09 }, { p: PM0, x: 52, tg: PGB, ug: PGA, lado: 0.09 }, { p: PM0, x: 52, tg: PGB, ug: PGA, lado: 0.09 }, { p: PM1, x: 52, tg: PGA, ug: PGB, lado: 0.09 }, { p: PM1, x: 52, tg: PGA, ug: PGB, lado: 0.09 }],
    hits: [{ f: 1, c: [{ k: 'tilt', max: 25, tol: 25, w: 1.5, m: 'Pecho arriba y cadera cerca, sin agacharte' }, { k: 'ang', p: ['Rs', 'Re', 'Rw'], max: 130, tol: 40, w: 1, m: 'Codos doblados y pegados al cuerpo' }] }],
    how: ['Pecho contra pecho, cadera cerca y codos adentro.', 'Meté un brazo por debajo del brazo del rival (gancho) mientras el otro queda por encima.', 'Cambiá: el brazo de abajo sale por fuera y el de arriba entra por dentro.', 'Acercá el cuerpo antes de cerrar las manos y seguí el ritmo sin pausa.'],
    err: ['Buscar cerrar las manos con la cadera lejos.', 'Abrir los codos.', 'Agacharse y perder la postura.'],
    src: 'USA Wrestling, currículo de grecorromana nivel 2; Matt Lindland y Andy Bisek (Five Point Move)' },
  { id: 'bodylock', n: 'Candado de cuerpo', num: 'CC', d: ['gr'], lv: 2, pl: null, fx: 'hip', sum: 'Cerrar las manos a la cintura, meter la cadera y levantar arqueando.',
    f: [{ n: 'Ganchos', p: PM0 }, { n: 'Cerrá el candado', p: BL1, d: 0.35 }, { n: 'Cadera abajo y levantá', p: BL2, d: 0.35, e: 'o' }, { n: 'Arqueá', p: BL3, d: 0.3 }, { p: BL3, d: 0.15 }, { n: 'Volvé a los ganchos', p: PM0, d: 0.6 }, G(PM0, 0.2)],
    uke: [{ p: PM1, x: 52 }, { p: UBL, x: 48 }, { p: UBL, x: 44, up: 20 }, { p: UF2, x: 34, up: 26 }, { p: UF2, x: 32, up: 18 }, { p: PM1, x: 52 }, { p: PM1, x: 52 }],
    hits: [{ f: 2, c: [{ k: 'ang', p: ['Sh', 'Sk', 'Sa'], min: 140, tol: 40, w: 1.5, m: 'Estirá las piernas para levantar' }, { k: 'tilt', max: 30, tol: 25, w: 1.5, m: 'Pecho arriba: levantá con la cadera, no con la espalda' }] }],
    how: ['Desde los ganchos, acercá la cadera y cerrá las manos alrededor de la cintura del rival.', 'Cabeza pegada a su pecho y codos apretados.', 'Doblá las rodillas, meté tu cadera debajo de la suya y levantá estirando las piernas.', 'Arqueá la espalda para sacarlo de equilibrio. Las proyecciones, solo con compañero y en colchoneta.'],
    err: ['Cerrar las manos con la cadera atrás.', 'Levantar con la espalda doblada.', 'Proyectar sin colchoneta ni compañero entrenado.'],
    src: 'USA Wrestling, currículo de grecorromana; Pat Smith (BJJ Fanatics)' },
  { id: 'podsechka', n: 'Podsechka', num: 'PS', d: ['sb'], lv: 2, pl: 'F', fx: 'aN', sum: 'Barrido de pie: barrer el pie que el rival adelanta mientras se tira de sus brazos.',
    f: [{ n: 'Agarre de manga y solapa', p: SB }, { n: 'Mové al rival', p: PS1, d: 0.35 }, { n: 'Barré el pie', p: PS2, d: 0.2, e: 'o' }, { p: PS2, d: 0.2 }, { n: 'Volvé al agarre', p: SB, d: 0.5 }, G(SB, 0.25)],
    uke: [{ p: SB, x: 62 }, { p: P(SB, { lF: [70, 96, 0] }), x: 60 }, { p: UFL, x: 66 }, { p: UF2, x: 74 }, { p: SB, x: 62 }, { p: SB, x: 62 }],
    hits: [{ f: 2, c: [{ k: 'ang', p: ['Rh', 'Rk', 'Ra'], min: 140, tol: 40, w: 1.5, m: 'Pierna casi recta al barrer' }, { k: 'above', p: ['Ra', 'Lk'], v: -0.3, tol: 0.4, w: 1, m: 'Barrido bajo, a la altura del tobillo' }, { k: 'tilt', max: 25, tol: 25, w: 1, m: 'Torso erguido mientras tiras de los brazos' }] }],
    how: ['Agarrá la manga y la solapa del rival.', 'Movelo para que adelante un pie.', 'Justo cuando apoya el peso, barré ese pie con la planta de tu pie, bajo y rápido.', 'A la vez tirá de sus brazos hacia abajo y en círculo, como girando un volante.'],
    err: ['Barrer cuando el pie ya tiene todo el peso.', 'Patear alto en lugar de barrer.', 'Barrer sin tirar de los brazos.'],
    src: 'Stephen Koepfer, Sambo: Grip to Sub (Digitsu); Ivan Vasylchuk, Devastating Sambo Throws (BJJ Fanatics)' },
  { id: 'backtrip', n: 'Zancadilla por detrás', num: 'ZD', d: ['sb'], lv: 2, pl: null, fx: 'sh', sum: 'Zadnia podnozhka: paso profundo, pierna detrás de la del rival y empujar hacia atrás.',
    f: [{ n: 'Agarre de manga y solapa', p: SB }, { n: 'Paso profundo por fuera', p: BT1, d: 0.35 }, { n: 'Pierna detrás y empujá', p: BT2, d: 0.3, e: 'o' }, { p: BT2, d: 0.2 }, { n: 'Volvé al agarre', p: SB, d: 0.6 }, G(SB, 0.2)],
    uke: [{ p: SB, x: 74 }, { p: P(SB, { t: -96 }), x: 74 }, { p: UFL, x: 80 }, { p: UF2, x: 88 }, { p: SB, x: 74 }, { p: SB, x: 74 }],
    hits: [{ f: 2, c: [{ k: 'tilt', min: 20, tol: 25, w: 1.5, m: 'Inclínate hacia adelante para empujar' }, { k: 'ang', p: ['Rh', 'Rk', 'Ra'], min: 140, tol: 40, w: 1.5, m: 'Pierna de atrás estirada detrás del rival' }] }],
    how: ['Agarrá la manga y la solapa.', 'Da un paso profundo por fuera del rival, pasando más allá de su pie.', 'Poné tu pierna detrás de la suya, estirada.', 'Empujá con el pecho y los brazos hacia atrás y abajo para que caiga por encima de tu pierna.'],
    err: ['Paso corto: tu pierna no llega detrás de la suya.', 'Empujar solo con los brazos.', 'Quedarse erguido sin cargar el peso.'],
    src: 'Stephen Koepfer, Sacrificial Back Trip / Zadnia Podnozshka (Digitsu)' }
);

// ---------- Derribos detallados, fase por fase, con el compañero reaccionando ----------
const ST0 = body({ t: -90, hip: [0, -81], fN: [6, 0], fF: [-6, 0] });
const LIE = o => body({ t: -180, h: -162, hip: [0, -10], lN: [-30, -10, 0], lF: [-22, -4, 0], aN: [-70, -80], aF: [28, 14], ...o });
const KNEEL = (x, o) => body({ t: -62, h: -70, hip: [x, -46], lN: [94, 182, 0], lF: [78, 176, 0], ...o });
const UP = (x) => body({ t: -100, h: -95, hip: [0, -46], fN: [28, 0], lF: [100, 182, 0], aN: [40, -20], aF: [30, -30] });
const MG = P(GUARD, { t: -97, h: -88, aF: [45, -62], aN: [55, -85] });
const mguard = (x, o) => body({ t: -97, h: -88, hip: [x, -78], fF: [x + 22, 0], fN: [x - 20, 0, 10], aF: [45, -62], aN: [55, -85], ...o });
const uguard = o => body({ t: -96, h: -88, hip: [0, -78], fF: [22, 0], fN: [-20, 0, 10], aF: [45, -62], aN: [55, -85], ...o });
const BACK = [{ n: 'El compañero se levanta', d: 1.3, via: LEVANTA }, { n: 'Vuelven a la posición inicial', d: 0.7 }, { d: 0.3 }];

const LD = 0.19, LS = 0.12, LC = 0.09, LP = 0.17;   // cuánto se corre el compañero hacia el costado, en metros, para que la cabeza quede al lado y no adentro del cuerpo
const PSK = duo([
  { n: 'Agarre de manga y solapa', t: ST0, u: ST0, x: 74, tg: GR, ug: GR },
  { n: 'Retrocede y lo hace avanzar', d: 0.5, t: body({ t: -92, hip: [-10, -80], fN: [-2, 0], fF: [-22, 0] }), u: body({ t: -84, hip: [0, -80], fN: [20, -6, 20], fF: [-8, 0] }), x: 68, tg: GR, ug: GR },
  { n: 'Su pie está por apoyarse', d: 0.3, t: body({ t: -94, hip: [-8, -80], fF: [-20, 0], fN: [8, -6, 10] }), u: body({ t: -84, hip: [4, -80], fN: [24, -2, 5], fF: [-6, 0] }), x: 64, tg: GR, ug: GR },
  { n: 'Barré el pie con la planta', d: 0.22, e: 'o', t: body({ t: -100, h: -94, hip: [-6, -78], fF: [-20, 0], fN: [36, -6, -30] }), u: body({ t: -110, h: -104, hip: [0, -78], lN: [14, 30, 0], fF: [-8, 0] }), x: 66, up: 4, tg: GR, ug: GR },
  { n: 'Girá los brazos como un volante', d: 0.3, t: body({ t: -104, h: -98, hip: [-8, -79], fF: [-20, 0], fN: [10, 0] }), u: body({ t: -168, h: -150, hip: [0, -60], lN: [-30, -16, 0], lF: [-14, 0, 0], aN: [-60, -70], aF: [60, 80] }), x: 74, up: 30, tg: GR },
  { n: 'Cae: control de la manga', d: 0.3, e: 'o', t: body({ t: -50, h: -60, hip: [0, -74], fF: [-18, 0], fN: [24, 0], aF: [40, -60] }), u: LIE(), x: 82, tg: { N: 'manga' }, g3: { N: 'muneca' }, u3: { N: 'mano' } },
  { d: 0.6, t: body({ t: -50, h: -62, hip: [0, -74], fF: [-18, 0], fN: [24, 0], aF: [40, -60] }), u: LIE({ aF: [30, 20] }), x: 82, tg: { N: 'manga' }, g3: { N: 'muneca' }, u3: { N: 'mano' } },
  { ...BACK[0], t: body({ t: -90, hip: [0, -81], fN: [6, 0], fF: [-8, 0], aN: [70, -10], aF: [60, -20] }), u: UP(), x: 84 },
  { ...BACK[1], t: ST0, u: ST0, x: 74, tg: GR, ug: GR }, { ...BACK[2], t: ST0, u: ST0, x: 74, tg: GR, ug: GR }
]);

const BTK = duo([
  { n: 'Agarre de manga y solapa', t: ST0, u: ST0, x: 74, tg: GR, ug: GR },
  { n: 'Kuzushi: empujá hacia atrás', d: 0.45, t: body({ t: -86, hip: [6, -80], fN: [10, 0], fF: [-4, 0] }), u: body({ t: -108, h: -102, hip: [-8, -79], fN: [6, 0, -16], fF: [-6, 0] }), x: 76, tg: GR, ug: GR },
  { n: 'Paso profundo por fuera de su pie', d: 0.4, t: body({ t: -84, hip: [42, -78], fF: [62, 0], fN: [22, -4, 25] }), u: body({ t: -110, h: -104, hip: [-8, -79], fN: [6, 0, -16], fF: [-6, 0] }), x: 78, tg: GR, ug: GR },
  { n: 'Pierna estirada detrás de las suyas', d: 0.35, t: body({ t: -70, h: -76, hip: [50, -72], fF: [62, 0], fN: [114, 0, 10] }), u: body({ t: -112, h: -106, hip: [-8, -79], fN: [6, 0, -16], fF: [-6, 0] }), x: 80, tg: GR, ug: GR },
  { n: 'Empujá con el pecho: tropieza con tu pierna', d: 0.3, e: 'o', t: body({ t: -50, h: -60, hip: [56, -66], fF: [62, 0], fN: [114, 0, 10] }), u: body({ t: -150, h: -136, hip: [0, -66], lN: [10, 50, 0], lF: [20, 60, 0], aN: [-60, -70], aF: [60, 80] }), x: 90, up: 14, tg: GR },
  { n: 'Cae de espaldas: bajás con él', d: 0.3, e: 'o', t: KNEEL(66, { aF: [40, 60] }), u: LIE(), x: 104, tg: { N: 'manga', F: 'solapa' }, g3: { N: 'manga', F: 'pecho' } },
  { n: 'Control arriba', d: 0.6, t: KNEEL(66), u: LIE({ aF: [30, 20] }), x: 104, tg: { N: 'manga', F: 'solapa' }, g3: { N: 'manga', F: 'pecho' } },
  { ...BACK[0], t: body({ t: -90, hip: [30, -81], fN: [36, 0], fF: [22, 0], aN: [70, -10], aF: [60, -20] }), u: UP(), x: 100 },
  { ...BACK[1], t: ST0, u: ST0, x: 74, tg: GR, ug: GR }, { ...BACK[2], t: ST0, u: ST0, x: 74, tg: GR, ug: GR }
]);

const DLK = duo([
  { n: 'Guardia frente a frente', t: mguard(0), u: uguard(), x: 108 },
  { n: 'Cambio de nivel: cadera abajo, espalda recta', d: 0.35, t: body({ t: -72, h: -88, hip: [4, -60], fF: [28, 0], fN: [-24, 0, 20], aF: [30, -20], aN: [24, -10] }), u: uguard(), x: 108 },
  { n: 'Paso de penetración: rodilla al piso entre sus pies', d: 0.3, e: 'o', t: body({ t: -40, h: -66, hip: [52, -48], fF: [82, 0], lN: [118, 178, 175] }), u: uguard({ t: -100 }), x: 106, tg: { N: 'corva', F: 'corva2' }, g3: { N: 'corva', F: 'corva' }, lado: LD },
  { n: 'Abrazá detrás de las rodillas, cabeza pegada', d: 0.25, t: body({ t: -38, h: -64, hip: [56, -48], fF: [84, 0], lN: [118, 178, 175] }), u: uguard({ t: -104, aN: [80, 40], aF: [70, 30] }), x: 106, tg: { N: 'corva', F: 'corva2' }, g3: { N: 'corva', F: 'corva' }, lado: LD, ug: { N: 'espalda', F: 'espalda' }, u3: { N: 'lomo', F: 'lomo' } },
  { n: 'Subí la pierna de atrás', d: 0.35, t: body({ t: -48, h: -66, hip: [62, -62], fF: [86, 0], fN: [52, 0, 10] }), u: body({ t: -112, h: -104, hip: [0, -78], fF: [8, 0], fN: [-6, 0], aN: [80, 40], aF: [70, 30] }), x: 108, tg: { N: 'corva', F: 'corva2' }, g3: { N: 'corva', F: 'corva' }, lado: LD, ug: { N: 'espalda', F: 'espalda' }, u3: { N: 'lomo', F: 'lomo' } },
  { n: 'Empujá en ángulo con el hombro', d: 0.3, e: 'o', t: body({ t: -36, h: -56, hip: [82, -56], fF: [106, 0], fN: [60, 0, 20] }), u: body({ t: -150, h: -136, hip: [0, -66], lN: [-10, 30, 0], lF: [0, 40, 0], aN: [-40, -60], aF: [60, 80] }), x: 122, up: 12, tg: { N: 'corva', F: 'corva2' }, g3: { N: 'corva', F: 'corva' }, lado: LD },
  { n: 'Cae: terminás arriba controlando', d: 0.3, e: 'o', t: KNEEL(84), u: LIE({ lN: [-40, 10, 0], lF: [-30, 20, 0] }), x: 128, tg: { N: 'cintura', F: 'solapa' }, g3: { N: 'cadera', F: 'pecho' } },
  { d: 0.6, t: KNEEL(84), u: LIE({ lN: [-40, 10, 0], lF: [-30, 20, 0], aF: [30, 20] }), x: 128, tg: { N: 'cintura', F: 'solapa' }, g3: { N: 'cadera', F: 'pecho' } },
  { ...BACK[0], t: mguard(40), u: UP(), x: 124 },
  { ...BACK[1], t: mguard(0), u: uguard(), x: 108 }, { ...BACK[2], t: mguard(0), u: uguard(), x: 108 }
]);

const SLK = duo([
  { n: 'Guardia de lucha', t: mguard(0), u: uguard(), x: 108 },
  { n: 'Cambio de nivel', d: 0.35, t: body({ t: -72, h: -88, hip: [4, -60], fF: [28, 0], fN: [-24, 0, 20], aF: [30, -20], aN: [24, -10] }), u: uguard(), x: 108 },
  { n: 'Penetración a su pierna adelantada, cabeza adentro', d: 0.3, e: 'o', t: body({ t: -46, h: -70, hip: [50, -48], fF: [80, 0], lN: [118, 178, 175] }), u: uguard({ t: -100 }), x: 108, tg: { N: 'corva2', F: 'tobillo2' }, g3: { N: 'pierna', F: 'pierna' }, lado: LS },
  { n: 'Abrazá la pierna y subí con ella', d: 0.4, t: body({ t: -76, h: -84, hip: [58, -74], fF: [76, 0], fN: [40, 0, 10] }), u: body({ t: -100, h: -94, hip: [0, -80], fN: [-18, 0], lF: [24, 70, 0], aN: [60, 20], aF: [50, 10] }), x: 104, tg: { N: 'corva2', F: 'tobillo2' }, g3: { N: 'pierna', F: 'pierna' }, lado: LS, ug: { N: 'hombro', F: 'espalda' }, u3: { N: 'lomo', F: 'lomo' } },
  { n: 'Pierna entre tus rodillas, cabeza en su pecho', d: 0.3, t: body({ t: -70, h: -80, hip: [62, -72], fF: [80, 0], fN: [42, 0, 10] }), u: body({ t: -104, h: -96, hip: [0, -80], fN: [-16, 0], lF: [20, 74, 0], aN: [60, 20], aF: [50, 10] }), x: 104, tg: { N: 'corva2', F: 'tobillo2' }, g3: { N: 'pierna', F: 'pierna' }, lado: LS, ug: { N: 'hombro', F: 'espalda' }, u3: { N: 'lomo', F: 'lomo' } },
  { n: 'Girá y empujá al costado', d: 0.3, e: 'o', t: body({ t: -50, h: -62, hip: [80, -62], fF: [100, 0], fN: [56, 0, 20] }), u: body({ t: -150, h: -136, hip: [0, -66], lN: [60, 80, 0], lF: [-10, 20, 0], aN: [-40, -60], aF: [60, 80] }), x: 118, up: 14, tg: { N: 'corva2', F: 'tobillo2' }, g3: { N: 'pierna', F: 'pierna' }, lado: LS },
  { n: 'Cae: control arriba', d: 0.3, e: 'o', t: KNEEL(84), u: LIE({ lN: [-40, 10, 0], lF: [-30, 20, 0] }), x: 128, tg: { N: 'cintura', F: 'solapa' }, g3: { N: 'cadera', F: 'pecho' } },
  { d: 0.6, t: KNEEL(84), u: LIE({ lN: [-40, 10, 0], lF: [-30, 20, 0], aF: [30, 20] }), x: 128, tg: { N: 'cintura', F: 'solapa' }, g3: { N: 'cadera', F: 'pecho' } },
  { ...BACK[0], t: mguard(40), u: UP(), x: 124 },
  { ...BACK[1], t: mguard(0), u: uguard(), x: 108 }, { ...BACK[2], t: mguard(0), u: uguard(), x: 108 }
]);

const CL0 = body({ t: -86, h: -84, hip: [0, -80], fF: [14, 0], fN: [-14, 0, 10] });
const BLK = duo([
  { n: 'Ganchos: pecho contra pecho', t: CL0, u: CL0, x: 54, tg: { N: 'axila', F: 'hombro' }, ug: { N: 'hombro', F: 'axila' }, g3: { N: 'gancho', F: 'sobre' }, u3: { N: 'sobre', F: 'gancho' }, lado: LC },
  { n: 'Cerrá las manos en su cintura', d: 0.4, t: body({ t: -82, h: -80, hip: [6, -78], fF: [20, 0], fN: [-12, 0, 10] }), u: CL0, x: 52, tg: { N: 'cintura', F: 'cintura' }, ug: { N: 'hombro', F: 'nuca' }, u3: { N: 'hombro', F: 'hombro' }, lado: LC },
  { n: 'Bajá tu cadera debajo de la suya', d: 0.35, t: body({ t: -80, h: -76, hip: [12, -62], fF: [24, 0], fN: [-6, 0, 10] }), u: body({ t: -84, hip: [0, -80], fF: [14, 0], fN: [-14, 0, 10] }), x: 50, tg: { N: 'cintura', F: 'cintura' }, ug: { N: 'hombro', F: 'nuca' }, u3: { N: 'hombro', F: 'hombro' }, lado: LC },
  { n: 'Levantá estirando las piernas', d: 0.35, e: 'o', t: body({ t: -98, h: -94, hip: [12, -82], fF: [24, 0], fN: [-6, 0] }), u: body({ t: -80, hip: [0, -80], lF: [100, 110, 40], lN: [80, 100, 40] }), x: 46, up: 22, tg: { N: 'cintura', F: 'cintura' }, ug: { N: 'hombro', F: 'nuca' }, u3: { N: 'hombro', F: 'hombro' }, lado: LC },
  { n: 'Girá la cadera y bajalo de costado', d: 0.35, t: body({ t: -70, h: -74, hip: [24, -72], fF: [44, 0], fN: [0, 0, 10] }), u: body({ t: -160, h: -150, hip: [0, -60], lN: [-30, -10, 0], lF: [-20, 0, 0], aN: [-30, -50], aF: [50, 70] }), x: 64, up: 30, tg: { N: 'cintura', F: 'espalda' }, g3: { N: 'cintura', F: 'cintura' } },
  { n: 'Cae: terminás encima', d: 0.3, e: 'o', t: KNEEL(40, { t: -54, h: -66 }), u: LIE({ lN: [-40, 10, 0], lF: [-30, 20, 0] }), x: 84, tg: { N: 'cintura', F: 'solapa' }, g3: { N: 'cadera', F: 'pecho' } },
  { d: 0.6, t: KNEEL(40, { t: -54, h: -66 }), u: LIE({ lN: [-40, 10, 0], lF: [-30, 20, 0], aF: [30, 20] }), x: 84, tg: { N: 'cintura', F: 'solapa' }, g3: { N: 'cadera', F: 'pecho' } },
  { ...BACK[0], t: body({ t: -90, hip: [10, -81], fN: [16, 0], fF: [2, 0], aN: [70, -10], aF: [60, -20] }), u: UP(), x: 80 },
  { ...BACK[1], t: CL0, u: CL0, x: 54, tg: { N: 'axila', F: 'hombro' }, ug: { N: 'hombro', F: 'axila' }, g3: { N: 'gancho', F: 'sobre' }, u3: { N: 'sobre', F: 'gancho' }, lado: LC }, { ...BACK[2], t: CL0, u: CL0, x: 54, tg: { N: 'axila', F: 'hombro' }, ug: { N: 'hombro', F: 'axila' }, g3: { N: 'gancho', F: 'sobre' }, u3: { N: 'sobre', F: 'gancho' }, lado: LC }
]);

const SPK = duo([
  { n: 'Guardia: leé al rival', t: mguard(0), u: uguard(), x: 104 },
  { n: 'El rival cambia de nivel y entra', d: 0.3, t: mguard(0, { hip: [0, -74] }), u: body({ t: -60, h: -84, hip: [0, -56], fF: [26, 0], fN: [-26, 0, 20], aF: [30, -10], aN: [24, 0] }), x: 92 },
  { n: 'Tirá las piernas atrás de golpe', d: 0.22, e: 'o', t: { ...SPR, t: -38, lF: [154, 154, 100], lN: [157, 157, 100], r: [-14, 0] }, u: body({ t: -6, h: -16, hip: [0, -44], lF: [66, 150, 0], lN: [106, 180, 0], aN: [40, 0], aF: [50, 10] }), x: 66, tg: { N: 'espalda', F: 'nuca' }, g3: { N: 'lomo', F: 'lomo' }, lado: LP },
  { n: 'Cadera al piso, peso sobre su espalda', d: 0.3, t: { ...SPR, t: -20, h: -30, lF: [160, 160, 100], lN: [163, 163, 100], r: [-16, 0] }, u: body({ t: 14, h: 24, hip: [0, -42], lF: [84, 182, 0], lN: [100, 184, 0], aN: [70, 20], aF: [80, 30] }), x: 72, tg: { N: 'espalda', F: 'nuca' }, g3: { N: 'lomo', F: 'lomo' }, lado: LP },
  { d: 0.4, t: { ...SPR, t: -20, h: -30, lF: [160, 160, 100], lN: [163, 163, 100], r: [-16, 0] }, u: body({ t: 14, h: 24, hip: [0, -42], lF: [84, 182, 0], lN: [100, 184, 0], aN: [70, 20], aF: [80, 30] }), x: 72, tg: { N: 'espalda', F: 'nuca' }, g3: { N: 'lomo', F: 'lomo' }, lado: LP },
  { n: 'Empujá su cabeza y volvé a la guardia', d: 0.5, t: mguard(-8), u: body({ t: -60, h: -80, hip: [0, -56], fF: [26, 0], fN: [-26, 0, 20], aF: [30, -10], aN: [24, 0] }), x: 100 },
  { d: 0.4, t: mguard(0), u: uguard(), x: 104 }
]);

// ---------- Boxeo: pies, esquiva y agilidad ----------
const SD1 = P(GUARD, { lF: [44, 100, 0], r: [8, 0] }), SD2 = P(GUARD, { r: [28, 0] }), SD3 = P(GUARD, { lN: [136, 100, 14], r: [20, 0] });
const RL1 = { t: -62, h: -72, aF: [48, -62], aN: [58, -82], lF: legTo([0, -60], 2.6), lN: legTo([0, -60], -36.6, -6, 40), r: [6, 0] }, RL2 = P(GUARD, { r: [12, 0] });
const LA1 = { t: -84, h: -88, aF: [30, -75], aN: [40, -95], lF: [86, 96, 10], lN: [62, 118, 40] };
const LA2 = { t: -84, h: -88, aF: [30, -75], aN: [40, -95], lN: [94, 92, 10], lF: [68, 122, 40] };
const HP1 = P(GUARD, { t: -92, lN: [92, 218, 230] }), HP2 = P(HP1, { lF: [78, 112, 20], r: [20, -18] }), HP3 = P(HP1, { lF: [68, 114, 0], r: [40, 0] }), HP4 = P(HP1, { lF: [78, 112, 20], r: [20, -18] });
NEW.push(
  { id: 'stepdrag', n: 'Paso y arrastre', num: 'PA', d: ['bx'], lv: 1, pl: null, fx: null, prop: { type: 'rings', at: [0, 2] }, sum: 'El paso básico del boxeo: avanzar y retroceder sin cruzar los pies.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Avanzá el pie de adelante', p: SD1, d: 0.2 }, { n: 'El de atrás lo sigue', p: SD2, d: 0.2 }, { p: SD2, d: 0.15 }, { n: 'Retrocede el de atrás', p: SD3, d: 0.2 }, { n: 'El de adelante lo sigue', p: GUARD, d: 0.2 }, G(GUARD, 0.15)],
    hits: [{ f: 2, c: [{ k: 'guard', p: 'Lw', w: 1.5, m: 'Manos arriba mientras te mueves' }, { k: 'tilt', max: 25, tol: 25, w: 1, m: 'Torso estable, sin inclinarte' }] }],
    how: ['En guardia, pies a la distancia de los hombros y en la punta de los pies.', 'Para avanzar, sale primero el pie de adelante con un paso corto.', 'El de atrás lo sigue arrastrando la misma distancia: nunca cruces los pies.', 'Para retroceder, al revés: primero el pie de atrás y luego el de adelante.'],
    err: ['Cruzar o juntar los pies.', 'Saltar en lugar de deslizar.', 'Bajar las manos al moverte.'] },
  { id: 'roll', n: 'Rolido bajo la cuerda', num: 'RO', d: ['bx'], lv: 1, pl: null, fx: null, prop: { type: 'rope' }, sum: 'Esquiva en U: bajar con las rodillas, pasar la cabeza bajo la cuerda y subir del otro lado.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Bajá con las rodillas', p: RL1, d: 0.35 }, { n: 'Subí del otro lado', p: RL2, d: 0.3 }, { p: RL2, d: 0.2 }, { n: 'Volvé por debajo', p: RL1, d: 0.35 }, { n: 'Arriba', p: GUARD, d: 0.3 }, G(GUARD, 0.2)],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Lh', 'Lk', 'La'], max: 125, tol: 40, w: 2, m: 'Doblá las rodillas para pasar por debajo' }, { k: 'tilt', max: 40, tol: 25, w: 1.5, m: 'Bajá con las piernas, no doblando la espalda' }, { k: 'guard', p: 'Lw', w: 1, m: 'Manos cuidando la cara' }] }],
    how: ['Poné una cuerda o elástico a la altura de tu barbilla.', 'En guardia, doblá las rodillas y pasá la cabeza por debajo, dibujando una U.', 'Subí del otro lado mirando siempre al frente.', 'Bajá con las piernas, no con la espalda, y con las manos cuidando la cara.'],
    err: ['Agacharse doblando la cintura.', 'Bajar la mirada al piso.', 'Abrir las manos al esquivar.'] },
  { id: 'ladder', n: 'Escalera de agilidad', num: 'EA', d: ['bx'], lv: 1, pl: null, fx: null, loop: 1, prop: { type: 'ladder' }, sum: 'Pies rápidos y livianos en la punta de los pies, con la guardia arriba.',
    f: [{ n: 'Un pie en el casillero', p: LA1 }, { n: 'El otro pie, rápido', p: LA2, d: 0.15 }, { n: 'Seguí al siguiente casillero', p: LA1, d: 0.15 }],
    hits: [{ f: 1, c: [{ k: 'guard', p: 'Lw', w: 1.5, m: 'Manos arriba en todo momento' }, { k: 'tilt', max: 25, tol: 25, w: 1, m: 'Torso erguido' }] }],
    how: ['Colocá una escalera en el piso, o marcá casilleros con cinta.', 'Pisá cada casillero con pasos cortos y rápidos, en la punta de los pies.', 'Rodillas un poco arriba y brazos en guardia.', 'Primero limpio, después rápido.'],
    err: ['Mirar los pies todo el tiempo.', 'Pisar los peldaños.', 'Bajar las manos por la velocidad.'] },
  { id: 'hop', n: 'Salto en un pie', num: 'SP', d: ['bx'], lv: 2, pl: null, fx: null, prop: { type: 'rings', at: [1, 3] }, sum: 'Saltar en el pie de adelante a la marca siguiente y aterrizar estable, sin tambalear.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Apoyate en un pie', p: HP1, d: 0.3 }, { n: 'Saltá', p: HP2, d: 0.18, air: 1 }, { n: 'Aterrizá estable', p: HP3, d: 0.18, e: 'o' }, { p: HP3, d: 0.5 }, { n: 'Volvé saltando', p: HP4, d: 0.18, air: 1 }, { p: HP1, d: 0.18 }, { p: HP1, d: 0.3 }, G(GUARD, 0.25)],
    hits: [{ f: 3, c: [{ k: 'ang', p: ['Lh', 'Lk', 'La'], v: 145, tol: 30, w: 1.5, m: 'Caé con la rodilla flexionada' }, { k: 'tilt', max: 20, tol: 20, w: 1.5, m: 'Quedate quieto al aterrizar' }] }],
    how: ['En guardia, apoyate solo en el pie de adelante.', 'Saltá hacia adelante hasta la marca siguiente.', 'Caé con la rodilla flexionada y quedate quieto un segundo, sin tambalear.', 'Volvé saltando a la marca de partida.'],
    err: ['Caer con la pierna rígida.', 'Bajar las manos para equilibrarte.', 'Apoyar el otro pie al aterrizar.'] }
);

// ---------- Kung Fu: posturas de Shaolin, patada de talón, puños en cadena de Wing Chun y la grulla ----------
const WAIST = [115, -12];
const MB = { t: -90, h: -88, lN: [90, 90, 0], lF: [90, 90, 0], aN: WAIST, aF: [112, -14], r: [0, -49], ab: { lN: [76, 0], lF: [76, 0] } };
const MBN = P(MB, { aN: [4, 2] }), MBF = P(MB, { aF: [2, 0] });
const GB = body({ t: -88, h: -88, hip: [8, -64], fF: [52, 0], fN: [-46, 0, 10], aN: WAIST, aF: [112, -14] });
const GBP = P(GB, { t: -84, aN: [2, 0] });
const KFR = body({ t: -92, h: -88, hip: [0, -78], fF: [24, 0], fN: [-22, 0, 10], aF: [40, -40], aN: WAIST });
const DTC = P(KFR, { t: -96, lN: [-42, 70, -20], aF: [60, -60] });
const DTE = P(KFR, { t: -102, lN: [-10, -10, -100], aF: [-6, -12], aN: WAIST });
const YJ = body({ t: -88, h: -88, hip: [0, -76], fF: [12, 0], fN: [-6, 0] });
const LWN = P(YJ, { aN: [8, 0], aF: [64, -36] }), LWF = P(YJ, { aF: [6, -2], aN: [66, -34] });
const GRS = body({ t: -90, h: -90, hip: [0, -80], fF: [6, 0], fN: [-4, 0], aN: [92, 90], aF: [88, 88] });
const GRU = P(GRS, { lN: [-28, 76, 70], aF: [-62, -84], aN: [130, 160] });
NEW.push(
  { id: 'mabu', n: 'Ma bu con puño', num: 'MB', d: ['kf'], lv: 1, pl: null, fx: 'wN', sum: 'Postura del caballo: la base de todo el kung fu, con puños rectos alternados.',
    f: [{ n: 'Ma bu: puños en la cintura', p: MB }, { n: 'Puño derecho', p: MBN, d: 0.22, e: 'o' }, { p: MBN, d: 0.12 }, { n: 'Volvé a la cintura', p: MB, d: 0.2 }, { n: 'Puño izquierdo', p: MBF, d: 0.22, e: 'o' }, { p: MBF, d: 0.12 }, { n: 'Volvé a la cintura', p: MB, d: 0.2 }, G(MB, 0.2)],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Lh', 'Lk', 'La'], v: 105, tol: 35, w: 1.5, m: 'Bajá más: muslos casi paralelos al piso' }, { k: 'tilt', max: 20, tol: 20, w: 1.5, m: 'Espalda recta, sin inclinarte' }, { k: 'ang', p: ['Rs', 'Re', 'Rw'], min: 150, tol: 35, w: 1.5, m: 'Estirá el brazo por completo' }] }],
    how: ['Pies separados el doble del ancho de los hombros, apuntando al frente.', 'Bajá como si te sentaras en un caballo: muslos casi paralelos al piso, rodillas hacia afuera y espalda recta.', 'Los puños esperan en la cintura con la palma hacia arriba.', 'Lanzá un puño recto a la altura del pecho y giralo al final, mientras el otro vuelve a la cintura. La postura no se mueve.'],
    err: ['Rodillas hacia adentro.', 'Inclinar el torso adelante o sacar la cola.', 'Subir y bajar con cada golpe.'],
    src: 'Wushu stances (Wikipedia, con Yang Jwing-Ming, Shaolin Long Fist Kung Fu); Shaolin Kung Fu Online Academy, Horse Stance (Ma Bu)' },
  { id: 'gongbu', n: 'Gong bu con puño', num: 'GB', d: ['kf'], lv: 1, pl: null, fx: 'wN', sum: 'Del caballo al arco: girá hacia adelante y lanzá el puño con la cadera.',
    f: [{ n: 'Ma bu', p: MB }, { n: 'Girá a gong bu', p: GB, d: 0.3 }, { n: 'Puño (chong quan)', p: GBP, d: 0.18, e: 'o' }, { p: GBP, d: 0.15 }, { n: 'Recogé el puño', p: GB, d: 0.22 }, { n: 'Volvé a ma bu', p: MB, d: 0.35 }, G(MB, 0.2)],
    hits: [{ f: 2, c: [{ k: 'ang', p: ['Lh', 'Lk', 'La'], max: 125, tol: 35, w: 1.5, m: 'Rodilla de adelante sobre el pie' }, { k: 'ang', p: ['Rh', 'Rk', 'Ra'], min: 160, tol: 30, w: 1.5, m: 'Pierna de atrás estirada' }, { k: 'ang', p: ['Rs', 'Re', 'Rw'], min: 150, tol: 35, w: 1.5, m: 'Estirá el brazo por completo' }] }],
    how: ['Empezá en ma bu con los puños en la cintura.', 'Girá el cuerpo hacia adelante: la rodilla de adelante queda sobre el pie y la pierna de atrás estirada, como un arco tenso.', 'Al terminar el giro, el puño de atrás sale recto y el otro vuelve a la cintura.', 'La cadera empuja el golpe. Después volvé a ma bu.'],
    err: ['Talón de atrás levantado.', 'Rodilla de adelante pasando la punta del pie.', 'Golpear antes de terminar el giro.'],
    src: 'Wushu stances (Wikipedia); USA Shaolin Temple, Stance Training (Shi Yan Ming); Shaolin.org, Twelve Sequences of Tantui (chong chui)' },
  { id: 'dengtui', n: 'Deng tui (patada de talón)', num: 'DT', d: ['kf'], lv: 2, pl: 'F', fx: 'aN', sum: 'Patada horizontal de talón con el tobillo flexionado y golpe de palma simultáneo.',
    f: [{ n: 'Guardia', p: KFR }, { n: 'Rodilla alta, tobillo flexionado', p: DTC, d: 0.24 }, { n: 'Talón y palma a la vez', p: DTE, d: 0.16, e: 'o' }, { p: DTE, d: 0.12 }, { n: 'Recogé la pierna', p: DTC, d: 0.2 }, { n: 'Bajá a la guardia', p: KFR, d: 0.25 }, G(KFR, 0.2)],
    hits: [{ f: 2, c: [{ k: 'ang', p: ['Rh', 'Rk', 'Ra'], min: 150, tol: 40, w: 2, m: 'Estirá la pierna por completo' }, { k: 'above', p: ['Ra', 'Rh'], v: 0.05, tol: 0.5, w: 1.5, m: 'Talón a la altura de la cintura' }, { k: 'ang', p: ['Ls', 'Le', 'Lw'], min: 140, tol: 40, w: 1, m: 'Golpeá con la palma de la otra mano' }] }],
    how: ['Desde la guardia, subí la rodilla bien alta por delante del cuerpo.', 'Tobillo flexionado: dedos hacia arriba, para golpear con el talón.', 'Empujá el talón al frente a la altura de la cintura y, al mismo tiempo, golpeá con la palma de la mano contraria.', 'Recogé la pierna a la misma altura antes de bajarla.'],
    err: ['Golpear con la punta del pie.', 'Echar el torso muy atrás.', 'Bajar la pierna sin recogerla.'],
    src: 'Flash Mavi, Wushu Heel-Palm Kick (Deng Tui); Shaolin.org, Shaolin Tantui' },
  { id: 'linwan', n: 'Puños en cadena (Wing Chun)', num: 'PC', d: ['kf'], lv: 1, pl: null, fx: 'wN', loop: 1, sum: 'Puños verticales por la línea central, uno tras otro, con los codos abajo.',
    f: [{ n: 'Puño derecho', p: LWN }, { n: 'Puño izquierdo', p: LWF, d: 0.14, e: 'o' }, { n: 'Puño derecho', p: LWN, d: 0.14, e: 'o' }],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Ls', 'Le', 'Lw'], min: 145, tol: 40, w: 1.5, m: 'Estirá el brazo en línea recta' }, { k: 'tilt', max: 15, tol: 20, w: 1, m: 'Espalda recta, sin inclinarte' }] }],
    how: ['Rodillas un poco flexionadas y hacia adentro, cadera adelante y espalda recta.', 'Puño vertical, con el codo abajo y por delante del cuerpo.', 'Golpeá por la línea central, el camino más corto, y girá el puño apenas al final.', 'Mientras un puño sale, el otro vuelve al pecho: sin pausas y con los hombros relajados.'],
    err: ['Abrir los codos hacia afuera.', 'Levantar los hombros.', 'Golpear en arco en lugar de en línea recta.'],
    src: 'Flash Mavi, Linear Wing Chun Punch (Chun Kuen); Dragon Institute, What is the Wing Chun Punch? (Sifu Adam Williss)' },
  { id: 'grulla', n: 'La grulla (equilibrio)', num: 'GR', d: ['kf'], lv: 1, pl: 'F', fx: null, sum: 'Jin ji du li: sobre un pie, rodilla arriba y brazos como una grulla.',
    f: [{ n: 'De pie', p: GRS }, { n: 'Subí la rodilla y los brazos', p: GRU, d: 0.7 }, { n: 'Aguanta sin tambalear', p: GRU, d: 1.6 }, { n: 'Bajá con control', p: GRS, d: 0.7 }, G(GRS, 0.4)],
    hits: [{ f: 2, c: [{ k: 'above', p: ['Lk', 'Lh'], v: 0, tol: 0.4, w: 2, m: 'Subí la rodilla a la altura de la cadera' }, { k: 'tilt', max: 15, tol: 20, w: 1.5, m: 'Torso erguido y quieto' }] }],
    how: ['De pie, mirá un punto fijo adelante.', 'Subí una rodilla por encima de la cadera con la punta del pie hacia abajo.', 'Una mano arriba al frente y la otra atrás, como el pico de una grulla.', 'Respirá tranquilo y aguantá sin tambalear; bajá con control.'],
    err: ['Inclinar el torso para compensar.', 'Rodilla por debajo de la cadera.', 'Mirar al piso.'],
    src: 'China Hand (Peter Kwok), 8 Basic Stances of Shaolin: Rooster' }
);


// ---------- Yoga: saludo al sol y posturas básicas (se ven mejor en diagonal o de frente) ----------
const YA = (b, hx, hy, hx2, hy2) => { const r = b.r, p = { ...b }; p.aN = reach(r, b.t, hx, hy); p.aF = reach(r, b.t, hx2 ?? hx, hy2 ?? hy); return p; };
const Y_TAD = YA(body({ t: -90, h: -90, hip: [0, -83], fN: [3, 0], fF: [-2, 0] }), 14, -112);
const Y_UH = body({ t: -95, h: -104, hip: [0, -83], fN: [3, 0], fF: [-2, 0], aN: [-98, -100], aF: [-96, -98] });
const Y_UT = YA(body({ t: 58, h: 78, hip: [-10, -80], fN: [4, 0], fF: [1, 0] }), 18, -2, 15, -2);
const Y_AU = YA(body({ t: 10, h: -4, hip: [-8, -82], fN: [4, 0], fF: [1, 0] }), 10, -30, 8, -32);
const Y_PL = YA(body({ t: -14, h: -18, hip: [-56, -44], lN: [152, 152, 100], lF: [151, 151, 100] }), -2, 0);
const Y_CH = YA(body({ t: -4, h: -8, hip: [-52, -20], lN: [167, 167, 100], lF: [166, 166, 100] }), -2, 0);
const Y_CO = YA(body({ t: -40, h: -58, hip: [-48, -10], lN: [177, 179, 182], lF: [176, 178, 182] }), 0, 0);
const Y_DOG = YA(body({ t: 40, h: 58, hip: [-80, -66], fN: [-130, 0, 0], fF: [-133, 0, 0] }), 0, 0);
const Y_TAB = YA(body({ t: -2, h: -10, hip: [-52, -46], lN: [90, 180, 180], lF: [91, 180, 180] }), 2, 0);
const Y_CHILD = YA(body({ t: 5, h: 20, hip: [-46, -20], lN: [26, 184, 184], lF: [27, 184, 184] }), 56, 0);
const Y_PRONE = YA(body({ t: -2, h: -10, hip: [-50, -8], lN: [178, 180, 182], lF: [177, 179, 182] }), -6, 0);
const Y_COB = YA(body({ t: -34, h: -56, hip: [-50, -8], lN: [178, 180, 182], lF: [177, 179, 182] }), -2, 0);
const Y_W1a = body({ t: -90, h: -90, hip: [0, -64], fF: [38, 0], fN: [-52, 0, -20], aN: [110, -30], aF: [108, -30] });
const Y_W1 = body({ t: -93, h: -102, hip: [2, -60], fF: [42, 0], fN: [-52, 0, -20], aN: [-96, -98], aF: [-94, -96] });
const Y_TR0 = { ...Y_TAD };
const Y_TR = { ...body({ t: -90, h: -90, hip: [0, -83], fF: [1, 0], lN: [90, 90, -40], aN: [-94, -92], aF: [-92, -90] }), ab: { lN: [42, -58] } };
const YOGA_SRC = 'Yoga Journal, guías de postura (Adho Mukha Svanasana, Virabhadrasana I, Vrksasana, Bhujangasana, Balasana, Surya Namaskar A)';
NEW.push(
  { id: 'saludo', n: 'Saludo al sol', num: 'SS', d: ['yo'], lv: 1, pl: 'F', fx: null, yaw: 40, sum: 'Surya Namaskar A: una vuelta completa encadenando posturas con la respiración.',
    f: [{ n: 'De pie, manos al pecho', p: Y_TAD }, { n: 'Inhalá: brazos arriba', p: Y_UH, d: 1.1 }, { n: 'Exhalá: flexión adelante', p: Y_UT, d: 1.3 }, { n: 'Inhalá: media elevación', p: Y_AU, d: 0.9 },
      { n: 'Exhalá: pies atrás, plancha', p: Y_PL, d: 1.1, pl: 'WN' }, { n: 'Bajá despacio (chaturanga)', p: Y_CH, d: 0.9, pl: 'WN' }, { n: 'Inhalá: cobra', p: Y_CO, d: 1, pl: 'WN' },
      { n: 'Exhalá: perro boca abajo', p: Y_DOG, d: 1.2, pl: 'WN' }, { n: 'Tres respiraciones', p: Y_DOG, d: 2.6, pl: 'WN' }, { n: 'Caminá los pies a las manos', p: Y_AU, d: 1.3, pl: 'WN' },
      { n: 'Exhalá: flexión', p: Y_UT, d: 0.9, pl: 'F' }, { n: 'Inhalá: subí con los brazos', p: Y_UH, d: 1.3, pl: 'F' }, { n: 'Exhalá: manos al pecho', p: Y_TAD, d: 1, pl: 'F' }, G(Y_TAD, 0.6)],
    hits: [{ f: 7, c: [{ k: 'tilt', min: 30, tol: 30, w: 1.5, m: 'Cadera arriba, forma una V invertida' }, { k: 'ang', p: ['Lh', 'Lk', 'La'], min: 150, tol: 40, w: 1, m: 'Estirá las piernas sin bloquear las rodillas' }] }],
    how: ['De pie, manos juntas al pecho. Inhalá y subí los brazos.', 'Exhalá y flexioná adelante desde la cadera; inhalá a media elevación con la espalda larga.', 'Exhalá: pies atrás a plancha y bajá despacio. Inhalá a cobra.', 'Exhalá a perro boca abajo y quedate tres respiraciones. Caminá los pies a las manos, subí con los brazos arriba y volvé a las manos al pecho.'],
    err: ['Aguantar la respiración.', 'Hundir la zona lumbar en la plancha.', 'Apurar las transiciones.'], src: YOGA_SRC },
  { id: 'perro', n: 'Perro boca abajo', num: 'PB', d: ['yo'], lv: 1, pl: 'WN', fx: null, yaw: 40, sum: 'Adho Mukha Svanasana: cadera arriba y atrás, una V invertida.',
    f: [{ n: 'Manos y rodillas', p: Y_TAB }, { n: 'Exhalá: subí la cadera', p: Y_DOG, d: 1.4 }, { n: 'Talones hacia el piso, respirá', p: Y_DOG, d: 2.4 }, { n: 'Bajá las rodillas', p: Y_TAB, d: 1.2 }, G(Y_TAB, 0.6)],
    hits: [{ f: 2, c: [{ k: 'tilt', min: 30, tol: 30, w: 1.5, m: 'Cadera arriba y atrás' }, { k: 'ang', p: ['Lh', 'Lk', 'La'], min: 145, tol: 40, w: 1, m: 'Estirá las piernas; si cuesta, doblá un poco las rodillas' }] }],
    how: ['Empezá en manos y rodillas, manos al ancho de los hombros.', 'Exhalá y levantá la cadera hacia arriba y atrás, formando una V invertida.', 'Espalda larga, talones hacia el piso y cuello relajado; si hace falta, doblá un poco las rodillas.', 'Respirá con calma y bajá las rodillas al terminar.'],
    err: ['Redondear la espalda.', 'Cargar el peso en las muñecas.', 'Encoger los hombros hacia las orejas.'], src: YOGA_SRC },
  { id: 'guerrero', n: 'Guerrero I', num: 'G1', d: ['yo'], lv: 1, pl: 'F', fx: null, yaw: 40, sum: 'Virabhadrasana I: rodilla adelante sobre el tobillo, pierna de atrás firme y brazos arriba.',
    f: [{ n: 'De pie', p: Y_TAD }, { n: 'Paso largo atrás, manos en la cadera', p: Y_W1a, d: 1.2 }, { n: 'Inhalá: brazos arriba', p: Y_W1, d: 1.1 }, { n: 'Sostené y respirá', p: Y_W1, d: 2.4 }, { n: 'Exhalá: bajá los brazos', p: Y_W1a, d: 1 }, { n: 'Volvé a juntar los pies', p: Y_TAD, d: 1.1 }, G(Y_TAD, 0.5)],
    hits: [{ f: 3, c: [{ k: 'ang', p: ['Lh', 'Lk', 'La'], max: 125, tol: 35, w: 1.5, m: 'Doblá la rodilla de adelante sobre el tobillo' }, { k: 'ang', p: ['Rh', 'Rk', 'Ra'], min: 160, tol: 30, w: 1, m: 'Pierna de atrás firme' }, { k: 'above', p: ['Lw', 'Ls'], v: 0.3, tol: 0.4, w: 1, m: 'Brazos arriba' }] }],
    how: ['Desde de pie, da un paso largo hacia atrás.', 'Rodilla de adelante doblada sobre el tobillo; pierna de atrás firme con el talón apoyado y el pie un poco hacia afuera.', 'Cadera mirando al frente. Inhalá y subí los brazos, con los hombros lejos de las orejas.', 'Sostené unas respiraciones y volvé con control.'],
    err: ['Rodilla de adelante pasando la punta del pie.', 'Levantar el talón de atrás.', 'Arquear demasiado la zona lumbar.'], src: YOGA_SRC },
  { id: 'arbol', n: 'El árbol', num: 'AR', d: ['yo'], lv: 1, pl: 'F', fx: null, yaw: 58, sum: 'Vrksasana: equilibrio en un pie con la planta del otro en la pantorrilla y los brazos arriba.',
    f: [{ n: 'De pie, manos al pecho', p: Y_TR0 }, { n: 'Planta del pie a la pantorrilla y brazos arriba', p: Y_TR, d: 1.3 }, { n: 'Mirá un punto fijo y crecé', p: Y_TR, d: 2.6 }, { n: 'Bajá con control', p: Y_TR0, d: 1.1 }, G(Y_TR0, 0.5)],
    hits: [{ f: 2, c: [{ k: 'tilt', max: 12, tol: 15, w: 1.5, m: 'Torso erguido y quieto' }, { k: 'above', p: ['Lw', 'Ls'], v: 0.3, tol: 0.4, w: 1, m: 'Brazos arriba' }] }],
    how: ['Apoyá el peso en un pie y mirá un punto fijo.', 'Llevá la planta del otro pie al interior del muslo o de la pantorrilla, nunca sobre la rodilla.', 'La rodilla abre hacia el costado; manos juntas arriba, como ramas.', 'Crecé hacia el techo, respirá y bajá con control. Repetí del otro lado.'],
    err: ['Apoyar el pie sobre la rodilla.', 'Sacar la cadera hacia un costado.', 'Aguantar la respiración.'], src: YOGA_SRC },
  { id: 'cobra', n: 'La cobra', num: 'CO', d: ['yo'], lv: 1, pl: 'WN', fx: null, yaw: 40, sum: 'Bhujangasana: boca abajo, despegá el pecho con la cadera apoyada.',
    f: [{ n: 'Boca abajo, manos bajo los hombros', p: Y_PRONE }, { n: 'Inhalá: despegá el pecho', p: Y_COB, d: 1.4 }, { n: 'Hombros lejos de las orejas', p: Y_COB, d: 1.8 }, { n: 'Exhalá: bajá despacio', p: Y_PRONE, d: 1.3 }, G(Y_PRONE, 0.6)],
    hits: [{ f: 2, c: [{ k: 'tilt', min: 20, tol: 25, w: 1.5, m: 'Despega el pecho del piso' }] }],
    how: ['Boca abajo, piernas estiradas y empeines en el piso.', 'Manos debajo de los hombros y codos pegados al cuerpo.', 'Inhalá y despegá el pecho empujando suave con las manos; la cadera sigue apoyada.', 'Hombros lejos de las orejas; exhalá y bajá despacio.'],
    err: ['Estirar los brazos del todo y comprimir la zona lumbar.', 'Levantar la cadera del piso.', 'Echar la cabeza muy atrás.'], src: YOGA_SRC },
  { id: 'nino', n: 'Postura del niño', num: 'PN', d: ['yo'], lv: 1, pl: 'WN', fx: null, yaw: 40, sum: 'Balasana: cadera a los talones y frente al piso, una postura de descanso.',
    f: [{ n: 'Manos y rodillas', p: Y_TAB }, { n: 'Cadera hacia los talones', p: Y_CHILD, d: 1.6 }, { n: 'Frente al piso, respirá hacia la espalda', p: Y_CHILD, d: 2.6 }, { n: 'Volvé a manos y rodillas', p: Y_TAB, d: 1.4 }, G(Y_TAB, 0.6)],
    hits: [{ f: 2, c: [{ k: 'ang', p: ['Lh', 'Lk', 'La'], max: 60, tol: 40, w: 1.5, m: 'Sentate sobre los talones' }] }],
    how: ['Desde manos y rodillas, juntá los dedos gordos de los pies.', 'Llevá la cadera hacia los talones.', 'Apoyá la frente en el piso con los brazos estirados al frente.', 'Soltá los hombros y respirá hacia la espalda.'],
    err: ['Forzar si duelen las rodillas: poné una manta debajo.', 'Tensar el cuello.', 'Despegar la cadera de los talones.'], src: YOGA_SRC }
);

// En el piso el compañero queda al costado del coach y no debajo de sus piernas: { fase: metros hacia la izquierda del coach }
const costado = (K, L) => { for (const i in L) K.uke[i].lado = L[i]; };
costado(OSK, { 1: -0.06, 2: -0.26, 3: -0.36, 4: -0.36, 5: -0.38, 6: -0.40, 7: -0.40, 8: -0.40, 9: -0.34 }); costado(PSK, { 1: -0.08, 2: -0.18, 3: -0.24, 4: -0.32, 5: -0.40, 6: -0.40, 7: -0.34 }); costado(BTK, { 1: -0.06, 2: -0.28, 3: -0.36, 4: -0.38, 5: -0.42, 6: -0.42, 7: -0.34 });
costado(DLK, { 5: 0.30, 6: 0.42, 7: 0.42, 8: 0.34 }); costado(SLK, { 5: 0.28, 6: 0.42, 7: 0.42, 8: 0.34 }); costado(BLK, { 2: 0.12, 3: 0.14, 4: 0.28, 5: 0.42, 6: 0.42, 7: 0.34 });
for (const [id, K, hit] of [['podsechka', PSK, 3], ['backtrip', BTK, 4], ['doubleleg', DLK, 2], ['singleleg', SLK, 2], ['bodylock', BLK, 3], ['sprawl', SPK, 2]]) { const mv = NEW.find(x => x.id === id); mv.f = K.f; mv.uke = K.uke; mv.pl = null; mv.hits[0].f = hit; }
// ---------- Guardias: Muay Thai, boxeo, MMA y zurda ----------
// Muay Thai: alta y de frente (pies abiertos hacia los costados), peso atrás, talón de adelante liviano, manos a la frente.
// Boxeo: de perfil (pies casi en línea), peso repartido en la punta de los pies, mentón abajo, manos en la cara.
// MMA: más baja y abierta, rodillas flexionadas, manos adelante y abiertas para frenar golpes y derribos.
const MTG = { t: -92, h: -89, aF: [18, -86], aN: [26, -98], lF: [70, 90, 30], lN: [98, 95, 8], ab: { lF: 7, lN: 7 } };
const BXG = { t: -87, h: -80, aF: [40, -66], aN: [52, -104], lF: [66, 98, 12], lN: [114, 100, 24], ab: { lF: -2, lN: -2 } };
const MMG = { t: -78, h: -80, aF: [2, -36], aN: [22, -62], lF: [52, 106, 0], lN: [114, 128, 12], ab: { lF: 12, lN: 12 } };
const swapSide = p => { const o = { ...p, aN: p.aF, aF: p.aN, lN: p.lF, lF: p.lN }; if (p.ab) o.ab = { aN: p.ab.aF, aF: p.ab.aN, lN: p.ab.lF, lF: p.ab.lN }; return o; };
const SWG = swapSide(BXG);
export const STANCES = { GUARD, MTG, BXG, MMG, SWG, swapSide };
const holdG = (p, n) => [{ n, p }, { p, d: 8 }];
const guardHit = [{ k: 'guard', p: 'Lw', w: 1.5, m: 'Manos arriba, cubriendo la cara' }, { k: 'tilt', max: 25, tol: 25, w: 1, m: 'Torso estable' }];
NEW.push(
  { id: 'gmt', n: 'Guardia de Muay Thai', num: 'GM', d: ['mt'], lv: 1, pl: null, fx: null, hold: 1, yaw: 55, sum: 'Alta y de frente: peso atrás y el pie de adelante liviano para chequear y tirar el teep.',
    f: holdG(MTG, 'Guardia de Muay Thai'), hits: [{ f: 1, c: guardHit }],
    how: ['Pies a la distancia de los hombros, la cadera de frente al rival.', 'Casi todo el peso en la pierna de atrás; el talón de adelante apenas apoyado.', 'Manos altas, a la altura de la frente, codos cerrados.', 'Mentón levemente abajo, sin apoyarlo en el pecho.'],
    err: ['Ponerse de perfil como en boxeo: dejás la pierna de adelante expuesta a las low kicks.', 'Cargar el peso en la pierna de adelante: no podés chequear.', 'Bajar las manos.'],
    src: 'ONE Championship, Muay Thai stance; muaythai.com, Muay Thai Stance Explained' },
  { id: 'gbx', n: 'Guardia de boxeo', num: 'GB', d: ['bx', 'kb'], lv: 1, pl: null, fx: null, hold: 1, yaw: 55, sum: 'De perfil para ofrecer menos blanco, peso repartido y en la punta de los pies.',
    f: holdG(BXG, 'Guardia de boxeo'), hits: [{ f: 1, c: guardHit }],
    how: ['Pie adelantado apuntando al rival y el de atrás en diagonal, casi en línea.', 'Peso repartido entre las dos piernas, en la punta de los pies.', 'Mentón abajo, detrás del hombro adelantado.', 'Mano de atrás en la mejilla, la de adelante a la altura del ojo, codos pegados a las costillas.'],
    err: ['Pies en una sola línea: perdés el equilibrio lateral.', 'Apoyar los talones y quedarte plantado.', 'Levantar el mentón.'],
    src: 'Sweet Science of Fighting, fighting stances; CUNY, Basic Boxing Stance and Guard' },
  { id: 'gmm', n: 'Guardia de MMA', num: 'GX', d: ['mm'], lv: 1, pl: null, fx: null, hold: 1, yaw: 55, sum: 'Más baja y abierta: lista para golpear y para defender derribos.',
    f: holdG(MMG, 'Guardia de MMA'), hits: [{ f: 1, c: [{ k: 'guard', p: 'Lw', w: 1, m: 'Manos adelante, a la altura del pecho y la cara' }, { k: 'tilt', max: 30, tol: 25, w: 1, m: 'Cadera baja, espalda firme' }] }],
    how: ['Pies un poco más abiertos que los hombros, rodillas bien flexionadas.', 'Cadera más baja que en Muay Thai o boxeo: así bajás rápido al sprawl.', 'Manos adelante y abiertas: frenan golpes y buscan los brazos del rival.', 'Peso repartido, listo para golpear, entrar o defender.'],
    err: ['Pararte alto y recto: el derribo te encuentra sin base.', 'Juntar los pies.', 'Estirar los brazos de más y dejar la cara abierta.'],
    src: 'Evolve MMA, MMA Stances explainer; Grounded MMA, different MMA stances' },
  { id: 'zurda', n: 'Guardia zurda', num: 'GZ', d: ['bx', 'kb', 'mt'], lv: 1, pl: null, fx: null, hold: 1, yaw: 55, sum: 'Southpaw: el pie derecho adelante. Es la guardia natural de los zurdos.',
    f: holdG(SWG, 'Guardia zurda'), hits: [{ f: 1, c: guardHit }],
    how: ['Pie derecho y mano derecha adelante; la izquierda, la de potencia, atrás.', 'Todo lo demás es igual que la ortodoxa: peso repartido, mentón abajo, manos arriba.', 'Contra un ortodoxo, buscá tener tu pie de adelante por fuera del suyo.'],
    err: ['Cruzar los pies al cambiar de guardia.', 'Copiar la guardia diestra sin espejarla.'],
    src: 'Low Kick MMA, fighting stances breakdown' },
);
// ---------- Golpes de la segunda tanda: completan los seis del boxeo (4 y 5), los del cuerpo, el volado y el codo ascendente ----------
const GCA = P(GUARD, { t: -80, h: -84, aN: [28, 90], aF: [42, -100], lN: [114, 106, 32], lF: [70, 95, 0], ab: { aN: [-86, 90] } });
const UAL = P(GUARD, { t: -84, h: -86, aF: [66, -100], lN: [104, 114, 14], lF: [58, 112, 0] }), UAP = P(GUARD, { t: -86, h: -86, aF: [72, -58], aN: [40, -98], lF: [74, 98, 14] });
const HIL = P(GUARD, { t: -78, h: -82, aF: [88, 40], lN: [104, 122, 14], lF: [48, 116, 0] }), HIP = P(GUARD, { t: -78, h: -84, aF: [58, 12], aN: [40, -98], lN: [106, 122, 18], lF: [48, 116, 0], ab: { aF: [38, -62] } });
const VOL = P(GUARD, { t: -84, h: -86, aN: [-30, -110], aF: [42, -100], lN: [112, 108, 20], lF: [68, 98, 0], ab: { aN: [-30, 0] } }), VOP = P(GUARD, { t: -68, h: -76, aN: [-14, 14], aF: [42, -100], lN: [118, 114, 36], lF: [58, 104, 0] });
const CAL = P(GUARD, { t: -84, h: -86, aN: [70, -60], lN: [106, 116, 16], lF: [58, 110, 0] }), CAP = P(GUARD, { t: -84, h: -86, aN: [-42, 170], aF: [28, -102], lN: [114, 106, 32], lF: [70, 95, 0] });
const DCP = P(GUARD, { t: -62, h: -74, aN: [10, 10], aF: [42, -100], lN: [112, 128, 34], lF: [40, 114, 0] });
const gF = { k: 'guard', p: 'Lw', w: 1.4, m: 'La mano adelantada no se mueve del mentón' }, gN = { k: 'guard', p: 'Rw', w: 1.5, m: 'Mano trasera pegada al mentón' };
NEW.push(
  { id: 'hook2', n: 'Gancho de atrás', num: '4', d: ['bx', 'kb', 'mt'], lv: 2, pl: 'F', fx: 'wN', sum: 'El gancho con la mano fuerte: corto, cerrado y con todo el peso del cuerpo.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Impacto', p: GCA, d: 0.22, e: 'o' }, { p: GCA, d: 0.08 }, { n: 'Regreso', p: GUARD, d: 0.27 }, G(GUARD)],
    hits: [{ f: 1, c: [{ k: 'level', p: ['Re', 'Rs'], tol: 0.2, w: 2.5, m: 'Subí el codo a la altura del hombro' }, { k: 'ang', p: ['Rs', 'Re', 'Rw'], v: 95, tol: 45, w: 1, m: 'Brazo doblado cerca de 90°' }, gF] }],
    how: ['Girá el pie de atrás: el talón sube y sale hacia afuera.', 'Cadera y hombro giran juntos; el brazo solo acompaña.', 'El codo llega a la altura del hombro, con el brazo en ángulo recto.', 'La mano adelantada se queda en el mentón.', 'Volvé directo al mentón, sin bajar la mano.'],
    err: ['Bajar la otra mano: te contestan a la cara.', 'Abrir el brazo y que el golpe salga largo y lento.', 'Dejar el pie de atrás clavado.'] },
  { id: 'upper2', n: 'Uppercut de adelante', num: '5', d: ['bx', 'kb', 'mt'], lv: 2, pl: 'N', fx: 'wF', sum: 'Sube por el medio de la guardia con la mano más cercana al rival.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Carga', p: UAL, d: 0.18 }, { n: 'Impacto', p: UAP, d: 0.16, e: 'o' }, { p: UAP, d: 0.08 }, { n: 'Regreso', p: GUARD, d: 0.25 }, G(GUARD)],
    hits: [{ f: 2, c: [{ k: 'ang', p: ['Ls', 'Le', 'Lw'], v: 60, tol: 45, w: 2, m: 'Codo doblado: golpe corto y vertical' }, { k: 'above', p: ['Lw', 'Le'], v: -0.2, tol: 0.35, w: 1, m: 'El puño sube por encima del codo' }, gN] }],
    how: ['Bajá un poco doblando las rodillas, no la espalda.', 'Empujá con la pierna de adelante: la cadera sube con el puño.', 'El codo queda doblado y la palma mira hacia vos.', 'La mano de atrás no se mueve del mentón.', 'Volvé rápido con la mano al mentón.'],
    err: ['Bajar la otra mano y quedar regalado.', 'Agacharte doblando la espalda.', 'Tirarlo de lejos, con el brazo estirado.'] },
  { id: 'liver', n: 'Gancho al hígado', num: '3C', d: ['bx', 'kb', 'mm'], lv: 3, pl: 'N', fx: 'wF', sum: 'Gancho de la mano adelantada al cuerpo, justo debajo de las costillas.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Carga', p: HIL, d: 0.2 }, { n: 'Impacto', p: HIP, d: 0.18, e: 'o' }, { p: HIP, d: 0.08 }, { n: 'Regreso', p: GUARD, d: 0.28 }, G(GUARD)],
    hits: [{ f: 2, c: [{ k: 'ang', p: ['Lh', 'Lk', 'La'], max: 145, tol: 35, w: 1.5, m: 'Doblá más las rodillas' }, { k: 'ang', p: ['Ls', 'Le', 'Lw'], v: 105, tol: 50, w: 1, m: 'Codo doblado: golpe corto' }, { k: 'above', p: ['Le', 'Lh'], v: 0, tol: 0.4, w: 0.8, m: 'Pegá a la altura de las costillas, no más abajo' }, gN] }],
    how: ['Doblá las rodillas y cargá el peso en la pierna de adelante.', 'La cadera gira y el puño sale desde abajo.', 'Con el codo doblado, pegá justo debajo de las costillas.', 'La mano de atrás queda pegada al mentón.', 'Subí y volvé a la guardia.'],
    err: ['Bajar la otra mano: te contestan arriba.', 'Agacharte con la espalda y las piernas rectas.', 'Mirar al piso mientras golpeás.'] },
  { id: 'overhand', n: 'Volado', num: 'VO', d: ['bx', 'mm', 'kb'], lv: 3, pl: 'F', fx: 'wN', sum: 'La mano de atrás hace una curva por arriba de la guardia y cae.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'El puño sube', p: VOL, d: 0.2 }, { n: 'Impacto', p: VOP, d: 0.2, e: 'o' }, { p: VOP, d: 0.08 }, { n: 'Regreso', p: GUARD, d: 0.3 }, G(GUARD)],
    hits: [{ f: 2, c: [{ k: 'above', p: ['Re', 'Rs'], v: 0, tol: 0.35, w: 2, m: 'Subí el codo: el golpe pasa por arriba' }, { k: 'ang', p: ['Rs', 'Re', 'Rw'], min: 125, tol: 40, w: 1, m: 'Estirá más el brazo al caer' }, gF] }],
    how: ['Girá el pie de atrás y empujá desde el piso.', 'La cabeza sale de la línea, hacia el costado.', 'El codo sube por encima del hombro y el puño cae como un martillo.', 'La mano adelantada cuida la cara.', 'Volvé a la guardia, sin quedarte abajo.'],
    err: ['Bajar la otra mano: te esperan con el jab.', 'Dejar la cabeza en el centro.', 'Irte de largo y perder el equilibrio.'] },
  { id: 'body', n: 'Directo al cuerpo', num: '2C', d: ['bx', 'kb', 'mt'], lv: 2, pl: 'F', fx: 'wN', sum: 'El directo a la boca del estómago: bajás vos, no solo la mano.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Impacto', p: DCP, d: 0.24, e: 'o' }, { p: DCP, d: 0.08 }, { n: 'Regreso', p: GUARD, d: 0.28 }, G(GUARD)],
    hits: [{ f: 1, c: [{ k: 'ang', p: ['Rs', 'Re', 'Rw'], min: 150, tol: 40, w: 2, m: 'Estirá el brazo por completo' }, { k: 'ang', p: ['Lh', 'Lk', 'La'], max: 140, tol: 35, w: 1.5, m: 'Doblá las rodillas: bajá vos, no solo la mano' }, gF] }],
    how: ['Doblá las rodillas hasta que tu hombro quede a la altura del blanco.', 'Girá la cadera y el pie de atrás.', 'El brazo sale recto, a la boca del estómago.', 'La mano adelantada cuida la cara.', 'Subí y volvé a la guardia, rápido.'],
    err: ['Bajar la otra mano y dejar la cara libre.', 'Tirar hacia abajo sin doblar las piernas.', 'Quedarte abajo después de pegar.'] },
  { id: 'elbow2', n: 'Codo ascendente', num: 'CA', d: ['mt', 'mm'], lv: 3, pl: 'F', fx: 'eN', sum: 'El codo sube recto por el medio de la guardia, al mentón.',
    f: [{ n: 'Guardia', p: GUARD }, { n: 'Carga', p: CAL, d: 0.16 }, { n: 'Impacto', p: CAP, d: 0.16, e: 'o' }, { p: CAP, d: 0.08 }, { n: 'Regreso', p: GUARD, d: 0.27 }, G(GUARD)],
    hits: [{ f: 2, c: [{ k: 'above', p: ['Re', 'Rs'], v: -0.15, tol: 0.4, w: 2, m: 'El codo tiene que apuntar arriba' }, { k: 'ang', p: ['Rs', 'Re', 'Rw'], max: 60, tol: 40, w: 1.5, m: 'Cerrá el brazo: la mano pasa al lado de la oreja' }, gF] }],
    how: ['Doblá un poco las rodillas y juntá fuerza.', 'Empujá con el pie de atrás: la cadera va hacia adelante.', 'La mano pasa al lado de la oreja y el codo apunta arriba.', 'Golpeá con la punta del codo, a muy corta distancia.', 'Volvé y cubrite: estás al alcance del rival.'],
    err: ['Bajar la otra mano: de cerca, todo llega.', 'Tirarlo de lejos.', 'Subir solo el brazo, sin las piernas.'] },
);
NEW.forEach(m => { MOVES.push(m); M[m.id] = m; });
for (const id of ['jab', 'cross', 'hook', 'upper']) M[id].d.push('bx');
for (const id of ['jab', 'cross', 'hook', 'rkick', 'lowkick', 'knee', 'elbow']) if (M[id] && !M[id].d.includes('mm')) M[id].d.push('mm');
for (const id of ['doubleleg', 'sprawl']) M[id].d.push('wr');
M.ukemi.d.push('sb');
if (M.knee && !M.knee.d.includes('km')) M.knee.d.push('km');
Object.assign(DISC, {
  ka: { n: 'Karate', c: '#2f2f37', sub: 'Kihon: posiciones firmes, golpes con kime y patadas limpias.' },
  ju: { n: 'Judo', c: '#1f6fb2', sub: 'Caídas, desequilibrio y proyecciones, practicadas en solitario.' },
  km: { n: 'Krav Maga', c: '#56602e', sub: 'Defensa personal directa: golpes simples a zonas vulnerables.' },
  sy: { n: 'Systema', c: '#7a4b2a', sub: 'Respiración, relajación y movimiento continuo.' },
  bj: { n: 'Jiu-Jitsu', c: '#12805c', sub: 'La base del suelo: escapes de cadera, puente y levantarse con seguridad.' },
  mm: { n: 'MMA', c: '#9b1c3a', sub: 'Golpes, patadas, rodillas y codos combinados con derribos y defensa de derribo.' },
  yo: { n: 'Yoga', c: '#2a9d8f', sub: 'Saludo al sol y posturas básicas para movilidad, equilibrio y calma.' },
  kf: { n: 'Kung Fu', c: '#b7791f', sub: 'Posturas de Shaolin, patadas y los puños en cadena de Wing Chun.' },
  bx: { n: 'Boxeo', c: '#e11d48', sub: 'Pies, esquivas y combinaciones de puños: la base de todo deporte de golpeo.' },
  wr: { n: 'Wrestling', c: '#c65a12', sub: 'Lucha olímpica: derribos a las piernas y defensa con sprawl.' },
  gr: { n: 'Grecorromana', c: '#3949ab', sub: 'Lucha solo de cintura para arriba: ganchos, candados y elevaciones.' },
  sb: { n: 'Sambo', c: '#a61b1b', sub: 'La lucha nacida en la URSS, fuerte en Daguestán: barridos, zancadillas y caídas.' }
});
SESSIONS.push(
  { id: 'ka-1', d: 'ka', n: 'Kihon de karate', lv: 1, items: [{ m: 'gyaku', n: 8 }, { m: 'maegeri', n: 6 }, { c: ['maegeri', 'gyaku'], n: 4 }] },
  { id: 'ju-1', d: 'ju', n: 'Judo en solitario', lv: 1, items: [{ m: 'ukemi', n: 5 }, { m: 'osoto', n: 6 }] },
  { id: 'km-1', d: 'km', n: 'Defensa básica', lv: 1, items: [{ m: 'kmpalm', n: 6 }, { m: 'kmgroin', n: 6 }, { m: 'knee', n: 6 }, { c: ['kmpalm', 'knee'], n: 4 }] },
  { id: 'sy-1', d: 'sy', n: 'Respirá y movete', lv: 1, items: [{ m: 'sybreathsq', n: 5 }, { m: 'syrelax', n: 8 }, { m: 'sybreathpu', n: 4 }] },
  { id: 'bj-1', d: 'bj', n: 'Base de suelo', lv: 1, items: [{ m: 'shrimp', n: 8 }, { m: 'bridge', n: 8 }, { m: 'techstand', n: 4 }] },
  { id: 'mm-1', d: 'mm', n: 'Golpeá y derribá', lv: 1, items: [{ m: 'jab', n: 6 }, { m: 'cross', n: 6 }, { c: ['jab', 'cross'], n: 4 }, { m: 'doubleleg', n: 5 }, { m: 'sprawl', n: 6 }, { c: ['jab', 'cross', 'doubleleg'], n: 3 }] },
  { id: 'yo-1', d: 'yo', n: 'Yoga para empezar', lv: 1, items: [{ m: 'saludo', n: 2 }, { m: 'perro', n: 3 }, { m: 'guerrero', n: 2 }, { m: 'arbol', n: 2 }, { m: 'cobra', n: 3 }, { m: 'nino', n: 2 }] },
  { id: 'kf-1', d: 'kf', n: 'Kung Fu básico', lv: 1, items: [{ m: 'mabu', n: 8 }, { m: 'gongbu', n: 6 }, { m: 'dengtui', n: 6 }, { m: 'linwan', n: 30 }, { m: 'grulla', n: 3 }] },
  { id: 'bx-1', d: 'bx', n: 'Pies de boxeador', lv: 1, items: [{ m: 'stepdrag', n: 8 }, { m: 'hop', n: 6 }, { m: 'ladder', n: 30 }, { m: 'roll', n: 8 }] },
  { id: 'bx-2', d: 'bx', n: 'Progresión de combos', lv: 2, items: [{ m: 'jab', n: 3 }, { c: ['jab', 'cross'], n: 3 }, { c: ['jab', 'cross', 'jab'], n: 3 }, { c: ['jab', 'cross', 'jab', 'cross'], n: 3 }, { c: ['jab', 'cross', 'jab', 'cross', 'hook'], n: 3 }, { c: ['jab', 'cross', 'jab', 'cross', 'hook', 'upper'], n: 2 }] },
  { id: 'bx-3', d: 'bx', n: 'Los seis golpes', lv: 2, items: [{ m: 'hook2', n: 5 }, { m: 'upper2', n: 5 }, { c: ['jab', 'cross', 'hook', 'hook2'], n: 3 }, { c: ['upper2', 'upper'], n: 4 }, { c: ['jab', 'cross', 'hook', 'hook2', 'upper2', 'upper'], n: 2 }] },
  { id: 'bx-4', d: 'bx', n: 'Arriba y abajo', lv: 3, items: [{ m: 'body', n: 5 }, { m: 'liver', n: 5 }, { c: ['jab', 'body'], n: 4 }, { c: ['cross', 'liver'], n: 4 }, { m: 'overhand', n: 5 }, { c: ['body', 'overhand'], n: 3 }] },
  { id: 'wr-1', d: 'wr', n: 'Derribos de lucha', lv: 1, items: [{ m: 'sprawl', n: 6 }, { m: 'doubleleg', n: 5 }, { m: 'singleleg', n: 5 }, { c: ['sprawl', 'doubleleg'], n: 4 }] },
  { id: 'gr-1', d: 'gr', n: 'Ganchos y candado', lv: 1, items: [{ m: 'pummel', n: 10 }, { m: 'bodylock', n: 5 }, { c: ['pummel', 'bodylock'], n: 4 }] },
  { id: 'sb-1', d: 'sb', n: 'Proyecciones de sambo', lv: 1, items: [{ m: 'ukemi', n: 4 }, { m: 'podsechka', n: 6 }, { m: 'backtrip', n: 5 }, { c: ['podsechka', 'backtrip'], n: 3 }] },
  { id: 'mm-2', d: 'mm', n: 'Sprawl and brawl', lv: 2, items: [{ m: 'sprawl', n: 6 }, { c: ['sprawl', 'jab', 'cross'], n: 4 }, { c: ['jab', 'cross', 'lowkick'], n: 4 }, { c: ['cross', 'knee'], n: 4 }, { c: ['jab', 'doubleleg'], n: 4 }] }
);
COMBOS.ka = [['gyaku'], ['maegeri'], ['maegeri', 'gyaku'], ['gyaku', 'gyaku']];
COMBOS.mm = [['jab', 'cross'], ['jab', 'cross', 'doubleleg'], ['sprawl', 'cross'], ['jab', 'cross', 'lowkick'], ['doubleleg'], ['sprawl'], ['cross', 'knee'], ['jab', 'rkick'], ['hook', 'elbow'], ['sprawl', 'jab', 'cross']];
COMBOS.kf = [['linwan'], ['gongbu'], ['dengtui', 'gongbu'], ['linwan', 'gongbu'], ['mabu', 'gongbu'], ['dengtui', 'linwan']];
COMBOS.bx = [['jab'], ['jab', 'cross'], ['jab', 'cross', 'hook'], ['jab', 'roll', 'cross'], ['cross', 'hook', 'cross'], ['jab', 'jab', 'cross'], ['hook', 'roll', 'hook'], ['jab', 'cross', 'jab', 'cross', 'hook'], ['jab', 'body'], ['cross', 'liver'], ['hook', 'hook2'], ['jab', 'upper2'], ['jab', 'overhand'], ['jab', 'body', 'hook'], ['cross', 'liver', 'hook'], ['jab', 'upper2', 'cross'], ['upper', 'hook', 'hook2'], ['jab', 'overhand', 'liver']];
COMBOS.mt.push(['jab', 'elbow2', 'knee']);
COMBOS.wr = [['doubleleg'], ['singleleg'], ['sprawl'], ['sprawl', 'doubleleg'], ['sprawl', 'singleleg']];
COMBOS.gr = [['pummel'], ['pummel', 'pummel'], ['pummel', 'bodylock']];
COMBOS.sb = [['podsechka'], ['backtrip'], ['podsechka', 'backtrip']];
COMBOS.km = [['kmpalm'], ['kmgroin'], ['kmpalm', 'knee'], ['kmgroin', 'kmpalm'], ['kmpalm', 'kmpalm', 'knee']];
