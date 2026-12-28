// Martiall en tu compu, con el certificado de cinturones andando: sirve la carpeta y atiende /api/cinturon igual que Vercel.
//   npm run dev        (http://localhost:8000)
// Lee STELLAR_ISSUER_SECRET de .env (lo crea `npm run stellar:testnet`). Sin esa clave la app anda igual y los cinturones quedan sin anotar.
// Es solo para desarrollo: en producción los archivos los sirve Vercel.
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url)), PUERTO = Number(process.env.PORT) || 8000;
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.woff2': 'font/woff2' };
// carpetas que no son de la app y no se entregan. Tampoco nada que empiece con punto (.env, .git)
const NO = new Set(['node_modules', 'servidor', 'api', 'herramientas', 'tests', 'supabase', 'dist']);

async function leeEnv() {
  let txt = '';
  try {
    txt = await readFile(join(RAIZ, '.env'), 'utf8');
  } catch {
    return;   // sin .env: los cinturones se ganan igual, sin anotarse
  }
  for (const l of txt.split('\n')) {
    const i = l.indexOf('='), k = l.slice(0, i).trim();
    if (i > 0 && /^[A-Z0-9_]+$/.test(k) && process.env[k] === undefined) process.env[k] = l.slice(i + 1).trim();
  }
}

// La lista de lo que se puede pedir se arma leyendo la carpeta. Un pedido solo elige de esa lista:
// lo que escribe quien pide nunca se usa para armar una ruta del disco.
async function lista(dir = '', mapa = new Map()) {
  for (const e of await readdir(join(RAIZ, dir), { withFileTypes: true })) {
    if (e.name.startsWith('.') || (!dir && NO.has(e.name))) continue;
    const rel = dir ? `${dir}/${e.name}` : e.name;
    if (e.isDirectory()) await lista(rel, mapa);
    else if (e.isFile()) mapa.set('/' + rel, join(RAIZ, dir, e.name));
  }
  return mapa;
}
let mapa = new Map(), leida = 0;
async function archivo(pedido) {
  let ruta = pedido.split('?')[0];
  try {
    ruta = decodeURIComponent(ruta);
  } catch {
    return null;   // una dirección mal escrita no es ningún archivo
  }
  if (ruta.endsWith('/')) ruta += 'index.html';
  // un archivo nuevo aparece sin reiniciar: la carpeta se vuelve a leer, a lo sumo una vez por segundo
  if (!mapa.has(ruta) && Date.now() - leida > 1000) {
    mapa = await lista();
    leida = Date.now();
  }
  return mapa.get(ruta) || null;
}
// los videos piden pedazos (Range): Safari no reproduce sin eso
function pedazo(req, total) {
  const r = /^bytes=(\d{1,12})-(\d{0,12})$/.exec(req.headers.range || '');
  if (!r) return null;
  const a = Number(r[1]), z = Math.min(r[2] ? Number(r[2]) : total - 1, total - 1);
  return a <= z ? [a, z] : null;
}
async function responde(req, res) {
  if (req.url.split('?')[0] === '/api/cinturon') {
    await atender(req, res);
    return;
  }
  const f = await archivo(req.url);
  if (!f) {
    res.statusCode = 404;
    res.end('No está');
    return;
  }
  const b = await readFile(f), p = pedazo(req, b.length);
  res.setHeader('Content-Type', TIPO[extname(f)] || 'application/octet-stream');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'no-cache');
  if (!p) {
    res.end(b);
    return;
  }
  res.statusCode = 206;
  res.setHeader('Content-Range', `bytes ${p[0]}-${p[1]}/${b.length}`);
  res.end(b.subarray(p[0], p[1] + 1));
}

await leeEnv();
const { atender } = await import('../../servidor/certificar.js');
createServer((req, res) => {
  responde(req, res).catch(() => {
    // el archivo se borró entre la lista y la lectura, o se cortó la conexión
    if (!res.headersSent) res.statusCode = 500;
    res.end();
  });
}).listen(PUERTO, () => {
  console.log(`Martiall en http://localhost:${PUERTO}`);
  console.log(process.env.STELLAR_ISSUER_SECRET ? 'Cinturones: se anotan en Stellar testnet.' : 'Cinturones: sin cuenta emisora (corré `npm run stellar:testnet`); se ganan igual, sin anotarse.');
});
