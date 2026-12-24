// Impacto del golpe en la bolsa: gotas con estela, polvo de tiza y una onda corta. Todo sale de la hora del golpe, así el video y la app dibujan lo mismo.
// La idea del recorrido (cada gota se calcula desde que nace, con freno y piso, y la estela son muestras del mismo camino) viene de TsubuNova (MIT, 2026 TsubuNova contributors).
const GOTAS = 34, NUBES = 9, SEG = 6, PASOS = 26, VIDA = 0.7;
export function createImpacto(T, { max = 3 } = {}) {
  const g = new T.Group(), hits = [], V = (x, y, z) => new T.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const azar = s => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const malla = (n, idx, suma) => { const b = new T.BufferGeometry(), P = new T.BufferAttribute(new Float32Array(n * 3), 3), C = new T.BufferAttribute(new Float32Array(n * 4), 4); b.setAttribute('position', P); b.setAttribute('color', C); b.setIndex(idx);
    const m = new T.Mesh(b, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: true, ...(suma ? { blending: T.AdditiveBlending } : {}) })); m.frustumCulled = false; m.renderOrder = suma ? 8 : 7; m.visible = false; g.add(m); return { m, P, C }; };
  // gotas: cinta de SEG tramos; nubes y onda: abanicos con el borde transparente
  const iG = []; for (let k = 0; k < max * GOTAS; k++) for (let s = 0; s < SEG; s++) { const a = (k * (SEG + 1) + s) * 2; iG.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const LA = 14, iN = []; for (let k = 0; k < max * NUBES; k++) for (let j = 0; j < LA; j++) { const a = k * (LA + 1); iN.push(a, a + 1 + j, a + 1 + (j + 1) % LA); }
  const LO = 40, iO = []; for (let k = 0; k < max; k++) for (let r = 0; r < 2; r++) for (let j = 0; j < LO; j++) { const a = k * LO * 3 + r * LO, n = (j + 1) % LO; iO.push(a + j, a + n, a + LO + j, a + n, a + LO + n, a + LO + j); }
  const G = malla(max * GOTAS * (SEG + 1) * 2, iG, true), N = malla(max * NUBES * (LA + 1), iN, false), O = malla(max * LO * 3, iO, true);
  function nuevo(t, p, d, k) { const r = azar(Math.round(t * 997) + 11), u = V(0, 1, 0), s = V(0, 0, 0).crossVectors(u, d).normalize(), w = V(0, 0, 0).crossVectors(d, s), dt = VIDA / PASOS, gotas = [], nubes = [];
    for (let i = 0; i < GOTAS; i++) { const a = Math.PI * 2 * (i + r()) / GOTAS, f = 0.8 + 3.4 * Math.pow(r(), 1.5), v = V(0, 0, 0).addScaledVector(s, Math.cos(a) * f).addScaledVector(w, Math.sin(a) * f + 0.5).addScaledVector(d, -0.4 - 1.5 * r()).multiplyScalar(0.75 + 0.35 * k), q = p.clone().addScaledVector(s, Math.cos(a) * 0.035).addScaledVector(w, Math.sin(a) * 0.035), c = [q.clone()];
      for (let j = 0; j < PASOS; j++) { v.y -= 9.8 * dt; v.multiplyScalar(1 / (1 + 2.6 * dt)); q.addScaledVector(v, dt); if (q.y < 0.008) { q.y = 0.008; v.y *= -0.22; v.x *= 0.5; v.z *= 0.5; } c.push(q.clone()); }
      gotas.push({ c, vida: 0.24 + 0.42 * r(), an: 0.0022 + 0.0028 * r(), oro: r() }); }
    for (let i = 0; i < NUBES; i++) { const a = Math.PI * 2 * (i + 0.6 * r()) / NUBES; nubes.push({ s: Math.cos(a), w: Math.sin(a), v: 0.10 + 0.13 * r(), r: 0.045 + 0.035 * r(), sube: 0.05 + 0.07 * r(), al: 0.10 + 0.09 * r(), atras: 0.03 + 0.05 * r() }); }
    return { t, p: p.clone(), d: d.clone(), s, w, k, gotas, nubes }; }
  const X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), A = V(0, 0, 0), B = V(0, 0, 0), L = V(0, 0, 0);
  const en = (c, u, o) => { const x = cl(u / VIDA) * PASOS, i = Math.min(PASOS - 1, Math.floor(x)); return o.copy(c[i]).lerp(c[i + 1], x - i); };
  return { g,
    // t: hora del contacto; p: punto; d: hacia dónde va el golpe (unitario); k: fuerza
    golpe(t, p, d, k = 1) { if (hits.some(h => h.t === t)) return; hits.push(nuevo(t, p, d, k)); if (hits.length > max) hits.shift(); },
    limpiar() { hits.length = 0; },
    update(t, cam) { let hay = false; for (const M of [G, N, O]) { M.P.array.fill(0); M.C.array.fill(0); }
      hits.forEach((h, n) => { const u = t - h.t; if (u < 0 || u > VIDA) return; hay = true;
        h.gotas.forEach((q, i) => { if (u > q.vida) return; const f = 1 - ss(q.vida * 0.45, q.vida, u), b = (n * GOTAS + i) * (SEG + 1) * 2, largo = Math.min(u, 0.045);
          en(q.c, u, A); en(q.c, Math.max(0, u - 0.012), B); L.copy(A).sub(B); X.copy(cam.position).sub(A); Y.crossVectors(L, X).normalize();
          for (let s = 0; s <= SEG; s++) { en(q.c, u - largo * s / SEG, A); const e = q.an * (1 - 0.8 * s / SEG), al = f * (1 - s / SEG) * 0.95; for (const l of [0, 1]) { const j = b + s * 2 + l; G.P.setXYZ(j, A.x + Y.x * e * (l ? -1 : 1), A.y + Y.y * e * (l ? -1 : 1), A.z + Y.z * e * (l ? -1 : 1)); G.C.setXYZW(j, 1.0, 0.93 - 0.16 * q.oro, 0.84 - 0.44 * q.oro, al); } } });
        X.set(1, 0, 0).applyQuaternion(cam.quaternion); Y.set(0, 1, 0).applyQuaternion(cam.quaternion);
        h.nubes.forEach((q, i) => { const e = 1 - Math.exp(-u * 6.5), b = (n * NUBES + i) * (LA + 1), al = q.al * h.k * ss(0, 0.03, u) * Math.pow(1 - u / VIDA, 1.7), r = q.r * (0.55 + 2.0 * e);
          Z.copy(h.p).addScaledVector(h.s, q.s * q.v * e).addScaledVector(h.w, q.w * q.v * e).addScaledVector(h.d, -q.atras * (0.6 + e)); Z.y += q.sube * u;
          N.P.setXYZ(b, Z.x, Z.y, Z.z); N.C.setXYZW(b, 0.93, 0.88, 0.80, al); for (let j = 0; j < LA; j++) { const a = Math.PI * 2 * j / LA, rr = r * (1 + 0.16 * Math.sin(a * 3 + i * 2 + u * 3)), x = Math.cos(a) * rr, y = Math.sin(a) * rr; N.P.setXYZ(b + 1 + j, Z.x + X.x * x + Y.x * y, Z.y + X.y * x + Y.y * y, Z.z + X.z * x + Y.z * y); N.C.setXYZW(b + 1 + j, 0.93, 0.88, 0.80, 0); } });
        if (u < 0.17) { const e = u / 0.17, r = 0.05 + 0.20 * (1 - Math.pow(1 - e, 2.4)), al = 0.42 * h.k * Math.pow(1 - e, 1.5), an = 0.026 * (1 - 0.5 * e), b = n * LO * 3; for (let c = 0; c < 3; c++) for (let j = 0; j < LO; j++) { const a = Math.PI * 2 * j / LO, q = r + (c - 1) * an, x = Math.cos(a) * q, y = Math.sin(a) * q, i = b + c * LO + j; O.P.setXYZ(i, h.p.x + h.s.x * x + h.w.x * y - h.d.x * 0.05, h.p.y + h.s.y * x + h.w.y * y, h.p.z + h.s.z * x + h.w.z * y - h.d.z * 0.05); O.C.setXYZW(i, 1, 0.93, 0.78, c === 1 ? al : 0); } } });
      for (const M of [G, N, O]) { M.m.visible = hay; if (hay) { M.P.needsUpdate = true; M.C.needsUpdate = true; } } } };
}
