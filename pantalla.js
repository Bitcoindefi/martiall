// Pantalla encendida: mientras se entrena el teléfono no se bloquea. Un solo pedido (Screen Wake Lock) para toda la app.
// El sistema lo suelta al salir de la app o con poca batería, así que se vuelve a pedir al volver, al tocar y cada 10 segundos.
const MIN = 60e3, UA = navigator.userAgent || '';
const IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
export const instalada = () => { try { return navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; } catch (e) { return false; } };
// Antes de iOS 18.4 el pedido no hace nada en las apps de la pantalla de inicio, aunque en Safari sí (webkit.org/b/254545)
export const iosViejo = () => { const m = IOS && (/OS (\d+)_(\d+)/.exec(UA) || /Version\/(\d+)\.(\d+)/.exec(UA)); return !!m && (+m[1] < 18 || (+m[1] === 18 && +m[2] < 4)); };
export const puede = () => 'wakeLock' in navigator && !(instalada() && iosViejo());
export function estado() {
  if (puede()) return 'No se bloquea mientras entrenás';
  if (instalada() && iosViejo()) return 'Se puede bloquear: actualizá tu iPhone a iOS 18.4 o más nuevo';
  return 'Este navegador no deja mantenerla encendida';
}

// tope(): cuánto puede quedar encendida sin que nadie toque la pantalla, en milisegundos (Infinity entrenando)
let lock = null, pidiendo = false, toque = Date.now(), tope = () => 5 * MIN;
const quiere = () => document.visibilityState === 'visible' && Date.now() - toque < tope();
function suelta() { const l = lock; lock = null; l?.release().catch(() => {}); }
async function pide() {
  if (lock || pidiendo || !navigator.wakeLock) return;
  pidiendo = true;
  try {
    const l = await navigator.wakeLock.request('screen');
    l.addEventListener('release', () => { if (lock === l) lock = null; });
    lock = l;
  } catch (e) {
    // sin gesto del usuario o con poca batería el sistema dice que no: se vuelve a pedir en el próximo toque o en 10 segundos
  }
  pidiendo = false;
  if (!quiere()) suelta();
}
function revisa() { if (quiere()) void pide(); else suelta(); }
export function mantener(f) {
  tope = f;
  const tocada = () => { toque = Date.now(); revisa(); };
  // click además de pointerdown: Safari solo cuenta como gesto el toque terminado
  ['pointerdown', 'click', 'keydown'].forEach(e => document.addEventListener(e, tocada, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) suelta(); else tocada(); });
  setInterval(revisa, 10e3);
  revisa();
}
