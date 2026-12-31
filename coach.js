// Coach paper low-poly 2.5D: cinemática directa + polígonos facetados en SVG.
export const LEN = { torso: 60, neck: 7, head: 13, ua: 30, fa: 28, th: 42, sh: 42, ft: 15 };
export const GROUND = 190;
const RAD = Math.PI / 180;
const dv = a => [Math.cos(a * RAD), Math.sin(a * RAD)];
const ad = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sc = (a, k) => [a[0] * k, a[1] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const LIGHT = [0.55, -0.83];
// Cámara 2.5D: giro (yaw) alrededor del eje vertical. 0 = de costado, ~35 = diagonal, ~70 = casi de frente.
export const HW = { sh: 14.5, hip: 7, torso: 12, head: 8.5 };
// pitch: la cámara mira un poco desde arriba (grados); lo cercano (más profundidad = más cerca, como en el orden de dibujo) baja en pantalla y el piso se ve como un plano. 0 = de perfil puro.
export const VIEW = { yaw: 35, pitch: 0 };
const camOf = yaw => { const r = (yaw ?? VIEW.yaw) * RAD, p = (VIEW.pitch || 0) * RAD; return { C: Math.cos(r), S: Math.sin(r), cp: Math.cos(p), sp: Math.sin(p) }; };
// x, z del plano del piso y altura y -> pantalla, con giro y cabeceo
export const project = (x, y, z, yaw) => { const { C, S, cp, sp } = camOf(yaw); return [x * C - z * S, GROUND + (y - GROUND) * cp + (x * S + z * C) * sp]; };
// Proyecta las articulaciones a la pantalla (para efectos, sombras y objetos). o = { yaw, mir, ox, oy }
export function screen(J, o = {}) {
  const { C, S, cp, sp } = camOf(o.yaw), X = (p, z) => { const x = o.mir ? (o.ox || 0) - p[0] : p[0] + (o.ox || 0); z += o.oz || 0; return [x * C - z * S, GROUND + (p[1] + (o.oy || 0) - GROUND) * cp + (x * S + z * C) * sp]; };
  const A = a => ({ e: X(a.e, a.ze ?? 0), w: X(a.w, a.zw ?? 0), fa: a.fa }), L = l => ({ k: X(l.k, l.zk ?? 0), a: X(l.a, l.za ?? 0), to: X(l.to, l.zt ?? 0) });
  return { hip: X(J.hip, 0), sh: X(J.sh, 0), neck: X(J.neck, 0), hc: X(J.hc, 0), t: J.t, h: J.h, aN: A(J.aN), aF: A(J.aF), lN: L(J.lN), lF: L(J.lF) };
}

// ---------- Pasos reales (desplazamiento) ----------
// Para cada técnica: cuánto avanza cada pie en el plano lateral y cuándo ([desde, hasta, distancia], en segundos de la técnica).
// 'r' = ese pie va con la cadera (es la pierna que patea). La cadera va entre los pies, o cargada sobre el pie de apoyo (w).
// Los pies que están en el piso quedan fijos y la pierna se resuelve con IK de dos huesos, con la rodilla hacia adelante,
// así el cuerpo se traslada sin que los pies patinen.
const KICKS = (T, d = 12) => ({ lF: [[0, 0.15, d], [T - 0.28, T - 0.08, -d]], lN: 'r', w: 0.7, sup: 'lF' });
const FRONTLEG = (T, d = 10) => ({ lN: [[0, 0.18, d], [T - 0.3, T - 0.06, -d]], lF: 'r', w: 0.7, sup: 'lN' });
export const STEPS = {
  jab: { lF: [[0, 0.16, 14], [0.58, 0.74, -14]], lN: [[0.12, 0.3, 14], [0.47, 0.62, -14]] },
  cross: { lF: [[0, 0.15, 8], [0.62, 0.78, -8]], lN: [[0.14, 0.3, 8], [0.53, 0.66, -8]] },
  lowkick: KICKS(0.86), rkick: KICKS(0.9), highkick: KICKS(0.96), maegeri: KICKS(0.93, 10), frontkick: KICKS(0.9, 10), knee: KICKS(0.97, 8),
  teep: FRONTLEG(0.9), sidekick: FRONTLEG(0.94),
};
const sm = u => u * u * (3 - 2 * u);
const dispAt = (L, t) => L.reduce((s, [a, b, d]) => s + d * (t <= a ? 0 : t >= b ? 1 : sm((t - a) / (b - a))), 0);
const liftAt = (L, t) => L.reduce((s, [a, b]) => s + (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0), 0);
export function applySteps(m, t, J) {
  const S = m && STEPS[m.id]; if (!S) return J;
  const dN = Array.isArray(S.lN) ? dispAt(S.lN, t) : null, dF = Array.isArray(S.lF) ? dispAt(S.lF, t) : null;
  const root = S.w ? (S.sup === 'lF' ? dF : dN) * S.w : ((dN || 0) + (dF || 0)) / 2;
  if (!root && !dN && !dF) return J;
  const mv = p => [p[0] + root, p[1]], hip = mv(J.hip);
  const arm = A => ({ ...A, e: mv(A.e), w: mv(A.w) });
  const leg = (L, d, sched) => {
    const k = mv(L.k), a = mv(L.a), to = mv(L.to);
    if (d === null) return { ...L, k, a, to };
    const lift = liftAt(sched, t) * 5, tgt = [L.a[0] + d, L.a[1] - lift];
    if (Math.abs(tgt[0] - a[0]) < 0.3 && lift < 0.2) return { ...L, k, a, to };
    // IK de dos huesos: cadera fija, tobillo al objetivo, rodilla del lado de adelante
    const l1 = Math.hypot(L.k[0] - J.hip[0], L.k[1] - J.hip[1]), l2 = Math.hypot(L.a[0] - L.k[0], L.a[1] - L.k[1]);
    let dx = tgt[0] - hip[0], dy = tgt[1] - hip[1], dd = Math.hypot(dx, dy) || 1; const mx = (l1 + l2) * 0.999;
    if (dd > mx) { dx *= mx / dd; dy *= mx / dd; dd = mx; }
    const ca = Math.max(-1, Math.min(1, (l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd))), ang = Math.acos(ca), ux = dx / dd, uy = dy / dd;
    let nx = -uy, ny = ux; if (nx < 0) { nx = -nx; ny = -ny; }
    const k2 = [hip[0] + (ux * Math.cos(ang) + nx * Math.sin(ang)) * l1, hip[1] + (uy * Math.cos(ang) + ny * Math.sin(ang)) * l1], a2 = [hip[0] + dx, hip[1] + dy];
    return { ...L, k: k2, a: a2, to: [a2[0] + L.to[0] - L.a[0], a2[1] + L.to[1] - L.a[1]] };
  };
  return { ...J, hip, sh: mv(J.sh), neck: mv(J.neck), hc: mv(J.hc), aN: arm(J.aN), aF: arm(J.aF), lN: leg(J.lN, dN, S.lN), lF: leg(J.lF, dF, S.lF), travel: root };
}

export function joints(p, root = [0, 0]) {
  const t = dv(p.t), neck = ad(root, sc(t, LEN.torso)), sh = ad(root, sc(t, LEN.torso - 6));
  const hc = ad(neck, sc(dv(p.h), LEN.neck + LEN.head));
  // ab: abducción (grados) fuera del plano lateral, para posturas de frente (yoga, guardias abiertas).
  // Un número gira todo el miembro; [a1, a2] gira por separado el segmento de arriba y el de abajo.
  const AB = p.ab || {};
  const rot = (v, ab, s) => { if (!ab) return [v[0], v[1], 0]; const r = ab * RAD; return [v[0], v[1] * Math.cos(r), s * v[1] * Math.sin(r)]; };
  const chain = (O, z0, v1, v2, v3, ab, s) => {
    const a1 = Array.isArray(ab) ? ab[0] : ab, a2 = Array.isArray(ab) ? ab[1] : ab;
    const r1 = rot(v1, a1, s), r2 = rot(v2, a2, s), r3 = v3 ? rot(v3, a2, s) : null;
    const P1 = [O[0] + r1[0], O[1] + r1[1]], z1 = z0 + r1[2], P2 = [P1[0] + r2[0], P1[1] + r2[1]], z2 = z1 + r2[2];
    return r3 ? [P1, z1, P2, z2, [P2[0] + r3[0], P2[1] + r3[1]], z2 + r3[2]] : [P1, z1, P2, z2];
  };
  const arm = (a, s, ab) => { const zs = s * HW.sh, [e, ze, w, zw] = chain(sh, zs, sc(dv(a[0]), LEN.ua * (a[2] ?? 1)), sc(dv(a[1]), LEN.fa * (a[3] ?? 1)), null, ab, s); return { e, w, fa: a[1], ze, zw, zs }; };
  // La rodilla solo flexiona hacia adelante: si la pose pide la tibia "detrás" del muslo (hiperextensión), se espeja a una flexión leve.
  const knee = l => { const d = ((l[1] - l[0] + 540) % 360) - 180; return d >= 0 || d < -45 ? l[1] : l[0] + 2 + Math.min(-d, 20) * 0.6; };
  const leg = (l, s, ab) => { const zh = s * HW.hip, [k, zk, a, za, to, zt] = chain(root, zh, sc(dv(l[0]), LEN.th), sc(dv(knee(l)), LEN.sh), sc(dv(l[2] ?? 0), LEN.ft), ab, s); return { k, a, to, zk, za, zt, zh }; };
  return { hip: root, sh, neck, hc, t: p.t, h: p.h, aN: arm(p.aN, 1, AB.aN), aF: arm(p.aF, -1, AB.aF), lN: leg(p.lN, 1, AB.lN), lF: leg(p.lF, -1, AB.lF) };
}
const pt = (J, X) => ({ N: J.lN.a, F: J.lF.a, WN: J.aN.w, WF: J.aF.w })[X];
export function effector(J, fx) {
  return ({ wF: J.aF.w, wN: J.aN.w, aF: J.lF.a, aN: J.lN.a, kF: J.lF.k, kN: J.lN.k, eN: J.aN.e, hip: J.hip, sh: J.sh })[fx];
}

const lerp = (a, b, u) => a + (b - a) * u;
const lerpArr = (a, b, u, def) => a.map((x, i) => lerp(x ?? def[i], b[i] ?? def[i], u));
function lerpAb(A, B, u) {
  if (!A && !B) return undefined; const o = {};
  for (const k of ['aN', 'aF', 'lN', 'lF']) { const x = A?.[k] ?? 0, y = B?.[k] ?? 0; if (!x && !y) continue; const xa = Array.isArray(x) ? x : [x, x], ya = Array.isArray(y) ? y : [y, y]; o[k] = [lerp(xa[0], ya[0], u), lerp(xa[1], ya[1], u)]; }
  return o;
}
function lerpPose(a, b, u) {
  return { t: lerp(a.t, b.t, u), h: lerp(a.h, b.h, u), aN: lerpArr([...a.aN, a.aN[2] ?? 1, a.aN[3] ?? 1].slice(0, 4), [...b.aN, b.aN[2] ?? 1, b.aN[3] ?? 1].slice(0, 4), u, [0, 0, 1, 1]),
    aF: lerpArr([...a.aF, a.aF[2] ?? 1, a.aF[3] ?? 1].slice(0, 4), [...b.aF, b.aF[2] ?? 1, b.aF[3] ?? 1].slice(0, 4), u, [0, 0, 1, 1]),
    lN: lerpArr([...a.lN, a.lN[2] ?? 0].slice(0, 3), [...b.lN, b.lN[2] ?? 0].slice(0, 3), u, [0, 0, 0]),
    lF: lerpArr([...a.lF, a.lF[2] ?? 0].slice(0, 3), [...b.lF, b.lF[2] ?? 0].slice(0, 3), u, [0, 0, 0]), ab: lerpAb(a.ab, b.ab, u) };
}
const EASE = { o: u => { const a = Math.min(1, u / 0.4); return (1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2) * a * a * (3 - 2 * a); },   // arranca de a poco, llega de golpe y frena
  io: u => 0.5 - Math.cos(Math.PI * u) / 2 };

// Prepara una técnica: raíces por fotograma clave (pies o manos fijos), tiempos y encuadre.
export function prep(m) {
  if (m._p) return m._p;
  const base = [[0, 0]], times = [0];
  m.f.forEach((f, i) => {
    if (!i) return;
    times.push(times[i - 1] + f.d);
    const pl = f.pl !== undefined ? f.pl : m.pl;
    const pp = i > 1 ? (m.f[i - 1].pl !== undefined ? m.f[i - 1].pl : m.pl) : (m.f[0].pl !== undefined ? m.f[0].pl : m.pl);
    if (pl && (pl === 'N' || pl === 'F') && (pp === 'N' || pp === 'F') && pp !== pl) {
      // cambio de pie de apoyo (carrera en el sitio): la cadera no se desplaza y el nuevo pie de apoyo queda en el suelo
      const g0 = pt(joints(m.f[0].p, base[0]), m.f[0].pl !== undefined ? m.f[0].pl : m.pl), rel = pt(joints(f.p, [0, 0]), pl);
      base.push([base[i - 1][0], g0[1] - rel[1]]);
    } else if (pl) {
      const anchor = pt(joints(m.f[i - 1].p, base[i - 1]), pl), rel = pt(joints(f.p, [0, 0]), pl);
      base.push(sub(anchor, rel));
    } else base.push(base[i - 1]);
  });
  const J0 = joints(m.f[0].p, ad(base[0], m.f[0].p.r || [0, 0]));
  const ys = [J0.lN.a[1], J0.lF.a[1], J0.lN.to[1], J0.lF.to[1], J0.aN.w[1] + 4, J0.aF.w[1] + 4];
  const xs = [J0.hip[0], J0.hc[0], J0.lN.a[0], J0.lF.a[0], J0.lN.to[0], J0.lF.to[0]];
  if (m.uke) xs.push(m.uke[0].x + 18);
  const off = [-(Math.min(...xs) + Math.max(...xs)) / 2, GROUND - Math.max(...ys) - 3];
  const T = times[times.length - 1];
  const hitT = (m.hits || []).map(h => times[h.f]);
  return (m._p = { base, times, off, T, hitT });
}
// Punto más bajo del cuerpo (pies, manos, rodillas, cadera o cabeza apoyados): sirve para pegar el coach al suelo.
export function lowest(J) { return Math.max(J.lN.a[1], J.lF.a[1], J.lN.to[1], J.lF.to[1], J.aN.w[1], J.aF.w[1], J.lN.k[1], J.lF.k[1], J.hip[1] + 5, J.hc[1] + 8); }
export function segAt(m, t) {
  const P = prep(m), { times } = P, n = m.f.length; t = Math.max(0, Math.min(t, P.T));
  let k = 1; while (k < n - 1 && times[k] < t) k++;
  const d = m.f[k].d || 1e-6, u0 = Math.max(0, Math.min(1, (t - times[k - 1]) / d));
  return { k, u: (EASE[m.f[k].e] || EASE.io)(u0) };
}
export function poseAt(m, t) {
  const P = prep(m), { base } = P, n = m.f.length;
  let p, root;
  if (n === 1 || P.T === 0) { p = m.f[0].p; root = ad(ad(base[0], P.off), m.f[0].p.r || [0, 0]); }
  else {
    const { k, u } = segAt(m, t), a = m.f[k - 1], b = m.f[k];
    const ra = a.p.r || [0, 0], rb = b.p.r || [0, 0];
    root = ad(ad([lerp(base[k - 1][0], base[k][0], u), lerp(base[k - 1][1], base[k][1], u)], P.off), [lerp(ra[0], rb[0], u), lerp(ra[1], rb[1], u)]);
    p = lerpPose(a.p, b.p, u);
    // contacto con el suelo: nada flota ni atraviesa la lona, salvo en los saltos (fotogramas air)
    if (!m.free) { const air = lerp(a.air ? 1 : 0, b.air ? 1 : 0, u); root[1] += (1 - air) * (GROUND - 3 - lowest(joints(p, root))); }
    return { p, root };
  }
  if (!m.free) root[1] += GROUND - 3 - lowest(joints(p, root));
  return { p, root };
}
// Compañero (uke) para demostrar proyecciones: misma línea de tiempo que el coach, mirando hacia él. Una fase puede traer poses intermedias (via) en una parte s de su tiempo.
export function ukeClaves(m) {
  if (m._u) return m._u; const { times } = prep(m), L = [];
  m.uke.forEach((q, i) => { if (i) for (const v of q.via || []) L.push({ lado: q.lado, ...v, x: q.x + (v.dx || 0), t: times[i - 1] + (times[i] - times[i - 1]) * v.s }); L.push({ ...q, via: 0, t: times[i], e: q.via ? 0 : m.f[i] && m.f[i].e }); });
  return (m._u = L);
}
export function ukeSeg(m, t) { const L = ukeClaves(m); if (L.length < 2) return { k: 1, u: 0, a: L[0], b: L[0] }; t = Math.max(0, Math.min(t, L[L.length - 1].t)); let k = 1; while (k < L.length - 1 && L[k].t < t) k++; const a = L[k - 1], b = L[k]; return { k, a, b, u: (EASE[b.e] || EASE.io)(Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t || 1e-6)))) }; }
export function ukeAt(m, t) {
  if (!m.uke) return null;
  const P = prep(m), { u, a, b } = ukeSeg(m, t), p = lerpPose(a.p, b.p, u);
  const J = joints(p, [0, 0]);
  return { p, x: lerp(a.x, b.x, u) + P.off[0], y: GROUND - 3 - lowest(J) - lerp(a.up || 0, b.up || 0, u), lado: lerp(a.lado || 0, b.lado || 0, u) };
}
export function phaseAt(m, t) { const P = prep(m); let i = 0; m.f.forEach((f, k) => { if (P.times[k] <= t + 1e-6 && f.n) i = k; }); return i; }

