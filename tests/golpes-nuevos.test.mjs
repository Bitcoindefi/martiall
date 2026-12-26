// Los seis golpes de "Golpes para subir de nivel", con las articulaciones del propio coach 3D proyectadas desde tres lugares del teléfono (no pasan por MediaPipe).
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { crearLector, GOLPES } from '../track.js'; import { M } from '../moves.js'; import '../moves2.js';
const D = JSON.parse(fs.readFileSync(new URL('./datos/golpes-nuevos.json', import.meta.url))), NUEVOS = ['hook2', 'upper2', 'liver', 'overhand', 'body', 'elbow2'], W = 480, H = 640;
// cada punto: x, y en la imagen y x, y, z en metros, todo por mil
function abre(q) { const l = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 })), w = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0 })); for (const k in q) { const [x, y, a, b, z] = q[k].map(n => n / 1000); l[k] = { x, y, visibility: 1 }; w[k] = { x: a, y: b, z }; } return { l, w }; }
function nota(toma, mov, tec) { const L = crearLector(); let t = 0, mejor = 0; const lee = q => { const { l, w } = abre(q); L.lee(l, w, W, H, t += 1 / 15); };
  [...toma.idle, ...toma.idle].forEach(lee); for (const q of toma[mov]) { lee(q); const r = L.puntua(tec, M[tec].hits[0].c, W, H, false); if (r) mejor = Math.max(mejor, r.s); } return mejor; }
test('los golpes nuevos bien hechos sacan Bien o Perfecto', () => { for (const [n, T] of Object.entries(D)) for (const id of NUEVOS) { const s = nota(T, id, id); assert.ok(s >= 0.65, `${id} ${n}: ${s.toFixed(2)}`); } });
test('quieto en guardia no suma como golpe nuevo', () => { for (const [n, T] of Object.entries(D)) for (const id of NUEVOS) { assert.ok(GOLPES[id], id); const s = nota(T, 'idle', id); assert.ok(s < 0.4, `${id} ${n}: ${s.toFixed(2)}`); } });
