// Técnicas en pareja: el coach (tori) y el compañero (uke) con los agarres pegados al cuerpo del otro en cada fase.
// Coordenadas de diseño: suelo en y = 0, el coach mira hacia +x y el compañero (dibujado en espejo) hacia el coach.
import { joints, lowest } from './coach.js';
const D2R = Math.PI / 180, dir = a => [Math.cos(a * D2R), Math.sin(a * D2R)];
// ángulos de pierna para poner el pie en (fx, fy) desde la cadera r; la rodilla mira hacia adelante
export function legTo(r, fx, fy = 0, ft = 0) { const dx = fx - r[0], dy = fy - r[1], d = Math.min(83.6, Math.hypot(dx, dy)), b = Math.atan2(dy, dx) / D2R, h = Math.acos(d / 84) / D2R; return [b - h, b + h, ft]; }
// ángulos de brazo para llevar la mano a (hx, hy); elige el codo hacia abajo
export function armTo(r, t, hx, hy) {
  const s = [r[0] + 54 * dir(t)[0], r[1] + 54 * dir(t)[1]], dx = hx - s[0], dy = hy - s[1], d = Math.max(4, Math.min(57.5, Math.hypot(dx, dy))), b = Math.atan2(dy, dx) / D2R;
  const a1 = Math.acos(Math.max(-1, Math.min(1, (900 + d * d - 784) / (60 * d)))) / D2R;
  const opt = [1, -1].map(o => { const ua = b + o * a1, e = [s[0] + 30 * dir(ua)[0], s[1] + 30 * dir(ua)[1]]; return { e, a: [ua, Math.atan2(hy - e[1], hx - e[0]) / D2R] }; });
  return (opt[0].e[1] >= opt[1].e[1] ? opt[0] : opt[1]).a;
}
// pose a partir de la cadera y los pies: { t, h, hip:[x,y], fN:[x,y,pie], fF:[x,y,pie] } (o lN/lF en ángulos)
export function body(o) {
  const r = o.hip, p = { t: o.t ?? -90, h: o.h ?? (o.t ?? -90) + 2, aN: o.aN || [80, 80], aF: o.aF || [80, 80], r: [r[0], r[1]] };
  p.lN = o.lN || legTo(r, o.fN[0], o.fN[1], o.fN[2] || 0); p.lF = o.lF || legTo(r, o.fF[0], o.fF[1], o.fF[2] || 0);
  return p;
}
const ground = (p, lift = 0) => { let J = joints(p, p.r); const dy = -lowest(J) - lift; return { J, dy }; };
// puntos de agarre en el cuerpo de una figura (coordenadas mundo)
function spots(J, dy, mirror, ux) {
  const w = q => mirror ? [ux - q[0], q[1] + dy] : [q[0], q[1] + dy], mid = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  return { manga: w(mid(J.aN.e, J.aN.w, 0.45)), mangaF: w(mid(J.aF.e, J.aF.w, 0.45)), solapa: w(mid(J.sh, J.hip, 0.18)), nuca: w(J.neck), cintura: w(mid(J.hip, J.sh, 0.2)), muslo: w(mid(J.hip, J.lN.k, 0.75)), muslo2: w(mid(J.hip, J.lF.k, 0.75)), corva: w(J.lN.k), corva2: w(J.lF.k), axila: w(mid(J.sh, J.hip, 0.3)), tobillo: w(J.lN.a), tobillo2: w(J.lF.a), cabeza: w(J.hc), espalda: w(mid(J.sh, J.hip, 0.45)), hombro: w(J.sh) };
}
// k: { n, d, e, air, t:{pose coach}, u:{pose compañero}, x: cadera del compañero, up: elevación, tg:{N,F}, ug:{N,F} }
export function duo(keys) {
  const f = [], uke = [];
  for (const k of keys) {
    const tp = { ...k.t, r: [...k.t.r] }, up = { ...k.u, r: [0, k.u.r ? k.u.r[1] : 0] };
    for (let it = 0; it < 3; it++) {
      const T = ground(tp), U = ground({ ...up, r: [0, up.r[1]] }, k.up || 0);
      const ST = spots(T.J, T.dy, false), SU = spots(U.J, U.dy, true, k.x);
      for (const s of ['N', 'F']) {
        if (k.tg && k.tg[s]) { const q = SU[k.tg[s]]; tp['a' + s] = armTo([tp.r[0], tp.r[1] + T.dy], tp.t, q[0], q[1]); }
        if (k.ug && k.ug[s]) { const q = ST[k.ug[s]]; up['a' + s] = armTo([0, up.r[1] + U.dy], up.t, k.x - q[0], q[1]); }
      }
    }
    const fr = { p: tp }; for (const a of ['n', 'd', 'e', 'air']) if (k[a] !== undefined) fr[a] = k[a];
    f.push(fr); uke.push({ p: up, x: k.x, up: k.up || 0, tg: k.g3 || k.tg, ug: k.u3 || k.ug, lado: k.lado || 0, ...(k.via && { via: k.via }) });
  }
  return { f, uke };
}
