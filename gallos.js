// Los tres gallos del modo Pelea: cada rival sale del luchador de la app (el mismo modelo y el mismo casco de gallo)
// con su casco, su piel, su pantalón, sus guantes y sus proporciones.
// Uso, con el luchador ya armado (casco cargado, guantes puestos) y ANTES de ponerle el material cómic:
//   const deshace = visteGallo(T, c, 'boxeador');  ...  al cerrar la pelea: deshace();
//
// filtros: se aplican una vez al mapa del material con ese nombre, en el orden en que están escritos.
//   Shorts = pantalón (parte del mapa azul original), main = guantes, g* = materiales del casco.
//   Se escriben como los filtros de CSS, pero las cuentas se hacen acá, píxel por píxel,
//   porque el filtro del lienzo (ctx.filter) no existe en los iPhone con Safari anterior al 18.
// piel: multiplica el color del material Skin.
// huesos: [ancho, largo]. El hueso va a lo largo de Y: escala = (ancho, largo, ancho). Los de brazo y pierna
//   se aplican a los dos lados. Cuello y cabeza se compensan para no heredar el ancho del torso.
export const GALLOS = {
  principiante: { esc: 0.95, piel: [1.1, 1.02, 0.98],
    filtros: { Shorts: 'hue-rotate(125deg) saturate(1.4) brightness(1.3)' },
    huesos: { spine_01: [0.9, 1], upperarm: [0.86, 1], thigh: [0.88, 1], neck_01: [1, 1], head: [1.12, 1.08] } },
  boxeador: { esc: 1, piel: [0.55, 0.42, 0.36],
    filtros: { Shorts: 'grayscale(1) brightness(0.35)', main: 'grayscale(1) brightness(0.3)', gred: 'hue-rotate(48deg) saturate(1.3) brightness(1.15)', gtop: 'brightness(0.22)', gneck: 'brightness(0.22)', gbeak: 'brightness(0.8)' },
    huesos: { spine_01: [1.2, 0.97], upperarm: [1.12, 1], thigh: [1.1, 0.96], neck_01: [1.05, 0.85], head: [0.86, 0.98] } },
  muaythai: { esc: 1.04, piel: [0.9, 0.76, 0.6],
    filtros: { Shorts: 'hue-rotate(-105deg) saturate(1.3) brightness(1.2)', main: 'hue-rotate(125deg) brightness(0.8)', gred: 'hue-rotate(125deg) saturate(1.2)', gtop: 'sepia(1) saturate(3) hue-rotate(5deg)', gneck: 'sepia(1) saturate(3) hue-rotate(5deg)' },
    huesos: { spine_01: [0.94, 1.03], upperarm: [0.9, 1.05], thigh: [0.9, 1.07], calf: [1, 1.05], head: [1.04, 0.98] } }
};

// ---------- filtros de color: las mismas matrices que usa CSS ----------
const MATRIZ = {
  brightness: b => [b, 0, 0, 0, b, 0, 0, 0, b],
  saturate: s => [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s],
  grayscale: a => { const g = 1 - Math.min(1, a); return [0.2126 + 0.7874 * g, 0.7152 - 0.7152 * g, 0.0722 - 0.0722 * g, 0.2126 - 0.2126 * g, 0.7152 + 0.2848 * g, 0.0722 - 0.0722 * g, 0.2126 - 0.2126 * g, 0.7152 - 0.7152 * g, 0.0722 + 0.9278 * g]; },
  sepia: a => { const g = 1 - Math.min(1, a); return [0.393 + 0.607 * g, 0.769 - 0.769 * g, 0.189 - 0.189 * g, 0.349 - 0.349 * g, 0.686 + 0.314 * g, 0.168 - 0.168 * g, 0.272 - 0.272 * g, 0.534 - 0.534 * g, 0.131 + 0.869 * g]; },
  'hue-rotate': grados => {
    const r = grados * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928,
      0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.140, 0.072 - c * 0.072 - s * 0.283,
      0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072];
  }
};

