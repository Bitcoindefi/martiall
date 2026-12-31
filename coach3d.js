// El coach 3D: carga el personaje, lo viste y lo mueve. Lo usan la muestra 3D y la app.
// Cuerpo y texturas base: MakeHuman (CC0). Cabeza, ojos y cejas: Universal Base Characters de Quaternius (CC0). Animaciones: Mesh2Motion / Quaternius (CC0). Guante: Incg5764 (CC-BY 4.0).
// Mocap: CMU Graphics Lab. Poses de mano: Handy.js (MIT).
export const FACES = [10];
export const CASCOS_N = 10;
const FINGERS = [['thumb', 1], ['index', 5], ['middle', 10], ['ring', 15], ['pinky', 20]];
const SIDES = [['l', 'Left'], ['r', 'Right']];

const MENTON = [0.40, 0.14, 0.03]; // cuello adelante, hombros arriba, cabeza abajo (radianes)
const TONO = [0.24, 0.12]; // cuánto baja la cara y cuánto más la frente
const SKIN_LIFT = [1.60, 2.18, 3.25], HEAD_LIFT = [1.26, 1.28, 1.54]; // de la textura del cuerpo al tono base de la cara, y la cara al brillo del cuerpo
export async function createCoach(T, { base = './3d/', gear = 'box', face = 10, dir: folder = 'coach', clips: clipNames = ['fighting-idle'] } = {}) {
  const loader = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder), load = u => new Promise((ok, ko) => loader.load(base + u, ok, undefined, ko));
  const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = v3(0, 1, 0), quat = () => new T.Quaternion();
  const json = async u => (await fetch(base + u)).json();
  const [g, gl, HP] = await Promise.all([load(folder + '/coach.gltf'), load('glove/glove.gltf'), json('hands/poses.json')]);
  const root = g.scene, part = {}; let skel = null;
  root.traverse(o => { if (!o.isMesh) return; part[o.name] = o; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; skel = o.skeleton || skel; });
  // el revés de la tela no recibe el contraluz: queda azul oscuro y no brilla por dentro
  if (part.Shorts) { const m = part.Shorts.material; m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'if (!gl_FrontFacing) outgoingLight = diffuseColor.rgb * 0.16;\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'short'; }
  // el pelo no tira sombra: si no, la cara queda a oscuras bajo las luces del ring
  for (const n in part) if (/^(Brows|Lashes|Eyes|Hair|Band|Cap)_/.test(n)) part[n].castShadow = false;
  root.updateMatrixWorld(true);
  const B = Object.fromEntries(skel.bones.map(b => [b.name, b])), bone = n => B[n], wpos = b => v3().setFromMatrixPosition(b.matrixWorld), wq = b => b.getWorldQuaternion(quat());
  const REST = new Map(skel.bones.map(b => [b, b.quaternion.clone()])), REST_PEL = bone('pelvis').position.clone();
  const setWorld = (b, q) => { const p = wq(b.parent).invert(); b.quaternion.copy(p.multiply(q)).normalize(); b.updateMatrixWorld(true); };
  const aimDir = (name, child, dir) => { const b = bone(name); b.updateMatrixWorld(true); const from = wpos(bone(child)).sub(wpos(b)).normalize(); setWorld(b, quat().setFromUnitVectors(from, dir.clone().normalize()).multiply(wq(b))); };
  const toRest = () => { skel.bones.forEach(b => b.quaternion.copy(REST.get(b))); bone('pelvis').position.copy(REST_PEL); root.updateMatrixWorld(true); };

  // ---------- Medidas en reposo ----------
  const dir = (a, b) => wpos(bone(b)).sub(wpos(bone(a))).normalize(), RESTW = { F: v3(0, 0, 1), q: new Map(skel.bones.map(b => [b.name, wq(b)])),
    pel: [dir('pelvis', 'spine_01'), dir('thigh_r', 'thigh_l')], chest: [dir('spine_03', 'neck_01'), dir('upperarm_r', 'upperarm_l')],
    legLen: wpos(bone('thigh_l')).distanceTo(wpos(bone('calf_l'))) + wpos(bone('calf_l')).distanceTo(wpos(bone('foot_l'))),
    armLen: wpos(bone('upperarm_l')).distanceTo(wpos(bone('lowerarm_l'))) + wpos(bone('lowerarm_l')).distanceTo(wpos(bone('hand_l'))) };
  for (const [s] of SIDES) { RESTW['arm' + s] = dir('upperarm_' + s, 'lowerarm_' + s); RESTW['leg' + s] = dir('thigh_' + s, 'calf_' + s); RESTW['lo' + s] = dir('lowerarm_' + s, 'hand_' + s); RESTW['ht' + s] = dir('hand_' + s, 'thumb_01_' + s); }
  // puntos de la suela en el marco del pie: con ellos el pie apoya de verdad en la lona
  const SOLE = {}; for (const [s] of SIDES) { const a = wpos(bone('foot_' + s)), b = wpos(bone('ball_' + s)), t = wpos(bone('ball_leaf_' + s)); SOLE[s] = [['foot_' + s, v3(a.x, 0.002, a.z - 0.045)], ['ball_' + s, v3(b.x, 0.002, b.z)], ['ball_' + s, v3(t.x, 0.006, t.z)]].map(([n, p]) => [bone(n), bone(n).worldToLocal(p)]); }
  const soleY = s => Math.min(...SOLE[s].map(([b, p]) => b.localToWorld(p.clone()).y));

  // ---------- Manos ----------
  const basisOf = (y, a) => { y = y.clone().normalize(); a = a.clone().sub(y.clone().multiplyScalar(a.dot(y))).normalize(); return new T.Matrix4().makeBasis(y, a, v3().crossVectors(y, a)); };
  const FREST = {}, FPOSE = { fist: {}, open: {} }, fingerBones = s => skel.bones.filter(b => /^(thumb|index|middle|ring|pinky)_0[123]_/.test(b.name) && b.name.endsWith('_' + s));
  for (const kind of ['fist', 'open']) for (const [s] of SIDES) {   // la pose grabada se calcula una vez y queda en ejes locales de cada falange
    const P = HP[kind][s], pv = i => v3(...P[i]), hw = wpos(bone('hand_' + s));
    const M = basisOf(wpos(bone('middle_01_' + s)).sub(hw), wpos(bone('pinky_01_' + s)).sub(wpos(bone('index_01_' + s)))).multiply(basisOf(pv(11).sub(pv(0)), pv(21).sub(pv(6))).transpose());
    for (const [f, k] of FINGERS) { const js = f === 'thumb' ? [k, k + 1, k + 2, k + 3] : [k + 1, k + 2, k + 3, k + 4]; for (let n = 1; n <= 3; n++) aimDir(`${f}_0${n}_${s}`, n < 3 ? `${f}_0${n + 1}_${s}` : `${f}_04_leaf_${s}`, pv(js[n]).sub(pv(js[n - 1])).transformDirection(M)); }
    for (const b of fingerBones(s)) FPOSE[kind][b.name] = b.quaternion.clone();
    toRest();
  }
  // Puño de pelea: los cuatro dedos enrollados contra la palma, nudillos en línea y el pulgar cruzado por fuera sobre índice y mayor
  const FIST = { flex: { index: [86, 110, 66], middle: [88, 109, 62], ring: [88, 107, 57], pinky: [90, 108, 60] }, tilt: { index: 0.10, middle: 0.02, ring: -0.07, pinky: -0.15 }, thumb: { ip: [0.45, 0.0165, -0.012], tip: [0.55, 0.0155, 0.004], pole: [-1, 0.9, 0.1] } };
  for (const [s] of SIDES) {
    const J = n => wpos(bone(`${n}_${s}`)), hw = J('hand'), k0 = J('middle_01'), u = k0.clone().sub(hw).normalize(), a = J('pinky_01').sub(J('index_01')); a.addScaledVector(u, -a.dot(u)).normalize();
    const n = v3().crossVectors(u, a); for (const b of fingerBones(s)) b.quaternion.copy(FPOSE.fist[b.name]); root.updateMatrixWorld(true); if (n.dot(J('middle_02').sub(k0)) < 0) n.negate(); toRest();
    for (const f in FIST.flex) { let th = 0; FIST.flex[f].forEach((d, i) => { th += d * Math.PI / 180; aimDir(`${f}_0${i + 1}_${s}`, i < 2 ? `${f}_0${i + 2}_${s}` : `${f}_04_leaf_${s}`, u.clone().multiplyScalar(Math.cos(th)).addScaledVector(n, Math.sin(th)).addScaledVector(a, FIST.tilt[f] * Math.abs(Math.sin(Math.min(th, Math.PI / 2))))); }); }
    root.updateMatrixWorld(true);
    const on = (f, [k, out, back]) => J(f + '_02').lerp(J(f + '_03'), k).addScaledVector(n, out).addScaledVector(u, back), C = J('thumb_01'), A = J('thumb_02'), Bj = J('thumb_03'), Tj = J('thumb_04_leaf'), la = C.distanceTo(A), lb = A.distanceTo(Bj);
    const ip = on('index', FIST.thumb.ip), tip = on('middle', FIST.thumb.tip), v = ip.clone().sub(C), D = Math.min(v.length(), (la + lb) * 0.995); v.normalize();
    const pole = a.clone().multiplyScalar(FIST.thumb.pole[0]).addScaledVector(n, FIST.thumb.pole[1]).addScaledVector(u, FIST.thumb.pole[2]); pole.addScaledVector(v, -pole.dot(v)).normalize();
    const x = (la * la - lb * lb + D * D) / (2 * D), y = Math.sqrt(Math.max(0, la * la - x * x)), mcp = C.clone().addScaledVector(v, x).addScaledVector(pole, y);
    aimDir('thumb_01_' + s, 'thumb_02_' + s, mcp.clone().sub(C)); aimDir('thumb_02_' + s, 'thumb_03_' + s, C.clone().addScaledVector(v, D).sub(J('thumb_02'))); aimDir('thumb_03_' + s, 'thumb_04_leaf_' + s, tip.sub(J('thumb_03')));
    for (const b of fingerBones(s)) FPOSE.fist[b.name] = b.quaternion.clone();
    toRest();
  }
  let HAND = 'fist', GEAR = gear;
  const handPose = () => { const P = FPOSE[HAND]; for (const n in P) B[n].quaternion.copy(P[n]); };

  // ---------- Guantes ----------
  const GLOVES = { box: [], mma: [] };
  const attachFrame = (h, obj, X, Y, Z, pos, k = 1, mirror = false) => { const M = new T.Matrix4().makeBasis(X, Y, Z).scale(v3(mirror ? -k : k, k, k)).setPosition(pos), loc = new T.Matrix4().copy(h.matrixWorld).invert().multiply(M), inner = new T.Group(); inner.add(obj); loc.decompose(inner.position, inner.quaternion, inner.scale); h.add(inner); return inner; };
  { const src = gl.scene; src.updateMatrixWorld(true); const gb = new T.Box3().setFromObject(src), gc = gb.getCenter(v3()), gs = gb.getSize(v3());
    for (const [s] of SIDES) { const h = bone('hand_' + s), hw = wpos(h), kw = wpos(bone('middle_02_' + s)), Y = kw.clone().sub(hw).normalize(), Z0 = wpos(bone('thumb_01_' + s)).sub(hw), Z = Z0.sub(Y.clone().multiplyScalar(Z0.dot(Y))).normalize(), X = v3().crossVectors(Y, Z), c = src.clone(true);
      c.position.set(-gc.x, -gb.min.y, -gc.z); c.traverse(o => { if (o.isMesh) { o.castShadow = true; o.name = 'Glove_' + s; o.material = o.material.clone(); o.material.roughness = 0.38; if (o.material.normalMap) o.material.normalScale.set(0.8, 0.8); } });
      GLOVES.box.push(attachFrame(h, c, X, Y, Z, hw.clone().addScaledVector(Y, -0.092), 0.285 / gs.y, s === 'r')); } }
  function setGear(k) { GEAR = k; const box = k === 'box';
    GLOVES.box.forEach(o => { o.visible = box; }); part.Hands.visible = !box;   // con guantes la mano no se dibuja: no puede asomar
    for (const [s] of SIDES) { part['Wrap_' + s].visible = box; part['HandWrap_' + s].visible = k === 'wraps'; } }
  // cada rostro trae su cabeza, ojos, cejas, pelo y cinta: 'Head_1', 'Hair_1', ...
  let FACE = face, band = true, mask = 0, want = 0; const CASCOS = {};
  // frente: la cabeza trae su tono por vértice: el cuello empata con el cuerpo y no se toca; de la mandíbula para arriba baja un poco, y más en la frente, que con las luces del ring se quemaba
  function tonoCara(h) { const sube = (y, a, b) => { const x = Math.min(1, Math.max(0, (y - a) / (b - a))); return x * x * (3 - 2 * x); }; const c = h.geometry.attributes.color, p = h.geometry.attributes.position; if (!c) return; for (let i = 0; i < c.count; i++) { const y = p.getY(i), w = 1 - TONO[0] * sube(y, 1.565, 1.62) - TONO[1] * sube(y, 1.65, 1.70); c.setXYZ(i, c.getX(i) * w, c.getY(i) * w, c.getZ(i) * w); } c.needsUpdate = true; }
  function setFace(k) { FACE = +k; for (const n in part) { const m = /^(Head|Eyes|Brows|Lashes|Hair|Bun|Band|Cap)_(\d+)$/.exec(n); if (m) part[n].visible = +m[2] === FACE && (m[1] !== 'Band' || band) && !mask; }
    for (const k in CASCOS) CASCOS[k].forEach?.(o => { o.visible = +k === mask; });
    const h = part['Head_' + FACE]; if (h && part.Body) part.Body.material.color.copy(h.material.userData.tone ??= h.material.color.clone()).multiply(new T.Color(...SKIN_LIFT)); if (h && !h.material.userData.lift) { h.material.userData.lift = 1; h.material.color.multiply(new T.Color(...HEAD_LIFT)); tonoCara(h); } // el cuerpo toma el tono de la cara
  }
  // casco de gallo (1 a 10; 0 = sin casco): se baja recién cuando se elige y usa el mismo esqueleto. Tapa la cara, el pelo y la cinta
  async function setMask(k) {
    want = k === true ? 1 : +k || 0;
    if (want && !CASCOS[want]) { const id = want; CASCOS[id] = load(`cascos/casco_${id}.gltf`).then(g => { const L = []; g.scene.traverse(o => o.isSkinnedMesh && L.push(o)); L.forEach(o => { o.skeleton = skel; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.visible = false; part.Body.parent.add(o); }); return (CASCOS[id] = L); }); }
    try { await CASCOS[want]; } catch (e) { delete CASCOS[want]; want = 0; }
    mask = want; setFace(FACE);
  }
  const setBand = on => { band = on; setFace(FACE); };
  setGear(gear); setFace(face);

  // ---------- Animaciones ----------
  const mix = new T.AnimationMixer(root), clips = {};
  const qPel = 0.98;   // altura de cadera del esqueleto de las animaciones
  async function loadClip(n) { if (clips[n]) return clips[n]; const a = await load(`anim/${n}.glb`), c = a.animations[0]; const src = a.scene; src.updateMatrixWorld(true); let pel0 = null; src.traverse(o => { if (o.name === 'pelvis') pel0 = o.position.clone(); });
    c.tracks = c.tracks.filter(t => /\.quaternion$/.test(t.name) || t.name === 'pelvis.position');
    const tp = c.tracks.find(t => t.name === 'pelvis.position'); if (tp && pel0) { const k = REST_PEL.length() / pel0.length(); for (let i = 0; i < tp.values.length; i += 3) { tp.values[i] = REST_PEL.x + (tp.values[i] - pel0.x) * k; tp.values[i + 1] = REST_PEL.y + (tp.values[i + 1] - pel0.y) * k; tp.values[i + 2] = REST_PEL.z + (tp.values[i + 2] - pel0.z) * k; } }
    return (clips[n] = c); }
  await Promise.all(clipNames.map(loadClip));

  // Espejo de una animación (izquierda ↔ derecha): deja todas en guardia ortodoxa, o todas en zurda
  const other = n => n.endsWith('_l') ? n.slice(0, -1) + 'r' : n.endsWith('_r') ? n.slice(0, -1) + 'l' : n;
  // Jab y directo: la mano vuelve por la misma línea por la que salió, sin caer. [segundo nuevo, segundo de la animación]
  const BACK = { 'punch-jab': [[0, 0], [0.32, 0.32], [0.37, 0.32], [0.43, 0.24], [0.62, 0.17], [9, 0]], 'punch-cross': [[0, 0], [0.46, 0.46], [0.50, 0.46], [0.58, 0.33], [0.80, 0.22], [9, 0]] };
  function straight(c, K) {
    const D = c.duration, fps = 60, n = Math.round(D * fps) + 1, keys = K.map(([a, b]) => [Math.min(a, D), b]), warp = t => { let i = 1; while (i < keys.length - 1 && t > keys[i][0]) i++; const [a, x] = keys[i - 1], [b, y] = keys[i]; return x + (y - x) * ss(0, 1, b > a ? (t - a) / (b - a) : 1) * (i > 1 ? 1 : 0) + (i > 1 ? 0 : (y - x) * (t - a) / (b - a)); };
    const times = Float32Array.from({ length: n }, (_, i) => Math.min(D, i / fps));
    return new c.constructor(c.name, D, c.tracks.map(tr => { const ip = tr.createInterpolant(), sz = tr.getValueSize(), v = new Float32Array(n * sz); for (let i = 0; i < n; i++) v.set(ip.evaluate(warp(times[i])), i * sz); return new tr.constructor(tr.name, times, v); }));
  }
  function mirrorClip(c, name) {
    const an = mix.clipAction(c), fps = 30, n = Math.max(2, Math.round(c.duration * fps) + 1), bs = skel.bones.filter(b => c.tracks.some(t => t.name === b.name + '.quaternion' || t.name === other(b.name) + '.quaternion')), times = [], qs = bs.map(() => []), ps = [];
    mix.stopAllAction(); an.reset(); an.play();
    for (let i = 0; i < n; i++) { const t = Math.min(i / fps, c.duration - 1e-4); mix.setTime(t); root.updateMatrixWorld(true); times.push(i / fps); const W = new Map();
      for (const b of skel.bones) { const q = wq(b).multiply(RESTW.q.get(b.name).clone().invert()); W.set(other(b.name), new T.Quaternion(q.x, -q.y, -q.z, q.w).multiply(RESTW.q.get(other(b.name)))); }
      bs.forEach((b, k) => { const p = W.get(b.parent.name) || quat(), q = p.clone().invert().multiply(W.get(b.name)).normalize(), a = qs[k], m = a.length; if (m && a[m - 4] * q.x + a[m - 3] * q.y + a[m - 2] * q.z + a[m - 1] * q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); a.push(q.x, q.y, q.z, q.w); });
      const p = wpos(bone('pelvis')); p.x *= -1; const l = bone('pelvis').parent.worldToLocal(p); ps.push(l.x, l.y, l.z); }
    an.stop(); mix.uncacheClip(c); toRest();
    const Q = c.tracks.find(t => /quaternion/.test(t.name)).constructor, P = c.tracks.find(t => t.name === 'pelvis.position').constructor, C = c.constructor;
    return new C(name || c.name, (n - 1) / fps, [...bs.map((b, k) => new Q(b.name + '.quaternion', times, qs[k])), new P('pelvis.position', times, ps)]); }

  // ---------- Brazos: codo por IK y guardia ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const frameQ = (p, s) => { p = p.clone().normalize(); s = s.clone().sub(p.clone().multiplyScalar(s.dot(p))); if (s.lengthSq() < 1e-8) s = Math.abs(p.y) < 0.9 ? UP.clone().sub(p.clone().multiplyScalar(p.y)) : v3(1, 0, 0).sub(p.clone().multiplyScalar(p.x)); s.normalize(); return quat().setFromRotationMatrix(new T.Matrix4().makeBasis(p, s, v3().crossVectors(p, s))); };
  const orient = (name, pr, sr, pt, st) => setWorld(bone(name), frameQ(pt, st).multiply(frameQ(pr, sr).invert()).multiply(RESTW.q.get(name).clone()));
  // lleva la muñeca a un punto; 'pole' dice hacia dónde apunta el codo y 'thumb' hacia dónde mira el pulgar
  function reach(s, target, pole, thumb, w = 1) {
    const ua = bone('upperarm_' + s), la = bone('lowerarm_' + s), ha = bone('hand_' + s), was = [ua, la, ha].map(b => b.quaternion.clone());
    const S0 = wpos(ua), a = wpos(la).distanceTo(S0), b = wpos(ha).distanceTo(wpos(la)), d0 = target.clone().sub(S0), d = clamp(d0.length(), Math.abs(a - b) + 0.03, (a + b) * 0.995), n = d0.normalize();
    const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), p = pole.clone().sub(n.clone().multiplyScalar(pole.dot(n))).normalize(), E = S0.clone().addScaledVector(n, a * ca).addScaledVector(p, a * Math.sqrt(1 - ca * ca)), H = S0.clone().addScaledVector(n, d), up = E.clone().sub(S0), lo = H.sub(E);
    orient('upperarm_' + s, RESTW['arm' + s], RESTW.F, up, lo); orient('lowerarm_' + s, RESTW['lo' + s], RESTW['ht' + s], lo, thumb); ha.quaternion.copy(REST.get(ha));
    if (w < 1) [ua, la, ha].forEach((x, i) => x.quaternion.copy(was[i].slerp(x.quaternion, w)));
    root.updateMatrixWorld(true); }
  // manos arriba: la adelantada delante de la cara, la de atrás pegada al pómulo. No toca el brazo que está golpeando.
  // Mentón abajo: en guardia el cuello va hacia adelante y los hombros suben a taparlo, como un peleador. La mirada no cambia. Sale de la postura del pecho, así se puede llamar varias veces por cuadro
  const HOMBRO = new T.Quaternion(), SUBIDO = { l: null, r: null };
  function menton(w = 1) { if (w < 0.01) return v3(); root.updateMatrixWorld(true); const H = bone('head'), hq = wq(H), f = v3(0, 0, 1).applyQuaternion(hq.clone().multiply(RESTW.q.get('head').clone().invert())); f.y = 0; f.normalize(); const av = f.clone().multiplyScalar((Math.sin(MENTON[0]) - 0.18) * w * wpos(H).distanceTo(wpos(bone('neck_01'))));   // cuánto se adelantó la cabeza: las manos no se van con ella
    const d = f.multiplyScalar(Math.sin(MENTON[0])).add(v3(0, Math.cos(MENTON[0]), 0)), now = wpos(H).sub(wpos(bone('neck_01'))).normalize(); aimDir('neck_01', 'head', now.lerp(d, w).normalize()); root.updateMatrixWorld(true);
    for (const [s] of SIDES) { const c = bone('clavicle_' + s); if (SUBIDO[s] && Math.abs(SUBIDO[s].dot(c.quaternion)) > 0.9999999) continue; const a = wq(bone('upperarm_' + s)); setWorld(c, HOMBRO.setFromAxisAngle(f.normalize(), (s === 'l' ? 1 : -1) * MENTON[1] * w).multiply(wq(c))); setWorld(bone('upperarm_' + s), a); SUBIDO[s] = c.quaternion.clone(); }
    setWorld(H, HOMBRO.setFromAxisAngle(v3(1, 0, 0).applyQuaternion(hq.clone().multiply(RESTW.q.get('head').clone().invert())), MENTON[2] * w).clone().multiply(hq)); root.updateMatrixWorld(true); return av; }
  function guard(kl = 1, kr = 1, lead = 'l') {
    const ad = menton(Math.max(kl, kr)); root.updateMatrixWorld(true); const h = wpos(bone('head')).sub(ad), k = RESTW.armLen / 0.54;
    for (const [s] of SIDES) { const x = s === 'l' ? 1 : -1, front = s === lead, sh = wpos(bone('upperarm_' + s)), hd = wpos(bone('hand_' + s)), ext = hd.distanceTo(sh) / RESTW.armLen, w = (s === 'l' ? kl : kr) * (1 - ss(0.66, 0.86, ext) * ss(0.05, 0.3, hd.z - sh.z)); if (w < 0.01) continue;
      const tg = front ? v3(h.x + x * 0.155 * k, h.y - 0.225, h.z + 0.31 * k) : v3(h.x + x * 0.145 * k, h.y - 0.21, h.z + 0.175 * k);
      reach(s, tg, v3(x * 0.45, -1, front ? 0.05 : -0.1), front ? v3(-x * 0.5, 0.25, -1) : v3(-x * 0.2, 0.2, -1), w); } }

  // Tronco: el doblez y el giro se reparten por toda la columna (una sola curva suave) y, en los golpes, la inclinación se limita a la de un peleador real
  const TWX = new T.Quaternion(), rel = b => wq(b).multiply(RESTW.q.get(b.name).clone().invert());
  function trunk(lim = 0) { root.updateMatrixWorld(true); const P = rel(bone('pelvis')), C = P.clone().invert().multiply(rel(bone('spine_03'))); if (C.w < 0) C.set(-C.x, -C.y, -C.z, -C.w);
    const keep = lim ? ['upperarm_l', 'upperarm_r', 'head'].map(n => [n, wq(bone(n))]) : null;
    if (lim) { // la cadera no se mete para adelante: queda casi a plomo y las piernas no cambian
      const legs = ['thigh_l', 'thigh_r'].map(n => [n, wq(bone(n))]), l = Math.hypot(P.y, P.w) || 1, yaw = quat().set(0, P.y / l, 0, P.w / l), sw = P.clone().multiply(yaw.clone().invert()); if (sw.w < 0) sw.set(-sw.x, -sw.y, -sw.z, -sw.w);
      P.copy(quat().slerp(sw, 0.2).multiply(yaw)); setWorld(bone('pelvis'), P.clone().multiply(RESTW.q.get('pelvis'))); for (const [n, q] of legs) setWorld(bone(n), q); }
    if (lim) { const l = Math.hypot(C.y, C.w) || 1, tw = TWX.set(0, C.y / l, 0, C.w / l).clone(), sw = C.clone().multiply(tw.clone().invert()), an = 2 * Math.acos(Math.min(1, Math.abs(sw.w))), k = an > lim ? (lim + (an - lim) * 0.18) / an : 1; C.copy(quat().slerp(sw, k).multiply(tw)); }
    for (const [n, k] of [['spine_01', 0.27], ['spine_02', 0.62], ['spine_03', 1]]) setWorld(bone(n), P.clone().multiply(quat().slerp(C, k)).multiply(RESTW.q.get(n)));
    if (keep) { const hd = keep[2][1]; setWorld(bone('neck_01'), wq(bone('neck_01')).slerp(hd.clone().multiply(RESTW.q.get('head').clone().invert()).multiply(RESTW.q.get('neck_01')), 0.35)); for (const [n, q] of keep) setWorld(bone(n), q); } }

  // la mano que no pega se queda cubriendo el pómulo mientras el otro brazo se estira
  function cover(s, k = 1) { root.updateMatrixWorld(true); const o = s === 'l' ? 'r' : 'l', x = s === 'l' ? 1 : -1, h = wpos(bone('head')), sc = RESTW.armLen / 0.54, e = ss(0.60, 0.82, wpos(bone('hand_' + o)).distanceTo(wpos(bone('upperarm_' + o))) / RESTW.armLen) * k;
    if (e > 0.001) reach(s, v3(h.x + x * 0.115 * sc, h.y - 0.13, h.z + 0.185 * sc), v3(x * 0.55, -1, 0.1), v3(-x * 0.35, 0.25, -1), e); }

  // Sombra de contacto bajo cada pie: mancha radial que se apaga cuando el pie se levanta.
  // Adaptada de createContactShadow (VisualKit.js) de OpenGame, nexu-io, sobre GameFactory-3A, OpenDCAI. Licencia Apache 2.0. Cambios: sin textura, un óvalo por pie y opacidad según la altura.
  const FSH = SIDES.map(([s]) => { const g = new T.CircleGeometry(1, 24), n = g.attributes.position.count, col = new Float32Array(n * 4); col[3] = 1; g.setAttribute('color', new T.BufferAttribute(col, 4));
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, opacity: 0.5 })); m.frustumCulled = false; m.renderOrder = 1; m.matrixAutoUpdate = false; m.name = 'Contacto_' + s; root.add(m); return [s, m]; });
  // caída del short: con el muslo levantado, la tela se apoya arriba y cuelga abajo (formas f_ y o_ del modelo: de frente y de costado)
  const SH = part.Shorts && part.Shorts.morphTargetDictionary ? part.Shorts : null;
  function drape() { if (!SH) return; for (const [s] of SIDES) { const q = quat(); for (let b = bone('thigh_' + s); b && b !== root; b = b.parent) q.premultiply(b.quaternion); const u = UP.clone().applyQuaternion(q.multiply(RESTW.q.get('thigh_' + s).clone().invert()).invert()), D = SH.morphTargetDictionary, w = v => ss(0.12, 0.8, v);
    const x = u.x * (s === 'l' ? 1 : -1); for (const [k, v] of [['f', u.z], ['o', x], ['b', -u.z], ['i', -x]]) if (D[k + '_' + s] != null) SH.morphTargetInfluences[D[k + '_' + s]] = w(v); } }
  function contact() { drape(); root.updateMatrixWorld(true); for (const [s, m] of FSH) { const a = root.worldToLocal(wpos(bone('foot_' + s))), b = root.worldToLocal(wpos(bone('ball_leaf_' + s))), up = Math.min(...SOLE[s].map(([k, p]) => root.worldToLocal(k.localToWorld(p.clone())).y));
    const d = b.clone().sub(a).setY(0), len = Math.max(d.length(), 0.05); d.normalize(); const w = Math.max(0, 1 - up / 0.16), c = a.lerp(b, 0.42); m.visible = w > 0.02; m.material.opacity = 0.62 * w * w;
    m.matrix.makeBasis(v3(d.z, 0, -d.x).multiplyScalar(0.115), d.multiplyScalar(len * 0.5 + 0.12), v3(0, 1, 0)).setPosition(c.x, 0.004, c.z); m.matrixWorldNeedsUpdate = true; } }

  // apoya en la lona el pie más bajo
  function ground() { root.updateMatrixWorld(true); const y = Math.min(soleY('l'), soleY('r')) - root.position.y, p = bone('pelvis'); const w = wpos(p); w.y -= y; p.position.copy(p.parent.worldToLocal(w)); root.updateMatrixWorld(true); }

  // ---------- Pose a partir de las articulaciones del coach dibujado ----------
  // Las técnicas de la app son poses 2.5D (x hacia adelante, y hacia abajo, z hacia el lado de atrás). Acá se llevan al personaje 3D
  // con brazos y piernas resueltos por IK, así los tiempos, las fases y la puntuación siguen siendo los mismos.
  const G2 = 187, LEG2 = 84, ARM2 = 58, KS = RESTW.legLen / LEG2, conv = (p, z = 0) => v3(-z * KS, (G2 - p[1]) * KS, p[0] * KS), SD = { l: ['aF', 'lF', -1], r: ['aN', 'lN', 1] };
  const ROT = (ax, a) => quat().setFromAxisAngle(ax, a), EX = v3(1, 0, 0);
  function legTo(s, ankle, pole, pitch, yawF) { const th = bone('thigh_' + s), ca = bone('calf_' + s), ft = bone('foot_' + s), H = wpos(th), a = wpos(ca).distanceTo(H), b = wpos(ft).distanceTo(wpos(ca)), n = ankle.clone().sub(H), d = clamp(n.length(), 0.12, (a + b) * 0.998); n.normalize();
    const c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), p = pole.clone().sub(n.clone().multiplyScalar(pole.dot(n))).normalize(), K = H.clone().addScaledVector(n, a * c).addScaledVector(p, a * Math.sqrt(1 - c * c)), up = K.clone().sub(H), lo = H.clone().addScaledVector(n, d).sub(K);
    orient('thigh_' + s, RESTW['leg' + s], RESTW.F, up, p); orient('calf_' + s, dir0['calf' + s], RESTW.F, lo, p); setWorld(ft, ROT(UP, yawF).multiply(ROT(EX, pitch)).multiply(RESTW.q.get('foot_' + s).clone())); bone('ball_' + s).quaternion.copy(REST.get(bone('ball_' + s))); root.updateMatrixWorld(true); }
  toRest(); const dir0 = {}; for (const [s] of SIDES) dir0['calf' + s] = dir('calf_' + s, 'foot_' + s);
  const CONTACT = [['hand_l', 0.045], ['hand_r', 0.045], ['calf_l', 0.055], ['calf_r', 0.055], ['pelvis', 0.11], ['lowerarm_l', 0.045], ['lowerarm_r', 0.045], ['spine_03', 0.13], ['head', 0.10]];
  const lowestY = () => Math.min(soleY('l'), soleY('r'), ...CONTACT.map(([n, r]) => wpos(bone(n)).y - r));
  // o: { fight: postura de pelea perfilada, air: altura del salto en metros, hands: 'l','r','lr' manos apoyadas }
  function jointsPose(J, o = {}) {
    const HW = s => o.hw ? o.hw[s] : 1; toRest(); const pel = bone('pelvis'), hip = conv(J.hip), sh = conv(J.sh), T0 = sh.clone().sub(hip).normalize(), upright = clamp((T0.y - 0.35) / 0.4), fight = (o.fight || 0) * upright;
    const reachX = k => (J[k].w[0] - J.sh[0]) / ARM2, step = (J.lF.a[0] - J.lN.a[0]) / LEG2;
    let yP = -fight * clamp(0.45 * step + 0.42 * (reachX('aF') - reachX('aN')), -0.75, 0.75), yS = -fight * clamp(0.40 * step + 0.95 * (reachX('aF') - reachX('aN')), -1.0, 0.85);
    // golpes con giro propio: el dibujo los muestra de costado y acá necesitan cadera y hombros
    const K = o.strike || {}, kw = K.kind ? K.w : 0, TW = { hook: [-0.45, -0.75], upper: [0.35, 0.65], elbow: [0.45, 0.95], round: [1.25, 0.75], low: [1.05, 0.6], side: [-1.15, -0.85], knee: [0.45, 0.15] }[K.kind];
    const yP0 = yP, yS0 = yS; if (TW) { yP = yP0 + (TW[0] - yP0) * kw; yS = yS0 + (TW[1] - yS0) * kw; }
    if (o.puno) { const { r, tw: q } = o.puno; yP += (q[0] + q[2] * q[4] - yP) * r; yS += (q[1] + q[3] * q[4] - yS) * r; }
    // columna: la inclinación del dibujo es hacia adelante o atrás; el giro va encima, sobre el eje vertical
    const side = v3(1, 0, 0), yq = ROT(UP, yP), yq2 = ROT(UP, yS), tilt = T0.clone();
    { const w = T0.z < 0 ? ss(0.30, 0.04, T0.y) * ss(-0.30, -0.10, T0.y) : 0; if (w && !o.cae) tilt.applyAxisAngle(EX, -0.17 * w); }   // de espaldas en el piso: el pecho es más grueso que la cintura, así que los hombros bajan hasta apoyarse
    pel.position.copy(pel.parent.worldToLocal(hip.clone().add(v3(0, 0.07, 0)))); pel.updateMatrixWorld(true);
    const Tp = tilt.clone(); orient('pelvis', RESTW.pel[0], RESTW.pel[1], Tp, side.clone().applyQuaternion(yq));
    const mid = UP.clone().lerp(tilt, 1); for (const n of ['spine_01', 'spine_02']) setWorld(bone(n), ROT(tilt, (yS - yP) * (n === 'spine_01' ? 0.3 : 0.6)).multiply(wq(bone(n)))); void mid;
    orient('spine_03', RESTW.chest[0], RESTW.chest[1], tilt, side.clone().applyQuaternion(yq2));
    const nk = conv(J.hc).sub(conv(J.neck)).normalize(); aimDir('neck_01', 'head', nk.lerp(tilt, 0.45)); setWorld(bone('head'), wq(bone('head')));
    { const h = bone('head'), a = Math.atan2(nk.z, nk.y); setWorld(h, ROT(EX, a * 0.8).multiply(RESTW.q.get('head').clone())); }   // la cara mira al frente aunque giren los hombros
    root.updateMatrixWorld(true);
    for (const [s] of SIDES) { const [A, L, sg] = SD[s], x = s === 'l' ? 1 : -1, l = J[L], fl = fight * clamp(1 - Math.max(0, G2 - l.a[1]) / 14);
      const an = conv(l.a, l.za ?? 0).add(v3(x * (0.045 + 0.05 * fl), 0.07, 0)), kn = conv(l.k, l.zk ?? 0), hp = conv(J.hip, sg * 7), md = hp.clone().add(conv(l.a, l.za ?? 0)).multiplyScalar(0.5), pole = kn.sub(md), foot = (f => f < -1.9 ? f + 2 * Math.PI : f)(Math.atan2(l.to[1] - l.a[1], l.to[0] - l.a[0]));
      const kick = (K.kind === 'round' || K.kind === 'low') && s === 'r', skick = K.kind === 'side' && s === 'l', yaw0 = fl * (s === 'l' ? 0.12 : -0.75) + (1 - fight) * x * 0.12 * upright, sup = kw * (K.kind === 'round' ? 1.75 : K.kind === 'low' ? 1.35 : K.kind === 'side' ? -1.9 : K.kind === 'knee' ? 0.7 : 0), yawF = kick || skick ? yaw0 : (K.kind === 'side' ? s === 'r' : s === 'l') ? yaw0 + sup : yaw0; pole.add(v3(x * 0.03 - (s === 'r' ? fl * 0.10 : 0), 0, 0.05));
      if (kick) { an.x -= 0.55 * Math.sin(Math.PI * kw) * (kw < 1 ? 1 : 0) * 0.8; pole.lerp(v3(-0.5, 0.25, 0.2), kw * 0.85); } if (skick) pole.lerp(v3(-0.6, 0.35, 0.1), kw * 0.8);
      legTo(s, an, pole, clamp(foot, -2.2, 2.2), yawF);
      if (kick || skick) { const f = bone('foot_' + s), q0 = wq(f), Q = kick ? ROT(v3(0, 0, 1), 1.25).multiply(ROT(EX, 0.55)) : quat().setFromRotationMatrix(new T.Matrix4().makeBasis(v3(0, 1, 0), v3(0, 0, -1), v3(-1, 0, 0))); setWorld(f, q0.slerp(Q.multiply(RESTW.q.get('foot_' + s).clone()), kw)); }
      if ((o.hands || '') && G2 - l.a[1] < 26 && T0.y < 0.80) { const f = bone('foot_' + s), b = bone('ball_' + s), H = wpos(bone('thigh_' + s)), A = wpos(f), w = Math.max(...[...o.hands].map(HW)) * ss(0.80, 0.62, T0.y) * ss(0.22, 0.42, (H.z - A.z) / RESTW.legLen), q = wq(f), qb = wq(b);   // en punta de pie solo si la pierna va hacia atrás (plancha, burpee), y entrando de a poco
        if (w > 0.001) { setWorld(f, q.slerp(ROT(EX, 1.2).multiply(RESTW.q.get('foot_' + s).clone()), w)); setWorld(b, qb.slerp(RESTW.q.get('ball_' + s).clone(), w)); } }
      const a = J[A], S = wpos(bone('upperarm_' + s)), k = RESTW.armLen / ARM2 / KS, rel = conv(a.w, a.zw ?? 0).sub(conv(J.sh, a.zs ?? sg * 14.5)).multiplyScalar(k), er = conv(a.e, a.ze ?? 0).sub(conv(J.sh, a.zs ?? sg * 14.5)), hand = S.clone().add(rel);
      const hw = (o.hands || '').includes(s) ? HW(s) : 0; hand.y += (root.position.y + 0.05 - hand.y) * hw;
      const pl = er.sub(rel.clone().multiplyScalar(0.5)).add(v3(x * (0.05 + 0.05 * upright), -0.02, 0)), low = hw > 0;
      reach(s, hand, pl, rel.clone().multiplyScalar(-0.2).add(v3(-x * 0.4, 0.5, -0.4)).lerp(v3(-x, 0, 0.15), hw), 1);
      if (low) { const h = bone('hand_' + s), Y = v3(-x * 0.12, 0, 1), th = v3(-x, 0, 0), q = wq(h); orient('hand_' + s, dirH['y' + s], dirH['t' + s], Y, th); setWorld(h, q.slerp(wq(h), hw)); } }
    if (o.guard) guard(o.guard[0], o.guard[1]);
    // la mano que no golpea espera en la cintura, con la palma hacia arriba y el codo atrás (cin); la que golpea sale derecha y gira al final (sal)
    if (o.puno) SIDES.forEach(([s], i) => { const { cin, sal, alto = -0.13, centro } = o.puno, w = cin[i], e = sal[i]; if (w + e < 0.01 && !centro) return;
      const x = s === 'l' ? 1 : -1, c = wpos(pel), yc = wpos(bone('spine_01')).y + 0.075, h = v3(x * 0.185, 0, 0.03).applyQuaternion(yq), a = wpos(bone('hand_' + s)), S = wpos(bone('upperarm_' + s));
      if (centro) { const n = wpos(bone('spine_03')); a.set(n.x + x * 0.028, S.y - 0.10 - 0.05 * (1 - e), n.z + 0.19 + (0.36 * RESTW.armLen / 0.54) * e); reach(s, a, v3(x * 0.12, -1, 0), v3(-x * 0.05, 1, -0.1), 1); return; }
      a.y += (yc + (S.y + alto - yc) * e - a.y) * Math.min(1, w + e);
      const g = e * e * e, pul = v3(x * 0.9, 0.35, -0.2).lerp(v3(-x * 0.9, 0.45, -0.1), g);
      reach(s, a.lerp(v3(c.x + h.x, yc, c.z + h.z), w), v3(x * 0.35, -0.55, -0.4).lerp(v3(x * 0.25, -0.35, -1).applyQuaternion(yq), w), pul, Math.min(1, (w + e) * 3)); });
    if (kw > 0.01 && /hook|upper|elbow/.test(K.kind)) { const s = K.kind === 'hook' ? 'l' : 'r', S = wpos(bone('upperarm_' + s)), h = wpos(bone('hand_' + s)), k = RESTW.armLen, D = { hook: [[-0.36, 0.02, 0.60], [1, 0.12, 0.25], [-0.1, 1, -0.3]], upper: [[0.24, 0.14, 0.60], [-0.12, -1, 0.1], [-0.8, 0.1, -0.5]], elbow: [[0.42, 0.02, 0.22], [-0.35, 0.18, 1], [0, 0.6, -0.8]] }[K.kind];
      reach(s, h.lerp(S.clone().add(v3(...D[0]).multiplyScalar(k)), kw), v3(s === 'l' ? 0.45 : -0.45, -1, 0).lerp(v3(...D[1]), kw), v3(s === 'l' ? -0.5 : 0.5, 0.25, -1).lerp(v3(...D[2]), kw), 1); }
    const air = o.air || 0, y = lowestY() - root.position.y - air, w = wpos(pel); w.y -= y; pel.position.copy(pel.parent.worldToLocal(w)); root.updateMatrixWorld(true);
    // manos apoyadas: después de asentar el cuerpo vuelven a buscar el piso
    for (const s of (o.hands || '')) { const h = bone('hand_' + s), W = wpos(h); if (Math.abs(W.y - root.position.y - 0.045) > 0.004) { const e = wpos(bone('lowerarm_' + s)), S = wpos(bone('upperarm_' + s)), x = s === 'l' ? 1 : -1; W.y += (root.position.y + 0.045 - W.y) * HW(s); const q = wq(h); reach(s, W, e.sub(S), v3(-x, 0, 0.15), 1); setWorld(h, q); root.updateMatrixWorld(true); } } }
  const dirH = {}; for (const [s] of SIDES) { dirH['y' + s] = dir('hand_' + s, 'middle_01_' + s); dirH['t' + s] = dir('hand_' + s, 'thumb_01_' + s); }
  // agarre: lleva la muñeca a un punto del compañero, apoya la palma con los dedos hacia 'y' y el pulgar hacia 'th', y cierra los dedos lo que pida (c: 0 abierta, 1 puño)
  function agarra(s, { p, y, th, pole, c = 0.4 }, w) { if (w < 0.01) return; const h = bone('hand_' + s), was = wq(h); reach(s, p, pole, th, w);
    orient('hand_' + s, dirH['y' + s], dirH['t' + s], y, th); setWorld(h, was.slerp(wq(h), w)); for (const b of fingerBones(s)) b.quaternion.slerp(FPOSE.open[b.name].clone().slerp(FPOSE.fist[b.name], c), w); root.updateMatrixWorld(true); }
  // cuerpo por ejes: hacia dónde va el tronco (U), el costado izquierdo (A) y el frente (F), con el personaje en su lugar
  const ejes = () => { const U = wpos(bone('neck_01')).sub(wpos(bone('pelvis'))).normalize(), A = wpos(bone('upperarm_l')).sub(wpos(bone('upperarm_r'))); A.addScaledVector(U, -A.dot(U)).normalize(); return { A, U, F: v3().crossVectors(A, U) }; };
  // entra de a poco: guarda la pose, hace el cambio y lo mezcla con lo que había
  const mezcla = (f, w) => { if (w < 0.001) return; const bs = skel.bones, q = bs.map(b => b.quaternion.clone()), p = bone('pelvis').position.clone(); f(); if (w < 1) { bs.forEach((b, i) => b.quaternion.copy(q[i].slerp(b.quaternion, w))); bone('pelvis').position.copy(p.lerp(bone('pelvis').position, w)); root.updateMatrixWorld(true); } };
  // camarón: de espaldas, gira sobre un costado (g) y saca la cadera hacia atrás (e) con los pies plantados y los brazos de marco
  const camaron = (g, e) => mezcla(() => camaron0(g, e), ss(0, 0.3, g)), upa = w => mezcla(() => upa0(1), w);
  function camaron0(g, e) { const pel = bone('pelvis'), k = RESTW.legLen / 0.82, P0 = wpos(pel), an = {}, hd = {}, y0 = root.position.y; for (const [s] of SIDES) { an[s] = wpos(bone('foot_' + s)); hd[s] = wpos(bone('hand_' + s)); }
    const U0 = v3(0, 0, -1), U1 = v3(-0.60 * e, 0, -1).normalize(), a = 1.32 * g, F = v3(U1.z * -1, 0, U1.x).multiplyScalar(-Math.sin(a)).add(v3(0, Math.cos(a), 0)), A = v3().crossVectors(U1, F); void U0;
    pel.position.copy(pel.parent.worldToLocal(v3(P0.x + 0.40 * k * e, y0 + 0.17, P0.z + 0.15 * e))); orient('pelvis', RESTW.pel[0], RESTW.pel[1], U1, A);
    for (const n of ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'head']) bone(n).quaternion.copy(REST.get(bone(n))); root.updateMatrixWorld(true);
    { const h = bone('head'); setWorld(h, ROT(A, -0.22 * g).multiply(wq(h))); } root.updateMatrixWorld(true);
    const low = Math.min(...[['upperarm_l', 0.10], ['upperarm_r', 0.10], ['thigh_l', 0.13], ['thigh_r', 0.13], ['spine_03', 0.13], ['head', 0.10], ['pelvis', 0.11]].map(([n, r]) => wpos(bone(n)).y - r)), w = wpos(pel); w.y -= low - y0; pel.position.copy(pel.parent.worldToLocal(w)); root.updateMatrixWorld(true);
    const L = { l: [v3(0.12, y0 + 0.075, 0.61), v3(-0.25, 1, 0.1)], r: [v3(-0.16, y0 + 0.118, 0.42), v3(-1, 0.12, 0)] };
    for (const [s] of SIDES) { const t = an[s].clone().lerp(L[s][0].multiply(v3(k, 1, k)), g).add(v3(0, s === 'r' ? 0.05 * Math.sin(Math.PI * g) : 0, 0)), pole = v3(0, 1, 0.1).lerp(L[s][1], g); legTo(s, t, pole, s === 'r' ? 0.25 * g : 0, s === 'r' ? -1.1 * g : -0.35 * g);
      const S = wpos(bone('upperarm_' + s)), m = S.clone().add(v3(-0.30, s === 'l' ? 0.02 : 0.0, 0.36).multiplyScalar(RESTW.armLen / 0.54)); m.y = Math.max(m.y, y0 + 0.07); reach(s, hd[s].clone().add(wpos(pel).sub(P0).multiplyScalar(0.5)).lerp(m, g), v3(s === 'l' ? 0.4 : -0.3, s === 'l' ? 0.5 : -0.2, -0.3), v3(0, 1, 0), 1); } root.updateMatrixWorld(true); }
  // puente: arriba, mira y empuja con las dos manos por encima de un hombro (el del lado de la cámara)
  function upa0(w) { const { U } = ejes(), an = {}, pel = bone('pelvis'), W = wpos(pel); for (const [s] of SIDES) an[s] = pierna(s); W.y -= 0.088; pel.position.copy(pel.parent.worldToLocal(W)); root.updateMatrixWorld(true);   // los hombros quedan en el piso y la cadera arriba
    for (const [s] of SIDES) { legTo(s, an[s].A, an[s].P.normalize(), 0, 0); setWorld(bone('foot_' + s), an[s].Q); } root.updateMatrixWorld(true);
    for (const [s] of SIDES) { const h = wpos(bone('hand_' + s)), S = wpos(bone('upperarm_' + s)); reach(s, h.add(v3(s === 'l' ? -0.36 : -0.22, -0.10, -0.02).multiplyScalar(w * RESTW.armLen / 0.54)), v3(s === 'l' ? 0.5 : -0.6, -0.4, 0.5), v3(s === 'l' ? -1 : 0.4, 0, 0.8), 1); void S; }
    const n = bone('neck_01'), h = bone('head'); setWorld(n, ROT(U, -0.25 * w).multiply(wq(n))); setWorld(h, ROT(U, -0.55 * w).multiply(wq(h))); root.updateMatrixWorld(true); }
  // ---------- Correcciones de postura: cada una entra y sale mezclada con la pose que ya estaba ----------
  const dedos = (s, c, w = 1) => { for (const b of fingerBones(s)) b.quaternion.slerp(FPOSE.open[b.name].clone().slerp(FPOSE.fist[b.name], c), w); };
  const pisa = (s, tobillo, rodilla, cabeceo, giro, w) => mezcla(() => legTo(s, tobillo, rodilla, cabeceo, giro), w);
  const P1 = RESTW.legLen / 0.82, AX = [['l', 1], ['r', -1]], apoya = L => { const w = wpos(bone('pelvis')); w.y -= Math.min(...L.map(([n, r]) => wpos(bone(n)).y - r)) - root.position.y; bone('pelvis').position.copy(bone('pelvis').parent.worldToLocal(w)); root.updateMatrixWorld(true); };
  const gira = (n, a) => setWorld(bone(n), ROT(EX, a).multiply(wq(bone(n))));
  // manos: juntas al pecho, juntas arriba, en la cadera, adelante y abiertas (MMA) y a la altura de la frente (Muay Thai)
  const MANOS = {
    pecho: (s, x) => { const c = wpos(bone('spine_03')); return { p: v3(c.x + x * 0.036, c.y - 0.055, c.z + 0.215), y: v3(0, 1, 0.12), th: v3(0, 0.1, -1), pole: v3(x, -0.55, -0.1), c: 0 }; },
    arriba: (s, x) => { const c = wpos(bone('head')), S = wpos(bone('upperarm_' + s)); return { p: v3(c.x + x * 0.036, S.y + 0.535 * RESTW.armLen / 0.54, c.z + 0.02), y: v3(0, 1, 0), th: v3(0, 0, -1), pole: v3(x, 0.1, -0.1), c: 0 }; },
    cadera: (s, x) => { const c = wpos(bone('pelvis')); return { p: v3(c.x + x * 0.205, c.y + 0.115, c.z - 0.02), y: v3(-x * 0.35, -0.45, 1), th: v3(0, 0.5, -1), pole: v3(x, 0.1, -0.55), c: 0.12 }; },
    abiertas: (s, x) => { const c = wpos(bone('head')); return { p: v3(c.x + x * (x > 0 ? 0.14 : 0.15), c.y - (x > 0 ? 0.19 : 0.21), c.z + (x > 0 ? 0.37 : 0.23)), y: v3(-x * 0.1, 0.9, 0.42), th: v3(-x, 0.15, -0.1), pole: v3(x * 0.45, -1, 0), c: 0.16 }; },
    frente: (s, x) => { const c = wpos(bone('head')); return { p: v3(c.x + x * 0.165, c.y - 0.115, c.z + (x > 0 ? 0.29 : 0.19)), y: v3(-x * 0.12, 1, 0.12), th: v3(-x * 0.35, 0.1, -1), pole: v3(x * 0.4, -1, 0.05), c: 1 }; },
    grulla: (s, x) => { const S = wpos(bone('upperarm_' + s)), k = RESTW.armLen / 0.54; return x > 0 ? { p: S.add(v3(-0.02, 0.33, 0.36).multiplyScalar(k)), y: v3(0, -0.75, 0.65), th: v3(-1, 0, 0), pole: v3(0.4, -1, 0.1), c: 0.42 } : { p: S.add(v3(-0.10, -0.22, -0.40).multiplyScalar(k)), y: v3(0, 1, -0.35), th: v3(1, 0, 0), pole: v3(-0.6, -0.2, -0.4), c: 0.42 }; } };
  function manos(n, w) { if (w > 0.001) for (const [s, x] of AX) agarra(s, MANOS[n](s, x), w); }
  // manos plantadas en el piso, con los dedos hacia adelante
  const plantadas = (z, ancho, polo) => { for (const [s, x] of AX) agarra(s, { p: v3(x * ancho, root.position.y + 0.045, z), y: v3(x * 0.08, -0.06, 1), th: v3(-x, 0, 0.15), pole: polo(x), c: 0 }, 1); };
  const apoyo = w => mezcla(() => plantadas((wpos(bone('hand_l')).z + wpos(bone('hand_r')).z) / 2, 0.19, x => v3(x * 0.2, 0.5, -1)), w);
  const noHunde = () => { const y = Math.min(wpos(bone('hand_l')).y, wpos(bone('hand_r')).y) - root.position.y; if (y < 0.04) { const w = wpos(bone('pelvis')); w.y += 0.04 - y; bone('pelvis').position.copy(bone('pelvis').parent.worldToLocal(w)); root.updateMatrixWorld(true); } };
  // cobra: cadera y empeines en el piso, manos debajo de los hombros, codos pegados; e: cuánto despega el pecho
  const cobra = (e, w, z = null) => { if (w < 0.001) return; mezcla(() => { const pel = bone('pelvis'), y0 = root.position.y, zh = z ?? wpos(bone('hand_l')).z;
    orient('pelvis', RESTW.pel[0], RESTW.pel[1], v3(0, 0.10 + 0.02 * e, 1), v3(1, 0, 0)); for (const n of ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'head']) bone(n).quaternion.copy(REST.get(bone(n))); root.updateMatrixWorld(true);
    gira('spine_01', -0.15 - 0.21 * e); gira('spine_02', -0.15 - 0.27 * e); gira('spine_03', -0.10 - 0.22 * e); gira('neck_01', -0.24 + 0.17 * e); gira('head', 0.12 + 0.36 * e); root.updateMatrixWorld(true);
    pel.position.copy(pel.parent.worldToLocal(v3(0, y0 + 0.12, zh - 0.36 * P1))); root.updateMatrixWorld(true); apoya([['pelvis', 0.158], ['thigh_l', 0.13], ['thigh_r', 0.13], ['spine_03', 0.178], ['head', 0.15]]);
    const p = wpos(pel); for (const [s, x] of AX) legTo(s, v3(x * 0.10, y0 + 0.062, p.z - 0.84 * P1), v3(x * 0.1, -1, 0), 2.85, 0); plantadas(zh, 0.205, x => v3(x * 0.12, 1, -0.9)); }, w); noHunde(); };
  // postura del niño: cadera sobre los talones, empeines y frente en el piso, brazos estirados adelante
  const nino = w => { if (w < 0.001) return; mezcla(() => { const pel = bone('pelvis'), y0 = root.position.y, z = wpos(bone('calf_l')).z; pel.position.copy(pel.parent.worldToLocal(v3(0, y0 + 0.285, z - 0.36 * P1)));
    orient('pelvis', RESTW.pel[0], RESTW.pel[1], v3(0, 0.02, 1), v3(1, 0, 0)); for (const n of ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'head']) bone(n).quaternion.copy(REST.get(bone(n))); root.updateMatrixWorld(true);
    gira('spine_01', 0.02); gira('spine_02', -0.04); gira('spine_03', -0.14); gira('neck_01', -0.46); gira('head', 0.44); root.updateMatrixWorld(true);
    for (const [s, x] of AX) legTo(s, v3(x * 0.085, y0 + 0.062, z - 0.44 * P1), v3(x * 0.42, 0.1, 1), 2.85, x * -0.25); const h = wpos(bone('head')); plantadas(h.z + 0.36, 0.17, x => v3(x * 0.7, 0.5, -0.4)); }, w); noHunde(); };
  // guerrero: el pie de atrás apoya el talón y mira un poco hacia afuera
  const talon = w => { if (w < 0.001) return; const a = wpos(bone('foot_r')), H = wpos(bone('thigh_r')), y = root.position.y + 0.072, d = Math.sqrt(Math.max(0.01, (RESTW.legLen * 0.985) ** 2 - (H.y - y) ** 2)); pisa('r', v3(-0.15, y, Math.max(a.z, H.z - d)), v3(-0.25, 0.4, 1), 0, -0.72, w); };
  // árbol: la planta del pie se apoya en la cara interna de la pantorrilla, con la rodilla abierta
  const planta = w => mezcla(() => { const k = wpos(bone('calf_l')), a = wpos(bone('foot_l')), p = a.lerp(k, 0.74); legTo('r', v3(p.x - 0.118, p.y + 0.015, p.z - 0.02), v3(-1, 0.25, 0.25), 0, 0); const t = v3(0.16, -1, 0.42).normalize(), up = v3(-1, 0, 0); up.addScaledVector(t, -up.dot(t)).normalize(); setWorld(bone('foot_r'), quat().setFromRotationMatrix(new T.Matrix4().makeBasis(v3().crossVectors(up, t), up, t)).multiply(RESTW.q.get('foot_r').clone())); root.updateMatrixWorld(true); }, w);
  // en la carrera, la mano que va atrás pasa por al lado de la cadera y no por adentro del muslo que sube
  const braceo = () => { const c = wpos(bone('pelvis')); for (const [s, x] of AX) { const k = wpos(bone('calf_' + s)), w = ss(-0.50, -0.06, k.y - c.y) * ss(-0.05, 0.32, k.z - c.z); if (w < 0.01) continue; reach(s, v3(c.x + x * 0.27, c.y + 0.17, c.z - 0.06), v3(x * 0.3, 0.1, -1), v3(0, 1, 0.2), w); } };
  // sentadilla: pies al ancho de los hombros, puntas un poco hacia afuera y rodillas en la misma dirección
  const pies = (ancho = 0.185, giro = 0.36, w = 1) => mezcla(() => { for (const [s, x] of AX) { const a = wpos(bone('foot_' + s)), H = wpos(bone('thigh_' + s)), K0 = wpos(bone('calf_' + s)), d = K0.sub(H.clone().lerp(a, 0.5)); a.x = x * ancho; d.x = 0; d.z = Math.max(d.z, 0.03); const l = d.length(); d.normalize(); legTo(s, a, v3(x * Math.sin(giro) * l + x * 0.01, d.y * l * 0.9, Math.cos(giro) * l), 0, x * giro); }
    const y = Math.min(soleY('l'), soleY('r')) - root.position.y, p = wpos(bone('pelvis')); p.y -= y; bone('pelvis').position.copy(bone('pelvis').parent.worldToLocal(p)); root.updateMatrixWorld(true); }, w);
  // flexión: manos algo más abiertas que los hombros y codos a unos 45° del cuerpo
  const flexion = (ancho = 0.265) => { const z = (wpos(bone('hand_l')).z + wpos(bone('hand_r')).z) / 2; for (const [s, x] of AX) agarra(s, { p: v3(x * ancho, root.position.y + 0.045, z), y: v3(x * 0.10, -0.06, 1), th: v3(-x, 0, 0.15), pole: v3(x, 0.15, -1), c: 0 }, 1); };
  // palma: la mano se abre y se quiebra la muñeca, con los dedos hacia arriba, para golpear con la base
  function palma(s, w) { if (w < 0.01) return; const x = s === 'l' ? 1 : -1, h = bone('hand_' + s), q0 = wq(h); orient('hand_' + s, dirH['y' + s], dirH['t' + s], v3(0, 1, -0.12), v3(-x, 0, 0.1)); setWorld(h, q0.slerp(wq(h), w));
    for (const b of fingerBones(s)) b.quaternion.slerp(FPOSE.open[b.name], w); root.updateMatrixWorld(true); }

  // ---------- Gancho con la mano adelantada: codo a 90° a la altura del hombro, la potencia sale de la cadera ----------
  const yaw = (n, a) => setWorld(bone(n), quat().setFromAxisAngle(UP, a).multiply(wq(bone(n))));
  function hook(t) {
    const load = ss(0, 0.17, t) * (1 - ss(0.17, 0.27, t)), hit = ss(0.19, 0.36, t) * (1 - ss(0.5, 0.95, t)), a = 0.16 * load - 0.62 * hit;
    root.updateMatrixWorld(true); const ft = ['l', 'r'].map(q => wq(bone('foot_' + q)));
    yaw('pelvis', a * 0.45); yaw('spine_01', a * 0.18); yaw('spine_02', a * 0.18); yaw('spine_03', a * 0.19); yaw('neck_01', -a * 0.6);
    yaw('foot_l', a * 0.8); void ft; root.updateMatrixWorld(true);
    return { load, hit, arm() { const S = wpos(bone('upperarm_l')), h = wpos(bone('hand_l')), k = RESTW.armLen, w = hit; if (w < 0.01 && load < 0.01) return;
      const tg = h.clone().addScaledVector(v3(0.05, -0.04, -0.05), load).lerp(S.clone().add(v3(-0.36 * k, 0.03, 0.60 * k)), w), pole = v3(0.45, -1, 0).lerp(v3(1, 0.12, 0.25), w), th = v3(-0.5, 0.25, -1).lerp(v3(-0.1, 1, -0.3), w);
      reach('l', tg, pole, th, 1); } }; }

  // ---------- Rodillazo, codazo y uppercut con el lado de atrás ----------
  const giro = (n, x, y) => setWorld(bone(n), ROT(UP, y).multiply(ROT(EX, x)).multiply(wq(bone(n))));
  const mueve = (dx, dy, dz) => { const p = bone('pelvis'), w = wpos(p); w.x += dx; w.y += dy; w.z += dz; p.position.copy(p.parent.worldToLocal(w)); root.updateMatrixWorld(true); };
  // dónde está cada pierna ahora: tobillo, hacia dónde apunta la rodilla y cómo está girado el pie
  const pierna = s => { const H = wpos(bone('thigh_' + s)), K = wpos(bone('calf_' + s)), A = wpos(bone('foot_' + s)); return { A, P: K.clone().sub(H.clone().lerp(A, 0.5)), Q: wq(bone('foot_' + s)), Qb: bone('ball_' + s).quaternion.clone() }; };
  const pata = (s, o, A, P, pitch, yw, w) => { legTo(s, o.A.clone().lerp(A, w), o.P.clone().normalize().lerp(P.clone().normalize(), w), pitch, yw); const f = bone('foot_' + s), b = bone('ball_' + s); setWorld(f, o.Q.clone().slerp(wq(f), w)); b.quaternion.copy(o.Qb.clone().slerp(b.quaternion, w)); root.updateMatrixWorld(true); };
  function rodilla(t) {
    const agarra = ss(0.02, 0.2, t) * (1 - ss(0.62, 1.0, t)), hit = ss(0.2, 0.44, t) * (1 - ss(0.56, 0.95, t));
    return { load: 0, hit, arm() { root.updateMatrixWorld(true); const l = pierna('l'), d = pierna('r'), k = RESTW.armLen / 0.54, L = RESTW.legLen;
      mueve(0.03 * hit, 0.03 * hit, 0.17 * hit); giro('pelvis', -0.34 * hit, 0.40 * hit); giro('spine_01', -0.12 * hit, -0.03 * hit); giro('spine_02', -0.06 * hit, -0.05 * hit); giro('spine_03', 0.02 * hit, -0.10 * hit); root.updateMatrixWorld(true); mirar(0.9);
      const apoyo = l.A.clone(); apoyo.y += 0.055 * hit; pata('l', l, apoyo, l.P, 0.42, 0.25, hit);
      const H = wpos(bone('thigh_r')), K = H.clone().add(v3(0.03, 0.30, 0.95).normalize().multiplyScalar(L * 0.5)), A = K.add(v3(-0.04, -0.90, -0.42).normalize().multiplyScalar(L * 0.5)), sube = d.A.clone().lerp(A, hit); sube.y += 0.10 * Math.sin(Math.PI * hit) ; pata('r', { ...d, A: sube }, sube, v3(0.02, 0.5, 1), 0.95, 0, hit);
      const h = wpos(bone('head')); for (const [s] of SIDES) { const x = s === 'l' ? 1 : -1, hd = wpos(bone('hand_' + s)), alto = v3(h.x * 0.6 + x * 0.045 * k, h.y - 0.04 + (x > 0 ? 0.03 : -0.02), h.z + 0.44 * k + (x > 0 ? 0.035 : 0)), bajo = v3(x * 0.19 * k, h.y - 0.47, h.z + 0.24 * k); reach(s, hd.lerp(alto, agarra).lerp(bajo, hit * agarra), v3(x * 0.8, -1, -0.1), v3(-x * 0.8, 0.3, -0.6), 1); } } }; }
  function codo(t) {
    const load = ss(0, 0.16, t) * (1 - ss(0.16, 0.26, t)), hit = ss(0.17, 0.33, t) * (1 - ss(0.45, 0.9, t)), a = -0.12 * load + 0.74 * hit;
    return { load, hit, arm() { root.updateMatrixWorld(true); const l = pierna('l'), d = pierna('r'), k = RESTW.armLen;
      mueve(0.02 * hit, -0.015 * hit, 0.07 * hit); yaw('pelvis', a * 0.5); yaw('spine_01', a * 0.17); yaw('spine_02', a * 0.17); yaw('spine_03', a * 0.24); root.updateMatrixWorld(true); mirar(0.9);
      pata('l', l, l.A, l.P, 0, 0, 0); const A = d.A.clone(); A.y += 0.075 * hit; pata('r', d, A, d.P.clone().add(v3(0.10, 0, 0.12)), 0.55, -0.25, hit);
      const S = wpos(bone('upperarm_r')), h = wpos(bone('hand_r')); reach('r', h.lerp(S.clone().add(v3(0.40 * k, 0.06, 0.36 * k)), hit), v3(-0.45, -1, 0).lerp(v3(-0.15, 0.35, 1), hit), v3(0.2, 0.2, -1).lerp(v3(0, -0.4, -1), hit), 1);
      const c = wpos(bone('head')); reach('l', wpos(bone('hand_l')).lerp(v3(c.x + 0.10, c.y - 0.13, c.z + 0.17), hit), v3(0.6, -1, 0), v3(-0.3, 0.2, -1), 1); } }; }
  function upper(t) {
    const load = ss(0, 0.2, t) * (1 - ss(0.2, 0.32, t)), hit = ss(0.2, 0.38, t) * (1 - ss(0.5, 0.95, t)), a = -0.22 * load + 0.62 * hit;
    return { load, hit, arm() { root.updateMatrixWorld(true); const l = pierna('l'), d = pierna('r'), k = RESTW.armLen;
      mueve(0, -0.07 * load + 0.01 * hit, 0.05 * hit); yaw('pelvis', a * 0.5); giro('spine_01', 0.10 * load, a * 0.17); giro('spine_02', 0.05 * load - 0.03 * hit, a * 0.17); yaw('spine_03', a * 0.16); root.updateMatrixWorld(true); mirar(0.9);
      pata('l', l, l.A, l.P, 0, 0, 0); const A = d.A.clone(); A.y += 0.07 * hit; pata('r', d, A, d.P.clone().add(v3(0.10, 0, 0.12)), 0.5, -0.25, hit);
      const S = wpos(bone('upperarm_r')), h = wpos(bone('hand_r')), c = wpos(bone('head')); const abajo = v3(S.x + 0.02, S.y - 0.40 * k / 0.54, S.z + 0.22), arriba = v3(c.x - 0.01, c.y - 0.05, S.z + 0.66 * k);
      const m = h.clone().lerp(abajo, Math.max(load, hit > 0 && t < 0.38 ? 1 - hit : 0)).lerp(arriba, hit); reach('r', m, v3(-0.35, -1, -0.2), v3(0.2, 0.2, -1).lerp(v3(-1, 0.1, 0.1), Math.max(load, hit)), 1);
      reach('l', wpos(bone('hand_l')).lerp(v3(c.x + 0.10, c.y - 0.13, c.z + 0.17), hit), v3(0.6, -1, 0), v3(-0.3, 0.2, -1), 1); } }; }

  // ---------- Golpes de la segunda tanda: gancho de atrás, uppercut de adelante, gancho al hígado, volado, codo ascendente y directo al cuerpo ----------
  // g: { s: mano que pega, carga y golpe: [inicio, fin], vuelta: [inicio, fin], yL/yH: giro al cargar y al pegar, baja: cuánto se flexiona al pegar (bajaL al cargar), av: avance,
  //      inc: inclinación adelante, lad: caída al costado, pie: cuánto sube y gira el talón, mano(hombro, cabeza, largo del brazo, load, hit, mano en guardia, ida): dónde va la mano, codo: polo del codo al pegar, pulgar }
  // piernas = 0 deja las piernas rectas: es el error que muestran los tutoriales
  const golpe = g => (t, { piernas = 1, cubre = 1 } = {}) => {
    const load = ss(...g.carga, t) * (1 - ss(...g.golpe, t)), hit = ss(...g.golpe, t) * (1 - ss(...g.vuelta, t)), a = g.yL * load + g.yH * hit, o = g.s === 'l' ? 'r' : 'l', x = g.s === 'l' ? 1 : -1;
    return { load, hit, arm() { root.updateMatrixWorld(true); const i = pierna('l'), d = pierna('r'), k = RESTW.armLen, F = v3(0, 0, 1), baja = ((g.bajaL || 0) * load + (g.baja || 0) * hit) * piernas, inc = (g.incL || 0) * load + (g.inc || 0) * hit, lad = (g.ladL || 0) * load + (g.lad || 0) * hit;
      mueve((g.dx || 0) * Math.max(load, hit), -baja, (g.av || 0) * hit); yaw('pelvis', a * 0.5); giro('spine_01', inc * 0.4, a * 0.17); giro('spine_02', inc * 0.4, a * 0.17); giro('spine_03', inc * 0.2, a * 0.16);
      if (lad) for (const n of ['spine_01', 'spine_02', 'spine_03']) { setWorld(bone(n), ROT(F, lad / 3).multiply(wq(bone(n)))); root.updateMatrixWorld(true); }
      root.updateMatrixWorld(true); mirar(0.9);
      const pl = g.s === 'l' ? hit : 0, pr = g.s === 'r' ? hit : 0, A = i.A.clone(), D = d.A.clone(); A.y += 0.05 * g.pie * pl; D.y += 0.075 * g.pie * pr;
      pata('l', i, A, i.P, 0.35, -0.55, pl * g.pie); pata('r', d, D, d.P.clone().add(v3(0.10, 0, 0.12)), 0.55, -0.25, pr * g.pie);
      const S = wpos(bone('upperarm_' + g.s)), h = wpos(bone('hand_' + g.s)), c = wpos(bone('head')), H = g.mano(S, c, k, load, hit, h, t < g.golpe[1] && t > g.golpe[0] ? 1 - hit : 0); reach(g.s, H, v3(x * 0.45, -1, 0).lerp(v3(x * g.codo[0], g.codo[1], g.codo[2]), Math.max(hit, load * (g.codoL || 0))), v3(-x * 0.3, 0.25, -1).lerp(v3(x * g.pulgar[0], g.pulgar[1], g.pulgar[2]), hit), 1);
      if (cubre) { const z = o === 'l' ? 1 : -1; reach(o, wpos(bone('hand_' + o)).lerp(v3(c.x + z * 0.10, c.y - 0.13, c.z + 0.17), Math.max(hit, load * 0.7)), v3(z * 0.6, -1, 0), v3(-z * 0.3, 0.2, -1), 1); } } }; };
  const gancho2 = golpe({ s: 'r', carga: [0, 0.18], golpe: [0.2, 0.37], vuelta: [0.5, 0.95], yL: -0.14, yH: 0.86, av: 0.07, pie: 1, codo: [1, 0.12, 0.25], pulgar: [-0.1, 1, -0.3],
    mano: (S, c, k, l, w, h) => h.addScaledVector(v3(-0.05, -0.04, -0.05), l).lerp(S.clone().add(v3(0.36 * k, 0.03, 0.62 * k)), w) });
  const upper2 = golpe({ s: 'l', carga: [0, 0.2], golpe: [0.21, 0.38], vuelta: [0.5, 0.95], yL: 0.26, yH: -0.50, bajaL: 0.07, baja: -0.01, av: 0.04, incL: 0.14, inc: -0.04, pie: 1, codo: [0.35, -1, -0.2], pulgar: [1, 0.1, 0.1],
    mano: (S, c, k, l, w, h, ida) => { const ab = v3(S.x - 0.02, S.y - 0.40 * k / 0.54, S.z + 0.20), ar = v3(c.x + 0.01, c.y - 0.05, S.z + 0.62 * k); return h.lerp(ab, Math.max(l, ida)).lerp(ar, w); } });
  const higado = golpe({ s: 'l', carga: [0, 0.2], golpe: [0.22, 0.4], vuelta: [0.53, 0.98], yL: 0.24, yH: -0.62, bajaL: 0.12, baja: 0.13, dx: 0.05, av: 0.05, incL: 0.16, inc: 0.10, ladL: -0.16, lad: -0.16, pie: 1, codo: [1, -0.45, 0.05], codoL: 0.5, pulgar: [-0.2, 1, -0.3],
    mano: (S, c, k, l, w, h, ida) => { const ab = v3(S.x + 0.06, S.y - 0.36 * k / 0.54, S.z + 0.12), ar = v3(S.x - 0.32 * k, S.y - 0.44 * k, S.z + 0.60 * k); return h.lerp(ab, Math.max(l, ida)).lerp(ar, w); } });
  const volado = golpe({ s: 'r', carga: [0, 0.2], golpe: [0.21, 0.42], vuelta: [0.54, 1.05], yL: -0.20, yH: 0.80, bajaL: 0.03, baja: 0.09, dx: 0.05, av: 0.13, inc: 0.20, lad: -0.20, pie: 1, codo: [1, 0.75, -0.1], codoL: 0.4, pulgar: [-0.7, -0.5, -0.4],
    mano: (S, c, k, l, w, h, ida) => { const at = v3(S.x - 0.10, S.y + 0.05, S.z + 0.10), ar = v3(S.x + 0.36 * k, S.y + 0.02, S.z + 0.80 * k), p = h.lerp(at, Math.max(l, ida)).lerp(ar, w); const arco = Math.sin(Math.PI * w) * (ida ? 1 : 0.25); p.y += 0.26 * arco; p.x -= 0.10 * arco; return p; } });
  const codo2 = golpe({ s: 'r', carga: [0, 0.18], golpe: [0.19, 0.36], vuelta: [0.48, 0.92], yL: -0.14, yH: 0.72, bajaL: 0.07, baja: -0.01, av: 0.17, incL: 0.08, inc: 0.02, pie: 1.1, codo: [0.05, 1, 0.9], pulgar: [0.6, 0.2, -0.6],
    mano: (S, c, k, l, w, h) => h.addScaledVector(v3(0, -0.10, 0), l).lerp(v3(S.x + 0.045, S.y + 0.115, S.z - 0.075), w) });
  const cuerpo = golpe({ s: 'r', carga: [0, 0.18], golpe: [0.2, 0.38], vuelta: [0.5, 0.98], yL: -0.08, yH: 0.80, bajaL: 0.10, baja: 0.17, dx: 0.04, av: 0.10, incL: 0.10, inc: 0.22, pie: 1, codo: [0.5, -0.6, 0], pulgar: [-1, 0.25, 0],
    mano: (S, c, k, l, w, h) => h.lerp(v3(S.x + 0.17, S.y - 0.24 * k, S.z + 0.93 * k), w) });

  // Teep con la pierna de adelante y bloqueo con la canilla
  const tira = (d, w) => { mueve(0.03 * w * d[0], 0.02 * w, d[1] * w); giro('pelvis', d[2] * w, d[3] * w); giro('spine_01', d[4] * w, 0); giro('spine_02', d[4] * w, 0); root.updateMatrixWorld(true); mirar(0.9); };
  function teep(t) {
    const sube = ss(0, 0.2, t) * (1 - ss(0.62, 0.95, t)), hit = ss(0.2, 0.36, t) * (1 - ss(0.47, 0.62, t));
    return { load: 0, hit, arm() { root.updateMatrixWorld(true); const l = pierna('l'), d = pierna('r'), L = RESTW.legLen; tira([-1.2, -0.13 + 0.09 * hit / (sube || 1), -0.26, -0.18, -0.12], sube);
      const ap = d.A.clone(); ap.y += 0.02 * hit; ap.x += 0.05 * sube; pata('r', d, ap, d.P, 0.18, -0.55, sube);
      const H = wpos(bone('thigh_l')), K = H.clone().add(v3(0.03, 0.34, 0.94).normalize().multiplyScalar(L * 0.5)), junta = K.clone().add(v3(-0.02, -0.55, 0.30).normalize().multiplyScalar(L * 0.5)), lejos = H.clone().add(v3(-0.05, 0.13, 0.99).normalize().multiplyScalar(L * 0.985));
      pata('l', l, junta.lerp(lejos, hit), v3(0.05, 0.9, 0.5), -0.55 - 0.55 * hit, 0, sube); } }; }
  function bloqueo(t) {
    const w = ss(0, 0.2, t) * (1 - ss(0.5, 0.95, t));
    return { load: 0, hit: w, arm() { root.updateMatrixWorld(true); const l = pierna('l'), d = pierna('r'), L = RESTW.legLen; tira([-1.6, -0.03, 0.05, 0.10, 0.05], w); const ap = d.A.clone(); ap.x += 0.04 * w; pata('r', d, ap, d.P, 0.10, -0.5, w);
      const H = wpos(bone('thigh_l')), K = H.clone().add(v3(0.42, 0.42, 0.80).normalize().multiplyScalar(L * 0.5)), A = K.add(v3(0.04, -0.98, 0.05).normalize().multiplyScalar(L * 0.5)); pata('l', l, A, v3(0.5, 0.6, 0.9), -0.15, 0.35, w); } }; }
  // Esquiva: el tronco se corre y baja hacia un costado (1 = su derecha, -1 = su izquierda), los pies quedan y las manos no se mueven de la cara
  const esquiva = l => t => {
    const w = ss(0, 0.2, t) * (1 - ss(0.46, 0.85, t));
    return { load: 0, hit: w, arm() { if (w < 0.01) return; root.updateMatrixWorld(true); const i = pierna('l'), d = pierna('r'), F = v3(0, 0, 1); mueve(-0.10 * l * w, -0.10 * w, 0.02 * w);
      for (const [n, z, x, y] of [['pelvis', 0.06, 0.05, -0.12], ['spine_01', 0.15, 0.06, -0.06], ['spine_02', 0.17, 0.06, -0.06], ['spine_03', 0.13, 0.04, -0.04]]) { setWorld(bone(n), ROT(F, z * l * w).multiply(ROT(UP, y * l * w)).multiply(ROT(EX, x * w)).multiply(wq(bone(n)))); root.updateMatrixWorld(true); }
      pata('l', i, i.A, i.P, 0, 0, 0); pata('r', d, d.A, d.P, 0, 0, 0); mirar(0.75); guard(1, 1); } }; };
  // Paso: corre un pie desde donde está (x, y, z en metros) sin girarlo; sirve para que el cuerpo avance y los pies no patinen
  function pisada(l, x, y, z, P = null) { root.updateMatrixWorld(true); const o = pierna(l); legTo(l, o.A.clone().add(v3(x, y, z)), (P || o.P).clone().normalize(), 0, 0); setWorld(bone('foot_' + l), o.Q); bone('ball_' + l).quaternion.copy(o.Qb); root.updateMatrixWorld(true); }
  // Pie de apoyo en las patadas circulares: pivotea sobre la bola del pie hasta que el talón mira al objetivo (g: ángulo final del talón; 0 = justo al frente)
  const pivote = g => t => { const w = ss(0.08, 0.36, t) * (1 - ss(0.54, 0.95, t)); return { arm() { if (w < 0.01) return; root.updateMatrixWorld(true); const o = pierna('l'), B = wpos(bone('ball_l')), d = o.A.clone().sub(B); let da = g - Math.atan2(d.x, d.z); da = Math.atan2(Math.sin(da), Math.cos(da)); if (da < 0) da += 2 * Math.PI; da = Math.min(da, 1.25) * w;
    const Y = v3(0, 1, 0), P = o.P.clone().applyAxisAngle(Y, da * 0.55); legTo('l', B.clone().add(d.applyAxisAngle(Y, da)), P.normalize(), 0, 0); setWorld(bone('foot_l'), ROT(Y, da).multiply(o.Q)); bone('ball_l').quaternion.copy(o.Qb); root.updateMatrixWorld(true); } }; };
  // La circular sirve de base para la baja y la alta: mismo giro, otra altura de la pierna y del tronco
  const altura = (dy, inc) => t => { const w = ss(inc ? 0.25 : 0.16, inc ? 0.43 : 0.36, t) * (1 - ss(0.52, 0.76, t)); return { load: 0, hit: w, arm() { if (w < 0.01) return; root.updateMatrixWorld(true); if (inc) { const F = v3(0, 0, 1), q = ROT(F, inc * w * 0.4); for (const n of ['pelvis', 'spine_01', 'spine_02']) setWorld(bone(n), q.clone().multiply(wq(bone(n)))); root.updateMatrixWorld(true); mirar(0.6); guard(1, 0.25); }
    const d = pierna('r'), H = wpos(bone('thigh_r')), K = wpos(bone('calf_r')), v = d.A.clone().sub(H), b = dy, h = Math.hypot(v.x, v.z), n = v3(v.x / h * Math.cos(b), Math.sin(b), v.z / h * Math.cos(b)), A = H.clone().addScaledVector(n, v.length()); const P = K.clone().sub(H.clone().lerp(d.A, 0.5)); const f = wq(bone('foot_r')), ca0 = wq(bone('calf_r')).invert().multiply(f); pata('r', d, A, P, 0, 0, w); setWorld(bone('foot_r'), wq(bone('calf_r')).multiply(ca0)); root.updateMatrixWorld(true); } }; };

  // ---------- Guardia larga de Muay Thai: base baja y abierta, mano adelantada estirada y la de atrás en el mentón ----------
  function larga(t) {
    return { load: 0, hit: 0, arm() { const b = Math.sin(t * 2.6), sw = Math.sin(t * 1.3), by = root.position.y, pel = bone('pelvis'), lean = v3(0.02 + sw * 0.012, 0.95, 0.30).normalize(), side = v3(0.93, 0, 0.36), H = RESTW.legLen;
      toRest(); pel.position.copy(pel.parent.worldToLocal(v3(sw * 0.015, by + H * 0.90 + b * 0.006, -0.03))); pel.updateMatrixWorld(true);
      orient('pelvis', RESTW.pel[0], RESTW.pel[1], v3(0, 1, 0.10), side); aimDir('spine_01', 'spine_02', v3(0, 1, 0.22)); aimDir('spine_02', 'spine_03', lean);
      orient('spine_03', RESTW.chest[0], RESTW.chest[1], lean, v3(0.88, 0, 0.47)); aimDir('neck_01', 'head', v3(0, 0.90, 0.36)); root.updateMatrixWorld(true);
      setWorld(bone('head'), ROT(EX, 0.13).multiply(RESTW.q.get('head').clone())); root.updateMatrixWorld(true);
      legTo('l', v3(0.17, by + 0.085, 0.34), v3(0.35, 0.1, 1), 0, 0.12); legTo('r', v3(-0.21, by + 0.115, -0.36), v3(-0.75, 0.1, 0.8), 0.32, -0.75);
      const h = wpos(bone('head')), k = RESTW.armLen / 0.54;
      reach('l', v3(h.x + 0.07, h.y - 0.10 + b * 0.012, h.z + 0.50 * k), v3(0.5, -1, 0), v3(-0.7, 0.6, -0.1), 1);
      reach('r', v3(h.x - 0.12 * k, h.y - 0.17 + b * 0.006, h.z + 0.18 * k), v3(-0.75, -1, 0), v3(0.2, 0.2, -1), 1); } }; }

  // ---------- Entrada en calor: cuerpo suelto, de frente, sin guardia ----------
  // q: { h: alto de cadera (1 = parado), x, z: corrimiento, gp: giro de cadera, gt: giro del pecho, inc: inclinación adelante, lad: inclinación al costado, pl/pr: [x, alto del tobillo, z, puntera, polo], ml/mr: [x, y, z] desde el hombro, cl/cr: hacia dónde va el codo, cab: giro de cabeza }
  function suelto(q) { const by = root.position.y, pel = bone('pelvis'), L = RESTW.legLen, k = RESTW.armLen / 0.54, F = v3(0, 0, 1); toRest();
    pel.position.copy(pel.parent.worldToLocal(v3(q.x || 0, by + L * 1.105 * (q.h ?? 0.97) + (q.y || 0), q.z || 0))); pel.updateMatrixWorld(true);
    const gp = q.gp || 0, gt = q.gt || 0, inc = q.inc || 0, lad = q.lad || 0, gi = (n, x, y, z) => { setWorld(bone(n), ROT(UP, y).multiply(ROT(EX, x)).multiply(ROT(F, z)).multiply(RESTW.q.get(n).clone())); root.updateMatrixWorld(true); };
    gi('pelvis', inc * 0.55, gp, (q.lp ?? 0)); gi('spine_01', inc * 0.75, gp + (gt - gp) * 0.3, lad * 0.35); gi('spine_02', inc * 0.9, gp + (gt - gp) * 0.65, lad * 0.7); gi('spine_03', inc, gt, lad); gi('neck_01', inc * 0.5, gt * 0.5, lad * 0.5); gi('head', inc * 0.15, gt * (q.cab ?? 0.35), lad * 0.2);
    for (const [s] of SIDES) { const x = s === 'l' ? 1 : -1, p = q['p' + s] || [0.13, 0.085, 0, 0]; legTo(s, v3(x * p[0], by + p[1], p[2]), p[4] || v3(x * 0.28, 0.05, 1), p[3] || 0, x * (p[5] ?? 0.22));
      const m = q['m' + s], S = wpos(bone('upperarm_' + s)); if (m) reach(s, S.add(v3(x * m[0] * k, m[1] * k, m[2] * k)), (q['c' + s] || v3(0.6, -1, -0.4)).clone().multiply(v3(x, 1, 1)), (q.pul || v3(-0.4, 0.4, -1)).clone().multiply(v3(x, 1, 1)), 1); } }
  const TAU = Math.PI * 2, CALOR = {
    // salto de soga: rebote bajo, un pie y después el otro, muñecas que giran al lado de la cadera
    soga: t => { const f = t / 0.46, b = Math.abs(Math.sin(Math.PI * f)), par = Math.floor(f) % 2, a = TAU * f, pie = l => [0.10, 0.10 + 0.055 * b + (l ? 0.075 * b : 0), l ? -0.06 * b : 0.02, 0.30 + 0.25 * b]; return { h: 0.955, y: 0.055 * b, inc: 0.03, pl: pie(par), pr: pie(1 - par), ml: [0.20, -0.40 + 0.03 * Math.sin(a), 0.20 + 0.03 * Math.cos(a)], mr: [0.20, -0.40 + 0.03 * Math.sin(a), 0.20 + 0.03 * Math.cos(a)], cl: v3(0.35, -0.6, -1), cr: v3(0.35, -0.6, -1), pul: v3(0.5, 0.5, 0.6) }; },
    // círculos de brazos: extendidos a los costados, del chico al grande
    brazos: t => { const a = TAU * t / 1.15, r = 0.09 + 0.17 * ss(0, 9, t), m = [0.50, 0.02 + r * Math.sin(a), r * Math.cos(a)]; return { h: 0.965, y: 0.006 * Math.sin(a), pl: [0.19, 0.085, 0, 0], pr: [0.19, 0.085, 0, 0], ml: m, mr: m, cl: v3(0, -0.6, -1), cr: v3(0, -0.6, -1), pul: v3(0, 0.3, 1) }; },
    // círculos de cadera: manos en la cintura, los pies no se mueven
    cadera: t => { const a = TAU * t / 2.1, x = 0.115 * Math.sin(a), z = 0.085 * Math.cos(a); return { h: 0.945, x, z, inc: -z * 1.3, lad: x * 1.5, lp: -x * 0.9, pl: [0.22, 0.085, 0, 0], pr: [0.22, 0.085, 0, 0], ml: [0.06, -0.43, 0.07], mr: [0.06, -0.43, 0.07], cl: v3(1, 0.1, -0.55), cr: v3(1, 0.1, -0.55), pul: v3(-0.2, 0.2, -1) }; },
    // giros de tronco: brazos cruzados al frente, gira el pecho y la cadera acompaña
    tronco: t => { const g = Math.sin(TAU * t / 1.9), s = Math.sign(g) * Math.pow(Math.abs(g), 0.8), r = Math.max(0, s), l = Math.max(0, -s); return { h: 0.93, gt: 0.92 * s, gp: 0.28 * s, inc: 0.05, cab: 0.8, pl: [0.21, 0.085 + 0.05 * l, 0, 0.32 * l, null, 0.22 - 0.5 * l], pr: [0.21, 0.085 + 0.05 * r, 0, 0.32 * r, null, 0.22 - 0.5 * r], ml: [-0.02 + 0.10 * Math.cos(0.92 * s), -0.02, 0.26], mr: [-0.02 + 0.10 * Math.cos(0.92 * s), -0.02, 0.26], cl: v3(1, 0.05, 0.1), cr: v3(1, 0.05, 0.1), pul: v3(0, 1, 0) }; },
    // sentadilla: baja con la espalda derecha y las rodillas hacia afuera
    sentadilla: t => { const c = (t / 2.6) % 1, w = c < 0.42 ? ss(0, 0.42, c) : c < 0.52 ? 1 : 1 - ss(0.52, 0.92, c); return { h: 0.985 - 0.485 * w, z: -0.20 * w, inc: 0.62 * w, pl: [0.21, 0.085, 0, 0, v3(0.55, 0.1, 1), 0.42], pr: [0.21, 0.085, 0, 0, v3(-0.55, 0.1, 1), 0.42], ml: [-0.05 - 0.03 * w, -0.36 + 0.30 * w, 0.16 + 0.20 * w], mr: [-0.05 - 0.03 * w, -0.36 + 0.30 * w, 0.16 + 0.20 * w], cl: v3(0.7, -1, -0.1), cr: v3(0.7, -1, -0.1), pul: v3(-0.3, 1, -0.2) }; },
    // rodillas arriba: alternadas, a la altura de la cadera, con braceo
    rodillas: t => { const f = t / 0.50, l = Math.floor(f) % 2 === 0, u = Math.sin(Math.PI * (f % 1)), w = Math.pow(u, 0.75), sg = l ? 1 : -1, sube = [0.10, 0.085 + 0.50 * w, 0.20 * w, 0.30 * w, v3(sg * 0.10, 0.6, 1), 0.08], apoyo = [0.10, 0.10 + 0.035 * u, 0, 0.28]; const am = 0.17 * sg * w; return { h: 0.965, y: 0.035 * u, inc: -0.04 * w, gt: -0.13 * sg * w, cab: 0, pl: l ? sube : apoyo, pr: l ? apoyo : sube, ml: [0.03, -0.27 - am * 0.5, 0.20 - am], mr: [0.03, -0.27 + am * 0.5, 0.20 + am], cl: v3(0.25, -0.5, -1), cr: v3(0.25, -0.5, -1), pul: v3(-0.2, 1, -0.2) }; },
    // talones a la cola: la rodilla apunta al piso y el talón sube por atrás
    talones: t => { const f = t / 0.46, l = Math.floor(f) % 2 === 0, u = Math.sin(Math.PI * (f % 1)), sg = l ? 1 : -1, sube = [0.11, 0.085 + 0.62 * u, -0.34 * u, 1.55 * u, v3(sg * 0.05, -0.55, 1), 0.05], apoyo = [0.10, 0.10 + 0.035 * u, 0, 0.28]; const am = 0.12 * sg * u; return { h: 0.965, y: 0.035 * u, inc: 0.09, pl: l ? sube : apoyo, pr: l ? apoyo : sube, ml: [0.03, -0.27 - am * 0.5, 0.20 - am], mr: [0.03, -0.27 + am * 0.5, 0.20 + am], cl: v3(0.25, -0.5, -1), cr: v3(0.25, -0.5, -1), pul: v3(-0.2, 1, -0.2) }; } };

  // ---------- Captura de movimiento (CMU) llevada a este esqueleto ----------
  const MC = {};
  async function loadMocap(id) {
    if (MC[id]) return MC[id];
    const js = await json(`mocap/${id}.json`), J = js.joints, ix = n => J.indexOf(n), fr = js.frames, V = (a, j) => v3(a[j * 3], a[j * 3 + 1], a[j * 3 + 2]), p0 = fr[0];
    const side = V(p0, ix('LeftUpLeg')).sub(V(p0, ix('RightUpLeg'))).setY(0).normalize(), turn = quat().setFromUnitVectors(v3().crossVectors(side, UP), RESTW.F), org = V(p0, ix('Hips')).setY(0);
    const len = V(p0, ix('LeftUpLeg')).distanceTo(V(p0, ix('LeftLeg'))) + V(p0, ix('LeftLeg')).distanceTo(V(p0, ix('LeftFoot'))), sc = RESTW.legLen / len;
    const P = fr.map(f => J.map((_, j) => V(f, j).sub(org).applyQuaternion(turn).multiplyScalar(sc)));
    return (MC[id] = { P, ix, dur: (fr.length - 1) / js.fps, fps: js.fps }); }
  function mocapPose(clip, t) {
    const fi = Math.min(clip.P.length - 1.001, Math.max(0, t * clip.fps)), i0 = Math.floor(fi), w = fi - i0, at = n => clip.P[i0][clip.ix(n)].clone().lerp(clip.P[i0 + 1][clip.ix(n)], w), dv = (a, b) => at(b).sub(at(a));
    toRest(); const hips = at('Hips'), pel = bone('pelvis'); if (clip.off) hips.add(clip.off); pel.position.copy(pel.parent.worldToLocal(hips.add(root.position))); pel.updateMatrixWorld(true);
    orient('pelvis', RESTW.pel[0], RESTW.pel[1], dv('Hips', 'LowerBack').add(dv('Hips', 'Spine1')), dv('RightUpLeg', 'LeftUpLeg'));
    aimDir('spine_01', 'spine_02', dv('LowerBack', 'Spine1')); aimDir('spine_02', 'spine_03', dv('LowerBack', 'Spine1'));
    orient('spine_03', RESTW.chest[0], RESTW.chest[1], dv('Spine1', 'Neck1'), dv('RightArm', 'LeftArm')); aimDir('neck_01', 'head', dv('Neck1', 'Head'));
    const cF = v3().crossVectors(dv('RightArm', 'LeftArm'), UP).normalize(), pF = v3().crossVectors(dv('RightUpLeg', 'LeftUpLeg'), UP).normalize();
    for (const [s, S] of SIDES) {
      const bendOf = (a, b, k0) => { const n = a.clone().normalize(), v = b.clone().sub(n.multiplyScalar(b.dot(n))); return [v, Math.min(1, v.length() / (b.length() * k0 + 1e-6))]; };
      const up = dv(S + 'Arm', S + 'ForeArm'), lo = dv(S + 'ForeArm', S + 'Hand'), [b1, k1] = bendOf(up, lo, 0.35); b1.normalize().multiplyScalar(k1).add(cF.clone().multiplyScalar(1 - k1)); orient('upperarm_' + s, RESTW['arm' + s], RESTW.F, up, b1);
      const tn = s === 'l' ? 'LThumbEnd' : 'RThumbEnd'; if (clip.ix(tn) >= 0) orient('lowerarm_' + s, RESTW['lo' + s], RESTW['ht' + s], lo, dv(S + 'Hand', tn)); else aimDir('lowerarm_' + s, 'hand_' + s, lo);
      const th = dv(S + 'UpLeg', S + 'Leg'), sh = dv(S + 'Leg', S + 'Foot'), [b2, k2] = bendOf(th, sh, 0.3); b2.normalize().multiplyScalar(k2).add(pF.clone().multiplyScalar(-(1 - k2)));
      orient('thigh_' + s, RESTW['leg' + s], RESTW.F.clone().negate(), th, b2); aimDir('calf_' + s, 'foot_' + s, sh); aimDir('foot_' + s, 'ball_' + s, dv(S + 'Foot', S + 'ToeBase')); } }

  // ---------- Reproductor ----------
  // guard: cuánto se corrige cada brazo hacia la guardia (izquierdo, derecho) en ese movimiento
  const MOVES3D = { jab: { clip: 'punch-jab', guard: [1, 1], keep: 'r', lean: 0.24, mira: 0.85 }, cross: { clip: 'punch-cross', guard: [1, 1], keep: 'l', lean: 0.36, mira: 0.85 }, hook: { fn: hook, dur: 1.0, guard: [1, 1], mira: 0.7 }, front: { clip: 'kick-front', mirror: true, guard: [1, 0.9], mira: 0.8 }, round: { clip: 'kick-roundhouse', mirror: true, guard: [1, 0.25], mira: 0.7, fn3: pivote(-0.08) }, side: { clip: 'kick-side', mirror: true, guard: [0.9, 0.5], mira: 0.6 }, rodilla: { fn: rodilla, dur: 1.05, guard: [1, 1] }, codo: { fn: codo, dur: 0.95, guard: [1, 1] }, upper: { fn: upper, dur: 1.0, guard: [1, 1] }, teep: { fn: teep, dur: 1.0, guard: [1, 1] }, bloqueo: { fn: bloqueo, dur: 1.0, guard: [1, 1] }, gancho2: { fn: gancho2, dur: 1.0, guard: [1, 1] }, upper2: { fn: upper2, dur: 1.0, guard: [1, 1] }, higado: { fn: higado, dur: 1.0, guard: [1, 1] }, volado: { fn: volado, dur: 1.08, guard: [1, 1] }, codo2: { fn: codo2, dur: 0.95, guard: [1, 1] }, cuerpo: { fn: cuerpo, dur: 1.0, guard: [1, 1] }, esquiva: { fn: esquiva(1), dur: 0.9, guard: [1, 1] }, esquivai: { fn: esquiva(-1), dur: 0.9, guard: [1, 1] }, baja: { clip: 'kick-roundhouse', mirror: true, fn2: altura(-0.62, 0), fn3: pivote(-0.25), guard: [1, 0.25], mira: 0.7 }, alta: { clip: 'kick-roundhouse', mirror: true, fn2: altura(0.74, 0.85), fn3: pivote(0.12), guard: [1, 0.25], mira: 0.7 }, larga: { fn: larga, dur: 6, guard: [0, 0] } };
  for (const n in CALOR) MOVES3D[n] = { fn: t => ({ load: 0, hit: 0, arm() { suelto(CALOR[n](t)); } }), dur: 60, guard: [0, 0], libre: true };
  // la vista queda en el blanco mientras el torso gira: cuello y cabeza vuelven hacia donde miran en guardia
  let FRENTE = null; function mirar(k = 0) { if (!k) return; root.updateMatrixWorld(true); const R = wq(root), inv = R.clone().invert(), H = bone('head');
    for (const [n, w] of [['neck_01', 0.45 * k], ['head', k]]) { const b = bone(n), q = inv.clone().multiply(wq(b)); setWorld(b, R.clone().multiply(q.slerp(FRENTE[n], w))); root.updateMatrixWorld(true); } }
  const st = { cur: null, act: null, t: 0, g: [1, 1], speed: 1, cap: null, onend: null };
  async function prepare(names = Object.keys(MOVES3D)) { const need = ['fighting-idle', ...names.map(n => MOVES3D[n].clip).filter(Boolean)]; await Promise.all(need.map(loadClip));
    for (const n of new Set(need)) { const m = n === 'fighting-idle' || Object.values(MOVES3D).some(x => x.clip === n && x.mirror); if (m && !clips[n].mirrored) { clips[n] = mirrorClip(clips[n], n); clips[n].mirrored = true; } if (BACK[n] && !clips[n].straight) { clips[n] = straight(clips[n], BACK[n]); clips[n].straight = true; } }
    st.idle = mix.clipAction(clips['fighting-idle']); st.act = st.idle; toRest(); st.idle.play(); mix.setTime(0.2); trunk(0.30); root.updateMatrixWorld(true); const iv = wq(root).invert(); FRENTE = { neck_01: iv.clone().multiply(wq(bone('neck_01'))), head: iv.clone().multiply(wq(bone('head'))) }; raw.q = null; }
  // de pie y con los brazos abajo, para mirarle la cara; respira y mueve apenas la cabeza
  let relaxed = false, clock = 0; const setRelaxed = v => { if (v !== relaxed) { from(0.35); relaxed = v; raw.q = null; } };
  function relax(t) { toRest(); const b = Math.sin(t * 1.7), P = (n, x, y) => setWorld(bone(n), quat().setFromAxisAngle(UP, y).multiply(quat().setFromAxisAngle(v3(1, 0, 0), x)).multiply(wq(bone(n))));
    P('spine_02', b * 0.008, 0); P('neck_01', 0.05 + b * 0.006, Math.sin(t * 0.45) * 0.05); root.updateMatrixWorld(true); const h = wpos(bone('spine_03'));
    for (const [s] of SIDES) { const x = s === 'l' ? 1 : -1; reach(s, v3(h.x + x * 0.265, h.y - 0.37 - (RESTW.armLen - 0.54) + b * 0.002, h.z + 0.05), v3(x * 0.3, 0, -1), v3(-x * 0.35, 0.1, 1)); } handPose(); }
  // Toda transición parte de la última pose dibujada: así se puede cortar un movimiento en cualquier momento sin saltos
  const snap = { q: null, p: v3(), t: 1, f: 0.2 };
  const from = f => { snap.q = skel.bones.map(b => b.quaternion.clone()); snap.p.copy(bone('pelvis').position); snap.t = 0; snap.f = f; };
  const blend = dt => { if (!snap.q) return; snap.t += dt; const w = ss(0, snap.f, snap.t); if (w >= 1) { snap.q = null; return; } skel.bones.forEach((b, i) => { b.quaternion.copy(snap.q[i].clone().slerp(b.quaternion, w)); }); const p = bone('pelvis').position; p.copy(snap.p.clone().lerp(p, w)); root.updateMatrixWorld(true); };
  // el mezclador sólo escribe los huesos que cambiaron: hay que devolverle su pose cruda antes de avanzar, porque después se corrige encima
  const raw = { q: null, p: v3() }, step = dt => { if (raw.q) { skel.bones.forEach((b, i) => b.quaternion.copy(raw.q[i])); bone('pelvis').position.copy(raw.p); } mix.update(dt); raw.q = skel.bones.map(b => b.quaternion.clone()); raw.p.copy(bone('pelvis').position); };
  const only = a => { raw.q = null; mix.stopAllAction(); a.reset(); a.play(); st.act = a; };
  function toIdle(f = 0.26) { from(f); st.cap = null; only(st.idle); const n = st.cur; st.cur = null; if (n && st.onend) st.onend(n); }
  function play(name) { const m = MOVES3D[name]; if (!m) return false; from(0.16); st.cap = null; st.t = 0; st.cur = name;
    if (m.fn) only(st.idle); else { const a = mix.clipAction(clips[m.clip]); a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; only(a); } return true; }
  async function playMocap(id, a = 0, b = 1e9, loop = false) { const c = await loadMocap(id), i0 = Math.floor(a * c.fps), i1 = Math.min(c.P.length - 1, Math.floor(b * c.fps)), h = c.ix('Hips'), m = v3(); for (let i = i0; i <= i1; i++) m.add(c.P[i][h]); m.divideScalar(i1 - i0 + 1); c.off = v3(-m.x, 0, -m.z); from(0.35); st.cap = { c, a, b: Math.min(b, c.dur), loop }; st.t = a; st.cur = id; }
  function update(dt) { dt *= st.speed; st.t += dt; let H = null, m = MOVES3D[st.cur];
    if (st.cap && st.t >= st.cap.b) { if (st.cap.loop) { from(0.3); st.t = st.cap.a; } else toIdle(0.35); }
    if (st.cap) { mocapPose(st.cap.c, st.t); handPose(); }
    else if (relaxed && !st.cur) { clock += dt; relax(clock); }
    else { if (m && st.t > (m.fn ? m.dur : clips[m.clip].duration)) { toIdle(); m = null; }
      step(dt); handPose(); const G = m ? m.guard : [1, 1], r = Math.min(1, dt * 9); st.g[0] += (G[0] - st.g[0]) * r; st.g[1] += (G[1] - st.g[1]) * r;
      if (m && m.fn) H = m.fn(st.t); trunk(m ? m.lean : 0.30); if (m) mirar(m.mira); guard(st.g[0], st.g[1]); if (m && m.keep) cover(m.keep); if (H) { H.arm(); handPose(); } if (m && m.fn2) m.fn2(st.t).arm(); if (m && m.fn3) m.fn3(st.t).arm(); }
    blend(dt); if (!(m && m.libre)) ground(); }
  // pose exacta de un movimiento en un instante (para cuadros fijos y pruebas)
  function poseAt(name, t, free = false, op) {
    raw.q = null; snap.q = null; toRest(); mix.stopAllAction(); st.cap = null; const m = MOVES3D[name];
    if (m?.clip) { const a = mix.clipAction(clips[m.clip]); a.reset(); a.play(); mix.setTime(t); } else { st.idle.reset(); st.idle.play(); mix.setTime(name === 'idle' ? t % clips['fighting-idle'].duration : 0.2); }
    handPose(); const H = m?.fn?.(t, op); trunk(m ? m.lean : 0.30);
    if (m) mirar(m.mira);
    guard(...(m ? m.guard : [1, 1]));
    if (m?.keep && !free) cover(m.keep);
    if (H) { H.arm(); handPose(); }
    m?.fn2?.(t).arm(); m?.fn3?.(t).arm();
    if (!m?.libre) ground();
  }
  // golpe y guardia que respira, mezclados: w = 0 guardia, w = 1 el golpe en su instante t. Es lo que usa la app.
  function combina(name, t, reloj, w) { if (w <= 0.001) return poseAt('idle', reloj); if (w >= 0.999) return poseAt(name, t);
    poseAt('idle', reloj); const q = skel.bones.map(b => b.quaternion.clone()), pv = bone('pelvis'), p = pv.position.clone(); poseAt(name, t); skel.bones.forEach((b, i) => b.quaternion.copy(q[i].slerp(b.quaternion, w))); pv.position.copy(p.lerp(pv.position, w)); ground(); }
  return { T, combina, contact, jointsPose, palma, agarra, ejes, camaron, upa, dedos, manos, apoyo, cobra, nino, talon, planta, braceo, pies, flexion, lowestY, setRelaxed, relax, MOVES3D, prepare, play, playMocap, update, poseAt, loadMocap, mocapPose, state: st, setSpeed: v => { st.speed = v; }, root, part, skel, bone, wpos, wq, mix, clips, loadClip, handPose, setHand: k => { HAND = k; }, setGear, setFace, setBand, setMask, ground, toRest, setWorld, aimDir, orient, reach, pierna, pisada, pisa, guard, cover, mirrorClip, RESTW, REST, REST_PEL, GLOVES, get gear() { return GEAR; }, get face() { return FACE; } };
}