// ---------- dibujo ----------
function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function shade(h, f) { const [r, g, b] = hex2rgb(h); const m = c => Math.round(f > 1 ? c + (255 - c) * (f - 1) : c * f); return '#' + [m(r), m(g), m(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
const tri = h => [shade(h, 1.14), h, shade(h, 0.76)];
export const CHARS = {
  kai: { n: 'Kai', W: 1.12, skin: '#d29563', hair: '#1b181f', bottom: '#2346c8', band: '#f2b230', glove: '#d6262a', top: null, wrap: '#f3efe6', shoe: '#f4f4f4', tail: 0, knot: 1, abs: 1,
    w: { ua: [14, 18, 11.5], fa: [12, 14, 9], th: [18, 21, 13.5], sh: [13, 16, 8.5], neck: 13 } },
  nia: { n: 'Nia', W: 0.92, skin: '#93603d', hair: '#231a20', bottom: '#26242b', band: '#7a3fd0', glove: '#10a3a0', top: '#7a3fd0', wrap: '#10a3a0', shoe: '#f4f4f4', tail: 1, knot: 0,
    w: { ua: [10.5, 13, 8.5], fa: [9, 10.5, 7], th: [16, 19, 12], sh: [11.5, 14, 7.5], neck: 10 } }
};
function palette(c, far, o = {}) {
  const s = h => far ? shade(h, 0.8) : h;
  return { skin: tri(s(c.skin)), bottom: tri(s(o.bot || o.singlet || c.bottom)), glove: tri(s(o.gloveCol || c.glove)), band: tri(s(o.singlet || c.band)), top: c.top ? tri(s(c.top)) : null, wrap: tri(s(c.wrap)), shoe: tri(s(o.shoeCol || c.shoe)), gi: tri(s(o.giCol || '#f1eee6')), sing: o.singlet ? tri(s(o.singlet)) : null, tac: tri(s('#56602e')), pant: tri(s('#2b2e33')), boot: tri(s('#1e1f22')) };
}
const f1 = n => Math.round(n * 10) / 10;
const ptsStr = a => a.map(p => f1(p[0]) + ',' + f1(p[1])).join(' ');

// Un segmento de miembro como cilindro facetado: 4 tramos a lo largo (con el bulto del músculo) y 4 franjas
// a lo ancho (luz, media luz, sombra media y sombra), para que se lea el volumen.
const TONES = new Map();
// luz cálida, sombra fría (en la piel la sombra va hacia el rojo, no al gris): cuatro tonos por material
const mixHex = (a, b, k) => { const A = hex2rgb(a), B = hex2rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
function tones(cols) {
  const k = cols.join(); if (TONES.has(k)) return TONES.get(k);
  const [r, g, b] = hex2rgb(cols[1]), skin = r > b + 30 && g > b && r >= g, sh = skin ? '#6e2433' : '#26285e';
  const T = [mixHex(shade(cols[1], 1.22), '#fff1d2', 0.12), mixHex(cols[0], '#ffe9c4', 0.06), mixHex(shade(cols[1], 0.9), sh, 0.1), mixHex(shade(cols[1], 0.7), sh, 0.3)];
  TONES.set(k, T); return T;
}
function seg(out, P, Q, w, cols, frac = 0.42) {
  const d = sub(Q, P), len = Math.hypot(d[0], d[1]) || 1, u = [d[0] / len, d[1] / len], n = [-u[1], u[0]];
  const lit = n[0] * LIGHT[0] + n[1] * LIGHT[1] > 0, T = tones(cols);
  const ts = [0, frac * 0.5, frac, frac + (1 - frac) * 0.5, 1];
  const wd = t => t <= frac ? w[0] + (w[1] - w[0]) * Math.sin(Math.PI / 2 * t / frac) : w[1] + (w[2] - w[1]) * (1 - Math.cos(Math.PI / 2 * (t - frac) / (1 - frac)));
  const at = (t, r, s) => ad(ad(P, sc(d, t)), sc(n, s * r * wd(t) / 2));
  for (const s of [1, -1]) {
    const bright = (s === 1) === lit, bands = [[0, 0.5, bright ? T[1] : T[2]], [0.5, 1, bright ? T[0] : T[3]]];
    for (const [r1, r2, col] of bands) for (let i = 0; i < ts.length - 1; i++) out.push([[at(ts[i], r1, s), at(ts[i + 1], r1, s), at(ts[i + 1], r2, s), at(ts[i], r2, s)], col]);
  }
}
function oct(out, C, r, col, k = 12, rot = 0) { const a = []; for (let i = 0; i < k; i++) { const t = rot + i * 2 * Math.PI / k; a.push([C[0] + r * Math.cos(t), C[1] + r * Math.sin(t)]); } out.push([a, col]); }
function fist(out, E, W, fa, r, cols, wrap) {
  const u = dv(fa), n = [-u[1], u[0]], C = ad(W, sc(u, r * 0.55));
  const P = i => { const t = (i / 6) * 2 * Math.PI; return ad(C, ad(sc(u, Math.cos(t) * r), sc(n, Math.sin(t) * r * 0.9))); };
  const pts = [0, 1, 2, 3, 4, 5].map(P);
  out.push([[pts[0], pts[1], pts[2], pts[3], C], cols[0]]);
  out.push([[pts[3], pts[4], pts[5], pts[0], C], cols[2]]);
  if (wrap) { const a = ad(W, sc(u, -3)), b = ad(W, sc(u, 2)), h = r * 0.62; out.push([[ad(a, sc(n, h)), ad(b, sc(n, h)), ad(b, sc(n, -h)), ad(a, sc(n, -h))], wrap[1]]); }
}
function foot(out, A, T, cols) {
  const d = sub(T, A), L = Math.hypot(d[0], d[1]) || 1, u = [d[0] / L, d[1] / L], n = [-u[1], u[0]];
  out.push([[ad(A, sc(u, -5)), ad(ad(A, sc(u, -5)), sc(n, 5)), ad(T, sc(n, 4)), ad(T, sc(u, 2)), ad(T, sc(n, -2)), ad(A, ad(sc(u, 4), sc(n, -5)))], cols[1]]);
  out.push([[ad(A, sc(u, 4 - 1)), ad(A, ad(sc(u, 4), sc(n, -5))), ad(T, sc(n, -2)), ad(T, sc(u, 2))], cols[0]]);
}
function local(O, ang, W = 1) { const u = dv(ang), v = [-u[1], u[0]]; return ([a, b]) => ad(O, ad(sc(u, a), sc(v, b * W))); }

const TORSO = { A: [0, -12], B: [0, 11], C: [22, 12], D: [38, 16], E: [49, 17], F: [56, 11], G: [60, 3], H: [60, -7], I: [52, -14], J: [30, -12], K: [14, -11], M: [28, 2], N: [47, 3] };
const TT = [['A', 'B', 'M', 1], ['B', 'C', 'M', 0], ['C', 'D', 'M', 0], ['D', 'N', 'M', 1], ['D', 'E', 'N', 0], ['E', 'F', 'N', 0], ['F', 'G', 'N', 1], ['G', 'H', 'N', 1], ['H', 'I', 'N', 2], ['I', 'J', 'N', 2], ['J', 'M', 'N', 1], ['J', 'K', 'M', 2], ['K', 'A', 'M', 2]];
// perfil de la cabeza (a: hacia arriba desde el centro, b: hacia la cara): nuca, cráneo, frente, nariz, labios, mentón, mandíbula
const HEAD = [[-10, -4.5], [-5, -10.5], [2, -12], [8, -10], [12, -5], [13, 1.5], [10.5, 7.5], [6, 10], [3.2, 10.3], [1.2, 12.6], [-1.2, 11], [-3.4, 10.9], [-6.2, 10.3], [-8.8, 8], [-10.4, 3.2], [-11, -0.8]];

export function figure(J, ch, opt = {}) {
  const c = CHARS[ch] || CHARS.kai, near = palette(c, false, opt), far = palette(c, true, opt), w = c.w, gl = opt.gloves;
  const { C, S, cp, sp } = camOf(opt.yaw), mir = !!opt.mir, ox = opt.ox || 0, oy = opt.oy || 0;
  // figura en 3D: (x, y) del plano lateral + profundidad z; se proyecta con la cámara y se ordena por profundidad
  const oz = opt.oz || 0, wx = x => mir ? ox - x : x + ox, P3 = (p, z) => { const x = wx(p[0]); z += oz; return [x * C - z * S, GROUND + (p[1] + oy - GROUND) * cp + (x * S + z * C) * sp]; }, depth = (p, z) => wx(p[0]) * S + (z + oz) * C;
  const parts = [], part = (d, fn) => { const out = []; fn(out); parts.push([d, out]); };
  const fit = opt.gi || opt.giTop ? 'gi' : opt.tac ? 'tac' : null, wide = (a, k) => a.map(x => x + k);
  // malla 3D: puntos (x, y, z) del cuerpo; caras de espaldas a la cámara se descartan, la luz decide el tono
  const mz = mir ? -1 : 1, Vw = [S * cp, -sp, C * cp], Lw = [-0.45, -0.8, 0.4], LwN = Math.hypot(-0.45, -0.8, 0.4);
  const PJ = q => P3([q[0], q[1]], q[2]), dW = q => q[0] * mz * S + q[2] * C;
  const dot3 = (a3, b3) => a3[0] * b3[0] + a3[1] * b3[1] + a3[2] * b3[2], sub3 = (a3, b3) => [a3[0] - b3[0], a3[1] - b3[1], a3[2] - b3[2]];
  const crs = (a3, b3) => [a3[1] * b3[2] - a3[2] * b3[1], a3[2] * b3[0] - a3[0] * b3[2], a3[0] * b3[1] - a3[1] * b3[0]], unit = a3 => { const L = Math.hypot(...a3) || 1; return a3.map(x => x / L); };
  const shadeOf = (n, T) => { const l = dot3(n, Lw) / LwN; return T[l > 0.45 ? 0 : l > 0.1 ? 1 : l > -0.3 ? 2 : 3]; };
  // tubo octogonal entre dos puntos 3D, con el bulto del músculo (perfil w = [inicio, máximo, fin], máximo en frac)
  const tube = (out, A3, B3, wv, cols, frac = 0.42) => {
    const d = sub3(B3, A3), len = Math.hypot(...d) || 1, dn = d.map(x => x / len), ref = Math.abs(dn[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const n1 = unit(crs(dn, ref)), n2 = crs(dn, n1), T = tones(cols), K = 8;
    const ts = [0, frac * 0.5, frac, frac + (1 - frac) * 0.5, 1];
    const wd = t => t <= frac ? wv[0] + (wv[1] - wv[0]) * Math.sin(Math.PI / 2 * t / frac) : wv[1] + (wv[2] - wv[1]) * (1 - Math.cos(Math.PI / 2 * (t - frac) / (1 - frac)));
    const R = ts.map(t => { const c3 = [A3[0] + d[0] * t, A3[1] + d[1] * t, A3[2] + d[2] * t], r = wd(t) / 2; return Array.from({ length: K }, (_, i) => { const a = (i + 0.5) * 2 * Math.PI / K, ca = Math.cos(a) * r, sa = Math.sin(a) * r; return [c3[0] + n1[0] * ca + n2[0] * sa, c3[1] + n1[1] * ca + n2[1] * sa, c3[2] + n1[2] * ca + n2[2] * sa]; }); });
    const F = [];
    for (let r = 0; r < R.length - 1; r++) for (let i = 0; i < K; i++) {
      const j = (i + 1) % K, a = (i + 1) * 2 * Math.PI / K, n = unit([n1[0] * Math.cos(a) + n2[0] * Math.sin(a), n1[1] * Math.cos(a) + n2[1] * Math.sin(a), n1[2] * Math.cos(a) + n2[2] * Math.sin(a)]);
      const nm = [n[0] * mz, n[1], n[2]]; if (dot3(nm, Vw) <= -0.05) continue;
      const q = [R[r][i], R[r][j], R[r + 1][j], R[r + 1][i]]; F.push([q.reduce((s2, p) => s2 + dW(p), 0) / 4, q.map(PJ), shadeOf(nm, T)]);
    }
    for (const [ring, sg] of [[R[0], -1], [R[R.length - 1], 1]]) { const nm = [dn[0] * sg * mz, dn[1] * sg, dn[2] * sg]; if (dot3(nm, Vw) > 0) F.push([ring.reduce((s2, p) => s2 + dW(p), 0) / K, ring.map(PJ), shadeOf(nm, T)]); }
    F.sort((x, y) => x[0] - y[0]).forEach(([, pts, col]) => out.push([pts, col]));
  };
  const V3 = (p, z) => [p[0], p[1], z];
  const arm = (A, pal, zs) => part((depth(J.sh, zs) + depth(A.e, A.ze) + depth(A.w, A.zw)) / 3, out => {
    const s = P3(J.sh, zs), e = P3(A.e, A.ze), wr = P3(A.w, A.zw), fa = Math.atan2(wr[1] - e[1], wr[0] - e[0]) / RAD;
    const sl = fit === 'gi' ? pal.gi : fit === 'tac' ? pal.tac : null;
    // el codo va debajo: solo rellena la unión, así no se ve como una bola pegada
    oct(out, s, w.ua[1] / 2 * 1.04 + (sl ? 1.5 : 0), tones(sl || pal.skin)[1], 12);   // deltoide
    oct(out, e, Math.max(w.ua[2], w.fa[0]) / 2 * 0.98 + (sl ? 1.5 : 0), tones(sl || pal.skin)[2]);
    const s3 = V3(J.sh, zs), e3 = V3(A.e, A.ze), w3 = V3(A.w, A.zw);
    tube(out, s3, e3, sl ? wide(w.ua, 3) : w.ua, sl || pal.skin, 0.38); tube(out, e3, w3, w.fa, pal.skin, 0.3);
    if (fit === 'gi') { const m3 = e3.map((v, i) => v + (w3[i] - v) * 0.62); tube(out, e3, m3, wide(w.fa, 4), pal.gi, 0.5); }
    fist(out, e, wr, fa, gl ? 9.5 : 6, gl ? pal.glove : pal.skin, gl ? pal.wrap : null);
  });
  const leg = (L, pal) => part((depth(J.hip, L.zh) + depth(L.k, L.zk) + depth(L.a, L.za)) / 3 + (L.zh > 0 ? 0.5 : -0.5), out => {
    const h = P3(J.hip, L.zh), k = P3(L.k, L.zk), a = P3(L.a, L.za), to = P3(L.to, L.zt);
    const pt = fit === 'gi' && !opt.giTop ? pal.gi : fit === 'tac' ? pal.pant : null;
    oct(out, k, Math.max(w.th[2], w.sh[0]) / 2 * 0.98 + (pt ? 2 : 0), tones(pt || pal.skin)[2]);
    const h3 = V3(J.hip, L.zh), k3 = V3(L.k, L.zk), a3 = V3(L.a, L.za);
    tube(out, h3, k3, pt ? wide(w.th, 4) : w.th, pt || pal.skin, 0.36); tube(out, k3, a3, pt ? wide(w.sh, 4) : w.sh, pt || pal.skin, 0.28);
    if (!pt) { const v = sub(a, k), L = Math.hypot(v[0], v[1]) || 1, uu = [v[0] / L, v[1] / L], nn = [-uu[1], uu[0]], kc = ad(k, sc(uu, 2.5)); out.push([[ad(kc, sc(nn, 4)), ad(kc, sc(uu, -4)), ad(kc, sc(nn, -4)), ad(kc, sc(uu, 4.5))], tones(pal.skin)[1]]); }
    foot(out, a, to, fit === 'tac' ? pal.boot : opt.shoes || opt.shoeCol ? pal.shoe : pal.skin);
    if (!pt) { const m3 = h3.map((v, i) => v + (k3[i] - v) * 0.5); tube(out, h3, m3, [w.th[0] + 4.5, w.th[1] + 5.5, w.th[1] + 4], pal.bottom, 0.5); }
  });
  // prisma: un perfil del plano lateral extruido en profundidad; caras visibles + tapa cercana
  const prism = (out, pts, hw, colOf, cap) => {
    const n = pts.length, cx = pts.reduce((s, p) => s + p[0], 0) / n, cy = pts.reduce((s, p) => s + p[1], 0) / n;
    if (S > 0.02) for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; let nx = q[1] - p[1], ny = -(q[0] - p[0]);
      if (nx * (mx - cx) + ny * (my - cy) < 0) { nx = -nx; ny = -ny; }
      const nwx = mir ? -nx : nx; if (nwx * S <= 0) continue;
      const L = Math.hypot(nx, ny) || 1, lit = (nwx * LIGHT[0] + ny * LIGHT[1]) / L;
      out.push([[P3(p, hw), P3(q, hw), P3(q, -hw), P3(p, -hw)], colOf(i, mx, my, lit)]);
    }
    if (cap) cap(out, hw);
  };
  const T = local(J.hip, J.t, c.W), torsoPal = ctr => fit === 'gi' ? near.gi : fit === 'tac' ? near.tac : near.sing ? near.sing : c.top && ctr > 31 && ctr < 53 ? near.top : near.skin;
  const OUT = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'], tl = OUT.map(k => TORSO[k]);
  part(depth(T([30, 0]), 0), out => {
    const zz = HW.torso * c.W;
    // Torso 3D: anillos de 12 lados de la cadera al cuello, con forma en V (cintura angosta, pecho y espalda anchos).
    // Cada cara se ilumina según hacia dónde mira, así de frente se ven pecho, esternón y abdomen, no una tabla lisa.
    const tu = dv(J.t), tv = [-tu[1], tu[0]], Wd = c.W;
    const TR = [[-2, 10.4, 11.6, 11.4], [6, 11, 11.6, 11.6], [16, 11.2, 10.8, 11], [26, 12.8, 11.4, 12.6], [36, 15.6, 12.6, 15], [45, 17.2, 13.6, 16.6], [52, 13.8, 14, 15.4], [57, 8.8, 11.6, 12.6], [60.5, 3, 6, 7.6]];   // [a, adelante, atrás, medio ancho]
    const TW3 = (a, b, z) => [J.hip[0] + tu[0] * a + tv[0] * b * Wd, J.hip[1] + tu[1] * a + tv[1] * b * Wd, z * Wd];
    const TK = 12, at = (a, t, o2 = 0) => { let r = 0; while (r < TR.length - 2 && TR[r + 1][0] < a) r++; const A0 = TR[r], A1 = TR[r + 1], k = Math.max(0, Math.min(1, (a - A0[0]) / (A1[0] - A0[0]))), ct = Math.cos(t), bf = (ct >= 0 ? A0[1] + (A1[1] - A0[1]) * k : A0[2] + (A1[2] - A0[2]) * k), hw = A0[3] + (A1[3] - A0[3]) * k; return TW3(a, (bf + o2) * ct, (hw + o2) * Math.sin(t)); };
    const nrmT = (p, q, r) => unit(crs(sub3(q, p), sub3(r, p)));
    const tpal = tones(torsoPal(40)), skinT = !fit && !near.sing && !c.top, F = [];
    const tf = (pts, col, nn) => { const n = nn || nrmT(pts[0], pts[1], pts[2]), nm = [n[0] * mz, n[1], n[2]]; if (dot3(nm, Vw) <= 0.02) return; F.push([pts.reduce((s2, q) => s2 + dW(q), 0) / pts.length + 0.01, pts.map(PJ), typeof col === 'function' ? col(nm) : col]); };
    const RG = TR.map(([a]) => Array.from({ length: TK }, (_, i2) => at(a, i2 * 2 * Math.PI / TK)));
    for (let r = 0; r < RG.length - 1; r++) for (let i2 = 0; i2 < TK; i2++) { const j2 = (i2 + 1) % TK; tf([RG[r][i2], RG[r + 1][i2], RG[r + 1][j2], RG[r][j2]], nm => shadeOf(nm, tpal)); }
    tf(RG[RG.length - 1].slice(), nm => shadeOf(nm, tpal));
    // detalles en la superficie: una franja entre alturas a0..a1 y ángulos t0..t1 (0 = centro del pecho), un poco hacia afuera
    const dec = (a0, a1, t0, t1, col, o2 = 0.35) => tf([at(a0, t0, o2), at(a1, t0, o2), at(a1, t1, o2), at(a0, t1, o2)], col, (() => { const tm = (t0 + t1) / 2, n = [tv[0] * Math.cos(tm), tv[1] * Math.cos(tm), Math.sin(tm)]; return n; })());
    if (skinT) {
      const sk4 = tones(near.skin);
      for (const sd of [1, -1]) {
        dec(38.5, 49, sd * 0.06, sd * 0.95, nm => shadeOf(nm, [sk4[0], sk4[0], sk4[1], sk4[2]]), 0.45);     // pectoral
        dec(37.2, 38.6, sd * 0.05, sd * 0.95, sk4[3], 0.5);                                                   // pliegue bajo el pecho
        dec(54.5, 55.8, sd * 0.18, sd * 0.95, sk4[0], 0.4);                                                   // clavícula
        if (c.abs) for (const [a0, a1] of [[14, 20.4], [21.4, 27.6], [28.6, 35.6]]) dec(a0, a1, sd * 0.05, sd * 0.42, nm => shadeOf(nm, [sk4[0], sk4[1], sk4[1], sk4[2]]), 0.5);   // abdominales
        dec(10, 34, sd * 0.62, sd * 0.78, sk4[2], 0.42);                                                      // borde de los oblicuos
      }
      dec(12, 49, -0.04, 0.04, sk4[3], 0.55);                                                                 // línea alba y esternón
      dec(9.4, 11, -0.06, 0.06, sk4[3], 0.6);                                                                 // ombligo
    } else if (fit === 'gi') {
      const g4 = tones(near.gi);
      for (const sd of [1, -1]) { for (let s2 = 0; s2 < 6; s2++) { const a0 = 58 - s2 * 5, t0 = sd * (0.42 - s2 * 0.07); dec(a0 - 5.2, a0, t0, t0 - sd * 0.12, g4[3], 0.6); } }   // solapas cruzadas
    } else if (near.sing) {
      const s4 = tones(near.sing);
      for (const sd of [1, -1]) dec(44, 58, sd * 0.78, sd * 1.25, tones(near.skin)[1], 0.5);                   // sisas: piel bajo el hombro
      dec(52, 57.5, -0.35, 0.35, s4[3], 0.5);                                                                 // escote
    }
    // short y cinturón: anillos que siguen la cintura del torso (un poco por fuera), no una caja más ancha que el pecho
    const bc = fit === 'gi' && !opt.giTop ? near.gi : fit === 'tac' ? near.pant : near.bottom, beltC = fit ? '#1d1b20' : near.band[0];
    const band = (a0, a1, o0, o1, pal) => { const R0 = Array.from({ length: TK }, (_, i2) => at(a0, i2 * 2 * Math.PI / TK, o0)), R1 = Array.from({ length: TK }, (_, i2) => at(a1, i2 * 2 * Math.PI / TK, o1));
      for (let i2 = 0; i2 < TK; i2++) { const j2 = (i2 + 1) % TK; tf([R0[i2], R1[i2], R1[j2], R0[j2]], nm => shadeOf(nm, pal)); } };
    const bpal = tones(bc), kpal = tones(tri(beltC));
    const nF = F.length; band(-4.5, -1, 2.2, 1.6, bpal); band(-1, 5.5, 1.6, 1.2, bpal); const nB = F.length; band(5.5, 9.8, 1.7, 1.7, kpal);
    for (let q2 = nF; q2 < F.length; q2++) F[q2][0] += q2 >= nB ? 7 : 6;   // por fuera del torso: se dibujan encima
    F.sort((x, y) => x[0] - y[0]).forEach(([, pts, col]) => out.push([pts, col]));
    if (fit === 'gi') out.push([[[8, 12], [-4, 15], [-2, 19], [9, 14]].map(p => P3(T(p), zz + 1.6)), '#1d1b20']);
  });
  part(depth(J.hc, 0) + 1, out => {
    seg(out, P3(ad(J.neck, sc(dv(J.t), -4)), 0), P3(ad(J.hc, sc(dv(J.h), -7)), 0), [w.neck + 7, w.neck + 1, w.neck - 1], near.skin, 0.3);
    const H = local(J.hc, J.h), hz = HW.head;
    const sw = (opt.sway || 0) * RAD, rot = (c0, pts) => pts.map(p => { const dx = p[0] - c0[0], dy = p[1] - c0[1]; return [c0[0] + dx * Math.cos(sw) - dy * Math.sin(sw), c0[1] + dx * Math.sin(sw) + dy * Math.cos(sw)]; });
    const Q = p => P3(H(p), hz);
    if (c.tail) out.push([rot(P3(H([3, -10]), 0), [H([4, -10]), H([1, -24]), H([-12, -28]), H([-16, -24]), H([-6, -17]), H([-1, -11])].map(p => P3(p, 0))), c.hair]);
    // cabeza 3D de verdad: anillos octogonales (mentón → coronilla) unidos en caras planas, con caras ocultas
    // descartadas y luz por cara; así se lee igual de costado, en diagonal o de frente
    const u = dv(J.h), v = [-u[1], u[0]];
    const W3 = (a, bb, cc) => [J.hc[0] + u[0] * a + v[0] * bb, J.hc[1] + u[1] * a + v[1] * bb, cc];   // punto del mundo (x, y, z)
    const nrm = (p, q, r) => { const e = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], f = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], L = Math.hypot(...n) || 1; return n.map(x => x / L); };
    const dot = (a3, b3) => a3[0] * b3[0] + a3[1] * b3[1] + a3[2] * b3[2];
    const sk = tones(near.skin), hr = [shade(c.hair, 1.16), shade(c.hair, 1.07), c.hair, shade(c.hair, 0.8)];
    const tone = (n, pal) => { n = [n[0] * mz, n[1], n[2]]; const l = dot(n, Lw) / LwN; return pal[l > 0.45 ? 0 : l > 0.1 ? 1 : l > -0.3 ? 2 : 3]; };
    // anillos según proporciones de cabeza low-poly: mentón saliente, mandíbula, boca, pómulo, ojos a media cabeza (hundidos), ceja que sobresale, frente, coronilla
    const RINGS = [[-10.5, 10.1, 2.8, 4.5], [-7.2, 9.6, 6.2, 8.4], [-3.5, 10.1, 8.4, 9.3], [-0.1, 10.7, 10.7, 10.7], [2.7, 9.6, 11.8, 10.4], [4.9, 11.8, 12.4, 10.4], [9.7, 10.1, 12.4, 10.1], [15.6, 5.1, 6.2, 5.6], [17.5, 1.2, 1.6, 1.2]];   // [a, adelante, atrás, ancho]
    const K = 8, ring = ([a, bf, bb, hw], k = 1) => Array.from({ length: K }, (_, i) => { const t = i * 2 * Math.PI / K, cs = Math.cos(t); return W3(a, (cs > 0 ? bf : bb) * cs * k, hw * Math.sin(t) * k); });
    const R = RINGS.map(r => ring(r)), faces = [];
    const face = (pts, col, nn) => { const n = nn || nrm(pts[0], pts[1], pts[2]); if (dot([n[0] * mz, n[1], n[2]], Vw) <= 0.02) return; faces.push([pts.reduce((s, q) => s + q[0] * mz * S + q[2] * C, 0) / pts.length, pts.map(PJ), typeof col === 'function' ? col(n) : col]); };
    for (let r = 0; r < R.length - 1; r++) for (let i = 0; i < K; i++) {
      const j = (i + 1) % K, quad = [R[r][i], R[r][j], R[r + 1][j], R[r + 1][i]], A = (RINGS[r][0] + RINGS[r + 1][0]) / 2, back = Math.cos((i + 0.5) * 2 * Math.PI / K) < 0.2;
      const hair = A > 11 || (back && A > -3) || (A > 6 && Math.cos((i + 0.5) * 2 * Math.PI / K) < 0.75);
      face(quad, n => tone(n, hair ? hr : sk));
    }
    face(R[R.length - 1].slice().reverse(), n => tone(n, hr));
    face(R[0], n => tone(n, sk));
    if (!opt.mono) {
      // en la superficie: un punto a altura a, ángulo t (0 = centro de la cara), un poco hacia afuera
      const surf = (a, t, out2 = 0.35) => { let r = 0; while (r < RINGS.length - 2 && RINGS[r + 1][0] < a) r++; const A0 = RINGS[r], A1 = RINGS[r + 1], k = (a - A0[0]) / (A1[0] - A0[0]); const bf = A0[1] + (A1[1] - A0[1]) * k, hw = A0[3] + (A1[3] - A0[3]) * k; return [bf * Math.cos(t) + out2 * Math.cos(t), hw * Math.sin(t) + out2 * Math.sin(t)]; };
      const nAt = t => { const n2 = [v[0] * Math.cos(t), v[1] * Math.cos(t), Math.sin(t)]; return n2; };
      const decal = (a, t, da, dt, col, o2 = 0.35) => { const P = (aa, tt) => { const [b2, c2] = surf(aa, tt, o2); return W3(aa, b2, c2); }; face([P(a - da, t - dt), P(a - da, t + dt), P(a + da, t + dt), P(a + da, t - dt)], col, nAt(t)); };
      for (const sd of [1, -1]) {
        decal(2.7, sd * 0.42, 1.25, 0.17, '#f4efe8', 0.8); decal(2.7, sd * 0.42, 0.95, 0.08, '#1a1418', 1);      // ojo y pupila
        decal(6.1, sd * 0.42, 0.6, 0.24, c.hair, 0.6);                                                // ceja
        const ea = [[2.7, 0], [-0.4, 1.6], [-3.5, 0.4], [-0.4, -1]].map(([da, db]) => { const [b2, c2] = surf(da, sd * Math.PI / 2, 0); return W3(da, b2 - 1.5 + db, c2 + sd * 1.6); });
        face(sd > 0 ? ea : ea.slice().reverse(), n => tone(n, sk), [0, 0, sd]);                        // oreja
      }
      decal(-5.8, 0, 0.45, 0.3, '#7a3b33');                                                           // boca
      // nariz: una pirámide que sale de la cara
      const [nb] = surf(-0.4, 0, 0), tip = W3(-2.5, nb + 3.4, 0), bl = W3(-3.5, nb - 0.2, 2), br = W3(-3.5, nb - 0.2, -2), top = W3(2.7, nb - 0.6, 0);
      face([top, bl, tip], n => tone(n, sk)); face([top, tip, br], n => tone(n, sk)); face([bl, br, tip], sk[3]);
      if (opt.mongkol) { const band = (k, col) => { const r1 = ring([8.6, 10.2, 12.4, 10.1], k), r2 = ring([10.8, 9.6, 11.8, 9.4], k); for (let i = 0; i < K; i++) { const j = (i + 1) % K; face([r1[i], r1[j], r2[j], r2[i]], col); } }; band(1.06, '#f3efe6'); }
    }
    faces.sort((p, q) => p[0] - q[0]).forEach(([, pts, col]) => out.push([pts, col]));
    if (c.knot) oct(out, PJ(W3(15.5, -8, 0)), 4, c.hair, 8, 0.3);
  });
  arm(J.aF, far, J.aF.zs ?? -HW.sh); leg(J.lF, far); leg(J.lN, near); arm(J.aN, near, J.aN.zs ?? HW.sh);
  parts.sort((x, y) => x[0] - y[0]);
  return parts.flatMap(p => p[1]);
}
export function svgOf(polys, opt = {}) {
  let s = '';
  if (opt.shadow) s += `<g transform="translate(5 5)" fill="${opt.shadow}">` + polys.map(([p]) => `<polygon points="${ptsStr(p)}"/>`).join('') + '</g>';
  // contorno solo en la silueta: la figura entera en un tono oscuro y con trazo grueso, debajo de las caras
  if (opt.outline) s += `<g fill="${opt.outline}" stroke="${opt.outline}" stroke-width="${opt.outlineW || 2.2}" stroke-linejoin="round">` + polys.map(([p]) => `<polygon points="${ptsStr(p)}"/>`).join('') + '</g>';
  s += polys.map(([p, c]) => { const col = opt.mono || c; return `<polygon points="${ptsStr(p)}" fill="${col}" stroke="${col}" stroke-width=".6" stroke-linejoin="round"/>`; }).join('');
  return s;
}
export function bbox(polys) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; polys.forEach(([p]) => p.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); })); return [x0, y0, x1, y1]; }

