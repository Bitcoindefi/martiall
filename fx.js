// Capa de detalle de animación: rebote de guardia, respiración, inercia de pelo, sombra en la lona, estela del golpe y estallido de impacto.
import { prep, poseAt, joints, figure, svgOf, effector, GROUND, ukeAt, screen, VIEW, project , applySteps } from './coach.js';

const ST = new WeakMap();
const f1 = n => Math.round(n * 10) / 10;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function idlePose(p, root, m, now, idle) {
  if (!idle) return { p, root };
  const fight = m.d.includes('mt') || m.d.includes('kb');
  if (fight) {
    const b = Math.sin(now * 2 * Math.PI * 1.7), b2 = Math.sin(now * 2 * Math.PI * 1.7 + 0.9);
    return { root: [root[0] + b2 * 0.8, root[1] + Math.abs(b) * -2.2], p: { ...p, t: p.t + b * 1.2, h: p.h + b2 * 1.5,
      aF: [p.aF[0] + b * 3, p.aF[1] - b * 3, ...p.aF.slice(2)], aN: [p.aN[0] - b2 * 2, p.aN[1] + b2 * 2, ...p.aN.slice(2)],
      lF: [p.lF[0] + b * 1.5, p.lF[1] - b * 1.5, ...p.lF.slice(2)], lN: [p.lN[0] - b * 1.2, p.lN[1] + b * 1.2, ...p.lN.slice(2)] } };
  }
  const br = Math.sin(now * 2 * Math.PI * 0.35);
  return { root: [root[0], root[1] + br * 0.8], p: { ...p, t: p.t + br * 0.8, h: p.h + br * 0.6 } };
}

function star(cx, cy, r, n = 8) {
  const a = []; for (let i = 0; i < n * 2; i++) { const t = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.42 : r; a.push(f1(cx + Math.cos(t) * rr) + ',' + f1(cy + Math.sin(t) * rr)); }
  return a.join(' ');
}

