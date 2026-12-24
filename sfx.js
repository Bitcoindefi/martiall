// Efectos de sonido grabados (generados con ElevenLabs, en sfx/). Se bajan una vez y quedan decodificados para toda la app.
// toca() devuelve false si ese sonido todavía no está: quien llama pone entonces su versión sintetizada.
const B = {}, P = {};
export const usos = {};
export const listo = n => !!B[n];
export function carga(AC, nombres) {
  if (!AC) return Promise.resolve();
  for (const n of nombres) if (!B[n] && !P[n]) P[n] = fetch(`sfx/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => new Promise((ok, ko) => AC.decodeAudioData(a, ok, ko))).then(b => { B[n] = b; }).catch(() => {}).finally(() => { delete P[n]; });
  return Promise.all(nombres.map(n => P[n]));
}
// v: volumen, vel: velocidad (cambia el tono), t0: segundos de espera. sale: nodo de salida, si no va directo al parlante
export function toca(AC, n, v = 1, vel = 1, t0 = 0, sale = null) {
  const b = B[n]; if (!b || !AC) return null;
  try { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = vel; g.gain.value = v; s.connect(g).connect(sale || AC.destination); s.start(AC.currentTime + t0); usos[n] = (usos[n] || 0) + 1; return { s, g }; } catch (e) { return null; }
}
