// Pantalla encendida: mientras se entrena el teléfono no se bloquea. Un solo pedido (Screen Wake Lock) para toda la app.
// El sistema lo suelta al salir de la app o con poca batería, así que se vuelve a pedir al volver, al tocar y cada 10 segundos.
const MIN = 60e3, UA = navigator.userAgent || '';
const IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
export const instalada = () => { try { return navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; } catch (e) { return false; } };
// Antes de iOS 18.4 el pedido no hace nada en las apps de la pantalla de inicio, aunque en Safari sí (webkit.org/b/254545)
export const iosViejo = () => { const m = IOS && (/OS (\d+)_(\d+)/.exec(UA) || /Version\/(\d+)\.(\d+)/.exec(UA)); return !!m && (+m[1] < 18 || (+m[1] === 18 && +m[2] < 4)); };
export const puede = () => 'wakeLock' in navigator && !(instalada() && iosViejo());

// tope(): cuánto puede quedar encendida sin que nadie toque la pantalla, en milisegundos (Infinity entrenando)
let lock = null, pidiendo = false, toque = Date.now(), tope = () => 5 * MIN;
const quiere = () => document.visibilityState === 'visible' && Date.now() - toque < tope();
async function revisa() {
  if (!quiere()) { const l = lock; lock = null; if (l) l.release().catch(() => {}); return; }
  if (lock || pidiendo || !navigator.wakeLock) return;
  pidiendo = true;
  try { const l = await navigator.wakeLock.request('screen'); lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); if (!quiere()) revisa(); }
  catch (e) {} finally { pidiendo = false; }
}
export function mantener(f) {
  tope = f; const t = () => { toque = Date.now(); revisa(); };
  // click además de pointerdown: Safari solo cuenta como gesto el toque terminado
  ['pointerdown', 'click', 'keydown'].forEach(e => document.addEventListener(e, t, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) toque = Date.now(); revisa(); });
  setInterval(revisa, 10e3); revisa();
}
