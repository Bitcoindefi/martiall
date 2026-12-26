// Cámara, detección de postura (MediaPipe Pose Landmarker) y puntuación por ángulos.
const V = '0.10.14';
const CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${V}`;
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
let landmarker = null, loading = null, stream = null, lastTs = -1;
let visto = null;   // último cuadro de la cámara: { video, n, hecho, t, r }. La pantalla corre más rápido que la cámara y no hay que analizar dos veces la misma imagen

export async function startCam(video, facing = 'user') {
  stopCam();
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Este navegador no permite usar la cámara.');
  stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 960 }, height: { ideal: 720 } }, audio: false });
  video.srcObject = stream; video.muted = true; video.setAttribute('playsinline', '');
  await video.play();
  return stream;
}
export function stopCam() { stream?.getTracks().forEach(t => t.stop()); stream = null; }
export function camOn() { return !!stream; }

export function loadPose() {
  if (landmarker) return Promise.resolve(landmarker);
  if (loading) return loading;
  loading = (async () => {
    const m = await import(/* @vite-ignore */ `${CDN}/vision_bundle.mjs`);
    const fs = await m.FilesetResolver.forVisionTasks(`${CDN}/wasm`);
    const opts = d => ({ baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
    try { landmarker = await m.PoseLandmarker.createFromOptions(fs, opts('GPU')); }
    catch (e) { landmarker = await m.PoseLandmarker.createFromOptions(fs, opts('CPU')); }
    return landmarker;
  })();
  loading.catch(() => { loading = null; });
  return loading;
}
// l: puntos en la imagen (0 a 1); w: los mismos en metros, con profundidad (los usa la pelea para ver un golpe que viene hacia la cámara)
export function detectAll(video, now) {
  if (!landmarker || video.readyState < 2) return null;
  if (!visto || visto.video !== video || visto.src !== video.srcObject) { visto = { video, src: video.srcObject, n: 0, hecho: -1, t: -1e9, r: null }; if (video.srcObject && video.requestVideoFrameCallback) { const v = visto, f = () => { if (visto !== v) return; v.n++; video.requestVideoFrameCallback(f); }; video.requestVideoFrameCallback(f); } }
  // sin aviso de cuadro nuevo se repite la última lectura, pero nunca por más de 60 ms, por si el navegador deja de avisar
  if (visto.n && visto.n === visto.hecho && now - visto.t < 60) return visto.r;
  let ts = Math.round(now); if (ts <= lastTs) ts = lastTs + 1; lastTs = ts;
  try { const n = visto.n, r = landmarker.detectForVideo(video, ts), l = r?.landmarks?.[0]; visto.hecho = n; visto.t = now; visto.r = l ? { l, w: r.worldLandmarks?.[0] || null } : null; return visto.r; } catch (e) { return null; }
}
export function detect(video, now) { return detectAll(video, now)?.l || null; }

// ---------- puntuación ----------
const IDX = { s: [11, 12], e: [13, 14], w: [15, 16], h: [23, 24], k: [25, 26], a: [27, 28] };
const KEY = [0, 11, 12, 23, 24, 25, 26, 27, 28];
export function bodyVisible(lms) { if (!lms) return 0; return KEY.reduce((a, i) => a + (lms[i].visibility ?? 1), 0) / KEY.length; }

function resolver(lms, W, H, southpaw, w3) {
  const P = i => [lms[i].x * W, lms[i].y * H, lms[i].visibility ?? 1, w3 ? w3[i] : null];
  const lead = southpaw ? 1 : 0;
  const visL = [11, 23, 25].reduce((a, i) => a + (lms[i].visibility ?? 1), 0), visR = [12, 24, 26].reduce((a, i) => a + (lms[i].visibility ?? 1), 0);
  const side = visL >= visR ? 0 : 1;
  return k => {
    if (k === 'N') return P(0);
    const s = k[0], j = k[1];
    const i = s === 'L' ? IDX[j][lead] : s === 'R' ? IDX[j][1 - lead] : s === 'S' ? IDX[j][side] : s === '0' ? IDX[j][0] : IDX[j][1];
    return P(i);
  };
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function angle(a, b, c) { const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]]; const d = Math.hypot(...u) * Math.hypot(...v) || 1; return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / d))) * 180 / Math.PI; }
// Ángulo de una articulación. De costado alcanza con la imagen; si el brazo o la pierna viene hacia la cámara, en la imagen se ve corto y doblado,
// y ahí vale el ángulo en 3D. f: cuánto apunta hacia la cámara (0 a 1); el 3D es menos exacto, así que también da un poco más de margen.
function angulo(a, b, c) {
  const a2 = angle(a, b, c); if (!a[3] || !b[3] || !c[3]) return { a: a2, f: 0 };
  const v = (p, q) => [p[3].x - q[3].x, p[3].y - q[3].y, p[3].z - q[3].z], u = v(a, b), w = v(c, b), nu = Math.hypot(...u) || 1, nw = Math.hypot(...w) || 1;
  const plano = Math.min(Math.hypot(u[0], u[1]) / nu, Math.hypot(w[0], w[1]) / nw), f = clamp((0.94 - plano) / 0.24);
  const a3 = Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (nu * nw)))) * 180 / Math.PI;
  return { a: a2 + (a3 - a2) * f, f };
}
const MARGEN = 15;   // grados de más que se perdonan cuando el ángulo sale del 3D
const clamp = x => Math.max(0, Math.min(1, x));
const errOf = (a, c) => c.v != null ? Math.abs(a - c.v) : c.min != null ? Math.max(0, c.min - a) : Math.max(0, a - c.max);

function evalOne(c, g, T) {
  if (c.k === 'ang') { const [a, b, d] = c.p.map(g); const r = angulo(a, b, d); return { s: clamp(1 - Math.max(0, errOf(r.a, c) - MARGEN * r.f) / c.tol), vis: Math.min(a[2], b[2], d[2]) }; }
  if (c.k === 'guard') { const w = g(c.p), n = g('N'); return { s: clamp(1 - (dist(w, n) / T - 0.38) / 0.5), vis: Math.min(w[2], n[2]) }; }
  if (c.k === 'above') { const [a, b] = c.p.map(g); const diff = (a[1] - b[1]) / T; return { s: clamp(1 - Math.max(0, diff - c.v) / c.tol), vis: Math.min(a[2], b[2]) }; }
  if (c.k === 'level') { const [a, b] = c.p.map(g); const d = Math.abs(a[1] - b[1]) / T; return { s: clamp(1 - Math.max(0, d - 0.12) / c.tol), vis: Math.min(a[2], b[2]) }; }
  if (c.k === 'tilt') { const s1 = g('0s'), s2 = g('1s'), h1 = g('0h'), h2 = g('1h'); const dx = (s1[0] + s2[0] - h1[0] - h2[0]) / 2, dy = (s1[1] + s2[1] - h1[1] - h2[1]) / 2; const a = Math.atan2(Math.abs(dx), -dy) * 180 / Math.PI; return { s: clamp(1 - errOf(a, c) / c.tol), vis: 1 }; }
  return { s: 0, vis: 0 };
}
// w3: los mismos puntos en metros (con profundidad). torso: largo del torso ya conocido, para que inclinarse no cambie las medidas
export function scoreFrame(lms, checks, W, H, southpaw, w3, torso) {
  if (!lms) return null;
  const g = resolver(lms, W, H, southpaw, w3);
  const ms = [(g('0s')[0] + g('1s')[0]) / 2, (g('0s')[1] + g('1s')[1]) / 2], mh = [(g('0h')[0] + g('1h')[0]) / 2, (g('0h')[1] + g('1h')[1]) / 2];
  const T = Math.max(20, dist(ms, mh), torso || 0);
  let sum = 0, wsum = 0, worst = null, total = 0;
  for (const c of checks) {
    let r;
    if (c.p && [].concat(c.p).some(k => k[0] === 'X')) {
      const v0 = evalOne({ ...c, p: [].concat(c.p).map(k => k[0] === 'X' ? '0' + k[1] : k) }, g, T);
      const v1 = evalOne({ ...c, p: [].concat(c.p).map(k => k[0] === 'X' ? '1' + k[1] : k) }, g, T);
      r = v0.s >= v1.s ? v0 : v1;
    } else r = evalOne(c, g, T);
    const w = c.w || 1; total += w; if (r.vis < 0.25) continue;   // una mano tapada no borra el resto: se puntúa lo que se ve
    sum += r.s * w; wsum += w;
    if (!worst || r.s < worst.s) worst = { s: r.s, m: c.m };
  }
  if (!wsum || wsum < total * 0.6) return null;
  return { s: sum / wsum, worst };
}
// ---------- lectura de golpes ----------
// La pose sola no alcanza: parado en guardia ya se parece bastante a una patada baja. Para puntuar un golpe, además, el brazo o la pierna que toca se tiene que haber movido.
// lado: L el adelantado, R el de atrás.
export const GOLPES = { jab: 'brazo L', cross: 'brazo R', hook: 'brazo L', upper: 'brazo R', elbow: 'brazo R', gyaku: 'brazo R', kmpalm: 'brazo R', hook2: 'brazo R', upper2: 'brazo L', liver: 'brazo L', overhand: 'brazo R', body: 'brazo R', elbow2: 'brazo R',
  knee: 'pierna R', rkick: 'pierna R', lowkick: 'pierna R', highkick: 'pierna R', frontkick: 'pierna R', maegeri: 'pierna R', kmgroin: 'pierna R', teep: 'pierna L', sidekick: 'pierna L', check: 'pierna L' };
const VENTANA = 0.6, rampa = (x, a, b) => clamp((x - a) / (b - a));
// Lee la cámara cuadro a cuadro y se va calibrando con cada persona: largo del torso, cómo se para y cuánto tiembla la detección con ella quieta.
export function crearLector() {
  let H = [], torso = 0, piso = 0, apoyo = 0, ult = null, w3 = null, tAnt = null;
  const mueve = (q, k) => H.reduce((m, h) => Math.max(m, Math.hypot(h[k][0] - q[k][0], h[k][1] - q[k][1], (h[k][2] || 0) - (q[k][2] || 0))), 0);
  return {
    get estado() { return { torso, piso, apoyo }; },
    lee(l, w, W, Hh, t) {
      if (!l) { ult = null; w3 = null; if (tAnt != null && t - tAnt > VENTANA) H = []; return; }
      if (l === ult) return; const dt = tAnt == null ? 0 : Math.max(0, Math.min(0.25, t - tAnt)); if (tAnt != null && (t < tAnt || t - tAnt > VENTANA)) H = []; tAnt = t; ult = l; w3 = w || null;
      const P = i => [l[i].x * W, l[i].y * Hh], med = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = med(P(11), P(12)), h = med(P(23), P(24)), largo = Math.max(20, dist(s, h));
      // el torso visto de frente es el más largo: sube enseguida y baja despacio (al agacharse o inclinarse se acorta, pero la persona mide lo mismo)
      torso = !torso ? largo : torso + (largo - torso) * (1 - Math.exp(-dt / (largo > torso ? 0.25 : 5)));
      const m = i => { const p = P(i); return [(p[0] - s[0]) / torso, (p[1] - s[1]) / torso]; };
      const q = { t, m0: m(15), m1: m(16), v0: l[15].visibility ?? 1, v1: l[16].visibility ?? 1, rod: (P(26)[1] - P(25)[1]) / torso };   // rod: cuánto más arriba está la rodilla izquierda que la derecha
      if (w) { const c = ['x', 'y', 'z'].map(e => (w[11][e] + w[12][e]) / 2), g = i => ['x', 'y', 'z'].map((e, j) => (w[i][e] - c[j]) / 0.5); q.p0 = g(15); q.p1 = g(16); }
      H.push(q); while (H.length && H[0].t < t - VENTANA) H.shift();
      // quieto en guardia: se aprende el temblor propio de esta cámara y esta luz, y la diferencia de altura normal entre las rodillas
      const r = Math.max(mueve(q, 'm0'), mueve(q, 'm1'));
      if (H.length > 8 && r < 0.2 && Math.abs(q.rod) < 0.4) { const k = 1 - Math.exp(-dt / 1.5); piso += (Math.min(0.12, r) - piso) * k; apoyo += (q.rod - apoyo) * k; }
    },
    // de 0 a 1: cuánto se movió lo que se tenía que mover para esta técnica
    movio(id, zurdo) {
      const g = GOLPES[id], q = H[H.length - 1]; if (!g || !q) return 1;
      const izq = (g.endsWith('L')) !== !!zurdo, sube = H.reduce((m, h) => { const d = h.rod - apoyo; return Math.max(m, izq ? d : -d); }, -9);
      if (g[0] === 'p') return rampa(sube, 0.2, 0.5);
      const a = izq ? '0' : '1', b = izq ? '1' : '0', r = mueve(q, 'm' + a), o = mueve(q, 'm' + b), r3 = q.p0 && H.every(h => h.p0) ? mueve(q, 'p' + a) : 0;
      const hay = Math.max(rampa(r - piso, 0.1, 0.25), rampa(r3 - piso * 2, 0.25, 0.5)), esa = q['v' + b] < 0.4 ? 1 : rampa(r / Math.max(0.05, o), 0.6, 0.95);   // el golpe es del brazo que más se movió
      const pata = 1 - rampa(H.reduce((m, h) => Math.max(m, Math.abs(h.rod - apoyo)), 0), 0.5, 0.8);   // en una patada los brazos se balancean: no es un golpe de puño
      return hay * esa * pata;
    },
    puntua(id, checks, W, Hh, zurdo) {
      if (!ult) return null; const r = scoreFrame(ult, checks, W, Hh, zurdo, w3, torso); if (!r || !GOLPES[id]) return r;
      const m = this.movio(id, zurdo); if (m >= 1) return r;
      return { s: r.s * m, worst: { s: m, m: m < 0.5 ? (GOLPES[id][0] === 'p' ? 'No vi salir la pierna: levantala más' : 'No vi salir el golpe: tirá con la mano que toca') : r.worst && r.worst.m } };
    }
  };
}
export function grade(s) { return s >= 0.85 ? ['¡Perfecto!', 100, 'p'] : s >= 0.65 ? ['Bien', 70, 'b'] : s >= 0.4 ? ['OK', 40, 'o'] : ['Fallo', 0, 'f']; }
export function stars(avg) { return avg >= 0.9 ? 5 : avg >= 0.78 ? 4 : avg >= 0.62 ? 3 : avg >= 0.45 ? 2 : avg >= 0.25 ? 1 : 0; }

// ---------- dibujo de cámara + esqueleto ----------
export const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]];
export function drawCam(ctx, video, lms, mirror, quality) {
  const cw = ctx.canvas.width, ch = ctx.canvas.height, vw = video.videoWidth || 4, vh = video.videoHeight || 3;
  const s = Math.max(cw / vw, ch / vh), dw = vw * s, dh = vh * s, ox = (cw - dw) / 2, oy = (ch - dh) / 2;
  ctx.save(); if (mirror) { ctx.translate(cw, 0); ctx.scale(-1, 1); }
  ctx.drawImage(video, ox, oy, dw, dh);
  if (lms) {
    const X = i => ox + lms[i].x * dw, Y = i => oy + lms[i].y * dh;
    const col = quality == null ? '#ffffff' : quality >= 0.85 ? '#35e0ff' : quality >= 0.65 ? '#f5b82e' : quality >= 0.4 ? '#ff9a3d' : '#ff4d40';
    ctx.lineCap = 'round'; ctx.lineWidth = Math.max(4, cw / 110);
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); BONES.forEach(([a, b]) => { if ((lms[a].visibility ?? 1) > 0.3 && (lms[b].visibility ?? 1) > 0.3) { ctx.moveTo(X(a) + 2, Y(a) + 2); ctx.lineTo(X(b) + 2, Y(b) + 2); } }); ctx.stroke();
    ctx.strokeStyle = col; ctx.beginPath(); BONES.forEach(([a, b]) => { if ((lms[a].visibility ?? 1) > 0.3 && (lms[b].visibility ?? 1) > 0.3) { ctx.moveTo(X(a), Y(a)); ctx.lineTo(X(b), Y(b)); } }); ctx.stroke();
    ctx.fillStyle = '#fff'; [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].forEach(i => { if ((lms[i].visibility ?? 1) > 0.3) { ctx.beginPath(); ctx.arc(X(i), Y(i), ctx.lineWidth * 0.75, 0, 7); ctx.fill(); } });
  }
  ctx.restore();
}

// ---------- grabación ----------
export function makeRecorder(canvas) {
  if (!window.MediaRecorder || !canvas.captureStream) return null;
  const st = canvas.captureStream(30);
  const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  const t = types.find(x => MediaRecorder.isTypeSupported?.(x));
  let rec; try { rec = new MediaRecorder(st, t ? { mimeType: t, videoBitsPerSecond: 2_500_000 } : {}); } catch (e) { return null; }
  const chunks = []; rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  return {
    start() { try { rec.start(1000); } catch (e) {} },
    stop() { return new Promise(r => { if (rec.state === 'inactive') return r(chunks.length ? new Blob(chunks, { type: rec.mimeType || 'video/webm' }) : null); rec.onstop = () => r(chunks.length ? new Blob(chunks, { type: rec.mimeType || 'video/webm' }) : null); rec.stop(); }); },
    type: () => (rec.mimeType || t || 'video/webm')
  };
}