// Pictograma tipo videojuego: silueta en la pose de impacto + flecha del movimiento.
export function picto(m, ch, color = '#fff', arrow = '#f5b82e') {
  const P = prep(m), hi = m.hits?.[0] ? m.hits[0].f : Math.floor(m.f.length / 2);
  const { p, root } = poseAt(m, P.times[hi]); const J = joints(p, root);
  const polys = figure(J, ch, { mono: true }); const b = bbox(polys); let arr = '';
  if (m.fx) {
    const s0 = poseAt(m, 0), J0 = joints(s0.p, s0.root), a = effector(screen(J0), m.fx), z = effector(screen(J), m.fx);
    if (Math.hypot(z[0] - a[0], z[1] - a[1]) > 8) {
      const mx = (a[0] + z[0]) / 2 + (z[1] - a[1]) * 0.25, my = (a[1] + z[1]) / 2 - (z[0] - a[0]) * 0.25;
      const ang = Math.atan2(z[1] - my, z[0] - mx), h = 9;
      arr = `<path d="M${f1(a[0])} ${f1(a[1])}Q${f1(mx)} ${f1(my)} ${f1(z[0])} ${f1(z[1])}" fill="none" stroke="${arrow}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 9"/><polygon points="${ptsStr([[z[0] + Math.cos(ang) * h, z[1] + Math.sin(ang) * h], [z[0] + Math.cos(ang + 2.5) * h, z[1] + Math.sin(ang + 2.5) * h], [z[0] + Math.cos(ang - 2.5) * h, z[1] + Math.sin(ang - 2.5) * h]])}" fill="${arrow}"/>`;
    }
  }
  const pad = 12, w = b[2] - b[0] + pad * 2, h = b[3] - b[1] + pad * 2, side = Math.max(w, h);
  const vx = (b[0] + b[2]) / 2 - side / 2, vy = (b[1] + b[3]) / 2 - side / 2;
  return `<svg viewBox="${f1(vx)} ${f1(vy)} ${f1(side)} ${f1(side)}" aria-hidden="true">${svgOf(polys, { mono: color })}${arr}</svg>`;
}
export function portrait(ch) {
  const J = joints({ t: -90, h: -88, aF: [95, 95], aN: [85, 85], lF: [90, 90, 0], lN: [90, 90, 0] }, [0, 0]);
  const polys = figure(J, ch, { yaw: Math.min(VIEW.yaw, 30) }); return `<svg viewBox="${f1(J.hc[0] - 30)} ${f1(J.hc[1] - 26)} 60 60" aria-hidden="true">${svgOf(polys)}</svg>`;
}

