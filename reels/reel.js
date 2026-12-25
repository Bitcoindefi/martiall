// Reels de Martiall: el coach 3D de la app tira combos al ritmo de la música, en vertical (1080 x 1920).
// La página dibuja cada cuadro por su número, así `grabar.mjs` los saca uno por uno y el video sale siempre igual.
// Abierta en el navegador (reels/reel.html?guion=combos) se ve en tiempo real con la música.
import * as T from '../3d/three-lite.js';
import { createCoach } from '../coach3d.js';
import { createArena } from '../arena3d.js';

const Q = new URLSearchParams(location.search), W = 1080, H = 1920, FPS = 30, SUB = 8;
const guion = (await import(`./guiones/${Q.get('guion') || 'combos'}.js`)).default;
const PB = 60 / guion.musica.bpm, DUR = guion.largo * PB, CUADROS = Math.round(DUR * FPS);
const ORO = '#f6b93b', BLANCO = '#ffffff', ROJO = '#d6262a', TINTA = '#1b1406';
// Cada técnica: su nombre en pantalla, el segundo de su animación en que llega el golpe y el hueso que pega (medidos con ?medir)
const TEC = {
  jab: ['JAB', 0.35, 'hand_l'], cross: ['DIRECTO', 0.5, 'hand_r'], hook: ['GANCHO', 0.46, 'hand_l'], upper: ['UPPERCUT', 0.38, 'hand_r'],
  codo: ['CODO', 0.48, 'lowerarm_r'], rodilla: ['RODILLA', 0.46, 'calf_r'], baja: ['PATADA BAJA', 0.46, 'foot_r'], alta: ['PATADA ALTA', 0.46, 'foot_r'],
  round: ['PATADA CIRCULAR', 0.44, 'foot_r'], front: ['PATADA FRONTAL', 0.45, 'foot_r'], teep: ['TEEP', 0.47, 'foot_l'], side: ['PATADA LATERAL', 0.43, 'foot_l'],
};
const VEL = { gancho: 1.35, lento: 1, rapido: 1.5 };
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sale = x => 1 - (1 - cl(x)) ** 3, suave = x => { x = cl(x); return x * x * (3 - 2 * x); };

// ---------- Escena: la misma del visor 3D de la app ----------
const out = document.getElementById('out'), g = out.getContext('2d'), gl = document.createElement('canvas'), esc = +Q.get('escala') || 1;
const R = new T.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W * esc, H * esc, false);
R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
const S = new T.Scene(); S.background = new T.Color('#0d0b12'); const cam = new T.PerspectiveCamera(36, W / H, 0.1, 40);
const arena = await createArena(T, S, { base: '../3d/', renderer: R });
const coach = await createCoach(T, { base: '../3d/', face: 10, gear: 'wraps' }); S.add(coach.root); await coach.prepare();
await Promise.all(['italic 800 100px', 'italic 700 100px', '700 100px'].map(f => document.fonts.load(`${f} "Barlow Condensed"`)));

// ---------- Guion a tiempos: golpes y acciones del coach ----------
const seg = b => Math.round(b * PB * FPS) / FPS;   // el golpe cae justo en un cuadro
const golpes = [], acc = [];
const pase = (modo, lv, desde, paso, combo) => combo.forEach((m, i) => golpes.push({ t: seg(desde + i * paso), b: desde + i * paso, m, modo, i, n: combo.length, lv }));
guion.gancho.golpes.forEach(([b, m], i) => golpes.push({ t: seg(b), b, m, modo: 'gancho', i, n: guion.gancho.golpes.length }));
for (const lv of guion.niveles) {
  if (lv.lento != null) pase('lento', lv, lv.lento, 2, lv.combo);
  if (lv.rapido != null) pase('rapido', lv, lv.rapido, 1, lv.combo);
}
golpes.sort((a, b) => a.t - b.t);
golpes.forEach((h, k) => { const [, imp, hueso] = TEC[h.m], v = VEL[h.modo], sig = golpes[k + 1], ultimo = !sig || sig.modo !== h.modo || sig.lv !== h.lv;
  acc.push({ t: Math.max(0, h.t - imp / v), f() { coach.setSpeed(v); coach.play(h.m); } });
  acc.push({ t: h.t, f() { h.w = coach.wpos(coach.bone(hueso)); if (h.modo === 'lento') coach.setSpeed(0.14); } });   // en la pasada lenta el golpe se queda un instante
  if (h.modo === 'lento') acc.push({ t: h.t + 0.14, f() { coach.setSpeed(1.2); } });
  if (ultimo) acc.push({ t: h.t + 0.6, f() { coach.setSpeed(1); } }); });
acc.sort((a, b) => a.t - b.t);

