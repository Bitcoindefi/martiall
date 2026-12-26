// Graba los tutoriales del ring: node grabar.mjs <id,id,...|todos> [--fuentes carpeta] [--musica tambor.mp3] [--obreros 4]
// Necesita playwright, ffmpeg y las fuentes: npm i --no-save @fontsource/barlow-condensed (no quedan en package.json).
// Deja ring/<id>.mp4 y ring/<id>.jpg. El dibujo está en escena.js, los textos en guiones.js, la voz en voz/<id>.mp3 y sus tiempos en tiempos.json.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { GUIONES, armar } from './guiones.js';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.resolve(AQUI, '../..'), op = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const { chromium } = createRequire('/')('playwright'), FPS = 30, ids = process.argv[2] === 'todos' ? Object.keys(GUIONES) : process.argv[2].split(','), OBR = +op('obreros', 4);
const FUENTES = op('fuentes', path.join(RAIZ, 'node_modules/@fontsource/barlow-condensed/files')), MUSICA = op('musica', ''), TIEMPOS = JSON.parse(fs.readFileSync(path.join(AQUI, 'tiempos.json')));
const TIPO = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u.startsWith('/_fuentes/') ? path.join(FUENTES, path.basename(u)) : path.join(RAIZ, path.normalize(u)); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TIPO[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : b); }); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); const URLB = `http://127.0.0.1:${srv.address().port}/herramientas/tutoriales/`;
async function abrir(id) { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 720, height: 1280 } }); p.on('pageerror', e => console.log('error', e.message)); await p.goto(URLB + 'grabar.html');
  await p.evaluate(async ([id, voz]) => { window.E = await import('./escena.js'); await E.iniciar(id, voz); }, [id, TIEMPOS[id]]); return { b, p }; }
const ff = a => execFileSync('ffmpeg', ['-y', '-v', 'error', ...a], { stdio: ['ignore', 'inherit', 'inherit'] });

function sonido(id, plan, salida) { const S = f => path.join(RAIZ, 'sfx/pelea', f + '.mp3'), voz = path.join(AQUI, 'voz', id + '.mp3'), IN = [], F = [], pon = (f, t, v, extra = '') => { IN.push('-i', f); const n = IN.length / 2 - 1; F.push(`[${n}:a]aformat=sample_rates=44100:channel_layouts=stereo,${extra}volume=${v},adelay=${Math.max(0, Math.round(t * 1000))}:all=1[s${n}]`); return `[s${n}]`; }, V = [], E = [];
  for (const s of plan.sec) { const a = Math.max(0, s.a - 0.04), b = s.b + 0.10; V.push(pon(voz, s.voz, 1, `atrim=${a}:${b},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st=${(b - a - 0.06).toFixed(3)}:d=0.06,`)); }
  let n = 0; for (const [t, q, k] of plan.golpes) { E.push(pon(S('aire'), t - 0.16, 0.5)); E.push(pon(S(q === 'guante' ? 'bloqueo' : q === 'cara' ? 'recibido' : `golpe-${1 + n++ % 3}`), t - 0.01, 0.95 * k)); }
  E.push(pon(S('campana'), 0.05, 0.5)); E.push(pon(S('campana'), plan.sec[9].t + plan.sec[9].d - 0.05, 0.6)); const c = plan.sec[9].t + plan.sec[9].d - 2.25; for (let i = 0; i < 3; i++) E.push(pon(S('tac'), c + i * 0.75, 0.7)); E.push(pon(S('ovacion'), plan.sec[15].t, 0.35));
  const fondo = (f, v) => { IN.push('-stream_loop', '-1', '-i', f); return `[${IN.filter(x => x === '-i').length - 1}:a]aformat=sample_rates=44100:channel_layouts=stereo,atrim=0:${plan.dur},volume=${v}`; };
  F.push(fondo(S('publico'), 0.22) + '[pub]'); if (MUSICA) F.push(fondo(MUSICA, 0.20) + '[mus]');
  F.push(`${V.join('')}amix=inputs=${V.length}:normalize=0,volume=2.1,asplit=2[voz][llave]`, `${E.join('')}amix=inputs=${E.length}:normalize=0[efe]`, `[pub]${MUSICA ? '[mus]' : ''}amix=inputs=${MUSICA ? 2 : 1}:normalize=0[fon]`, '[fon][llave]sidechaincompress=threshold=0.03:ratio=5:attack=20:release=350[baj]',
    `[voz][efe][baj]amix=inputs=3:normalize=0,atrim=0:${plan.dur},apad=whole_dur=${plan.dur},loudnorm=I=-15:TP=-1.2:LRA=7,afade=t=out:st=${plan.dur - 0.6}:d=0.6,aresample=44100[a]`);
  ff([...IN, '-filter_complex', F.join(';'), '-map', '[a]', '-c:a', 'aac', '-b:a', '112k', salida]); }

const cola = [], hechos = {};
for (const id of ids) { const plan = armar(GUIONES[id], TIEMPOS[id]), dir = fs.mkdtempSync(path.join(os.tmpdir(), `tuto-${id}-`)); hechos[id] = { plan, dir, faltan: 0 };
  // cada tramo es un corte de cámara, así se graban en paralelo; la cuenta de cinco va entera porque la bolsa sigue moviéndose
  const S = plan.sec, tramos = [...S.slice(0, 9).map(s => [s.t, s.t + s.d]), [S[9].t, S[15].t], [S[15].t, plan.dur]]; for (const [a, b] of tramos) { cola.push({ id, a: Math.ceil(a * FPS - 1e-6), b: Math.ceil(b * FPS - 1e-6) }); hechos[id].faltan++; } }
function cierra(id) { const { plan, dir } = hechos[id], au = path.join(dir, 'a.m4a'), sal = path.join(RAIZ, 'ring', id + '.mp4'); sonido(id, plan, au);
  ff(['-framerate', String(FPS), '-i', path.join(dir, '%05d.jpg'), '-i', au, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-maxrate', '1100k', '-bufsize', '2200k', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'copy', '-movflags', '+faststart', '-t', String(plan.dur), sal]);
  ff(['-i', path.join(dir, String(Math.round((plan.sec[0].t + 1.37) * FPS)).padStart(5, '0') + '.jpg'), '-q:v', '4', path.join(RAIZ, 'ring', id + '.jpg')]); fs.rmSync(dir, { recursive: true }); console.log(id, plan.dur.toFixed(1) + ' s', (fs.statSync(sal).size / 1048576).toFixed(1) + ' MB'); }
await Promise.all(Array.from({ length: OBR }, async () => { let w = null, cual = ''; for (;;) { let i = cola.findIndex(x => x.id === cual); if (i < 0) i = 0; const x = cola.splice(i, 1)[0]; if (!x) break; if (x.id !== cual) { await w?.b.close(); w = await abrir(x.id); cual = x.id; }
  for (let n = x.a; n < x.b; n++) { const d = await w.p.evaluate(t => E.foto(t), n / FPS); fs.writeFileSync(path.join(hechos[x.id].dir, String(n).padStart(5, '0') + '.jpg'), Buffer.from(d.slice(23), 'base64')); }
  if (!--hechos[x.id].faltan) cierra(x.id); } await w?.b.close(); }));
srv.close();
