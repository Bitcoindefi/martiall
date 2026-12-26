// Material cómic compartido para los personajes y escenarios 3D: sombra en dos tonos (violeta, nunca negra),
// trama de puntos en la franja entre luz y sombra, luz de borde cian y rosa, y contorno de tinta.
// No conoce el DOM ni la pelea. Se le pasa three (T) y devuelve cómo vestir un modelo y cómo sacarle el traje:
//   const K = createComic(T); const v = K.viste(modelo.root); ... K.luz(cam, pixelRatio) antes de cada dibujo ... v.quita()
// Costo: un material Lambert con unas cuentas de más por píxel, y una segunda pasada del personaje para la tinta.
// Si el teléfono no da, v.sinTinta() saca la segunda pasada y v.quita() vuelve al material con que vino el modelo.

const TONO = `
  {
    vec3 n = normalize(normal);
    float ndl = dot(n, uComicL) * 0.5 + 0.5;
    // trama a 45 grados en píxeles de pantalla: los puntos crecen hacia la sombra
    vec2 p = mat2(0.707, -0.707, 0.707, 0.707) * gl_FragCoord.xy / uComicDot;
    float d = length(fract(p) - 0.5);
    float franja = clamp((ndl - 0.36) / 0.26, 0.0, 1.0);
    float luz = 1.0 - step(d, (1.0 - franja) * 0.74);
    // rayado fino en lo más oscuro
    float raya = step(ndl, 0.2) * step(0.62, fract((gl_FragCoord.x + gl_FragCoord.y) / (uComicDot * 1.1)));
    vec3 base = diffuseColor.rgb;
    float gris = dot(base, vec3(0.3, 0.6, 0.1));
    base = clamp(mix(vec3(gris), base, 1.5) * 1.12, 0.0, 1.0);
    vec3 sombra = base * vec3(0.66, 0.5, 0.95) + vec3(0.05, 0.0, 0.12);
    vec3 c = mix(sombra, base * 1.08, luz);
    c = mix(c, sombra * vec3(0.55, 0.4, 0.8), raya);
    float borde = 1.0 - max(n.z, 0.0);
    c = mix(c, vec3(0.0, 0.9, 1.0), step(0.7, borde) * step(0.25, n.x) * 0.9 * uComicBorde);
    c = mix(c, vec3(1.0, 0.16, 0.43), step(0.76, borde) * step(0.3, -n.x) * 0.85 * uComicBorde);
    // el golpe que entra enciende al personaje un instante
    c = mix(c, vec3(1.0, 0.96, 0.62), uComicGolpe * 0.75);
    outgoingLight = c;
  }
  #include <opaque_fragment>`;