// 'hue-rotate(125deg) saturate(1.4)' -> la lista de matrices de 3 por 3, en orden. Un filtro que no se conoce se saltea.
export function matrices(filtro) {
  const lista = [];
  for (const [, nombre, valor] of String(filtro || '').matchAll(/([a-z-]+)\(\s*(-?[\d.]+)(?:deg)?\s*\)/g)) if (MATRIZ[nombre]) lista.push(MATRIZ[nombre](Number(valor)));
  return lista;
}

// Aplica el filtro a los píxeles (RGBA de 0 a 255, se escribe sobre el mismo arreglo). Entre un paso y otro se recorta, como hace CSS.
export function filtraPixeles(datos, filtro) {
  const lista = matrices(filtro);
  if (!lista.length) return datos;
  for (let i = 0; i < datos.length; i += 4) {
    let r = datos[i], g = datos[i + 1], b = datos[i + 2];
    for (const m of lista) {
      const r2 = m[0] * r + m[1] * g + m[2] * b, g2 = m[3] * r + m[4] * g + m[5] * b, b2 = m[6] * r + m[7] * g + m[8] * b;
      r = Math.min(255, Math.max(0, r2)); g = Math.min(255, Math.max(0, g2)); b = Math.min(255, Math.max(0, b2));
    }
    datos[i] = r; datos[i + 1] = g; datos[i + 2] = b;
  }
  return datos;
}

// Las escalas de hueso de un rival, ya resueltas: { nombreDeHueso: [x, y, z] }.
export function escalas(huesos) {
  const H = huesos || {}, [tw, tl] = H.spine_01 || [1, 1], [nw, nl] = H.neck_01 || [1, 1], [hw, hl] = H.head || [1, 1], E = {};
  const pon = (n, w, l) => { E[n] = [w, l, w]; };
  for (const k in H) {
    if (k === 'neck_01' || k === 'head') continue;
    if (/arm|thigh|calf/.test(k)) { pon(k + '_l', ...H[k]); pon(k + '_r', ...H[k]); } else pon(k, ...H[k]);
  }
  pon('neck_01', nw / tw, nl / tl); pon('head', hw / nw, hl / nl);   // cuello y cabeza con su medida propia, sin heredar el torso
  return E;
}

// Copia filtrada de una textura. Si el lienzo no se puede leer, devuelve null y el material queda con su mapa.
function filtra(T, viejo, filtro) {
  try {
    const im = viejo.image, k = document.createElement('canvas'); k.width = im.width; k.height = im.height;
    const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const px = x.getImageData(0, 0, k.width, k.height); filtraPixeles(px.data, filtro); x.putImageData(px, 0, 0);
    const t = new T.CanvasTexture(k); t.flipY = viejo.flipY; t.colorSpace = viejo.colorSpace; t.wrapS = viejo.wrapS; t.wrapT = viejo.wrapT; t.needsUpdate = true;
    return t;
  } catch (e) { return null; }
}

// Viste al luchador c (el que devuelve createCoach) como el rival id. Devuelve la función que lo deja como estaba.
// Las texturas filtradas se guardan en cache: la segunda pelea contra el mismo rival no vuelve a hacer las cuentas.
export function visteGallo(T, c, id, cache = new Map()) {
  const G = GALLOS[id]; if (!G) return () => {};
  const vuelta = [], mats = new Set(), B = {};
  c.root.traverse(o => { if (o.isBone) B[o.name] = o; if (o.isMesh) for (const m of [].concat(o.material)) mats.add(m); });
  for (const m of mats) {
    const n = m.name || '';
    if (n === 'Skin' && m.color) { const c0 = m.color.clone(); vuelta.push(() => m.color.copy(c0)); m.color.multiply(new T.Color(...G.piel)); }
    if (G.filtros[n] && m.map && m.map.image) {
      const clave = id + ' ' + n, m0 = m.map; let t = cache.get(clave);
      if (t === undefined) { t = filtra(T, m0, G.filtros[n]); cache.set(clave, t); }
      if (t) { vuelta.push(() => { m.map = m0; }); m.map = t; }
    }
  }
  const E = escalas(G.huesos);
  for (const n in E) { const b = B[n]; if (!b) continue; const s0 = b.scale.clone(); vuelta.push(() => b.scale.copy(s0)); b.scale.set(...E[n]); }
  return () => { for (let i = vuelta.length; i--;) vuelta[i](); };
}
