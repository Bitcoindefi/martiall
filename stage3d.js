// Escenario 3D de la app: un solo lienzo que se muda entre el tutorial y el juego, con las dos vistas (diagonal y de frente).
// Si el teléfono no puede o va lento, la app sigue con las fotos del mismo coach (fotos.js).
import { prep, poseAt, joints, applySteps, lowest, ukeAt, GROUND } from './coach.js';
import { idlePose } from './fx.js';
import { conBolsa, createBolsa } from './bolsa3d.js';
import { createImpacto } from './impacto3d.js';

const FIGHT = ['mt', 'kb', 'bx', 'mm'], ABIERTA = ['yo', 'ju', 'bj', 'wr', 'gr', 'sb', 'sy'], STRIKE = { hook: 'hook', upper: 'upper', elbow: 'elbow', rkick: 'round', highkick: 'round', lowkick: 'low', sidekick: 'side', knee: 'knee' };
export const supports = (m, disc) => !!m && !!m.f;
export const FACE = 10, CASCO = 3;   // la cara elegida y cuál de los 10 cascos usa la app
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a || 1e-6), 0, 1); return x * x * (3 - 2 * x); };
// datos para posar al personaje en el instante t de la técnica m
export function poseData(m, t, disc, now = null) {
  const P = prep(m), tt = cl(t, 0, P.T); let p = poseAt(m, tt);
  if (now !== null && !m.hold) { const lastGuard = m.f[m.f.length - 1].p === m.f[0].p ? P.times[m.f.length - 2] : P.T; if (t >= P.T - 0.02 || (tt >= lastGuard && !m.loop) || tt <= 0.001) p = idlePose(p.p, p.root, m, now, true); }
  const J = applySteps(m, tt, joints(p.p, p.root)), fight = FIGHT.includes(disc), low = GROUND - 3;
  const hands = ['l', 'r'].filter(s => J[s === 'l' ? 'aF' : 'aN'].w[1] > low - 9).join(''), o = { fight: fight ? 1 : 0, hands, air: Math.max(0, (low - lowest(J)) * 0.0098) };
  const kind = fight && STRIKE[m.id], hit = m.hits && m.hits[0];
  if (kind && hit) { const i = hit.f, a = P.times[Math.max(0, i - 1)], b = P.times[i], c = P.times[Math.min(P.times.length - 1, i + 1)]; o.strike = { kind, w: tt <= b ? ss(a - 0.04, b, tt) : 1 - ss(b + 0.03, Math.max(c, b + 0.2), tt) }; }
  if (fight) o.guard = kind === 'knee' ? [1 - o.strike.w, 1 - o.strike.w] : kind === 'round' || kind === 'low' ? [1, 1 - 0.75 * o.strike.w] : [1, 1];
  return { J, o, gear: fight ? 'box' : 'wraps', hand: hands || ABIERTA.includes(disc) || m.id === 'kmpalm' ? 'open' : 'fist' };   // la mano se abre solo para apoyarla en el piso y en yoga
}

// Técnicas con movimiento propio en 3D (el mismo de los videos): para cada fase de la técnica, el instante del movimiento que le toca
const CLIP = { jab: ['jab', 0.04, 0.25, 0.32, 0.56, 0.93], cross: ['cross', 0.06, 0.33, 0.46, 0.72, 1.15], hook: ['hook', 0, 0.34, 0.48, 0.78, 1], upper: ['upper', 0, 0.2, 0.38, 0.5, 0.76, 1], elbow: ['codo', 0, 0.33, 0.45, 0.7, 0.95], hook2: ['gancho2', 0, 0.37, 0.5, 0.8, 1], upper2: ['upper2', 0, 0.2, 0.38, 0.5, 0.78, 1], liver: ['higado', 0, 0.2, 0.4, 0.52, 0.82, 1], overhand: ['volado', 0, 0.22, 0.42, 0.54, 0.88, 1.08], body: ['cuerpo', 0, 0.38, 0.5, 0.8, 1], elbow2: ['codo2', 0, 0.17, 0.36, 0.48, 0.76, 0.95], knee: ['rodilla', 0, 0.18, 0.44, 0.56, 0.78, 1.05],
  frontkick: ['front', 0.04, 0.3, 0.46, 0.52, 0.64, 1], rkick: ['round', 0.04, 0.2, 0.42, 0.48, 0.67, 1.1], sidekick: ['side', 0.04, 0.29, 0.43, 0.49, 0.62, 1.08],
  teep: ['teep', 0, 0.2, 0.37, 0.46, 0.6, 1], check: ['bloqueo', 0, 0.22, 0.48, 0.72, 1], highkick: ['alta', 0.04, 0.2, 0.44, 0.5, 0.68, 1.1], lowkick: ['baja', 0.04, 0.2, 0.42, 0.48, 0.67, 1.1] };