// Escenario de papel: rayos, montañas recortadas, ring y lona.
export function stageBack(theme = 'day') {
  const C = theme === 'night' ? { sky: '#2a1b3d', ray: '#35234d', m1: '#4b2a5e', m2: '#3a1f4c', floor: '#142a63', floor2: '#1b3680', edge: '#2c4fb5' } : { sky: '#f7c548', ray: '#f2b230', m1: '#ec6a3c', m2: '#d1452a', floor: '#1f3c9a', floor2: '#2648b0', edge: '#3a62d6' };
  let rays = ''; for (let i = 0; i < 18; i += 2) { const a0 = (i / 18) * 2 * Math.PI, a1 = ((i + 1) / 18) * 2 * Math.PI; rays += `<polygon points="0,70 ${f1(Math.cos(a0) * 900)},${f1(70 + Math.sin(a0) * 900)} ${f1(Math.cos(a1) * 900)},${f1(70 + Math.sin(a1) * 900)}" fill="${C.ray}"/>`; }
  const hills = (pts, col, dy) => `<polygon points="${pts}" fill="rgba(40,10,20,.18)" transform="translate(0 ${dy})"/><polygon points="${pts}" fill="${col}"/>`;
  let s = 7, shards = ''; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 14; i++) { const x = -400 + rnd() * 800, y = 200 + rnd() * 110, r = 4 + rnd() * 9, a = rnd() * 6; shards += `<polygon points="${f1(x + Math.cos(a) * r)},${f1(y + Math.sin(a) * r)} ${f1(x + Math.cos(a + 2.2) * r)},${f1(y + Math.sin(a + 2.2) * r)} ${f1(x + Math.cos(a + 4.1) * r)},${f1(y + Math.sin(a + 4.1) * r)}" fill="${C.floor2}"/>`; }
  const rope = (y, col) => `<rect x="-600" y="${y}" width="1200" height="4" fill="rgba(0,0,0,.18)" transform="translate(0 3)"/><rect x="-600" y="${y}" width="1200" height="4" fill="${col}"/>`;
  return `<rect x="-800" y="-400" width="1600" height="1200" fill="${C.sky}"/>${rays}` +
    hills('-800,170 -520,70 -380,120 -250,40 -120,130 0,75 120,140 240,55 360,125 480,60 800,170 800,400 -800,400', C.m1, 6) +
    hills('-800,186 -560,120 -420,160 -300,105 -170,168 -40,130 90,172 210,118 330,165 470,110 800,186 800,400 -800,400', C.m2, 6) +
    rope(96, '#e63b2e') + rope(122, '#f4f1ea') + rope(148, '#2f63e0') +
    `<polygon points="-158,92 -150,92 -150,${GROUND} -158,${GROUND}" fill="#e63b2e"/><polygon points="150,92 158,92 158,${GROUND} 150,${GROUND}" fill="#2f63e0"/>` +
    `<polygon points="-900,${GROUND - 4} 900,${GROUND - 4} 900,700 -900,700" fill="${C.floor}"/><polygon points="-900,${GROUND - 6} 900,${GROUND - 6} 900,${GROUND} -900,${GROUND}" fill="${C.edge}"/>${shards}`;
}
