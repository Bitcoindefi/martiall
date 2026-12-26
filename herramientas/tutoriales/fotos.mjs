// Fotos de una técnica para las listas y los teléfonos sin 3D: node fotos.mjs <id,id,...>
// Deja fotos/<id>.webp, <id>-a.webp y <id>-b.webp, y escribe la entrada de cada una en HOJA (fotos.js). Necesita playwright.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), { chromium } = createRequire('/')('playwright'), SALIDA = path.join(RAIZ, 'fotos');
const { MOVES } = (await import('../../moves2.js'), await import('../../moves.js')), pedidas = new Set(process.argv[2].split(',')), ids = MOVES.map(m => m.id).filter(id => pedidas.has(id));   // solo técnicas que existen
const TIPO = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, path.normalize(decodeURIComponent(q.url.split('?')[0]))); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TIPO[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : b); }); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log('error', e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/creditos.html`);
const hojas = await p.evaluate(async ids => {
  const T = await import('./3d/three-lite.js'), { createCoach } = await import('./coach3d.js'), { createArena } = await import('./arena3d.js'), S3 = await import('./stage3d.js'), { M } = (await import('./moves2.js'), await import('./moves.js')), { prep } = await import('./coach.js');
  const W = 280, H = 333, COL = 6, cv = document.createElement('canvas'), R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15; R.setClearColor(0, 0); R.setSize(W * 2, H * 2, false);
  const sc = new T.Scene(); await createArena(T, sc, { base: '/3d/', renderer: R }); sc.background = null; sc.fog = null;   // de la arena solo quedan las luces
  sc.traverse(o => { if (o.isMesh || o.isPoints || o.isSprite || o.isLine) o.visible = false; });
  const c = await createCoach(T, { base: '/3d/', face: S3.FACE }); sc.add(c.root); await c.prepare(); c.setBand(true);
  const cam = new T.PerspectiveCamera(26, W / H, 0.1, 40), D = 5.5, out = {};
  const toma = (m, t, yaw) => { const d = S3.poseData(m, t, m.d[0]); if (c.gear !== d.gear) c.setGear(d.gear);
    S3.posar(c, m, t, d, 0.2); c.contact();
    const r = yaw * Math.PI / 180; cam.position.set(-Math.cos(r) * D, 1.25, Math.sin(r) * D); cam.lookAt(new T.Vector3(0, 0.965, 0)); R.render(sc, cam); };
  const url = (o, q = 0.86) => o.toDataURL('image/webp', q), lienzo = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  await new Promise(o => setTimeout(o, 800));
  for (const id of ids) { const m = M[id], P = prep(m), T1 = +P.T.toFixed(2), n = Math.max(5, Math.min(24, Math.round(P.T * 13))), r = out[id] = { n, T: T1 };
    for (const [v, yaw] of [['a', 32], ['b', 74]]) { const o = lienzo(W * COL, H * Math.ceil(n / COL)), x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; for (let i = 0; i < n; i++) { toma(m, P.T * i / (n - 1), yaw); x.drawImage(cv, i % COL * W, Math.trunc(i / COL) * H, W, H); } r[v] = url(o); }
    // la foto chica: el impacto, recortado y centrado
    toma(m, P.times[m.hits ? m.hits[0].f : 0], 32); const w = W * 2, h = H * 2, k = lienzo(w, h), x = k.getContext('2d'); x.drawImage(cv, 0, 0); const a = x.getImageData(0, 0, w, h).data; let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (a[(j * w + i) * 4 + 3] > 24) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
    const e = 205 / Math.max(x1 - x0, y1 - y0), f = lienzo(216, 216), y = f.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(k, x0, y0, x1 - x0, y1 - y0, 108 - (x1 - x0) * e / 2, 108 - (y1 - y0) * e / 2, (x1 - x0) * e, (y1 - y0) * e); r.f = url(f, 0.9); }
  return out; }, ids);
await b.close(); srv.close(); fs.mkdirSync(SALIDA, { recursive: true });
for (const [id, r] of Object.entries(hojas)) for (const [k, s] of [['a', '-a'], ['b', '-b'], ['f', '']]) fs.writeFileSync(path.join(SALIDA, `${id}${s}.webp`), Buffer.from(r[k].split(',')[1], 'base64'));
{ const F = path.join(RAIZ, 'fotos.js'), s = fs.readFileSync(F, 'utf8'), i = s.indexOf('HOJA = ') + 7, j = s.indexOf('};', i) + 1, o = JSON.parse(s.slice(i, j)); for (const [id, r] of Object.entries(hojas)) o[id] = [r.n, r.T]; fs.writeFileSync(F, s.slice(0, i) + JSON.stringify(Object.fromEntries(Object.entries(o).sort(([a], [b]) => a < b ? -1 : 1))) + s.slice(j)); }
console.log(Object.entries(hojas).map(([id, r]) => `${id} ${r.n} cuadros`).join(', '));
