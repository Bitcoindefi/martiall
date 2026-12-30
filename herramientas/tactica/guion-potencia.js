// Guion de "De dónde sale la potencia". Cada tramo: dur (segundos), voz [desde, hasta] del audio, golpes [[segundo del impacto, 'todo' | 'brazo', ritmo]]
// y cámaras [desde, giro, altura, distancia, mira, giro final, altura final, distancia final]. ritmo: 1 = velocidad real, 0.3 = lento.
// Los golpes seguidos van cada 1,065 s: es lo que tarda la bolsa en ir y volver, así el puño siempre la encuentra en su lugar.
export const VOZ0 = 0.25;
export const TRAMOS = [
  { id: 'gancho', dur: 4.2, voz: [0.02, 3.8], bolsa: 1, golpes: [[0.75, 'brazo', 1], [1.65, 'brazo', 1], [3.1, 'brazo', 0.45]], cam: [[0, 14, 6, 6.1, [0, 0.95, 0.32], 4, 5, 5.8], [2.1, 10, 9, 3.3, [0, 0.42, -0.1], 2, 8, 3.0]] },
  { id: 'estudio', dur: 4.7, voz: [4.34, 8.7], golpes: [], cam: [[0, 16, 8, 6.9, [0, 0.98, 0.75], -8, 7, 6.6]] },
  { id: 'menor', dur: 4.4, voz: [9.2, 13.25], golpes: [[1.0, 'brazo', 1], [2.75, 'brazo', 1]], cam: [[0, 4, 5, 4.0, [0, 0.98, 0.1], 0, 5, 3.9]] },
  { id: 'mejores', dur: 3.9, voz: [13.48, 16.2], golpes: [[1.0, 'todo', 1], [2.065, 'todo', 1]], cam: [[0, 4, 5, 4.0, [0, 0.98, 0.1], 0, 5, 3.9]] },
  { id: 'pie', dur: 5.0, voz: [16.22, 20.3], golpes: [], cam: [[0, 14, 7, 6.0, [0, 0.95, 0.05], 12, 8, 5.4], [0.95, 14, 13, 2.5, [-0.1, 0.17, -0.34], -14, 11, 2.3]] },
  { id: 'cadera', dur: 4.7, voz: [20.44, 24.12], golpes: [], cam: [[0, 62, 9, 5.6, [0, 0.9, 0], 76, 10, 5.2]] },
  { id: 'puno', dur: 4.0, voz: [24.18, 26.9], bolsa: 1, golpes: [[1.35, 'todo', 0.4], [2.415, 'todo', 1]], cam: [[0, 2, 5, 6.3, [0, 0.95, 0.32], -4, 5, 6.0]] },
  { id: 'error', dur: 6.0, voz: [27.12, 32.0], bolsa: 1, golpes: [[3.55, 'brazo', 0.45], [4.95, 'brazo', 1]], cam: [[0, 10, 12, 2.3, [-0.1, 0.17, -0.22], 2, 10, 2.1], [2.2, 6, 6, 6.3, [0, 0.95, 0.32], -4, 5, 6.0]] },
  { id: 'lentos', dur: 8.8, voz: [32.2, 36.25], bolsa: 1, golpes: [[3.95, 'todo', 0.24], [5.015, 'todo', 0.5], [6.08, 'todo', 0.5], [7.145, 'todo', 0.5], [8.21, 'todo', 0.5]], cam: [[0, 26, 7, 6.2, [0, 0.95, 0.32], 8, 6, 5.9], [4.55, 8, 6, 5.9, [0, 0.95, 0.32], -8, 5, 5.9]] },
  { id: 'fondo', dur: 6.0, voz: [36.33, 37.42], bolsa: 1, golpes: [[1.3, 'todo', 1], [2.365, 'todo', 1], [3.43, 'todo', 1], [4.495, 'todo', 1], [5.56, 'todo', 1]], cam: [[0, 30, 6, 6.6, [0, 0.95, 0.4], 14, 5, 6.2], [2.95, -26, 8, 6.6, [0, 0.95, 0.4], -14, 6, 6.2]] },
  { id: 'cierre', dur: 5.2, voz: [37.8, 41.76], bolsa: 1, golpes: [[1.45, 'todo', 0.4]], cam: [[0, 4, 5, 6.3, [0, 0.95, 0.32], -4, 5, 5.8]] },
];
let t0 = 0; for (const s of TRAMOS) { s.t = t0; t0 = Math.round((t0 + s.dur) * 1000) / 1000; }
export const DUR = t0;
