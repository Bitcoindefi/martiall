// Servidor local para el grabador y las fotos. Solo entrega archivos de una lista armada al arrancar: ninguna ruta sale de lo que pide el navegador.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TIPO = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const lista = (dir, url) => fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => { const p = path.join(f.parentPath, f.name); return [url + path.relative(dir, p).split(path.sep).join('/'), p]; });
const sueltos = () => fs.readdirSync(RAIZ, { withFileTypes: true }).filter(f => f.isFile() && /\.(js|html|json)$/.test(f.name)).map(f => ['/' + f.name, path.join(RAIZ, f.name)]);
// otros: carpetas de más, { '/_fuentes/': carpeta }
export async function servir(otros = {}) {
  const M = new Map([...sueltos(), ...lista(path.join(RAIZ, '3d'), '/3d/'), ...lista(path.join(RAIZ, 'herramientas'), '/herramientas/'), ...Object.entries(otros).flatMap(([u, d]) => lista(d, u))]);
  const srv = http.createServer((q, r) => {
    const f = M.get(decodeURIComponent(q.url.split('?')[0]));
    if (!f) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': TIPO[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(o => srv.listen(0, '127.0.0.1', o)); return { srv, base: `http://127.0.0.1:${srv.address().port}` };
}