export function createComic(T, { punto = 5, tinta = '#07040d' } = {}) {
  const U = { uComicL: { value: new T.Vector3(0, 0, 1) }, uComicDot: { value: punto }, uComicGolpe: { value: 0 } };
  const LUZ = new T.Vector3(-0.55, 0.65, 0.5).normalize();

  // el color: mismo mapa y mismo tinte que traía el material del modelo
  function tono(viejo, { borde = 1 } = {}) {
    const m = new T.MeshLambertMaterial({ map: viejo.map || null, color: viejo.color ? viejo.color.clone() : 0xffffff, side: viejo.side });
    m.name = (viejo.name || '') + ' comic';
    m.toneMapped = false;   // el cómic va a todo color: sin la curva de cine del resto de la escena
    if (viejo.alphaTest) m.alphaTest = viejo.alphaTest;
    if (viejo.vertexColors) m.vertexColors = true;
    // los retoques que ya traía el material (el color de la tela, el revés del pantalón) se conservan
    const previo = viejo.onBeforeCompile, clave = viejo.customProgramCacheKey ? viejo.customProgramCacheKey() : '';
    m.onBeforeCompile = (sh, r) => {
      if (previo) try { previo.call(viejo, sh, r); } catch (e) { /* un retoque pensado para otro material no frena el cómic */ }
      sh.uniforms.uComicL = U.uComicL; sh.uniforms.uComicDot = U.uComicDot; sh.uniforms.uComicGolpe = U.uComicGolpe; sh.uniforms.uComicBorde = { value: borde };
      sh.fragmentShader = 'uniform vec3 uComicL; uniform float uComicDot, uComicBorde, uComicGolpe;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', TONO);
    };
    m.customProgramCacheKey = () => 'comic' + borde + clave;
    return m;
  }

  // la tinta: la misma malla, dada vuelta y un poco inflada, con el grosor que tiembla como un trazo a mano
  function trazo(ancho) {
    const m = new T.MeshBasicMaterial({ color: tinta, side: T.BackSide == null ? 1 : T.BackSide });   // 1 = BackSide, por si la versión liviana de three no lo exporta
    m.toneMapped = false;
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>\n transformed += normalize(normal) * ${ancho.toFixed(4)} * (0.75 + 0.5 * sin(position.y * 23.0 + position.x * 17.0));`);
    };
    m.customProgramCacheKey = () => 'tinta' + ancho.toFixed(4);
    return m;
  }

  // Viste un modelo. ancho: grosor de la tinta en metros (0 = sin tinta). Los escenarios van sin tinta ni luz de borde.
  function viste(root, { ancho = 0.011, borde = 1 } = {}) {
    const mallas = []; // las sombras de contacto y cualquier otra malla transparente o sin luz quedan como están
    const propia = m => [].concat(m).every(x => !x.transparent && !x.isMeshBasicMaterial);
    root.traverse(o => { if (o.isMesh && !o.userData.comicTinta && !o.userData.comic && propia(o.material)) mallas.push(o); });
    const antes = [], tintas = [], hechos = new Map();
    const cambia = v => { if (!hechos.has(v)) hechos.set(v, tono(v, { borde })); return hechos.get(v); };
    for (const o of mallas) {
      antes.push([o, o.material]); o.userData.comic = true;
      o.material = Array.isArray(o.material) ? o.material.map(cambia) : cambia(o.material);
      if (!ancho || o.visible === false || !o.geometry.attributes.normal || o.geometry.attributes.position.count < 12) continue;   // las partes vacías del modelo no llevan tinta
      const k = o.isSkinnedMesh ? new T.SkinnedMesh(o.geometry, trazo(ancho)) : new T.Mesh(o.geometry, trazo(ancho));
      if (o.isSkinnedMesh) k.bind(o.skeleton, o.bindMatrix);
      k.userData.comicTinta = true; k.frustumCulled = false; k.castShadow = false; k.receiveShadow = false;
      k.position.copy(o.position); k.quaternion.copy(o.quaternion); k.scale.copy(o.scale);
      o.parent.add(k); tintas.push(k);
    }
    const sinTinta = () => { for (const k of tintas.splice(0)) { k.parent && k.parent.remove(k); k.material.dispose(); } };
    return {
      get tinta() { return tintas.length > 0; },
      sinTinta,
      quita() { sinTinta(); for (const [o, m] of antes.splice(0)) { o.material = m; o.userData.comic = false; } hechos.forEach(m => m.dispose()); hechos.clear(); }
    };
  }

  // Antes de dibujar: la luz del cómic sigue a la cámara (el sombreado se hace en espacio de vista) y el punto mide lo mismo en cualquier pantalla.
  function luz(cam, pr = 1) {
    U.uComicL.value.copy(LUZ).transformDirection(cam.matrixWorldInverse);
    U.uComicDot.value = punto * pr;
  }

  // k de 0 a 1: cuánto se enciende el personaje con el golpe. Quien lo usa lo va bajando.
  function destello(k) { U.uComicGolpe.value = Math.max(0, Math.min(1, k)); }

  return { viste, luz, destello };
}

// Cuida el ritmo: si los cuadros vienen lentos, primero se saca la tinta y, si sigue lento, se vuelve al material de siempre.
// lento: milisegundos por cuadro que ya se consideran lentos; cuadros: cuántos se promedian antes de decidir.
export function cuidaRitmo(traje, { lento = 42, cuadros = 90 } = {}) {
  let n = 0, suma = 0, paso = 0;
  return dt => {
    if (paso > 1 || dt <= 0 || dt > 0.5) return paso;   // una pausa larga no cuenta como cuadro lento
    suma += dt * 1000; n++;
    if (n < cuadros) return paso;
    const medio = suma / n; n = 0; suma = 0;
    if (medio > lento) { paso++; if (paso === 1 && traje.tinta) traje.sinTinta(); else { paso = 2; traje.quita(); } }
    return paso;
  };
}
