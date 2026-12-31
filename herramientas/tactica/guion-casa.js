// Guion de "Sin gimnasio": cinco ejercicios en casa y qué golpe mejora cada uno. Cada tramo: dur (segundos), voz [desde, hasta] del audio y tomas.
// toma: { a: segundo del tramo en que empieza, en: 'casa' | 'ring', ej: ejercicio, ritmo: [[segundo del tramo, segundo de la acción], ...], cam: [giro, altura, distancia, mira, giro final, altura final, distancia final],
//         golpes (en el ring): [[movimiento, segundo del tramo en que impacta]] }
export const VOZ0 = 0.25;
export const CICLO = { flexion: 1.6, dominada: 2.4, sentadilla: 1.24, rodillas: 2.0, burpee: 2.6 };
export const TRAMOS = [
  { id: 'gancho', dur: 5.3, voz: [0.04, 5.02], tomas: [
    { a: 0, en: 'casa', ej: 'guardia', ritmo: [[0, 0], [1.3, 1.3]], cam: [30, 7, 7.2, [0, 0.95, 0], 22, 6, 6.6] },
    { a: 1.3, en: 'casa', ej: 'dominada', ritmo: [[1.3, 0.0], [2.95, 1.5]], cam: [48, 4, 7.4, [0, 1.35, 0], 40, 3, 7.0] },
    { a: 2.95, en: 'casa', ej: 'sentadilla', ritmo: [[2.95, 0.1], [5.3, 2.45]], cam: [36, 5, 7.2, [0, 0.95, 0], 26, 5, 6.8] }] },
  { id: 'uno', n: 1, dur: 9.0, voz: [5.22, 13.82], series: '3 × 6', tomas: [
    { a: 0, en: 'casa', ej: 'flexion', ritmo: [[0, 0], [1.6, 1.6], [2.2, 1.75], [3.45, 2.6]], cam: [24, 9, 7.6, [0, 0.42, 0], 16, 8, 7.2] },
    { a: 3.45, en: 'casa', ej: 'flexion', ritmo: [[3.45, 2.6], [4.0, 2.8], [5.0, 3.12], [5.55, 3.4]], cam: [34, 7, 4.4, [0, 0.38, 0.5], 22, 5, 4.1] },
    { a: 5.55, en: 'ring', ej: 'golpe', golpes: [['cross', 6.25], ['cross', 7.315]], ritmo: [[0, 0], [9, 9]], cam: [12, 6, 6.6, [0, 0.98, 0.35], 2, 5, 6.2] },
    { a: 7.55, en: 'casa', ej: 'flexion', ritmo: [[7.55, 0.7], [9.0, 2.3]], cam: [-20, 10, 7.6, [0, 0.2, 0], -10, 8, 7.3] }] },
  { id: 'dos', n: 2, dur: 8.6, voz: [13.92, 22.12], series: '3 × 5', tomas: [
    { a: 0, en: 'casa', ej: 'dominada', ritmo: [[0, 0], [0.9, 0.9], [1.75, 2.35], [2.95, 3.12], [3.3, 3.3], [4.65, 4.45]], cam: [52, 5, 7.6, [0, 1.3, 0], 34, 3, 7.0] },
    { a: 4.65, en: 'ring', ej: 'golpe', golpes: [['jab', 5.2], ['jab', 6.265]], lento: 1, ritmo: [[0, 0], [9, 9]], cam: [20, 7, 6.4, [0, 1.0, 0.3], 10, 6, 6.0] },
    { a: 7.15, en: 'casa', ej: 'dominada', ritmo: [[7.15, 0.0], [8.6, 1.5]], cam: [-40, 6, 7.4, [0, 1.3, 0], -30, 5, 7.2] }] },
  { id: 'tres', n: 3, dur: 9.0, voz: [22.24, 30.76], series: '3 × 8', tomas: [
    { a: 0, en: 'casa', ej: 'sentadilla', ritmo: [[0, 0], [1.24, 1.24], [2.2, 1.84], [2.6, 2.06], [3.3, 2.44], [3.75, 2.5]], cam: [34, 7, 7.4, [0, 0.98, 0], 22, 5, 7.0] },
    { a: 3.75, en: 'casa', ej: 'sentadilla', ritmo: [[3.75, 2.44], [4.9, 2.85], [5.6, 3.05], [6.1, 3.3]], cam: [40, 6, 4.3, [0, 0.5, 0], 30, 5, 4.0] },
    { a: 6.1, en: 'ring', ej: 'golpe', golpes: [['round', 6.95]], ritmo: [[0, 0], [9, 9]], cam: [18, 7, 7.2, [0, 1.0, 0.55], 8, 6, 6.8] },
    { a: 7.6, en: 'casa', ej: 'sentadilla', ritmo: [[7.6, 0.2], [9.0, 1.6]], cam: [-24, 7, 7.8, [0, 0.8, 0], -14, 6, 7.6] }] },
  { id: 'cuatro', n: 4, dur: 7.7, voz: [30.88, 38.08], series: '3 × 8', tomas: [
    { a: 0, en: 'casa', ej: 'rodillas', ritmo: [[0, 1.5], [0.6, 2.0], [1.5, 2.7], [2.7, 3.4], [4.0, 4.2]], cam: [34, 4, 7.6, [0, 1.3, 0], 16, 3, 6.8] },
    { a: 4.0, en: 'ring', ej: 'aguanta', golpes: [['cuerpo', 4.75], ['cuerpo', 5.6]], ritmo: [[0, 0], [9, 9]], cam: [10, 6, 6.2, [0, 1.0, 0.1], 0, 5, 5.7] },
    { a: 6.35, en: 'casa', ej: 'rodillas', ritmo: [[6.35, 0], [7.7, 1.5]], cam: [-20, 4, 7.8, [0, 1.25, 0], -10, 4, 7.6] }] },
  { id: 'cinco', n: 5, dur: 7.4, voz: [38.15, 44.98], series: '3 × 8', tomas: [
    { a: 0, en: 'casa', ej: 'burpee', ritmo: [[0, 1.3], [1.3, 2.6], [1.65, 2.75], [2.05, 3.05], [2.5, 3.35], [3.0, 3.6], [3.4, 4.15], [3.95, 4.55]], cam: [30, 8, 8.0, [0, 0.9, 0], 20, 6, 7.6] },
    { a: 3.95, en: 'ring', ej: 'golpe', golpes: [['jab', 4.3], ['cross', 4.72], ['jab', 5.2], ['cross', 5.62]], ritmo: [[0, 0], [9, 9]], cam: [24, 6, 6.4, [0, 0.98, 0.35], 8, 5, 6.0] },
    { a: 5.9, en: 'casa', ej: 'burpee', ritmo: [[5.9, 0.1], [7.4, 2.1]], cam: [-26, 8, 8.2, [0, 0.72, 0], -16, 7, 8.0] }] },
  { id: 'plan', dur: 3.9, voz: [45.1, 48.42], tomas: [{ a: 0, en: 'casa', ej: 'guardia', ritmo: [[0, 0], [9, 9]], cam: [20, 6, 7.0, [0, 0.95, 0], 14, 6, 6.8] }] },
  { id: 'cierre', dur: 4.9, voz: [48.52, 51.06], tomas: [{ a: 0, en: 'casa', ej: 'flexion', ritmo: [[0, 0.1], [5, 5.1]], cam: [26, 9, 7.6, [0, 0.42, 0], 18, 8, 7.2] }] },
];
let t0 = 0; for (const s of TRAMOS) { s.t = t0; t0 = Math.round((t0 + s.dur) * 1000) / 1000; }
export const DUR = t0;
export const tomaEn = (s, u) => s.tomas.findLast(q => u >= q.a - 1e-6) || s.tomas[0];
export const accion = (R, u) => { let i = R.length - 1; while (i > 0 && u < R[i][0]) i--; if (i === R.length - 1) return R[i][1]; const [a, x] = R[i], [b, y] = R[i + 1]; return x + (y - x) * (u - a) / (b - a); };
// segundos del tramo en que la acción de una toma pasa por un punto del ciclo (para los sonidos y la cuenta)
export const pasadas = (s, q, fase) => { const L = [], C = CICLO[q.ej], fin = (s.tomas[s.tomas.indexOf(q) + 1] || { a: s.dur }).a; if (!C) return L; for (let i = 0; i < q.ritmo.length - 1; i++) { const [a, x] = q.ritmo[i], [b, y] = q.ritmo[i + 1]; for (let k = Math.ceil((x - fase) / C - 1e-9); k * C + fase < y; k++) { const u = a + (k * C + fase - x) / (y - x) * (b - a); if (u >= q.a && u < fin) L.push(u); } } return L; };