// El compañero viste el color contrario, como en competencia: rojo contra azul, gi blanco contra gi azul.
const RED = '#c8211b', BLUE = '#1f4fa3';
export function partnerOpts(o) {
  const p = { ...o }, other = c => (c || '').toLowerCase() === RED ? BLUE : RED;
  if (o.singlet) p.singlet = other(o.singlet);
  if (o.giTop) { p.giCol = other(o.giCol); p.bot = p.giCol; p.shoeCol = p.giCol; }
  else if (o.gi) p.giCol = '#2b4fa0';
  if (o.gloves) p.gloveCol = '#1f4fa3';
  return p;
}
// Devuelve el SVG del coach con todos los detalles para el instante t (segundos de la técnica).
// Objetos de entrenamiento dibujados en la escena: cuerda para esquivar, escalera de agilidad y marcas en el piso.
function propOf(m, yaw) {
  m._pc ||= {}; if (m._pc[yaw] !== undefined) return m._pc[yaw];
  const pr = m.prop; let s = '', front = '';
  if (pr && pr.type === 'rope') { const J = screen(joints(poseAt(m, 0).p, poseAt(m, 0).root), { yaw }), y = f1(J.hc[1] + 9);
    s = `<rect x="-158" y="${y - 2}" width="6" height="${f1(GROUND - y + 2)}" fill="#3a3442"/><rect x="152" y="${y - 2}" width="6" height="${f1(GROUND - y + 2)}" fill="#3a3442"/>`;
    front = `<path d="M-155,${y} Q0,${f1(y + 8)} 155,${y}" stroke="#e23b2e" stroke-width="3.2" fill="none" stroke-linecap="round"/>`; }
  if (pr && pr.type === 'ladder') { s = `<line x1="-170" y1="${GROUND + 1}" x2="170" y2="${GROUND + 1}" stroke="#ff3b4e" stroke-width="2"/><line x1="-176" y1="${GROUND + 12}" x2="176" y2="${GROUND + 12}" stroke="#ff3b4e" stroke-width="2.4"/>`;
    for (let x = -160; x <= 160; x += 28) s += `<line x1="${x}" y1="${GROUND + 1}" x2="${x - 5}" y2="${GROUND + 12}" stroke="#ff3b4e" stroke-width="2"/>`; }
  if (pr && pr.type === 'rings') for (const k of pr.at) { const q = poseAt(m, prep(m).times[k]), J = screen(joints(q.p, q.root), { yaw }), x = f1(J.lF.a[0] + 4);
    s += `<ellipse cx="${x}" cy="${GROUND + 4}" rx="17" ry="4.5" fill="none" stroke="#ff3b4e" stroke-width="2.4"/><ellipse cx="${x}" cy="${GROUND + 4}" rx="11" ry="2.6" fill="rgba(255,59,78,.25)"/>`; }
  return (m._pc[yaw] = pr ? { s, front } : null);
}
export function renderCoach(stage, m, t, ch, opts, extra = {}) {
  const P = prep(m), tt = clamp(t, 0, P.T), now = performance.now() / 1000;
  const lastGuard = m.f[m.f.length - 1].p === m.f[0].p ? P.times[m.f.length - 2] : P.T;
  const idle = extra.idle || t >= P.T - 0.02 || (tt >= lastGuard && !m.loop) || (P.T > 0 && tt <= 0.001);
  const base = poseAt(m, tt), ip = idlePose(base.p, base.root, m, now, idle && !m.hold);
  const yaw = extra.yaw ?? m.yaw ?? VIEW.yaw, OZ = extra.oz || 0, OX = extra.ox || 0, J3 = applySteps(m, tt, joints(ip.p, ip.root)), J = screen(J3, { yaw, oz: OZ, ox: OX }), SJ = (q, tq = tt) => screen(applySteps(m, tq, joints(q.p, q.root)), { yaw, oz: OZ, ox: OX });
  // inercia del pelo y de la cinta: reacciona a la velocidad de la cabeza y de la cadera
  const s = ST.get(stage) || { h: J.h, x: J.hc[0], y: J.hc[1], sw: 0, last: now };
  const dt = Math.max(0.008, Math.min(0.1, now - s.last));
  const vh = (J.h - s.h) / dt, vx = (J.hc[0] - s.x) / dt, vy = (J.hc[1] - s.y) / dt;
  const target = clamp(-vh * 0.12 + vx * 0.35 - vy * 0.15, -38, 38);
  s.sw += (target - s.sw) * Math.min(1, dt * 7); s.h = J.h; s.x = J.hc[0]; s.y = J.hc[1]; s.last = now; ST.set(stage, s);

  const PR = propOf(m, yaw);
  let out = PR ? PR.s : '';
  // sombra en la lona: se encoge cuando el coach despega del suelo
  const footY = Math.max(J.lN.a[1], J.lF.a[1], J.lN.to[1], J.lF.to[1]);
  const air = clamp((GROUND - 3 - footY) / 60, 0, 1), cx = (J.hip[0] * 2 + J.lN.a[0] + J.lF.a[0]) / 4;
  const span = Math.abs(J.lN.a[0] - J.lF.a[0]) + 40;
  const gy = VIEW.pitch ? project(J3.hip[0] + OX, GROUND, OZ, yaw)[1] : GROUND;
  out += `<ellipse cx="${f1(cx)}" cy="${f1(gy - 1)}" rx="${f1(Math.min(120, span) * (1 - air * 0.5) / 2 + 8)}" ry="${f1((5 + (VIEW.pitch || 0) * 0.35) * (1 - air * 0.4))}" fill="rgba(8,10,40,${f1(0.28 * (1 - air * 0.6) * 100) / 100})"/>`;
  // estela del golpe: puntos previos del efector, solo cuando se mueve rápido
  if (m.fx && !idle && !extra.still) {
    const pts = []; for (let i = 0; i < 7; i++) { const tq = Math.max(0, tt - i * 0.024), q = poseAt(m, tq); pts.push(effector(SJ(q, tq), m.fx)); }
    const len = pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
    if (len > 14) for (let i = 0; i < pts.length - 1; i++) {
      const k = 1 - i / (pts.length - 1);
      out += `<line x1="${f1(pts[i][0])}" y1="${f1(pts[i][1])}" x2="${f1(pts[i + 1][0])}" y2="${f1(pts[i + 1][1])}" stroke="#fff" stroke-opacity="${f1(k * 0.75 * 100) / 100}" stroke-width="${f1(3 + k * 9)}" stroke-linecap="round"/>`;
    }
  }
  const U = ukeAt(m, tt);
  const UK = U ? `<g opacity="${extra.still ? 1 : 0.9}">${svgOf(figure(joints(U.p, [0, 0]), ch === 'kai' ? 'nia' : 'kai', { ...partnerOpts(opts), yaw, mir: true, ox: U.x, oy: U.y }), { shadow: 'rgba(40,10,30,.18)' })}</g>` : '';
  const ME = svgOf(figure(J3, ch, { ...opts, yaw, sway: s.sw, oz: OZ, ox: OX }), VIEW.pitch ? { outline: '#2a1a26', outlineW: 2 } : { shadow: 'rgba(40,10,30,.22)' });
  // en diagonal, el compañero está más lejos de la cámara: se dibuja primero
  out += UK + ME;
  // estallido de papel en el instante del impacto
  if (m.fx && !m.hold && !extra.still) (P.hitT || []).forEach(ht => {
    const d = tt - ht; if (d < -0.02 || d > 0.2) return;
    const q = poseAt(m, ht), e = effector(SJ(q, ht), m.fx), k = clamp(d / 0.2, 0, 1), r = 10 + k * 16;
    out += `<polygon points="${star(e[0], e[1], r)}" fill="#f5b82e" fill-opacity="${f1((1 - k) * 100) / 100}"/><polygon points="${star(e[0], e[1], r * 0.55, 6)}" fill="#fff" fill-opacity="${f1((1 - k) * 100) / 100}"/>`;
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4, dd = 12 + k * 26, px = e[0] + Math.cos(a) * dd, py = e[1] + Math.sin(a) * dd; out += `<polygon points="${f1(px)},${f1(py - 3)} ${f1(px + 3)},${f1(py + 2)} ${f1(px - 3)},${f1(py + 2)}" fill="${i % 2 ? '#e63b2e' : '#fff'}" fill-opacity="${f1((1 - k) * 100) / 100}"/>`; }
  });
  if (PR && PR.front) out += PR.front;
  return out;
}

