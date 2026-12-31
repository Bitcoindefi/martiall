// Pasa la transcripción por palabra (voces/<id>.json) a frases por párrafo: voces/<id>.js. Los finales se ajustan al silencio real. node tiempos.mjs abdomen cardio ...
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const D = path.join(path.dirname(fileURLToPath(import.meta.url)), 'voces');
for (const id of process.argv.slice(2)) {
  const W = JSON.parse(fs.readFileSync(path.join(D, id + '.json'))), r = spawnSync('ffmpeg', ['-i', path.join(D, id + '.mp3'), '-af', 'silencedetect=n=-38dB:d=0.12', '-f', 'null', '-']).stderr.toString(), S = [...r.matchAll(/silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)].map(m => [+m[1], +m[2]]);
  const P = []; let f = null; for (const w of W) { const t = w.text.trim(); if (!t) continue; if (t[0] === '[') { P.push([]); f = null; continue; } if (!f) { f = [w.start, w.end, '']; P.at(-1).push(f); } f[1] = w.end; f[2] += (f[2] ? ' ' : '') + t; f.u = w.start; if (/[.?!]$/.test(t)) f = null; }
  for (const F of P) for (const q of F) { const e = S.find(([a]) => a > q.u + 0.05 && a < q[1] + 0.1); if (e) q[1] = Math.min(q[1], e[0] + 0.03); const i = S.find(([a, b]) => q[0] > a && q[0] < b); if (i) q[0] = Math.max(q[0], i[1] - 0.05); }
  fs.writeFileSync(path.join(D, id + '.js'), 'export default ' + JSON.stringify(P.map(F => F.map(([a, b, t]) => [+a.toFixed(2), +b.toFixed(2), t]))).replace(/\]\],/g, ']],\n') + ';\n'); console.log(id, P.length); }
