// Bolsa de boxeo del tutorial: cuelga donde llega el golpe, se hamaca y se hunde un instante con cada impacto. Diseño propio.
export const conBolsa = { jab: 'hand_l', cross: 'hand_r', hook: 'hand_l', teep: 'ball', frontkick: 'ball', sidekick: 'ball', rkick: 'tibia', highkick: 'tibia', knee: 'calf', elbow: 'lowerarm', hook2: 'hand_r', upper2: 'hand_l', liver: 'hand_l', overhand: 'hand_r', body: 'hand_r', elbow2: 'lowerarm' };
export function createBolsa(T, base = './3d/') {
  const r = 0.17, h = 1.08, top = 3.3, cy = 1.24, map = new T.TextureLoader().load(base + 'bolsa.jpg'); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const g = new T.Group(), sw = new T.Group(); g.position.y = top; g.add(sw); g.visible = false;
  const geo = new T.CylinderGeometry(r, r, h, 40, 28, true), P = geo.attributes.position, B = P.array.slice(); for (let i = 0; i < P.count; i++) { const k = 1 - 0.1 * Math.pow(Math.abs(B[i * 3 + 1] / h * 2), 8); B[i * 3] *= k; B[i * 3 + 2] *= k; } P.array.set(B); geo.computeVertexNormals();
  const cuero = new T.MeshStandardMaterial({ map, roughness: 0.42 }), rojo = new T.MeshStandardMaterial({ color: '#7a141b', roughness: 0.5 }), acero = new T.MeshStandardMaterial({ color: '#b9bcc6', roughness: 0.32, metalness: 0.85 });
  const cuerpo = new T.Mesh(geo, cuero); cuerpo.position.y = cy - top; sw.add(cuerpo);
  for (const s of [1, -1]) { const m = new T.Mesh(new T.SphereGeometry(r * 0.905, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2), rojo); m.scale.y = 0.16; if (s < 0) m.rotation.x = Math.PI; m.position.y = cy - top + s * h / 2; sw.add(m); }
  // cadenas en una sola tanda de dibujo
  const yk = cy - top + h / 2 + 0.42, L = [], X = new T.Vector3(1, 0, 0), q = new T.Quaternion(), qt = new T.Quaternion(), e = new T.Vector3(1.5, 1, 1);
  const tramo = (a, b, n) => { const d = b.clone().sub(a), u = d.clone().normalize(); for (let j = 0; j < n; j++) { q.setFromUnitVectors(X, u); if (j % 2) q.multiply(qt.setFromAxisAngle(X, Math.PI / 2)); L.push(new T.Matrix4().compose(a.clone().addScaledVector(d, (j + 0.5) / n), q, e)); } };
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; tramo(new T.Vector3(Math.cos(a) * r * 0.86, cy - top + h / 2, Math.sin(a) * r * 0.86), new T.Vector3(0, yk, 0), 13); } tramo(new T.Vector3(0, yk, 0), new T.Vector3(0, 0, 0), Math.round(-yk / 0.045));
  const cad = new T.InstancedMesh(new T.TorusGeometry(0.017, 0.0045, 5, 10), acero, L.length); L.forEach((m, i) => cad.setMatrixAt(i, m)); sw.add(cad); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  const hits = []; let hy = 1.35, ha = 0, hundida = false;
  return { g,
    // punto y dirección (horizontal) del golpe → lugar de la bolsa; falso si quedaría encima del coach
    ubicar(p, d) { const x = p.x + d.x * (r + 0.02), z = p.z + d.z * (r + 0.02); if (Math.hypot(x, z) < 0.5) return false; g.position.set(x, top, z); hy = p.y; ha = Math.atan2(d.x, d.z); hits.length = 0; return true; },
    golpe(t, k = 1) { hits.push([t, k]); if (hits.length > 6) hits.shift(); },
    update(t) { let a = 0, dn = 0; const w = Math.sqrt(9.81 / (top - cy)) * 1.35; for (const [t0, k] of hits) { const u = t - t0; if (u < 0 || u > 9) continue; a += 0.16 * k * Math.exp(-u * 0.75) * Math.sin(w * u); if (u < 0.4) dn += Math.exp(-u * 13) * Math.min(1, u / 0.012) * k; }
      sw.rotation.set(-a * Math.cos(ha), 0, a * Math.sin(ha));
      if (dn > 0.02 || hundida) { hundida = dn > 0.02; const s = Math.sin(ha), c = Math.cos(ha); for (let i = 0; i < P.count; i++) { const x = B[i * 3], y = B[i * 3 + 1], z = B[i * 3 + 2], dx = x + r * s, dy = y + cy - hy, dz = z + r * c, f = Math.exp(-(dx * dx + dy * dy + dz * dz) / 0.012) * dn * 0.05; P.setXYZ(i, x + f * s, y, z + f * c); } P.needsUpdate = true; geo.computeVertexNormals(); } } };
}
