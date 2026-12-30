// De la postura (MediaPipe) a gestos de boxeo: jab, directo, esquive, cubrirse y guardia. Sin DOM: se prueba con node.
// l: puntos de la imagen (0 a 1). w: los mismos en metros (con profundidad), sirven cuando el puño viene hacia la cámara.
const D2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), D3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), cl = x => Math.max(0, Math.min(1, x));
export function crearGestos({ zurdo = false, suave = false } = {}) {
  const A = { l: { on: false, e: 0, lista: 0, b: null }, r: { on: false, e: 0, lista: 0, b: null } }, I = { l: [11, 13, 15], r: [12, 14, 16] };
  let B = null, G = null, tPrev = 0, desvio = 0, listo = 0, ult = { t: -9, mano: '' };
  const U = suave ? { lat: 0.18, baja: 0.18, sube: 0.08 } : { lat: 0.26, baja: 0.27, sube: 0.1 };
  let fijo = false;
  return {
    get base() { return B; },
    // mientras viene un ataque el centro no se mueve: si esquivás temprano y aguantás ahí, sigue contando como esquiva
    fija(v) { fijo = !!v; },
    lee(l, w, W, H, t) {
      const no = { ok: false, esquiva: false, izq: false, der: false, abajo: false, cubre: false, guardia: false, golpes: [], dx: 0, dy: 0, listo: 0, ext: [0, 0] }; if (!l) { tPrev = t; return no; }
      const P = i => [l[i].x * W, l[i].y * H], v = i => l[i].visibility ?? 1, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (Math.min(v(0), v(11), v(12)) < 0.5 || Math.max(v(23), v(24)) < 0.35) { tPrev = t; return no; }
      const n = P(0), s = m(P(11), P(12)), h = m(P(23), P(24)), T0 = Math.max(20, D2(s, h)), dt = Math.max(1e-3, Math.min(0.25, t - tPrev)); tPrev = t;
      const T = B ? B.T : T0, mano = k => { const p = P(I[k][2]), d = D2(p, n) / T; return { d, y: (p[1] - n[1]) / T, vis: v(I[k][2]) }; }, L = mano('l'), R = mano('r');
      // cada persona tiene su guardia: la que mostró al calibrar mueve los límites de 'manos arriba' y de 'cubierto' (los guantes suben desde ahí hasta la cara)
      const gy = B ? Math.max(0.62, B.gy + 0.2) : 0.85, gd = B ? Math.max(0.95, B.gd + 0.2) : 1.1, gt = B ? Math.max(0.2, Math.min(0.3, B.gy * 0.65)) : 0.2;
      const arriba = q => q.y < gy && q.d < gd, tapa = q => q.y < gt && q.d < 0.55, guardia = arriba(L) && arriba(R), cubre = tapa(L) && tapa(R);
      // calibración: un segundo quieto en guardia fija dónde está tu cabeza y tu tamaño en el cuadro
      if (!B) { listo = guardia ? listo + dt : Math.max(0, listo - dt); if (guardia) { const y = (L.y + R.y) / 2, d = Math.max(L.d, R.d), k = G ? 1 - Math.exp(-dt / 0.3) : 1; G = G || { y, d }; G.y += (y - G.y) * k; G.d += (d - G.d) * k; }
        if (listo >= 1.1) B = { T: T0, x: n[0], y: n[1], q: (n[0] - h[0]) / T0, gy: G.y, gd: G.d }; return { ...no, ok: true, guardia, cubre, listo: cl(listo / 1.1) }; }
      const dx = (n[0] - B.x) / B.T, dy = (n[1] - B.y) / B.T, incl = (n[0] - h[0]) / B.T - B.q, abajo = dy > U.baja, lateral = Math.abs(incl) > U.lat || Math.abs(dx) > U.lat * 1.7, esquiva = lateral || abajo;
      // la cámara te mira de frente y la imagen llega sin espejar: tu izquierda queda a la derecha del cuadro
      const hacia = lateral ? Math.sign(Math.abs(incl) / U.lat > Math.abs(dx) / (U.lat * 1.7) ? incl : dx) : 0, izq = hacia > 0, der = hacia < 0;
      desvio = esquiva && !fijo ? desvio + dt : 0; const k = 1 - Math.exp(-dt / (!esquiva ? 1.6 : desvio > 1.3 ? 0.35 : 1e9));   // el centro te sigue despacio si te movés por el cuarto
      B.x += (n[0] - B.x) * k; B.y += (n[1] - B.y) * k; B.q += ((n[0] - h[0]) / B.T - B.q) * k; if (!esquiva) B.T += (T0 - B.T) * k * 0.5;
      // golpe: el brazo se estira rápido respecto de cómo lo tenés en guardia (cada persona y cada ángulo de cámara tienen su guardia)
      const cand = [], ext = [];
      for (const c of ['l', 'r']) {
        const a = A[c], [i, j, q] = I[c], vis = Math.min(v(j), v(q)), e3 = w ? D3(w[i], w[q]) / (D3(w[i], w[j]) + D3(w[j], w[q]) + 1e-6) : 0, e2 = D2(P(i), P(q)) / (B.T * 1.12), e = Math.max(e3, Math.min(1, e2)), vel = (e - a.e) / dt; ext.push(e);
        a.v = Math.max(vel, (a.v || 0) * Math.exp(-dt / 0.12)); a.e = e; if (a.b == null) a.b = Math.min(e, 0.8);
        const sube = e - a.b; a.tf = sube < 0.04 ? 0 : (a.tf || 0) + dt;
        if (Math.abs(vel) < 0.5 && (sube < 0.04 || a.tf > 1.2)) a.b = Math.min(0.8, a.b + (e - a.b) * (1 - Math.exp(-dt / 0.6)));
        if (sube < 0.04) { a.on = true; a.lista = t; }
        else if (a.on && sube >= U.sube && e >= 0.8) { a.on = false; const alt = (P(q)[1] - P(i)[1]) / B.T;
          if (vis >= 0.65 && a.v >= 0.5 && alt < 0.42 && alt > -0.75 && t - a.lista < 0.5) { const o = c === 'l' ? R : L, otra = arriba(o), rap = cl((a.v - 0.6) / 2.6), lin = cl(1 - Math.abs(alt + 0.08) / 0.5), adel = zurdo ? 'r' : 'l';
            cand.push({ mano: c, tipo: c === adel ? 'jab' : 'cross', otra, q: cl(0.4 * (otra ? 1 : 0.15) + 0.35 * rap + 0.25 * lin), vis: +vis.toFixed(2), vel: +a.v.toFixed(2) }); } }
      }
      // cuando un brazo queda tapado por el cuerpo la cámara lo inventa: dos golpes casi juntos de manos distintas son uno solo
      cand.sort((x, y) => y.vis - x.vis); const golpes = cand.slice(0, 1).filter(x => t - ult.t > 0.2 || x.mano === ult.mano || x.vis >= 0.85); if (golpes[0]) ult = { t, mano: golpes[0].mano };
      return { ok: true, esquiva, izq, der, abajo, lado: Math.sign(incl || dx), cubre, guardia, golpes, dx, dy, listo: 1, ext };
    }
  };
}
