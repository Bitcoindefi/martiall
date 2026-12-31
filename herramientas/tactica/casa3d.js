// La casa: un living con el piso de madera, la colchoneta y una barra de dominadas. Todo hecho con cajas y texturas dibujadas acá; las paredes no se ven desde afuera.
export const BARRA = 2.27;
export function createCasa(T, logo) {
  const S = new T.Scene(); S.background = new T.Color('#0a0910'); const g = S;
  const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  let sem = 7; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const M = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.8, ...o });
  const caja = (w, h, d, x, y, z, m, sombra = true) => { const q = new T.Mesh(new T.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = sombra; q.receiveShadow = true; g.add(q); return q; };
  const plano = (w, h, m, x, y, z, ry = 0, rx = 0) => { const q = new T.Mesh(new T.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.set(rx, ry, 0); q.receiveShadow = true; g.add(q); return q; };
  // piso de tablas
  const madera = lienzo(2048, 2048, (c, w, h) => { const n = 14, a = w / n; for (let i = 0; i < n; i++) { let y = -az() * 700; while (y < h) { const l = 500 + az() * 500, k = 0.8 + az() * 0.35; c.fillStyle = `rgb(${118 * k},${76 * k},${46 * k})`; c.fillRect(i * a, y, a, l); c.globalAlpha = 0.12; for (let j = 0; j < 14; j++) { c.fillStyle = az() > 0.5 ? '#000' : '#e8b27a'; c.fillRect(i * a + az() * a, y, 1 + az() * 3, l); } c.globalAlpha = 1; c.fillStyle = '#1c100a'; c.fillRect(i * a, y, a, 4); y += l; } c.fillStyle = '#1c100a'; c.fillRect(i * a, 0, 4, h); } });
  plano(8, 8, new T.MeshStandardMaterial({ map: madera, roughness: 0.5 }), -1.6, 0, 0, 0, -Math.PI / 2);
  // colchoneta
  const goma = lienzo(1024, 2048, (c, w, h) => { c.fillStyle = '#8f1720'; c.fillRect(0, 0, w, h); c.fillStyle = '#a51d27'; c.fillRect(40, 40, w - 80, h - 80); c.strokeStyle = '#f8b83a'; c.lineWidth = 12; c.strokeRect(70, 70, w - 140, h - 140); c.save(); c.translate(w / 2, h / 2); c.rotate(Math.PI / 2); c.font = 'italic 800 330px BC'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(255,255,255,.85)'; c.fillText('MARTIALL', 0, 20); c.restore(); });
  const col = caja(1.3, 0.03, 2.7, 0, -0.012, 0, [M('#5d0f16'), M('#5d0f16'), new T.MeshStandardMaterial({ map: goma, roughness: 0.75 }), M('#5d0f16'), M('#5d0f16'), M('#5d0f16')], false); col.receiveShadow = true;
  // paredes
  const X1 = 2.0, Z1 = 3.0, H = 3.6, pared = M('#46597a', { roughness: 0.95 }), pared2 = M('#3b4c6b', { roughness: 0.95 });
  plano(2 * Z1, H, pared, X1, H / 2, 0, -Math.PI / 2); plano(8, H, pared2, X1 - 4, H / 2, -Z1, 0); plano(8, H, pared2, X1 - 4, H / 2, Z1, Math.PI); plano(2 * Z1, H, pared2, X1 - 7.6, H / 2, 0, Math.PI / 2);
  const zoc = M('#d9d3c6'); caja(0.03, 0.14, 2 * Z1, X1 - 0.015, 0.07, 0, zoc, false); for (const s of [1, -1]) caja(8, 0.14, 0.03, X1 - 4, 0.07, s * (Z1 - 0.015), zoc, false);
  // ventana con la ciudad de noche
  const ciudad = lienzo(1024, 1024, (c, w, h) => { const d = c.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#0c1230'); d.addColorStop(0.6, '#3a2a5c'); d.addColorStop(1, '#c0603f'); c.fillStyle = d; c.fillRect(0, 0, w, h); c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(790, 190, 62, 0, 7); c.fill(); for (let i = 0; i < 60; i++) { c.globalAlpha = az(); c.fillRect(az() * w, az() * 420, 3, 3); } c.globalAlpha = 1; for (let x = 0; x < w;) { const a = 80 + az() * 110, b = 260 + az() * 330; c.fillStyle = '#0b0d1c'; c.fillRect(x, h - b, a, b); for (let y = h - b + 24; y < h - 20; y += 38) for (let q = x + 14; q < x + a - 20; q += 30) if (az() > 0.55) { c.fillStyle = az() > 0.3 ? '#ffce73' : '#9fd0ff'; c.fillRect(q, y, 14, 20); } x += a + 4; } });
  const ventana = (x, y, z, w, h, ry) => { const m = M('#e6e0d2'), G = new T.Group(); G.position.set(x, y, z); G.rotation.y = ry; const v = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: ciudad })); v.position.z = 0.012; G.add(v); for (const [a, b, p, q] of [[w + 0.14, 0.07, 0, h / 2], [w + 0.2, 0.09, 0, -h / 2], [0.07, h, -w / 2, 0], [0.07, h, w / 2, 0], [0.04, h, 0, 0], [w, 0.04, 0, 0.1]]) { const t = new T.Mesh(new T.BoxGeometry(a, b, 0.07), m); t.position.set(p, q, 0.03); G.add(t); } g.add(G); };
  ventana(X1, 1.75, 1.15, 1.35, 1.45, -Math.PI / 2); ventana(-0.6, 1.75, -Z1, 1.3, 1.45, 0);
  // cuadro
  const afiche = lienzo(720, 1024, (c, w, h) => { c.fillStyle = '#15121f'; c.fillRect(0, 0, w, h); c.fillStyle = '#c21f2c'; c.beginPath(); c.arc(w / 2, 420, 270, 0, 7); c.fill(); c.drawImage(logo, w / 2 - 190, 230, 380, 380); c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = 'italic 800 170px BC'; c.fillText('MARTIALL', w / 2, 850); c.fillStyle = '#f8b83a'; c.font = 'italic 700 70px BC'; c.fillText('BOXEO · MUAY THAI', w / 2, 940); });
  caja(0.04, 1.08, 0.78, X1 - 0.02, 1.85, -0.75, M('#0e0d14')); plano(0.7, 1.0, new T.MeshStandardMaterial({ map: afiche, roughness: 0.6 }), X1 - 0.045, 1.85, -0.75, -Math.PI / 2);
  caja(0.78, 1.08, 0.04, -2.6, 1.85, -Z1 + 0.02, M('#0e0d14')); plano(0.7, 1.0, new T.MeshStandardMaterial({ map: afiche, roughness: 0.6 }), -2.6, 1.85, -Z1 + 0.045, 0);
  // sillón corrido contra la pared, para hacer lugar
  const tela = M('#2f7f79', { roughness: 0.95 }), tela2 = M('#38938c', { roughness: 0.95 }), pata = M('#2a1a10');
  caja(0.72, 0.26, 1.9, X1 - 0.42, 0.27, 1.55, tela); caja(0.2, 0.62, 1.9, X1 - 0.13, 0.55, 1.55, tela); for (const z of [0.68, 2.42]) caja(0.74, 0.46, 0.18, X1 - 0.42, 0.36, z, tela); for (const z of [1.16, 1.94]) caja(0.54, 0.14, 0.74, X1 - 0.5, 0.46, z, tela2); for (const z of [0.7, 2.4]) caja(0.06, 0.14, 0.06, X1 - 0.72, 0.07, z, pata);
  const almo = caja(0.14, 0.38, 0.4, X1 - 0.33, 0.7, 1.0, M('#f0a93a', { roughness: 0.95 })); almo.rotation.z = -0.3;
  // mueble bajo con guantes y una pava
  const mueble = M('#7a4d2c'); caja(0.42, 0.62, 1.3, X1 - 0.23, 0.36, -1.0, mueble); for (const z of [-1.32, -0.68]) { caja(0.01, 0.5, 0.58, X1 - 0.445, 0.36, z, M('#8c5a34'), false); caja(0.02, 0.03, 0.12, X1 - 0.46, 0.5, z, M('#d9b46a', { metalness: 0.7, roughness: 0.3 }), false); }
  const roj = M('#c4202c', { roughness: 0.4 }); for (const [z, y] of [[-0.72, 0.76], [-0.93, 0.76]]) { const q = new T.Mesh(new T.SphereGeometry(0.1, 24, 16), roj); q.scale.set(1.25, 0.95, 0.95); q.position.set(X1 - 0.26, y, z); q.castShadow = true; g.add(q); const p = new T.Mesh(new T.CylinderGeometry(0.06, 0.065, 0.1, 20), M('#f2efe8')); p.rotation.z = Math.PI / 2; p.position.set(X1 - 0.12, y - 0.01, z); g.add(p); }
  // lámpara de pie: luz cálida
  const lz = -2.1, lx = X1 - 0.4; const palo = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 1.6, 10), M('#16151c')); palo.position.set(lx, 0.8, lz); g.add(palo); const base = new T.Mesh(new T.CylinderGeometry(0.15, 0.16, 0.03, 28), M('#16151c')); base.position.set(lx, 0.015, lz); g.add(base);
  const pant = new T.Mesh(new T.CylinderGeometry(0.15, 0.23, 0.3, 32, 1, true), new T.MeshBasicMaterial({ color: '#ffdc9a', side: T.DoubleSide })); pant.position.set(lx, 1.68, lz); g.add(pant);
  const halo = lienzo(256, 256, c => { const r = c.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,190,100,.75)'); r.addColorStop(0.4, 'rgba(255,170,80,.25)'); r.addColorStop(1, 'rgba(255,160,70,0)'); c.fillStyle = r; c.fillRect(0, 0, 256, 256); });
  const luz = () => new T.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending }); plano(2.6, 2.6, luz(), X1 - 0.03, 1.7, lz, -Math.PI / 2); plano(2.6, 2.6, luz(), lx, 1.7, -Z1 + 0.03, 0); plano(2.4, 2.4, luz(), lx - 0.3, 0.01, lz, 0, -Math.PI / 2);
  // planta
  const mac = new T.Mesh(new T.CylinderGeometry(0.19, 0.14, 0.34, 28), M('#c9653a')); mac.position.set(-1.9, 0.17, -Z1 + 0.45); mac.castShadow = true; g.add(mac); const mac2 = mac.clone(); mac2.position.set(X1 - 0.35, 0.17, 0.28); g.add(mac2);
  const hoja = new T.SphereGeometry(1, 12, 8), ver = [M('#2f8f4e'), M('#3aa85c'), M('#257340')]; for (const m of [mac, mac2]) for (let i = 0; i < 16; i++) { const h = new T.Mesh(hoja, ver[i % 3]), a = i * 2.4, r = 0.10 + 0.10 * az(), alt = 0.36 + 0.02 * i; h.scale.set(0.05, 0.24, 0.016); h.position.set(m.position.x + Math.cos(a) * r, 0.2 + alt, m.position.z + Math.sin(a) * r); h.rotation.set(Math.sin(a) * 0.55, -a + Math.PI / 2, -Math.cos(a) * 0.55); h.castShadow = true; g.add(h); }
  // barra colgada del techo
  const acero = new T.MeshStandardMaterial({ color: '#c3c8d2', roughness: 0.3, metalness: 0.8 }), neg = M('#1b1b22', { roughness: 0.5 }), barra = new T.Group(); g.add(barra);
  { const b = new T.Mesh(new T.CylinderGeometry(0.017, 0.017, 1.24, 20), acero); b.rotation.z = Math.PI / 2; b.position.y = BARRA; b.castShadow = true; barra.add(b); for (const s of [1, -1]) { const v = new T.Mesh(new T.BoxGeometry(0.045, 1.4, 0.045), neg); v.position.set(s * 0.6, BARRA + 0.67, 0); v.castShadow = true; barra.add(v); const q = new T.Mesh(new T.CylinderGeometry(0.021, 0.021, 0.15, 18), neg); q.rotation.z = Math.PI / 2; q.position.set(s * 0.27, BARRA, 0); barra.add(q); } }
  // luces
  g.add(new T.HemisphereLight('#b9c8ff', '#6b4a36', 0.75)); g.add(new T.AmbientLight('#ffffff', 0.12));
  const k = new T.DirectionalLight('#ffe3bd', 2.6); k.position.set(-3.2, 4.6, 2.4); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); Object.assign(k.shadow.camera, { left: -2.8, right: 2.8, top: 2.8, bottom: -2.8, near: 0.5, far: 14 }); k.shadow.bias = -0.0004; k.shadow.normalBias = 0.02; k.shadow.radius = 5; g.add(k);
  const c = new T.DirectionalLight('#ff9d52', 1.5); c.position.set(2.4, 1.9, -3); g.add(c); const f = new T.DirectionalLight('#7fa2ff', 1.1); f.position.set(2.6, 2.6, 3); g.add(f);
  return { S, barra };
}