export function clipDe(m, t) { const K = CLIP[m.id], P = K && prep(m); if (!K || P.times.length !== K.length - 1) return null; const x = cl(t, 0, P.T); let i = 1; while (i < P.times.length - 1 && x > P.times[i]) i++;
  const a = P.times[i - 1], b = P.times[i]; return { n: K[0], t: K[i] + (K[i + 1] - K[i]) * cl((x - a) / (b - a || 1e-6), 0, 1), w: ss(0, 0.09, x) * (1 - ss(P.T - 0.24, P.T, x)) }; }
// Técnicas en pareja: el rival de los videos hace de compañero. Se posa en el origen y después se lo espeja enfrente del coach
const KU = 0.0098;
export async function pareja(T, base, sc) {
  const { createCoach } = await import('./coach3d.js'), c = await createCoach(T, { base, face: FACE }), g = new T.Group(); g.add(c.root); sc.add(g); await c.setMask(CASCO); c.setGear('wraps');
  c.root.traverse(o => { if (!o.isMesh) return; const f = m => { const n = (o.name + ' ' + (m.name || '')).toLowerCase(), v = m.clone(); if (/short|cord|band|ankle/.test(n)) { const p = v.onBeforeCompile; v.onBeforeCompile = (q, r) => { p && p.call(v, q, r); q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb=diffuseColor.bgr;'); }; v.customProgramCacheKey = () => 'rojo' + n; } if (/body|skin|piel/.test(n)) v.color.multiply(new T.Color(0.80, 0.70, 0.62)); return v; }; o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material); });
  const K = c.RESTW.legLen / 84;
  return { g, c, pone(m, t, south) { const U = ukeAt(m, t); if (!U) return false; g.position.set(0, 0, 0); g.scale.set(1, 1, 1); g.updateMatrixWorld(true); const J = joints(U.p, [0, U.y]), low = GROUND - 3; c.setHand('open'); c.jointsPose(J, { air: Math.max(0, (low - lowest(J)) * KU) }); c.handPose(); g.position.z = U.x * K; g.scale.z = -1; if (south) g.scale.x = -1; g.updateMatrixWorld(true); return true; } }; }
// Elementos de entrenamiento sobre la lona: soga para rolar, escalera de coordinación y aros que marcan los pasos
export function elementos(T, K) { const ro = new T.MeshStandardMaterial({ color: '#ff3b4e', roughness: 0.6 }), os = new T.MeshStandardMaterial({ color: '#2a2630', roughness: 0.5 }), C = {};
  const caja = (g, m, w, h, d, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); };
  const crea = m => { const g = new T.Group(), pr = m.prop, P = prep(m), J = t => { const q = poseAt(m, t); return joints(q.p, q.root); };
    if (pr.type === 'rope') { const y = (GROUND - J(0).hc[1] - 9) * K, x = -0.36; caja(g, ro, 0.022, 0.022, 5.6, x, y, 1.25); for (const z of [-1.55]) { caja(g, os, 0.05, y + 0.06, 0.05, x, (y + 0.06) / 2, z); caja(g, os, 0.34, 0.03, 0.34, x, 0.015, z); } }
    if (pr.type === 'ladder') { for (const x of [-0.26, 0.26]) caja(g, ro, 0.035, 0.012, 3.3, x, 0.006, 0); for (let z = -1.65; z <= 1.66; z += 0.33) caja(g, ro, 0.52, 0.012, 0.035, 0, 0.007, z); }
    if (pr.type === 'rings') for (const k of pr.at) { const L = J(P.times[k]).lF, r = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 0.008, 40, 1, true), ro), a = new T.Mesh(new T.CircleGeometry(0.17, 40), new T.MeshBasicMaterial({ color: '#ff3b4e', transparent: true, opacity: 0.4, depthWrite: false })); r.material.side = T.DoubleSide; for (const o of [r, a]) o.position.set(-(L.za + L.zt) / 2 * K, 0.006, (L.a[0] + L.to[0]) / 2 * K); a.rotation.x = -Math.PI / 2; g.add(r, a); }
    return g; };
  const G = new T.Group(); return { g: G, pone(m, south) { for (const k in C) C[k].visible = false; if (m && m.prop) { (C[m.id] ||= (() => { const g = crea(m); G.add(g); return g; })()).visible = true; G.scale.x = south ? -1 : 1; } } }; }
// lo que acompaña al coach en esa técnica (compañero y elementos). Devuelve dónde queda el centro de la escena
function acompana(m, t, south) {
  if (m.prop && !S.el) { S.el = elementos(S.T, S.coach.RESTW.legLen / 84); S.sc.add(S.el.g); } if (S.el) S.el.pone(m, south);
  if (m.uke && !S.par && !S.parL) S.parL = pareja(S.T, S.base, S.sc).then(p => { S.par = p; }).catch(e => console.warn('compañero 3D:', e && e.message));
  const si = !!(m.uke && S.par && S.par.pone(m, t, south)); if (S.par) S.par.g.visible = si; if (!m.uke) return null;
  const z = S.coach.wpos(S.coach.bone('pelvis')).z; return (z + (si ? S.par.g.position.z : z + 0.9)) / 2; }
export function posar(c, m, t, D, reloj) { const k = D.o.fight && (!S || S.clips) ? clipDe(m, t) : null; c.setHand(D.hand); if (k) c.combina(k.n, k.t, reloj, k.w); else { c.jointsPose(D.J, D.o); c.handPose(); } }

// ---------- Dibujo ----------
const VH = 2.35, VW = 2.15, FOV = 26;   // lo que tiene que entrar en cada vista, en metros
let L = null, S = null, broken = false, host = null;
export const webgl2 = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };
export const status = () => broken ? 'no' : S ? 'listo' : L ? 'cargando' : 'espera';
// carga una sola vez, recién cuando hace falta
export function load(base = './3d/') {
  if (S || broken) return Promise.resolve(S); if (L) return L;
  if (!webgl2()) { broken = true; return Promise.resolve(null); }
  return (L = (async () => {
    const T = await import('./3d/three-lite.js'), { createCoach } = await import('./coach3d.js'), { createArena } = await import('./arena3d.js');
    const cv = document.createElement('canvas'); cv.className = 'c3d'; cv.setAttribute('aria-hidden', 'true');
    const R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.setScissorTest(true); R.autoClear = false;
    const sc = new T.Scene(); sc.background = new T.Color('#0d0b12'); const arena = await createArena(T, sc, { base, renderer: R }), coach = await createCoach(T, { base, face: FACE }), mir = new T.Group(); mir.add(coach.root); sc.add(mir);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); drop(); });
    const cams = [0, 1].map(() => new T.PerspectiveCamera(FOV, 1, 0.1, 40));
    coach.prepare().then(() => { if (S) { S.clips = true; S.bagKey = ''; } }).catch(e => console.warn('movimientos 3D:', e && e.message));
    return (S = { T, base, cv, R, sc, arena, coach, mir, cams, pr: Math.min(globalThis.devicePixelRatio || 1, 2), w: 0, h: 0, slow: 0, n: 0, last: 0, key: '', pose: null });
  })().catch(e => { console.warn('coach 3D:', e && e.message); broken = true; return null; })); }
