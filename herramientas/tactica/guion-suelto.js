// Guion de "Pegá suelto": tensar todo el brazo frena el golpe; se sale suelto y se aprieta recién al llegar.
// Cada tramo: dur (segundos), voz [desde, hasta] del audio, ritmo [[segundo del tramo, segundo de la acción], ...], cámaras [desde, giro, altura, distancia, mira, giro final, altura final, distancia final]
// golpes: [t = segundo de la acción en que llega, 'tenso' | 'suelto', 'cabeza' | 'aire']. rival: si está el gallo adelante.
export const VOZ0 = 0.25, ARCHIVO_VOZ = 'voz-suelto.mp3';
export const IMP = 0.46;                                   // instante del impacto en la animación del directo
export const VEL = { tenso: [0.62, 0.7], suelto: [1.5, 1.25] };   // velocidad de ida y de vuelta (es una ilustración, no una medición)
export const TRAMOS = [
  { id: 'gancho', dur: 3.35, voz: [0, 2.95], rival: 1, ritmo: [[0, 0], [3.35, 3.35]], golpes: [[1.9, 'tenso', 'cabeza']],
    cam: [[0, 38, 8, 5.7, [0, 1.05, 0], 20, 6, 5.0]] },
  { id: 'error', dur: 5.7, voz: [3.1, 8.5], ritmo: [[0, 0], [5.7, 5.7]], golpes: [[4.7, 'tenso', 'aire']],
    cam: [[0, 74, 4, 3.3, [0, 1.22, 0], 62, 4, 3.0], [3.4, 24, 6, 3.9, [0, 1.15, 0.25], 16, 5, 3.6]] },
  { id: 'porque', dur: 7.0, voz: [8.66, 15.4], ritmo: [[0, 0], [7, 7]], golpes: [],
    cam: [[0, 8, 3, 3.1, [0, 1.3, 0.22], -2, 2, 2.9]] },
  { id: 'uno', dur: 5.5, voz: [15.55, 20.75], ritmo: [[0, 0], [5.5, 5.5]], golpes: [],
    cam: [[0, 66, 4, 3.3, [0, 1.2, 0], 74, 4, 3.0], [2.75, 38, 4, 2.7, [0, 1.3, 0.15], 30, 3, 2.4]] },
  { id: 'dos', dur: 5.75, voz: [20.85, 26.3], golpes: [[1.55, 'suelto', 'aire'], [3.0, 'suelto', 'aire']],
    ritmo: [[0, 0], [1.95, 1.95], [1.95, 2.6], [2.35, 2.72], [3.4, 2.80], [4.5, 2.89], [5.05, 3.0], [5.75, 3.25]],
    cam: [[0, 30, 8, 5.4, [0, 0.98, 0.1], 24, 8, 5.2], [1.95, -22, 9, 5.8, [0, 0.92, 0.1], -10, 7, 5.5]] },
  { id: 'tres', dur: 5.3, voz: [26.42, 31.45], rival: 1, golpes: [[1.0, 'suelto', 'cabeza']],
    ritmo: [[0, 0.3], [1.0, 0.72], [2.15, 0.985], [2.3, 1.0], [3.4, 1.05], [4.7, 1.45], [5.3, 1.9]],
    cam: [[0, 18, 5, 5.3, [0, 1.12, 0.06], 8, 4, 4.7]] },
  { id: 'otra', dur: 5.4, voz: [31.53, 34.6], rival: 1, ritmo: [[0, 0], [5.4, 5.4]], golpes: [],
    paneles: { tenso: [[1.95, 'tenso', 'cabeza'], [4.55, 'tenso', 'cabeza']], suelto: [[2.75, 'suelto', 'cabeza'], [4.12, 'suelto', 'cabeza']] }, cam: [[0, 10, 3, 5.2, [0, 1.3, 0.04], 10, 3, 5.2]] },
  { id: 'vos', dur: 4.7, voz: [34.75, 38.85], ritmo: [[0, 0], [4.7, 4.7]], golpes: [[1.5, 'suelto', 'aire'], [2.6, 'suelto', 'aire'], [3.7, 'suelto', 'aire']], cam: [[0, 74, 4, 4, [0, 1, 0], 74, 4, 4]] },
  { id: 'final', dur: 2.85, voz: [38.9, 41.35], rival: 1, golpes: [[1.0, 'suelto', 'cabeza']], ritmo: [[0, 0.55], [1.45, 0.96], [1.6, 1.0], [2.85, 1.7]],
    cam: [[0, 34, 6, 5.7, [0, 1.08, 0.04], 22, 5, 5.1]] },
  { id: 'cierre', dur: 2.9, voz: [41.45, 42.8], ritmo: [[0, 0], [2.9, 2.9]], golpes: [], cam: [[0, 74, 17, 6.4, [0, 0.8, 0], 76, 17, 6.4]] },
];
let t0 = 0; for (const s of TRAMOS) { s.t = t0; t0 = Math.round((t0 + s.dur) * 1000) / 1000; }
export const DUR = t0;
export const accion = (s, u) => { const R = s.ritmo; let i = R.length - 1; while (i > 0 && u < R[i][0]) i--; if (i === R.length - 1) return R[i][1]; const [a, x] = R[i], [b, y] = R[i + 1]; return x + (y - x) * (u - a) / (b - a); };
export const pasadas = (s, x) => s.ritmo.slice(0, -1).flatMap(([a, p], i) => { const [b, q] = s.ritmo[i + 1]; return b > a && x >= p && x < q ? [a + (x - p) / (q - p) * (b - a)] : []; });
// [segundo del video, tipo, dónde] de cada golpe, para las chispas y el sonido
export const llegadas = s => s.paneles ? Object.values(s.paneles).flat() : s.golpes.flatMap(([t, tipo, da]) => pasadas(s, t).map(u => [u, tipo, da]));
// sonidos: [archivo, segundo, volumen, filtro]
export function efectos() {
  const L = [['campana', 0, 0.45]], T = id => TRAMOS.find(s => s.id === id).t; let n = 0;
  for (const s of TRAMOS) for (const [u, tipo, da] of llegadas(s)) { const t = s.t + u, su = tipo === 'suelto'; L.push(['aire', t - 0.16, su ? 0.6 : 0.25]);
    if (da === 'cabeza') { if (su) L.push([`jab-${1 + n++ % 3}`, t - 0.01, 1], ['golpe-1', t - 0.01, 0.9]); else L.push(['jab-2', t - 0.01, 0.35, 'lowpass=f=900,']); } }
  for (const id of ['uno', 'dos', 'tres']) L.push(['tac', T(id) + 0.05, 0.6]);
  return L;
}
