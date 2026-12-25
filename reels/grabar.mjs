// Graba un reel: node reels/grabar.mjs <guion>   (deja el video en reels/salida/<guion>.mp4)
// Abre reels/reel.html en Chromium (Playwright), saca los cuadros uno por uno y los une con ffmpeg a la música y a los golpes de sfx/pelea.
// Necesita Playwright con Chromium en la máquina y `npm install` (trae ffmpeg, el mismo del build). No se publica con la app.
import { createServer } from 'node:http';
import { readFile, mkdir, mkdtemp, writeFile, rm, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { extname, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cpus, tmpdir } from 'node:os';

const { chromium } = createRequire(import.meta.url)('playwright');
const FFMPEG = (await import('ffmpeg-static')).default;   // ruta fija al ffmpeg del proyecto: no se busca en el PATH
const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// el guion sale de la lista de reels/guiones: lo que se escribe en la consola no llega a ninguna ruta ni a ffmpeg
const GUIONES = (await readdir(join(RAIZ, 'reels', 'guiones'))).filter(f => /^[a-z0-9-]+\.js$/.test(f)).map(f => f.slice(0, -3)), guion = GUIONES.find(g => g === (process.argv[2] || 'combos'));
if (!guion) { console.error('No hay un guion con ese nombre. Están:', GUIONES.join(', ')); process.exit(1); }
const salida = join(RAIZ, 'reels', 'salida', `${guion}.mp4`);
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.gltf': 'model/gltf+json', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream' };
const srv = createServer(async (q, r) => { try { const p = resolve(RAIZ, '.' + decodeURIComponent(new URL(q.url, 'http://x').pathname)), b = p.startsWith(RAIZ + '/') ? await readFile(p) : null; if (!b) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TIPO[extname(p)] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });   // lo que no está en la carpeta, no existe
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${srv.address().port}/reels/reel.html?guion=${guion}&grabar=1`, tmp = await mkdtemp(join(tmpdir(), 'reel-'));

// cada navegador graba un tramo: llega a su primer cuadro sin dibujar y sigue desde ahí
const N = Math.max(1, Math.min(3, cpus().length - 1)); let info = null, hechos = 0;
async function tramo(k) {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 540, height: 960 } });
  p.on('pageerror', e => { console.error('error en la página:', String(e.stack || e).slice(0, 500)); process.exit(1); });
  await p.goto(url); await p.waitForFunction('window.listo', null, { timeout: 180000 });
  const R = await p.evaluate(() => { const { fps, cuadros, dur, musica, id, golpes, voz } = window.reel; return { fps, cuadros, dur, musica, id, golpes, voz }; }); info = R;
  const a = Math.floor(R.cuadros * k / N), z = Math.floor(R.cuadros * (k + 1) / N); await p.evaluate(i => window.reel.ir(i), a);
  for (let i = a; i < z; i++) { const u = await p.evaluate(i => window.reel.cuadro(i, 0.95), i); await writeFile(join(tmp, `c${String(i).padStart(5, '0')}.jpg`), Buffer.from(u.split(',')[1], 'base64')); if (++hechos % 60 === 0) console.log(`${hechos} de ${R.cuadros} cuadros`); }
  await b.close();
}
await Promise.all(Array.from({ length: N }).map((_, k) => tramo(k))); srv.close();

// sonido: la música desde su punto de entrada, un golpe de guante en cada golpe, la campana al abrir y la voz del coach, que baja la música mientras habla
const M = info.musica, sfx = n => join(RAIZ, 'sfx', 'pelea', n), ins = ['-ss', String(M.desde), '-t', String(info.dur), '-i', join(RAIZ, 'reels', M.archivo)], F = [`[1:a]volume=${M.volumen ?? 1},afade=t=in:d=0.03,afade=t=out:st=${(info.dur - 0.45).toFixed(2)}:d=0.45[m0]`], mez = ['[m]'], voces = [];
const suena = (ruta, t, vol, a = mez) => { const i = ins.filter(x => x === '-i').length + 1; ins.push('-i', ruta); F.push(`[${i}:a]volume=${vol},adelay=${Math.round(t * 1000)}:all=1[s${i}]`); a.push(`[s${i}]`); };
info.golpes.forEach((h, k) => suena(sfx(`${h.m === 'jab' ? 'jab' : 'golpe'}-${k % 3 + 1}.mp3`), Math.max(0, h.t - 0.01), h.modo === 'lento' ? 1.5 : 1.25));
suena(sfx('campana.mp3'), 0, 0.9);
info.voz.forEach(v => suena(join(RAIZ, 'reels', 'voz', guion, `${v.f}.mp3`), v.t, 1.6, voces));
if (voces.length) { F.push(`${voces.join('')}amix=inputs=${voces.length}:normalize=0:duration=longest,asplit[v][vk]`, '[m0][vk]sidechaincompress=threshold=0.05:ratio=3.5:attack=12:release=260[m]'); mez.push('[v]'); } else F.push('[m0]anull[m]');
F.push(`${mez.join('')}amix=inputs=${mez.length}:normalize=0:duration=first,volume=1.3,alimiter=limit=0.95,aresample=48000,aformat=channel_layouts=stereo[a]`);
await mkdir(dirname(salida), { recursive: true });
execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-framerate', String(info.fps), '-i', join(tmp, 'c%05d.jpg'), ...ins, '-filter_complex', F.join(';'), '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-t', String(info.dur), '-movflags', '+faststart', salida], { stdio: 'inherit' });
await rm(tmp, { recursive: true, force: true });
console.log('listo:', salida);