let mask = 0; export const setMask = on => { mask = on ? CASCO : 0; };   // casco de gallo
// Fotos fijas de cada fase para la guía paso a paso, con el recorrido del golpe proyectado encima. Usa el mismo lienzo y lo deja como estaba.
export async function stills(m, disc, times, { yaw = 32, south = false, w = 320, h = 252 } = {}) {
  if (!supports(m, disc) || !(await load())) return null; if (m.uke) { acompana(m, 0, south); await S.parL; }
  const c = S.coach, T = S.T; if (S.bag) S.bag.g.visible = false; if (S.mask !== mask) S.mask = mask; await c.setMask(mask); if (broken) return null;
  const cam = new T.PerspectiveCamera(FOV, w / h, 0.1, 40), r = yaw * Math.PI / 180, d = Math.max(2.2 / 2, 2.5 / 2 / (w / h)) / Math.tan(FOV * Math.PI / 360);
  cam.position.set(-Math.cos(r) * d, 1.25, Math.sin(r) * d); cam.lookAt(new T.Vector3(0, 0.93, 0)); cam.updateMatrixWorld(true);
  const pose = t => { const D = poseData(m, t, disc); if (c.gear !== D.gear) c.setGear(D.gear); S.mir.scale.x = 1; S.mir.updateMatrixWorld(true); posar(c, m, t, D, 0.2); S.mir.scale.x = south ? -1 : 1; S.mir.updateMatrixWorld(true); };
  const ends = ['hand_l', 'hand_r', 'foot_l', 'foot_r'], at = n => { const v = c.wpos(c.bone(n)), q = v.clone().project(cam); return [v, (q.x + 1) / 2 * w, (1 - q.y) / 2 * h]; };
  S.R.setPixelRatio(1); S.R.setSize(w * 2, h * 2, false); S.R.shadowMap.autoUpdate = true; const out = [];
  try { times.forEach((t, i) => {
    let path = null;
    if (i) { const N = 10, tr = ends.map(() => []); for (let k = 0; k <= N; k++) { pose(times[i - 1] + (t - times[i - 1]) * k / N); ends.forEach((n, j) => tr[j].push(at(n))); }
      const far = tr.map(a => Math.hypot(a[N][1] - a[0][1], a[N][2] - a[0][2]) < w * 0.05 ? 0 : a[N][0].distanceTo(a[0][0])), j = far.indexOf(Math.max(...far)); if (far[j] > 0.16) { const p = [0, N / 2, N].map(k => [tr[j][k][1], tr[j][k][2]]); path = [p[0], [2 * p[1][0] - (p[0][0] + p[2][0]) / 2, 2 * p[1][1] - (p[0][1] + p[2][1]) / 2], p[2]]; } }
    pose(t); { const z = acompana(m, t, south), k = z === null ? 1 : 1.18; if (!i) { cam.position.set(-Math.cos(r) * d * k, 1.25, (z || 0) + Math.sin(r) * d * k); cam.lookAt(new T.Vector3(0, 0.93, z || 0)); cam.updateMatrixWorld(true); } } S.R.setViewport(0, 0, w * 2, h * 2); S.R.setScissor(0, 0, w * 2, h * 2); S.arena.update(cam, c); S.R.clear(); S.R.render(S.sc, cam); out.push({ src: S.cv.toDataURL('image/jpeg', 0.86), path, w, h }); }); }
  finally { S.w = 0; S.pose = null; if (host && S.again) S.again(); }
  return out; }
