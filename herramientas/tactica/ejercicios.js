// Ejercicios nuevos de la serie "entrenar en casa". Cada uno devuelve una pose hecha de números (ver BASE en escena-serie.js).
// Con prefijo l_ o r_ un número vale solo para ese lado. ox: el cuerpo entero se corre de costado.
// vuelco = 1: el cuerpo está de costado y apoyado en el antebrazo izquierdo; hx: cadera hacia el costado.
export const CICLO2 = { codos: 4, lateral: 4, pajaro: 6.4, mano: 6.4, altas: 0.68, altasg: 0.68, zancada: 2.6, rebote: 0.42, costado: 0.92, unapie: 3.36, alto: 1.6, balanceo: 1.5, cosaca: 2.6, sostenida: 6, sentado: 6 };
// despegue y caída de cada salto, para el sonido
export const SONIDO = { flexion: [1.12, 0.0], sentadilla: [0.74, 0.0], burpee: [1.5, 1.97], alto: [0.80, 1.38] };
export const PASOS = { altas: [0, 0.34], altasg: [0, 0.34], zancada: [0, 1.3], rebote: [0], costado: [0, 0.46], unapie: [0, 0.42, 0.84, 1.26, 1.68, 2.1, 2.52, 2.94] };
export function ejercicios({ T, V, cl, ss, Q, UP, EX, P, mez, med, plancha, vuelo, PIE, PUNTAS, ABAJO, ARRIBA, ALTO }) {
  const M = () => med(), PI = Math.PI, mod = (x, t) => ((x % t) + t) % t;
  // punta del pie a partir del tobillo
  const punta = (s, y, z, pit) => { const o = M().punta.clone().applyQuaternion(Q(EX, pit)); return { [s + '_by']: y + o.y, [s + '_bz']: z + o.z, [s + '_pit']: pit }; };
  const GUARDIA = { mx: -0.05, my: -0.02, mz: 0.27, cx: 0.5, cy: -1, cz: 0 };
  const SOGA = x => ({ mx: 0.20, my: -0.38 + 0.02 * Math.sin(x * 15), mz: 0.16 + 0.02 * Math.cos(x * 15), cx: 0.3, cy: -0.3, cz: -1 });
  const tiembla = x => 0.0022 * Math.sin(x * 31) + 0.0018 * Math.sin(x * 47 + 1);
  // salto de pogo: contacto corto y vuelo; las rodillas casi no se doblan
  const pogo = (x, t = 0.42, h = 0.075) => { const y = mod(x, t), c = t * 0.38; return y < c ? { e: 0, k: Math.sin(PI * y / c) } : { e: 4 * h * ((y - c) / (t - c)) * (1 - (y - c) / (t - c)), k: 0 }; };
  const parado = (e, k) => { const r = PIE(); r.hy = M().pie + 0.045 - 0.06 * k + e; r.by += e; r.pit = 0.5 - 0.22 * k + 0.25 * cl(e / 0.05); r.bx = 0.075; r.abre = 0.12; r.inc = 0.05; return r; };
  function apoyos() { const m = M(), hS = m.B * 0.975 + 0.047, hH = m.mus + 0.06, a = Math.asin((hS - hH) / m.T), hz = -m.T * Math.cos(a) / 2 - 0.05, zs = hz + m.T * Math.cos(a), i = { ...punta('l', 0.075, hz - m.can, 2.7), ...punta('r', 0.075, hz - m.can, 2.7) };
    return { q: P({ hy: hH, hz, inc: PI / 2 - a, cu: 0.02, cab: PI / 2 - a - 0.35, bx: 0.11, abre: 0, rx: 0.05, ry: -1, rz: 0.35, mx: 0.19, my: 0.047, mz: zs, mr: 0, piso: 1, cx: 0.6, cy: 0, cz: -1, l_rx: 0.05, r_rx: 0.05, ...i }), hS, hH, hz, zs }; }
  const EJ = {
    codos(x) { const m = M(), pit = 1.15, tob = m.punta.clone().applyQuaternion(Q(EX, pit)), an = V(0, 0.022, -0.92).sub(tob), l = m.L * 0.985 + m.T, a = Math.asin((m.ua + 0.055 - an.y) / l), u = V(0, Math.sin(a), Math.cos(a)), hip = an.clone().addScaledVector(u, m.L * 0.985), hom = hip.clone().addScaledVector(u, m.T), w = ss(0, 0.9, x), b = 0.012 * Math.sin(x * 2.4);
      return P({ hy: hip.y + tiembla(x) - 0.075 * (1 - w) + b * 0.3, hz: hip.z, inc: PI / 2 - a, cu: 0.06, cab: PI / 2 - a - 0.3 + b, bx: 0.09, bz: -0.92, pit, abre: 0, rx: 0.1, ry: -1, rz: 0.1, mx: 0.16, my: 0.05, mz: hom.z + m.la * 0.99, mr: 0, piso: 1, puno: 1, cx: 0.12, cy: -1, cz: -0.1 }); },
    lateral(x) { const r = PIE(); Object.assign(r, { vuelco: 1, bx: 0.075, l_bx: 0.05, abre: 0, inc: 0.0, cab: 0, hx: 0.055 * (1 - ss(0, 0.9, x)) + tiembla(x), alza: ss(0.5, 1.3, x) }); return r; },
    pajaro(x) { const { q, hS, hH, hz, zs } = apoyos(), n = Math.max(0, Math.floor(x / 6.4)), y = mod(Math.max(0, x), 6.4), w = ss(0, 0.9, y) * (1 - ss(5.4, 6.3, y)), [b, p] = n % 2 ? ['l', 'r'] : ['r', 'l'], m = M();
      const e = { ...q, ...punta(p, hH + 0.02, hz - m.L * 0.97, 1.75), [b + '_my']: hS + 0.0, [b + '_mz']: zs + m.B * 0.97, [b + '_mx']: 0.17, [b + '_piso']: 0, [p + '_ry']: -1, [p + '_rz']: 0.1 }; const r = mez(q, e, w); r[b + '_piso'] = 1 - ss(0, 0.2, w); r.hy += tiembla(x); return r; },
    // la mano toca el hombro contrario y la cadera no se mueve
    mano(x) { const q = plancha(ALTO), n = Math.max(0, Math.floor(x / 6.4)), y = mod(Math.max(0, x), 6.4), w = ss(0.1, 0.8, y) * (1 - ss(5.5, 6.2, y)), s = n % 2 ? 'l' : 'r', m = M(); q.bx = 0.21; const h = V(0, q.my + m.B * 0.93, q.mz);
      const e = { ...q, [s + '_mx']: -0.13, [s + '_my']: h.y - 0.10, [s + '_mz']: h.z + 0.09, [s + '_piso']: 0, [s + '_cx']: 1, [s + '_cy']: -0.7, [s + '_cz']: -0.2 }; const r = mez(q, e, w); r[s + '_piso'] = 1 - ss(0, 0.2, w); r.hy += tiembla(x); return r; },
    altas(x, guardia) { const m = M(), y = mod(x, 0.68), f = y / 0.34, s = f < 1 ? 'l' : 'r', o = s === 'l' ? 'r' : 'l', u = f % 1, sube = Math.sin(PI * u), e = 0.05 * Math.sin(PI * cl((u - 0.3) / 0.7)), r = parado(e, 0.6 * (1 - ss(0, 0.4, u))); r.inc = 0.02; r.bx = 0.07;
      Object.assign(r, punta(s, m.tob + (m.pie - m.tob - 0.42 + 0) * sube + 0.05, 0.02 + 0.22 * sube, 0.25 * sube + 0.35 * (1 - sube)), { [s + '_ry']: 0.4, [s + '_bx']: 0.09 });
      if (guardia) Object.assign(r, GUARDIA); else { const z = Math.cos(PI * f); r.my = -0.24; r.mx = 0.02; r.l_mz = 0.17 + 0.17 * z * (f < 1 ? 1 : 1) * -Math.sin(PI * f) - 0; r.l_mz = 0.14 - 0.2 * Math.sin(PI * f); r.r_mz = 0.14 + 0.2 * Math.sin(PI * f); r.l_my = -0.24 - 0.08 * Math.sin(PI * f); r.r_my = -0.24 + 0.08 * Math.sin(PI * f); Object.assign(r, { cx: 0.35, cy: -0.6, cz: -1 }); } return r; },
    altasg(x) { return EJ.altas(x, true); },
    zancada(x) { const m = M(), n = Math.floor(x / 1.3), y = mod(x, 1.3);
      const Z = (s, prof) => { const o = s === 'l' ? 'r' : 'l', q = P({ hy: m.pie - 0.09 - (m.pie - 0.09 - 0.50) * prof, hz: 0, inc: 0.08 + 0.06 * prof, bx: 0.11, abre: 0.05, ...punta(s, m.tob, 0.36, 0), ...punta(o, 0.17, -0.42, 0.95), l_rx: 0.12, r_rx: 0.12, [o + '_ry']: -0.7, [o + '_rz']: 0.7, [s + '_ry']: 0.3, [s + '_rz']: 1, my: -0.22, mx: 0.0, cx: 0.4, cy: -0.6, cz: -1, [s + '_mz']: -0.02, [o + '_mz']: 0.3 }); return q; };
      const A = n % 2 ? 'r' : 'l', B = n % 2 ? 'l' : 'r'; if (y < 0.5) return Z(A, 0.25 + 0.75 * (1 - (1 - y / 0.5) ** 1.8)); if (y < 0.6) return Z(A, 1); if (y < 0.85) return Z(A, 1 - ((y - 0.6) / 0.25) ** 1.6); const v = (y - 0.85) / 0.45, h = 4 * 0.25 * v * (1 - v), r = mez(Z(A, 0), Z(B, 0.25), ss(0.12, 0.88, v)); r.hy += h; r.l_by += h; r.r_by += h; r.l_by += 0.06 * Math.sin(PI * v); r.r_by += 0.06 * Math.sin(PI * v); return r; },
    rebote(x) { const { e, k } = pogo(x); return Object.assign(parado(e, k), SOGA(x)); },
    costado(x) { const n = Math.floor(x / 0.46), { e, k } = pogo(x, 0.46, 0.09), c = 0.46 * 0.38, v = cl((mod(x, 0.46) - c) / (0.46 - c)), s = n % 2 ? 1 : -1, r = Object.assign(parado(e, k), SOGA(x)); r.ox = 0.17 * s * (1 - 2 * ss(0, 1, v)); return r; },
    unapie(x) { const { e, k } = pogo(x), n = Math.floor(mod(x, 3.36) / 1.68), y = mod(x, 1.68), a = n ? 'r' : 'l', m = M(); const una = s => { const o = s === 'l' ? 'r' : 'l', r = Object.assign(parado(e, k), SOGA(x)); Object.assign(r, { l_bx: 0.09, r_bx: 0.09 }); r[s + '_bx'] = 0.025; Object.assign(r, { l_by: r.by, r_by: r.by, l_bz: r.bz, r_bz: r.bz, l_pit: r.pit, r_pit: r.pit }, punta(o, m.tob + 0.33 + e, -0.24, 1.0)); return r; };
      const b = a === 'l' ? 'r' : 'l'; return y > 1.42 ? mez(una(a), una(b), ss(1.42, 1.68, y)) : una(a); },
    alto(x) { const y = mod(x, 1.6), at = q => Object.assign(q, { mx: 0.13, my: -0.30, mz: -0.36, cx: 0.4, cy: -0.1, cz: -1 }); if (y < 0.5) return mez(PIE(), at(ABAJO()), ss(0, 0.5, y)); if (y < 0.58) return at(ABAJO()); if (y < 0.8) return mez(at(ABAJO()), ARRIBA(), ((y - 0.58) / 0.22) ** 1.5); if (y < 1.38) return vuelo((y - 0.8) / 0.58, ARRIBA(), PIE(), 0.41, 0.5); return mez(PIE(), mez(PIE(), ABAJO(), 0.45), Math.sin(PI * cl((y - 1.38) / 0.22 / 1))); },
    // la pierna va y vuelve como un péndulo, cada vez más arriba
    balanceo(x) { const m = M(), am = 0.55 + 0.42 * ss(0, 5, x), th = (0.42 - Math.cos(x / 1.5 * 2 * PI)) * am * 0.92, r = PIE(); Object.assign(r, { inc: -0.16 * th + 0.02, hy: m.pie - 0.012, bx: 0.06, abre: 0.15 }); const hip = V(0, r.hy, 0), l = m.L * 0.97; Object.assign(r, punta('r', hip.y - Math.cos(th) * l, Math.sin(th) * l, -th * 0.9 + 0.25), { r_bx: 0.10, r_abre: 0, l_bx: 0.035, r_ry: 0.25, mx: 0.33, my: -0.24, mz: 0.02, l_mz: 0.05 + 0.32 * th, r_mz: 0.05 - 0.22 * th, cx: 0.3, cy: -1, cz: -0.5 }); return r; },
    cosaca(x) { const m = M(), n = Math.floor(x / 2.6), y = mod(x, 2.6), w = ss(0, 0.95, y) * (1 - ss(1.55, 2.45, y)), s = n % 2 ? -1 : 1, W = 0.64, k = 0.985 * m.L, L = s > 0 ? 'l' : 'r', O = s > 0 ? 'r' : 'l', y0 = Math.sqrt(k * k - (W - m.hx) ** 2) + m.tob, hy = y0 + (0.40 - y0) * w, hx = Math.max(0, Math.sqrt(Math.max(0, k * k - (hy - m.tob) ** 2)) + m.hx - W);
      return P({ hy, hx: hx * s, hz: -0.13 * w, inc: 0.06 + 0.52 * w, cab: 0.05, bx: W, abre: 0.3, [L + '_abre']: 0.3 + 0.35 * w, rx: 0.5, ry: 0.2, [L + '_rx']: 0.5 + 0.35 * w, mx: -0.03, my: -0.42 + 0.30 * w, mz: 0.12 + 0.24 * w, cx: 0.8, cy: -1, cz: -0.1 }); },
    sentado(x) { const m = M(), w = ss(0.3, 2.6, x) - 0.10 * Math.sin(x * 1.5) * ss(2.6, 3.2, x), a = 0.72, pit = -1.4, hy = 0.115, l = m.L * 0.985, r = P({ hy, hz: -0.35, inc: 0.10 + 0.62 * w, cu: 0.30 * w, cab: 0.1 + 0.55 * w, abre: a, rx: 0.1, ry: 1, rz: 0, mr: 0, piso: 1, cx: 0.8, cy: 0.35, cz: -0.6 });
      const o = m.punta.clone().applyQuaternion(Q(UP, a).multiply(Q(EX, pit))), ax = m.hx + Math.sin(a) * l, az = r.hz + Math.cos(a) * l; Object.assign(r, { bx: ax + o.x, by: 0.075 + o.y, bz: az + o.z, pit }); const hz = r.hz + Math.sin(r.inc) * m.T; Object.assign(r, { mx: 0.17, my: 0.047, mz: hz + 0.24 + 0.16 * w }); return r; },
  };
  return EJ;
}
