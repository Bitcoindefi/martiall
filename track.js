// Cámara, detección de postura (MediaPipe Pose Landmarker) y puntuación por ángulos.
const V = '0.10.14';
const CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${V}`;
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
let landmarker = null, loading = null, stream = null, lastTs = -1;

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
  let ts = Math.round(now); if (ts <= lastTs) ts = lastTs + 1; lastTs = ts;
  try { const r = landmarker.detectForVideo(video, ts), l = r?.landmarks?.[0]; return l ? { l, w: r.worldLandmarks?.[0] || null } : null; } catch (e) { return null; }
}
export function detect(video, now) { return detectAll(video, now)?.l || null; }

// ---------- puntuación ----------
const IDX = { s: [11, 12], e: [13, 14], w: [15, 16], h: [23, 24], k: [25, 26], a: [27, 28] };
const KEY = [0, 11, 12, 23, 24, 25, 26, 27, 28];
export function bodyVisible(lms) { if (!lms) return 0; return KEY.reduce((a, i) => a + (lms[i].visibility ?? 1), 0) / KEY.length; }

function resolver(lms, W, H, southpaw) {
  const P = i => [lms[i].x * W, lms[i].y * H, lms[i].visibility ?? 1];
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
const clamp = x => Math.max(0, Math.min(1, x));
const errOf = (a, c) => c.v != null ? Math.abs(a - c.v) : c.min != null ? Math.max(0, c.min - a) : Math.max(0, a - c.max);

function evalOne(c, g, T) {
  if (c.k === 'ang') { const [a, b, d] = c.p.map(g); return { s: clamp(1 - errOf(angle(a, b, d), c) / c.tol), vis: Math.min(a[2], b[2], d[2]) }; }
  if (c.k === 'guard') { const w = g(c.p), n = g('N'); return { s: clamp(1 - (dist(w, n) / T - 0.38) / 0.5), vis: Math.min(w[2], n[2]) }; }
  if (c.k === 'above') { const [a, b] = c.p.map(g); const diff = (a[1] - b[1]) / T; return { s: clamp(1 - Math.max(0, diff - c.v) / c.tol), vis: Math.min(a[2], b[2]) }; }
  if (c.k === 'level') { const [a, b] = c.p.map(g); const d = Math.abs(a[1] - b[1]) / T; return { s: clamp(1 - Math.max(0, d - 0.12) / c.tol), vis: Math.min(a[2], b[2]) }; }
  if (c.k === 'tilt') { const s1 = g('0s'), s2 = g('1s'), h1 = g('0h'), h2 = g('1h'); const dx = (s1[0] + s2[0] - h1[0] - h2[0]) / 2, dy = (s1[1] + s2[1] - h1[1] - h2[1]) / 2; const a = Math.atan2(Math.abs(dx), -dy) * 180 / Math.PI; return { s: clamp(1 - errOf(a, c) / c.tol), vis: 1 }; }
  return { s: 0, vis: 0 };
}
export function scoreFrame(lms, checks, W, H, southpaw) {
  if (!lms) return null;
  const g = resolver(lms, W, H, southpaw);
  const ms = [(g('0s')[0] + g('1s')[0]) / 2, (g('0s')[1] + g('1s')[1]) / 2], mh = [(g('0h')[0] + g('1h')[0]) / 2, (g('0h')[1] + g('1h')[1]) / 2];
  const T = Math.max(20, dist(ms, mh));
  let sum = 0, wsum = 0, worst = null, vis = 1;
  for (const c of checks) {
    let r;
    if (c.p && [].concat(c.p).some(k => k[0] === 'X')) {
      const v0 = evalOne({ ...c, p: [].concat(c.p).map(k => k[0] === 'X' ? '0' + k[1] : k) }, g, T);
      const v1 = evalOne({ ...c, p: [].concat(c.p).map(k => k[0] === 'X' ? '1' + k[1] : k) }, g, T);
      r = v0.s >= v1.s ? v0 : v1;
    } else r = evalOne(c, g, T);
    const w = c.w || 1; sum += r.s * w; wsum += w; vis = Math.min(vis, r.vis);
    if (!worst || r.s < worst.s) worst = { s: r.s, m: c.m };
  }
  if (vis < 0.25) return null;
  return { s: wsum ? sum / wsum : 0, worst };
}
export function grade(s) { return s >= 0.85 ? ['¡Perfecto!', 100, 'p'] : s >= 0.65 ? ['Bien', 70, 'b'] : s >= 0.4 ? ['OK', 40, 'o'] : ['Fallo', 0, 'f']; }
export function stars(avg) { return avg >= 0.9 ? 5 : avg >= 0.78 ? 4 : avg >= 0.62 ? 3 : avg >= 0.45 ? 2 : avg >= 0.25 ? 1 : 0; }

// ---------- dibujo de cámara + esqueleto ----------
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]];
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
