// Martiall en tu compu, con el certificado de cinturones andando: sirve la carpeta y atiende /api/cinturon igual que Vercel.
//   npm run dev        (http://localhost:8000)
// Lee STELLAR_ISSUER_SECRET de .env (lo crea `npm run stellar:testnet`). Sin esa clave la app anda igual y los cinturones quedan sin anotar.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url)), PUERTO = Number(process.env.PORT) || 8000;
try { for (const l of (await readFile(join(RAIZ, '.env'), 'utf8')).split(/\r?\n/)) { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/); if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2]; } } catch (e) { /* sin .env */ }
const { atender } = await import('../../servidor/certificar.js');
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.woff2': 'font/woff2' };
// no se entrega nada que empiece con punto (.env, .git) ni lo que no es de la app
const NO = ['node_modules', 'servidor', 'api', 'herramientas', 'tests', 'supabase'];

createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/api/cinturon') return atender(req, res);
  let p; try { p = normalize(decodeURIComponent(u.pathname)).replace(/^[/\\]+/, ''); } catch (e) { p = '\0'; }
  const partes = p.split(sep);
  if (p.includes('\0') || partes.some(x => x === '..' || x.startsWith('.')) || NO.includes(partes[0])) { res.statusCode = 404; return res.end('No está'); }
  let f = join(RAIZ, p || 'index.html');
  try {
    let s = await stat(f); if (s.isDirectory()) { f = join(f, 'index.html'); s = await stat(f); }
    const b = await readFile(f), rango = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
    res.setHeader('Content-Type', TIPO[extname(f)] || 'application/octet-stream'); res.setHeader('Accept-Ranges', 'bytes'); res.setHeader('Cache-Control', 'no-cache');
    if (rango) { const a = +rango[1], z = Math.min(rango[2] ? +rango[2] : b.length - 1, b.length - 1); res.statusCode = 206; res.setHeader('Content-Range', `bytes ${a}-${z}/${b.length}`); return res.end(b.subarray(a, z + 1)); }
    res.end(b);
  } catch (e) { res.statusCode = 404; res.end('No está'); }
}).listen(PUERTO, () => {
  console.log(`Martiall en http://localhost:${PUERTO}`);
  console.log(process.env.STELLAR_ISSUER_SECRET ? 'Cinturones: se anotan en Stellar testnet.' : 'Cinturones: sin cuenta emisora (corré `npm run stellar:testnet`); se ganan igual, sin anotarse.');
});
