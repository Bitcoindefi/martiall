// Guion de "Cómo ganarle al alto". Cada tramo: dur (segundos), voz [desde, hasta] del audio, ritmo [[segundo del tramo, segundo de la acción], ...]
// (así se hace la cámara lenta; un segundo repetido es un corte), golpes en segundos de la acción y cámaras [desde, giro, altura, distancia, mira, giro final, altura final, distancia final].
// golpes: quien ('v' vos, 'r' rival), mov, t = instante del impacto, da = 'cabeza' | 'corto' (no llega) | 'pasa' (lo esquivan)
export const VOZ0 = 0.25;   // la voz entra un cuarto de segundo después del corte
export const TRAMOS = [
  { id: 'gancho', dur: 3.5, voz: [0.06, 3.0], dist: 'lejos', ritmo: [[0, 0.35], [3.5, 3.85]],
    golpes: [['r', 'jab', 1.0, 'cabeza'], ['v', 'jab', 1.95, 'corto'], ['r', 'jab', 2.95, 'cabeza']],
    cam: [[0, 42, 12, 6.0, [0, 0.98, 0], 24, 9, 5.5]] },
  { id: 'error', dur: 4.6, voz: [3.48, 7.3], dist: 'lejos', ritmo: [[0, 0], [1.6, 1.5], [2.3, 1.56], [2.7, 1.85], [3.3, 2.5], [4.6, 2.58]],
    golpes: [['r', 'jab', 1.5, 'cabeza'], ['v', 'jab', 2.52, 'corto']],
    cam: [[0, 0, 86, 6.2, [0, 0.9, 0], 8, 82, 5.8], [1.25, 24, 10, 5.4, [0, 1.05, 0], 14, 8, 5.1], [2.6, 8, 6, 4.9, [0, 1.12, 0], 4, 5, 4.5]] },
  { id: 'reglas', dur: 6.2, voz: [7.49, 13.0], dist: 'mas', ritmo: [[0, 0], [6.2, 6.2]],
    golpes: [['r', 'jab', 1.25, 'corto'], ['v', 'jab', 2.35, 'corto'], ['r', 'jab', 3.7, 'corto'], ['r', 'cross', 4.15, 'corto'], ['v', 'jab', 5.3, 'corto']],
    cam: [[0, 14, 10, 6.0, [0, 1.0, 0], 34, 12, 5.7], [3.1, 40, 20, 5.8, [0, 0.98, 0], 20, 15, 5.5]] },
  { id: 'uno', dur: 5.4, voz: [13.36, 17.5], dist: 'lejos', ritmo: [[0, 0], [1.6, 1.12], [2.65, 1.3], [2.65, 2.2], [3.4, 2.95], [4.35, 3.08], [5.4, 4.1]],
    golpes: [['r', 'jab', 1.2, 'pasa'], ['r', 'jab', 3.0, 'pasa']], esquivas: [0.82, 2.62],
    cam: [[0, 26, 11, 5.6, [0, 1.0, 0], 20, 14, 5.4], [0.95, 0, 84, 5.4, [0, 1.0, 0], -6, 80, 5.1], [2.65, -36, 9, 5.2, [0, 1.1, 0], -24, 7, 4.8]] },
  { id: 'dos', dur: 5.2, voz: [17.68, 22.1], dist: 'entra', ritmo: [[0, 0], [1.75, 1.75], [2.3, 1.9], [2.3, 2.3], [3.35, 3.15], [4.3, 3.3], [5.2, 4.0]],
    golpes: [['v', 'jab', 1.75, 'cabeza'], ['r', 'cross', 3.25, 'pasa']], agacha: [[2.9, 3.6, 0.10]],
    cam: [[0, 20, 9, 5.7, [0, 1.02, 0], 10, 8, 5.1], [2.3, 0, 80, 5.6, [0, 0.95, 0.2], 6, 74, 5.4], [3.3, 28, 8, 4.7, [0, 1.12, 0.1], 18, 7, 4.4]] },
  { id: 'tres', dur: 8.8, voz: [22.33, 28.4], dist: 'medio', ritmo: [[0, 0.1], [2.3, 1.05], [3.35, 1.55], [4.0, 1.66], [4.6, 1.84], [5.25, 2.15], [6.3, 2.23], [6.3, 0.9], [7.62, 2.22], [8.8, 2.95]],
    golpes: [['r', 'cross', 1.6, 'pasa'], ['v', 'hook', 2.15, 'gancho']], agacha: [[1.32, 1.95, 0.26]],
    cam: [[0, 24, 8, 4.7, [0, 1.12, 0], 16, 8, 4.4], [2.3, 10, 7, 4.9, [0, 1.06, 0], 4, 7, 4.6], [4.35, 212, 30, 4.7, [0.05, 1.05, 0], 204, 26, 4.2], [6.3, 226, 10, 4.9, [0.05, 1.05, 0], 218, 9, 4.6]] },
  { id: 'caida', dur: 5.6, voz: [28.57, 33.2], dist: 'medio', ritmo: [[0, 0], [1.28, 1.28], [1.75, 1.42], [2.7, 2.3], [5.6, 5.2]],
    golpes: [['r', 'cross', 0.72, 'pasa'], ['v', 'hook', 1.25, 'gancho']], agacha: [[0.44, 1.06, 0.26]], cae: 1.3,
    cam: [[0, 214, 12, 5.7, [0, 1.0, 0], 208, 12, 5.3], [1.75, 48, 11, 6.0, [0.1, 0.8, 0.95], 66, 17, 6.4]] },
  { id: 'guardalo', dur: 1.6, voz: [33.35, 34.1], dist: 'medio', ritmo: [[0, 5.2], [1.6, 6.8]], golpes: [], cae: 1.3, cam: [[0, 66, 17, 6.4, [0.1, 0.8, 0.95], 68, 17, 6.4]] },
  { id: 'app', dur: 4.2, voz: [34.29, 36.72], dist: 'medio', ritmo: [[0, 6.8], [4.2, 11]], golpes: [], cae: 1.3, cam: [[0, 68, 17, 6.4, [0.1, 0.8, 0.95], 74, 17, 6.4]] },
  { id: 'cierre', dur: 2.4, voz: null, dist: 'medio', ritmo: [[0, 11], [2.4, 13.4]], golpes: [], cae: 1.3, cam: [[0, 74, 17, 6.4, [0.1, 0.8, 0.95], 76, 17, 6.4]] },
];
let t0 = 0; for (const s of TRAMOS) { s.t = t0; t0 = Math.round((t0 + s.dur) * 1000) / 1000; }
export const DUR = t0;
export const accion = (s, u) => { const R = s.ritmo; let i = R.length - 1; while (i > 0 && u < R[i][0]) i--; if (i === R.length - 1) return R[i][1]; const [a, x] = R[i], [b, y] = R[i + 1]; return x + (y - x) * (u - a) / (b - a); };
// cuándo suena o se ve cada impacto: todos los segundos del tramo en que la acción pasa por ahí
export const pasadas = (s, x) => s.ritmo.slice(0, -1).flatMap(([a, p], i) => { const [b, q] = s.ritmo[i + 1]; return b > a && x >= p && x < q ? [a + (x - p) / (q - p) * (b - a)] : []; });
export const IMP = { jab: 0.32, cross: 0.46, hook: 0.42 }, LARGO = { jab: 0.93, cross: 1.15, hook: 1.0 };