let tSim = 0, ia = 0;
const toca = () => { let n = 0; while (ia < acc.length && acc[ia].t <= tSim + 1e-6) { acc[ia++].f(); n++; } return n; };
function avanza(hasta) {
  const dt = 1 / (FPS * SUB);
  while (tSim < hasta - 1e-6) { toca(); const d = Math.min(dt, hasta - tSim); coach.update(d); tSim += d; }
  if (toca()) coach.update(0);   // un golpe que arranca justo en el cuadro se posa antes de dibujarlo
}

// ---------- Cámara ----------
const CAM = guion.camaras, mira = new T.Vector3();
function camara(b) {
  let i = 0; while (i < CAM.length - 1 && b >= CAM[i + 1][0]) i++;
  const c = CAM[i], fin = i < CAM.length - 1 ? CAM[i + 1][0] : guion.largo, k = sale((b - c[0]) / (fin - c[0]) * 0.9), L = j => c[j] + ((c[j + 4] ?? c[j]) - c[j]) * k;
  const az = L(1) * Math.PI / 180, d = L(2); cam.position.set(Math.sin(az) * d, L(3), Math.cos(az) * d); mira.set(0, L(4), 0); cam.lookAt(mira); cam.updateMatrixWorld(true); }
const v = new T.Vector3(), pantalla = w => { v.copy(w).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };

// ---------- Texto ----------
const F = (px, w = 800, it = true) => `${it ? 'italic ' : ''}${w} ${px}px "Barlow Condensed"`;
function linea(segs, x, y, px, { a = 1, s = 1, al = 'center', w = 800, it = true, borde = true, max = 960 } = {}) {
  if (a <= 0) return;
  if (typeof segs === 'string') segs = [[segs, BLANCO]];
  g.save(); g.font = F(px, w, it); g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.lineJoin = 'round';
  let total = segs.reduce((n, [x]) => n + g.measureText(x).width, 0); if (total > max) { px *= max / total; g.font = F(px, w, it); total = max; }   // lo que no entra se achica
  g.translate(x, y); g.scale(s, s); g.globalAlpha = a;
  let cx = al === 'center' ? -total / 2 : al === 'right' ? -total : 0;
  for (const [txt, col] of segs) { if (borde) { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = px * 0.14; g.shadowOffsetY = px * 0.05; g.lineWidth = px * 0.1; g.strokeStyle = 'rgba(12,9,20,.9)'; g.strokeText(txt, cx, 0); g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; }
    g.fillStyle = col; g.fillText(txt, cx, 0); cx += g.measureText(txt).width; }
  g.restore();
}
// entra de golpe: grande y se asienta. e = segundos desde que apareció
const entra = (e, k = 0.55) => ({ a: cl((e + 0.034) / 0.034), s: 1 + k * (1 - sale((e + 0.034) / 0.17)) });
const sombra = (y0, y1, a) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, `rgba(8,6,14,${a})`); q.addColorStop(1, 'rgba(8,6,14,0)'); g.fillStyle = q; g.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); };
const pildora = (x, y, w, h, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); };
// palabras que aparecen de a una por pulso
function porPalabra(lineas, b, b0, y, px, alto) { let n = 0; lineas.forEach((ln, j) => { const vis = ln.filter((_, i) => b >= b0 + n + i); if (vis.length) { const e = (b - (b0 + n + vis.length - 1)) * PB; linea(vis.map(([x, oro], i) => [x + (i < ln.length - 1 ? ' ' : ''), oro ? ORO : BLANCO]), W / 2, y + j * alto, px, vis.length === 1 ? entra(e, 0.3) : {}); } n += ln.length; }); }

