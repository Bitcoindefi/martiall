// Guion de "Contra el que pega al cuerpo". Mismo formato que guion-alto.js.
// golpes: [quien 'v' vos | 'r' rival, mov, segundo del impacto, da]. da: 'cara' | 'cuerpo' | 'codo' (lo frena el codo) | 'guante' (lo frena la guardia) | 'pasa' (lo esquivan) | 'corto' o 'bajo' (no llega)
// d: distancia entre los dos [[segundo de la acción, nombre de la distancia medida en escena-cuerpo.js], ...]
// manos: [desde, hasta] en que vos bajás las manos (el error). codo: [desde, hasta] en que bajás el codo. agacha: [desde, hasta, cuánto baja, cuánto se inclina] del rival
export const VOZ0 = 0.25;
export const TRAMOS = [
  { id: 'gancho', dur: 4.6, voz: [0.10, 4.27], ritmo: [[0, 0], [2.3, 2.3], [3.0, 2.62], [4.6, 2.78]], d: [[0, 'higado'], [0.95, 'higado'], [1.45, 'rectoR']],
    golpes: [['r', 'higado', 0.75, 'cuerpo'], ['r', 'cuerpo', 1.75, 'cuerpo']], manos: [2.05, 9], agacha: [[0.2, 2.0, 0.08, 0.10]],
    cam: [[0, 30, 10, 5.4, [0, 1.0, 0], 18, 8, 5.0], [2.3, 14, 6, 4.4, [0, 1.12, -0.05], 8, 5, 4.0]] },
  { id: 'trampa', dur: 4.9, voz: [4.36, 8.25], ritmo: [[0, 0.2], [0.9, 1.0], [1.35, 1.12], [2.4, 2.0], [3.3, 2.72], [3.75, 3.03], [4.9, 3.35]], d: [[0, 'higado'], [1.7, 'higado'], [2.3, 'cross']],
    golpes: [['r', 'higado', 1.0, 'cuerpo'], ['r', 'cross', 3.0, 'cara']], manos: [1.2, 9], agacha: [[0.4, 1.4, 0.08, 0.10]],
    cam: [[0, 16, 6, 4.5, [0, 1.08, 0], 10, 6, 4.3], [2.45, 38, 8, 4.9, [0, 1.16, 0], 28, 7, 4.3]] },
  { id: 'reglas', dur: 5.2, voz: [8.52, 13.17], ritmo: [[0, 0], [5.2, 5.2]], d: [[0, 'lejos'], [1.3, 'lejos'], [1.7, 'medio'], [2.6, 'medio'], [3.0, 'lejos']],
    golpes: [['v', 'jab', 0.95, 'corto'], ['r', 'jab', 2.2, 'guante'], ['v', 'jab', 4.2, 'corto']],
    cam: [[0, 14, 10, 5.6, [0, 1.0, 0], 32, 11, 5.4]] },
  { id: 'uno', dur: 7.0, voz: [13.17, 19.1], ritmo: [[0, 0], [1.5, 1.0], [2.1, 1.38], [2.75, 1.5], [2.75, 0.75], [3.5, 1.32], [4.3, 1.46], [4.9, 2.0], [5.45, 2.62], [7.0, 3.0]], d: [[0, 'codo'], [1.7, 'codo'], [2.15, 'cross']],
    golpes: [['r', 'higado', 1.35, 'codo'], ['r', 'cross', 2.6, 'guante']], codo: [0.55, 1.95], agacha: [[0.7, 1.75, 0.08, 0.10]],
    cam: [[0, 22, 8, 5.0, [0, 1.05, 0], 14, 7, 4.6], [2.75, -14, 6, 4.1, [0, 1.12, -0.10], -8, 5, 3.7], [4.45, 14, 7, 4.8, [0, 1.12, 0], 8, 6, 4.3]] },
  { id: 'dos', dur: 6.9, voz: [19.1, 24.97], ritmo: [[0, 0], [1.0, 0.8], [2.4, 1.85], [2.95, 2.1], [2.95, 0.95], [3.7, 1.55], [4.5, 1.6], [5.4, 1.86], [6.9, 2.2]], d: [[0, 'lejos'], [0.95, 'lejos'], [1.6, 'jabBajo']],
    golpes: [['r', 'jab', 1.56, 'bajo'], ['v', 'jab', 1.85, 'cara']], agacha: [[1.0, 2.6, 0.13, 0.62]],
    cam: [[0, 26, 9, 5.4, [0, 1.02, 0], 18, 8, 5.0], [2.95, 6, 6, 4.6, [0, 1.05, 0.02], 2, 5, 4.3], [4.55, -34, 8, 4.8, [0, 1.08, 0], -26, 7, 4.3]] },
  { id: 'tres', dur: 7.0, voz: [25.08, 30.77], ritmo: [[0, 0], [2.4, 1.2], [3.1, 1.9], [4.2, 2.25], [5.45, 2.8], [6.0, 2.9], [7.0, 3.3]], d: [[0, 'larga'], [2.05, 'larga'], [2.6, 'higado3']],
    golpes: [['v', 'cross', 1.95, 'pasa'], ['r', 'higado', 2.8, 'cuerpo']], agacha: [[1.62, 2.95, 0.25, 0.38]],
    cam: [[0, 24, 8, 5.4, [0, 1.05, 0], 16, 8, 5.1], [2.4, 10, 7, 5.2, [0, 1.05, 0], 14, 7, 4.8], [4.3, 38, 7, 4.5, [0, 1.05, -0.08], 30, 7, 3.9]] },
  { id: 'resumen', dur: 4.5, voz: [30.785, 34.6], ritmo: [[0, 0], [4.5, 4.5]], d: [[0, 'codo'], [0.75, 'codo'], [1.05, 'jab']],
    golpes: [['r', 'higado', 0.55, 'codo'], ['v', 'jab', 1.4, 'cara'], ['v', 'jab', 3.1, 'cara']], codo: [-1, 0.8], agacha: [[-0.2, 0.8, 0.08, 0.10]],
    cam: [[0, 20, 8, 5.2, [0, 1.02, 0], 34, 9, 5.2]] },
  { id: 'pregunta', dur: 4.0, voz: [34.61, 37.36], ritmo: [[0, 0], [4.0, 4.0]], d: [[0, 'recto'], [1.75, 'recto'], [2.2, 'jab']],
    golpes: [['v', 'cuerpo', 1.45, 'cuerpo'], ['v', 'jab', 2.65, 'cara']],
    cam: [[0, 4, 8, 5.2, [0, 1.02, 0], -14, 8, 4.9]] },
  { id: 'cierre', dur: 2.4, voz: null, ritmo: [[0, 4], [2.4, 6.4]], d: [[0, 'lejos']], golpes: [], cam: [[0, 74, 17, 6.4, [0, 1, 0], 76, 17, 6.4]] },
];
let t0 = 0; for (const s of TRAMOS) { s.t = t0; t0 = Math.round((t0 + s.dur) * 1000) / 1000; }
export const DUR = t0;
export { accion, pasadas } from './guion-alto.js';
export const IMP = { jab: 0.32, cross: 0.46, higado: 0.40, cuerpo: 0.38 }, LARGO = { jab: 0.93, cross: 1.15, higado: 1.0, cuerpo: 1.0 };