// Bolsa del tutorial: se mide dónde llega el golpe de esa técnica y se la cuelga ahí; cada vuelta del movimiento la golpea
const PT = (c, n) => n.startsWith('tibia') ? c.wpos(c.bone('calf' + n.slice(5))).lerp(c.wpos(c.bone('foot' + n.slice(5))), 0.5) : c.wpos(c.bone(n));
function bolsa(m, disc, t, south) {
  const n = FIGHT.includes(disc) && m.hits && conBolsa[m.id], c = S.coach; if (!n) { if (S.bag) S.bag.g.visible = false; S.bagKey = ''; S.bagOk = false; return; }
  if (!S.bag) { S.bag = createBolsa(S.T, S.base); S.sc.add(S.bag.g); S.imp = createImpacto(S.T); S.sc.add(S.imp.g); }
  const P = prep(m), th = P.times[m.hits[0].f], key = m.id + (south ? 's' : 'o');
  if (S.bagKey !== key) { S.bagKey = key; const D = (x) => { posar(c, m, x, poseData(m, x, disc), S.last); }; let bn = n; if (n === 'lowerarm') { D(th - 0.08); const a = ['l', 'r'].map(s => PT(c, 'lowerarm_' + s)); D(th); const b = ['l', 'r'].map((s, i) => PT(c, 'lowerarm_' + s).distanceTo(a[i])); bn = 'lowerarm_' + (b[0] > b[1] ? 'l' : 'r'); }
    if (/^(ball|tibia|calf)$/.test(n)) { D(th); bn = n + (PT(c, 'foot_l').y > PT(c, 'foot_r').y ? '_l' : '_r'); }   // la pierna que está en el aire
    D(th - 0.05); const a = PT(c, bn); D(th); const p = PT(c, bn), d = p.clone().sub(/^(hook|hook2|elbow|rkick|highkick)$/.test(m.id) ? a : c.wpos(c.bone('pelvis'))); d.y = 0; if (d.lengthSq() < 1e-6) d.set(0, 0, 1); d.normalize(); p.addScaledVector(d, /^(hand|ball)/.test(bn) ? 0.09 : 0.05); if (south) { p.x *= -1; d.x *= -1; } S.bagOk = S.bag.ubicar(p, d); S.imp.limpiar(); S.impP = p.clone().addScaledVector(d, 0.03); S.impD = d.clone(); S.bagT = t; }
  if (S.bagOk && S.bagT < th && t >= th && t - S.bagT < 0.3) { S.bag.golpe(S.last); if ((S.q ?? 1) > 0.6) S.imp.golpe(S.last, S.impP, S.impD); } S.bagT = t; S.bag.g.visible = S.bagOk; if (S.bagOk) S.bag.update(S.last);
}
export function drop() { broken = true; unmount(); }
export function unmount() { if (host) { host.classList.remove('is3d'); host = null; } if (S && S.cv.parentNode) S.cv.remove(); }
function size(el) { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return false; if (w !== S.w || h !== S.h || S.prNow !== S.pr) { S.w = w; S.h = h; S.prNow = S.pr; S.R.setPixelRatio(S.pr); S.R.setSize(w, h, false); } return true; }
// El: contenedor .split; yaws: ángulo de cámara de cada panel (0 = de costado, 90 = de frente). Devuelve true si dibujó.
export function draw(el, m, t, disc, { yaws = [32, 74], south = false, bag = false, now = performance.now() / 1000 } = {}) {
  if (!S || broken || !supports(m, disc)) { if (host === el) unmount(); return false; }
  if (host !== el) { unmount(); host = el; el.appendChild(S.cv); el.classList.add('is3d'); S.w = 0; S.last = 0; }
  if (!size(el)) return true;
  S.again = () => draw(el, m, t, disc, { yaws, south, bag, now });
  const dt = S.last ? now - S.last : 0; S.last = now;
  // si el teléfono no llega, primero saca público y efectos, después baja la resolución y si no alcanza vuelve al coach dibujado
  if (dt > 0 && dt < 0.5) { S.slow = S.slow * 0.95 + dt * 0.05; if (++S.n > 50) { if (S.slow > 0.030 && (S.q ?? 1) > 0.35) { S.q = (S.q ?? 1) > 0.6 ? 0.55 : 0.3; S.arena.setQuality(S.q); S.n = 0; } else if (S.slow > 0.034 && S.pr > 1) { S.pr = Math.max(1, S.pr - 0.35); S.n = 0; } else if (S.slow > 0.075) { S.n = 0; S.slowHits = (S.slowHits || 0) + 1; if (S.slowHits > 2) { drop(); return false; } } } }
  const c = S.coach, D = poseData(m, t, disc, now), bones = c.skel.bones, pel = c.bone('pelvis');
  const prev = S.pose;
  if (c.gear !== D.gear) c.setGear(D.gear); if (S.band !== disc) { S.band = disc; c.setBand(true); }
  if (S.mask !== mask) { S.mask = mask; c.setMask(mask); }
  S.mir.scale.x = 1; S.mir.updateMatrixWorld(true); if (bag) bolsa(m, disc, t, south); else if (S.bag) S.bag.g.visible = false; posar(c, m, t, D, now);
  // suavizado de unos 25 ms entre cuadros: saca los tirones al cambiar de técnica o de fase sin atrasar el golpe
  if (prev && dt > 0 && dt < 0.5) { const w = 1 - Math.exp(-dt * (S.key === m.id ? 40 : 14)); if (S.key !== m.id && now - (S.keyT || 0) > 0.25) { S.keyT = now; S.nextKey = m.id; } if (S.nextKey === m.id && now - S.keyT > 0.2) S.key = m.id;
    bones.forEach((b, i) => { b.quaternion.copy(prev.q[i].slerp(b.quaternion, w)); }); pel.position.copy(prev.p.lerp(pel.position, w)); c.root.updateMatrixWorld(true); S.pose = prev; }
  else { S.key = m.id; S.pose = { q: bones.map(b => b.quaternion.clone()), p: pel.position.clone() }; }
  if (south) { S.mir.scale.x = -1; S.mir.updateMatrixWorld(true); }
  const zc = acompana(m, t, south);
  const n = yaws.length, gap = n > 1 ? 3 : 0, col = S.h > S.w * 1.15, pw = col ? S.w : (S.w - gap * (n - 1)) / n, ph = col ? (S.h - gap * (n - 1)) / n : S.h, a = pw / ph, tan = Math.tan(FOV * Math.PI / 360), d = Math.max(VH / 2 / tan, VW / 2 / (tan * a));
  yaws.forEach((y, i) => { if (bag && !i && !south && (m.id === 'hook' || m.id === 'elbow')) y = 180 - y; if (bag && !i && m.id === 'elbow2') y = 6; const r = y * Math.PI / 180,   // el codo ascendente se ve de perfil; el gancho y el codazo cruzan hacia la cámara: se los mira del otro lado para que la bolsa no tape
     cam = S.cams[i], cz = bag && S.bagOk && i === 0 ? cl(S.bag.g.position.z * 0.42, 0, 0.55) : 0; cam.aspect = a; cam.updateProjectionMatrix(); const zz = zc === null ? cz : zc, dd = Math.min(d * (zc !== null ? 1.16 : cz ? 1.08 : 1), 7.4); cam.position.set(-Math.cos(r) * dd, 1.25, zz + Math.sin(r) * dd); if (dd < d) cam.fov = 2 * Math.atan(tan * d / dd) * 180 / Math.PI; else cam.fov = FOV; cam.updateProjectionMatrix(); cam.lookAt(new S.T.Vector3(0, 0.98, zz));
    const x = col ? 0 : i * (pw + gap), yy = col ? (n - 1 - i) * (ph + gap) : 0; S.R.setViewport(x, yy, pw, ph); S.R.setScissor(x, yy, pw, ph); S.arena.update(cam, c); if (S.bag && bag) S.bag.g.visible = !!S.bagOk && i === 0; if (S.imp) { S.imp.g.visible = !!bag && !!S.bagOk && i === 0; if (S.imp.g.visible) S.imp.update(S.last, cam); } S.R.shadowMap.autoUpdate = i === 0; S.R.clear(); S.R.render(S.sc, cam); });
  return true; }