function estallido(x, y, e, fuerte) {
  const k = e / 0.2; if (k >= 1) return;
  const r = (fuerte ? 150 : 110) * (0.35 + 0.65 * sale(k)), a = 1 - k;
  g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y);
  const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgba(255,244,214,${0.95 * a})`); q.addColorStop(0.35, `rgba(255,190,80,${0.5 * a})`); q.addColorStop(1, 'rgba(255,160,40,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  g.strokeStyle = `rgba(255,236,190,${a})`; g.lineCap = 'round'; for (let i = 0; i < 10; i++) { const an = i * 0.628 + 0.3, r0 = r * (0.55 + 0.5 * k), r1 = r * (1.05 + 0.9 * k) * (i % 2 ? 1 : 0.72); g.lineWidth = 9 * a + 2; g.beginPath(); g.moveTo(Math.cos(an) * r0, Math.sin(an) * r0); g.lineTo(Math.cos(an) * r1, Math.sin(an) * r1); g.stroke(); }
  g.restore(); }

// ---------- Un cuadro ----------
function dibuja(t) {
  const b = t / PB, G = guion, C = G.cierre; camara(b); arena.clock = 20 + t; arena.update(cam, coach); R.render(S, cam);
  // sacudida y empujón de cámara en cada golpe
  let dx = 0, dy = 0, z = 1.03, luz = 0; const vivos = [];
  golpes.forEach((h, k) => {
    const e = t - h.t; if (e < -1e-6 || e > 0.5) return;
    vivos.push(h); const p = h.modo === 'rapido' ? 1 : 0.75, w = Math.exp(-e / 0.07) * p; dx += Math.cos(k * 2.4) * 13 * w * Math.cos(e * 70); dy += Math.sin(k * 2.4 + 1) * 13 * w * Math.cos(e * 70); z += 0.035 * p * Math.exp(-e / 0.11); luz = Math.max(luz, 0.16 * p * Math.exp(-e / 0.05)); });
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.save(); g.translate(W / 2 + dx, H / 2 + dy); g.scale(z, z); g.drawImage(gl, -W / 2, -H / 2, W, H); g.restore();
  for (const h of vivos) if (h.w) { const [x, y] = pantalla(h.w); estallido((x - W / 2) * z + W / 2 + dx, (y - H / 2) * z + H / 2 + dy, t - h.t, h.modo !== 'lento'); }
  if (luz > 0.004) { g.fillStyle = `rgba(255,240,215,${luz})`; g.fillRect(0, 0, W, H); }
  sombra(0, 620, 0.62); sombra(H, H - 620, 0.7);

  const lv = [...G.niveles].reverse().find(l => b >= l.desde);
  if (b < G.niveles[0].desde) {   // gancho
    linea([[G.gancho.titulo, ORO]], W / 2, 1150, 256, { s: 1 + 0.07 * (1 - sale(t / 0.25)) }); porPalabra(G.gancho.sub, b, 2, 1290, 128, 132);
  } else if (b < C.desde) {
    const p0 = lv.lento ?? lv.rapido, lentos = golpes.filter(h => h.lv === lv && h.modo === 'lento'), rapidos = golpes.filter(h => h.lv === lv && h.modo === 'rapido');
    const finLento = lentos.length ? lentos[lentos.length - 1].b + 1.5 : -1, finRapido = rapidos.length ? rapidos[rapidos.length - 1].b + 1 : -1;
    if (b < p0 - 0.5) { const e = (b - lv.desde) * PB, sal = 1 - suave((b - (p0 - 1)) / 0.5); linea([[lv.nombre, ORO]], W / 2, 1140, 260, { ...entra(e, 0.4), a: sal }); if (b >= lv.desde + 1) linea(lv.tag, W / 2, 1275, 124, { ...entra((b - lv.desde - 1) * PB, 0.3), a: sal }); }
    else { const e = (b - (p0 - 0.5)) * PB; g.globalAlpha = cl(e / 0.12); pildora(W / 2, 262, 330, 92, ORO); g.globalAlpha = 1; linea([[lv.nombre, TINTA]], W / 2, 289, 78, { a: cl(e / 0.12), borde: false }); }
    const ya = (L, n = 0) => L.filter(h => t >= h.t - 1e-6).length + n;
    if (lentos.length && b < finLento) { const k = ya(lentos), h = lentos[k - 1];
      if (h) linea([[`${k}. `, ORO], [TEC[h.m][0], BLANCO]], W / 2, 430, 150, entra(t - h.t, 0.5));
      puntos(lv.combo.length, k, h ? t - h.t : 9); }
    else if (rapidos.length && b < rapidos[0].b - 0.25 && b >= Math.max(finLento, rapidos[0].b - 2.5) && lentos.length) { const b0 = Math.max(finLento, rapidos[0].b - 2.5); linea([['¡AHORA ', BLANCO], ['RÁPIDO!', ORO]], W / 2, 1180, 170, entra((b - b0) * PB, 0.4)); }
    else if (rapidos.length && b >= rapidos[0].b - 0.25 && b < finRapido + 0.5) { const k = ya(rapidos), h = rapidos[k - 1];
      if (h) { linea([[String(k), ORO]], 900, 520, 340, entra(t - h.t, 0.7)); linea(TEC[h.m][0], 70, 430, 104, { ...entra(t - h.t, 0.3), al: 'left', max: 640 }); }
      puntos(lv.combo.length, k, h ? t - h.t : 9); }
    else if (rapidos.length && b >= finRapido + 0.5 && lv === G.niveles[G.niveles.length - 1]) linea([['¿TE ', BLANCO], ['SALIÓ?', ORO]], W / 2, 1180, 190, entra((b - finRapido - 0.5) * PB, 0.4));
  } else {   // cierre: la pregunta y la marca
    const e = (b - C.desde) * PB, m = b - C.marca; g.fillStyle = `rgba(8,6,14,${0.42 * cl(e / 0.5)})`; g.fillRect(0, 0, W, H);
    if (m < 0) porPalabra(C.pregunta.map(l => l.map(x => x)), b + 9, C.desde + 9, 1130, 176, 176);
    else { const em = m * PB; linea('MARTIALL', W / 2, 1120, 250, entra(em, 0.35)); g.fillStyle = ROJO; g.globalAlpha = cl(em / 0.1); const an = 470 * sale(em / 0.3); g.fillRect(W / 2 - an / 2, 1150, an, 12); g.globalAlpha = 1;
      const a2 = cl((em - 0.25) / 0.2); linea([[C.lema, ORO]], W / 2, 1262, 92, { a: a2, it: false, w: 700 });
      const a3 = cl((em - 0.5) / 0.2); if (a3 > 0) { g.font = F(70, 700, false); const an2 = g.measureText(C.link).width + 110; g.globalAlpha = a3; pildora(W / 2, 1368, an2, 104, ORO); g.globalAlpha = 1; linea([[C.link, TINTA]], W / 2, 1392, 70, { a: a3, it: false, w: 700, borde: false }); } }
  }
  const fin = cl((DUR - t) / 0.3); if (fin < 1) { g.fillStyle = `rgba(0,0,0,${1 - fin})`; g.fillRect(0, 0, W, H); }
}
function puntos(n, k, e) { const d = 58, x0 = W / 2 - (n - 1) * d / 2, y = 1470; for (let i = 0; i < n; i++) { const on = i < k, r = on ? 17 + (i === k - 1 ? 9 * (1 - sale(e / 0.25)) : 0) : 14; g.beginPath(); g.arc(x0 + i * d, y, r, 0, 7); if (on) { g.fillStyle = ORO; g.shadowColor = 'rgba(246,185,59,.8)'; g.shadowBlur = 18; g.fill(); g.shadowBlur = 0; } else { g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke(); } } }

// ---------- Para grabar y para medir ----------
window.reel = { fps: FPS, cuadros: CUADROS, dur: DUR, musica: guion.musica, id: guion.id, voz: (guion.voz || []).map(([b, f]) => ({ t: b * PB, f })), golpes: golpes.map(h => ({ t: h.t, m: h.m, modo: h.modo })),
  ir(i) { avanza(i / FPS); }, cuadro(i, q = 0.93) { avanza(i / FPS); dibuja(i / FPS); return out.toDataURL('image/jpeg', q); },
  // dónde está cada mano, pie, codo y rodilla a lo largo de una técnica: de ahí sale la tabla TEC
  medir(m, paso = 0.01) { const o = {}, H = ['hand_l', 'hand_r', 'foot_l', 'foot_r', 'lowerarm_l', 'lowerarm_r', 'calf_l', 'calf_r'], D = coach.MOVES3D[m].dur || coach.clips[coach.MOVES3D[m].clip].duration; for (let t = 0; t <= D; t += paso) { coach.poseAt(m, t); coach.root.updateMatrixWorld(true); const p = coach.wpos(coach.bone('pelvis')); for (const h of H) { const w = coach.wpos(coach.bone(h)), d = Math.hypot(w.x - p.x, w.z - p.z) + (/calf|foot/.test(h) ? w.y : 0); if (!o[h] || d > o[h][0]) o[h] = [+d.toFixed(3), +t.toFixed(2), +w.y.toFixed(2)]; } } coach.poseAt('idle', 0.2); coach.root.updateMatrixWorld(true); const p = coach.wpos(coach.bone('pelvis')); for (const h of H) { const w = coach.wpos(coach.bone(h)); o[h].push(+(Math.hypot(w.x - p.x, w.z - p.z) + (/calf|foot/.test(h) ? w.y : 0)).toFixed(3)); } return { dur: D, o }; },
};
if (Q.has('grabar')) window.listo = true;
else {   // en el navegador: en tiempo real y con la música
  const au = new Audio(guion.musica.archivo), bt = document.getElementById('ver'); bt.hidden = false; dibuja(0); window.listo = true;
  bt.onclick = () => { if (tSim > 0) { location.reload(); return; } bt.hidden = true; au.currentTime = guion.musica.desde; au.volume = guion.musica.volumen ?? 1; au.play().catch(() => { bt.hidden = false; });
    const paso = () => { const t = au.currentTime - guion.musica.desde; if (t >= DUR) { au.pause(); bt.textContent = 'Ver de nuevo'; bt.hidden = false; return; } avanza(t); dibuja(t); requestAnimationFrame(paso); }; paso(); };
}