// ---------- Guía paso a paso, como las de las revistas de artes marciales ----------
// Un cuadro por fase con nombre: la pose de la fase, la anterior en transparencia y una flecha con el recorrido principal.
export function guideFrames(m, ch, opts) {
  const P = prep(m), yaw = m.yaw ?? VIEW.yaw, at = i => clamp(P.times[i], 0.003, P.T - 0.04);
  const keys = m.f.map((f, i) => [f.n, i]).filter(x => x[0]);
  const pts = i => { const q = poseAt(m, at(i)), J = screen(joints(q.p, q.root), { yaw }); return { wN: J.aN.w, wF: J.aF.w, aN: J.lN.a, aF: J.lF.a, kN: J.lN.k, kF: J.lF.k, cadera: J.hip, cabeza: J.hc }; };
  const ukePt = i => { const U = ukeAt(m, at(i)); if (!U) return null; const J = screen(joints(U.p, [0, 0]), { yaw, mir: true, ox: U.x, oy: U.y }); return J.hip; };
  const arrow = (a, b, col) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 9) return '';
    const mx = (a[0] + b[0]) / 2 - dy * 0.22, my = (a[1] + b[1]) / 2 + dx * 0.22, ang = Math.atan2(b[1] - my, b[0] - mx), h = 7;
    const p1 = [b[0] - h * Math.cos(ang - 0.5), b[1] - h * Math.sin(ang - 0.5)], p2 = [b[0] - h * Math.cos(ang + 0.5), b[1] - h * Math.sin(ang + 0.5)];
    return `<path d="M${f1(a[0])},${f1(a[1])} Q${f1(mx)},${f1(my)} ${f1(b[0])},${f1(b[1])}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 5.5"/><path d="M${f1(b[0])},${f1(b[1])} L${f1(p1[0])},${f1(p1[1])} L${f1(p2[0])},${f1(p2[1])}z" fill="${col}"/>`; };
  // encuadre: caja que contiene al coach (y al compañero) en todas las fases, con la proporción del cuadro
  let x0 = 1e9, x1 = -1e9, y0 = 1e9;
  for (const [, i] of keys) { const A = pts(i); for (const p of Object.values(A)) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); }
    const U = ukeAt(m, at(i)); if (U) { const J = screen(joints(U.p, [0, 0]), { yaw, mir: true, ox: U.x, oy: U.y }); for (const p of [J.hip, J.hc, J.aN.w, J.aF.w, J.lN.a, J.lF.a]) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); } } }
  let vx = x0 - 26, vw = x1 - x0 + 52, vy = y0 - 22, vh = GROUND + 12 - vy; const R = 300 / 236;
  if (vw / vh < R) { const nw = vh * R; vx -= (nw - vw) / 2; vw = nw; } else { const nh = vw / R; vy -= nh - vh; vh = nh; }
  const vb = [vx, vy, vw, vh].map(f1).join(' ');
  return keys.map(([n, i], k) => {
    let ghost = '', arr = '';
    if (k > 0) {
      const j = keys[k - 1][1], A = pts(j), B = pts(i);
      ghost = `<g opacity=".2">${renderCoach({}, m, at(j), ch, opts, { still: 1 })}</g>`;
      const best = Object.keys(A).map(key => [key, Math.hypot(B[key][0] - A[key][0], B[key][1] - A[key][1])]).sort((x, y) => y[1] - x[1])[0];
      if (best[1] >= 9) arr += arrow(A[best[0]], B[best[0]], '#e0242f');
      const ua = ukePt(j), ub = ukePt(i); if (ua && ub && Math.hypot(ub[0] - ua[0], ub[1] - ua[1]) > 14) arr += arrow(ua, ub, '#2563eb');
    }
    return { n, k: k + 1, total: keys.length, vb, svg: `<line x1="-400" x2="400" y1="${GROUND}" y2="${GROUND}" stroke="#cdbfa6" stroke-width="2"/>${ghost}${renderCoach({}, m, at(i), ch, opts, { still: 1 })}${arr}` };
  });
}
