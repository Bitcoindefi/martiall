// Clase con el coach: el instructor de Martiall explica un movimiento con su voz (ElevenLabs),
// lo muestra paso a paso en cámara lenta y a velocidad real, con globos de texto y número de paso.
// "Crear reel con voz" graba la misma clase (imagen + voz) en un video vertical listo para compartir.
import { M } from './moves.js';
import './moves2.js';
import { renderCoach, partnerOpts } from './fx.js';
import { VIEW, GROUND, joints, figure, svgOf, poseAt, project } from './coach.js';
import { sceneBack, LOGO } from './scenes.js';
import * as VO from './voice.js';

const esc = x => String(x ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const W = 1080, H = 1920, K = W / 1080;          // el guion está escrito en un cuadro de 1080 × 1920
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };

// Cada clase: la voz (un mp3 con tiempos), los encuadres de la cámara, lo que hace el coach y lo que dice en los globos.
// Tiempos en segundos de la narración.
const SENT_PATADAS = [[0.0, 5.88], [6.16, 10.16], [10.64, 14.68], [14.8, 16.88], [17.28, 22.44], [22.56, 24.88], [25.2, 29.52], [29.55, 33.84], [33.92, 36.72], [36.8, 40.16], [40.2, 41.92]];

export const CLASES = {
  rkick: {
    id: 'rkick', tech: 'rkick', disc: 'mt', scene: 'ring', voice: 'clase-rkick', dur: 25,
    title: 'Patada circular', sub: 'Muay Thai · 4 pasos', endChips: ['GUARDIA', 'PIVOTE', 'IMPACTO'],
    cams: (() => {
      const WIDE = [-58, -130, 200, 355.6], UPPER = [-50, -125, 175, 311.1], FEET = [-30, -10, 150, 266.7], MID = [-55, -105, 195, 346.7], SHIN = [-38, -40, 140, 248.9], END = [-105, -150, 210, 373.3];
      return [[0, WIDE], [3.1, WIDE], [4.1, UPPER], [6.7, UPPER], [7.5, FEET], [10.8, FEET], [11.6, MID], [13.5, MID], [14.2, SHIN], [15.5, SHIN], [16.2, WIDE], [21.7, WIDE], [22.9, END], [25, END]];
    })(),
    // [desde, hasta, tiempo de la técnica al empezar, al terminar]: fuera de estos tramos, guardia
    moves: [[1.9, 2.8, 0, 0.9], [7.6, 9.6, 0, 0.17], [9.6, 11.4, 0.17, 0.17], [11.4, 13.4, 0.17, 0.32], [13.4, 15.8, 0.32, 0.32], [15.8, 17.4, 0.32, 0.9], [18.3, 19.2, 0, 0.9], [19.8, 20.7, 0, 0.9]],
    yaw: t => (t >= 19.5 && t < 21.6 ? 20 : 32 + 7 * Math.sin(t * 0.22)), pads: [[0, 'rkick']],
    steps: [[2.9, 6.6, '1 · Guardia'], [6.6, 10.7, '2 · Pivote'], [10.7, 15.5, '3 · Impacto'], [15.5, 17.85, '4 · Regreso']],
    says: [
      [-1, 1.95, '¿Tu patada circular no tiene fuerza?'], [2.0, 2.9, 'Mirá esto.'],
      [3.05, 6.6, 'Primero, guardia: manos arriba, cubriendo la cara.'],
      [6.8, 10.7, 'Subí a la punta del pie de apoyo y girá el talón hacia el objetivo.'],
      [10.85, 12.85, 'La cadera gira primero.'], [12.9, 15.5, 'Golpeá con la espinilla, no con el empeine.'],
      [15.6, 17.85, 'Y volvé a la guardia por el mismo camino.'],
      [17.9, 19.45, 'Ahora, todo junto.'], [19.55, 21.6, 'Practicala conmigo en Martiall.'],
    ],
    end: 21.6, practice: [['rkick', 'la patada circular']],
  },
};

// Clase de las tres circulares: los tiempos salen de las frases de la narración ([inicio, fin] de cada una)
function patadas(S) {
  const s = i => S[i][0], e = i => S[i][1];
  const WIDE = [-58, -130, 190, 337.8], UPPER = [-45, -117, 150, 266.7], KICK = [-55, -100, 195, 346.7], SHIN = [-40, -45, 150, 266.7], HIGH = [-60, -140, 215, 382.2], END = [-105, -150, 210, 373.3];
  const k0 = e(9) - 0.1, k1 = k0 + 1.15, k2 = k1 + 1.15, fin = k2 + 1.3;
  const cams = [[0, WIDE], [e(0), WIDE], [s(1) + 0.3, UPPER], [e(1), UPPER], [s(2) + 0.2, KICK], [e(3), KICK], [s(4) + 0.2, KICK], [s(5), KICK], [s(5) + 0.7, SHIN], [e(5), SHIN], [s(6) + 0.2, HIGH], [e(8), HIGH], [s(9) + 0.3, WIDE], [fin, WIDE], [fin + 1.2, END], [fin + 3.6, END]];
  const moves = [
    [s(2) + 0.6, e(2), 'lowkick', 0, 0.3], [e(2), e(3), 'lowkick', 0.3, 0.3], [e(3), e(3) + 0.6, 'lowkick', 0.3, 0.86],
    [s(4) + 0.6, e(4), 'rkick', 0, 0.32], [e(4), e(5), 'rkick', 0.32, 0.32], [e(5), e(5) + 0.6, 'rkick', 0.32, 0.9],
    [s(6) + 0.5, e(6), 'highkick', 0, 0.19], [e(6), s(7), 'highkick', 0.19, 0.19], [s(7), s(7) + 1.6, 'highkick', 0.19, 0.36], [s(7) + 1.6, s(8), 'highkick', 0.36, 0.36], [s(8), e(8), 'highkick', 0.36, 0.96],
    [k0, k0 + 0.86, 'lowkick', 0, 0.86], [k1, k1 + 0.9, 'rkick', 0, 0.9], [k2, k2 + 0.96, 'highkick', 0, 0.96],
  ];
  const T = ['Hoy aprendemos las tres patadas circulares del Muay Thai: low kick, middle kick y high kick.', 'Siempre arrancás igual: guardia arriba y el peso en el pie de adelante.', 'Low kick: girás la cadera y la espinilla baja en diagonal al muslo.', 'Como un hacha, cortando hacia abajo.', 'Middle kick: el mismo giro, pero la pierna sale casi recta, a la altura de las costillas.', 'Golpeá con la espinilla, no con el empeine.', 'High kick: girá todavía más el pie de apoyo, e inclinate hacia atrás.', 'La espinilla sube a la altura de la cabeza, y la mano de adelante te cubre la cara.', 'Y siempre volvés a la guardia por el mismo camino.', 'Ahora las tres seguidas: baja, media y alta.', 'Practicalas conmigo en Martiall.'];
  const says = T.map((x, i) => [i ? s(i) - 0.08 : -1, i < T.length - 1 ? s(i + 1) - 0.12 : Math.max(e(i) + 0.4, fin - 0.2), x]);
  return {
    id: 'patadas', tech: 'rkick', disc: 'mt', scene: 'ring', voice: 'clase-patadas', dur: fin + 3.6,
    title: 'Low, middle y high kick', sub: 'Muay Thai · las tres circulares',
    cams, moves,
    // la cámara gira despacio alrededor de los dos para que se lea la profundidad; en cada impacto congelado se abre casi de costado
    yaw: t => { const orb = (a, b) => (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0), o = Math.max(orb(e(2), e(3) + 0.6), orb(e(4), e(5) + 0.6), orb(s(7) + 1.6, s(8) + 0.4));
      return (t >= k0 - 0.3 && t < fin ? 24 : 32 + 7 * Math.sin(t * 0.22)) * (1 - o) + 8 * o; },
    pads: [[0, 'rkick'], [s(2) - 0.4, 'lowkick'], [s(4) - 0.4, 'rkick'], [s(6) - 0.4, 'highkick'], [k0 - 0.4, 'lowkick'], [k1 - 0.35, 'rkick'], [k2 - 0.35, 'highkick'], [fin, 'rkick']],
    endChips: ['LOW KICK', 'MIDDLE KICK', 'HIGH KICK'], endSub: 'Clase con el coach · Muay Thai', endCta: 'Practicalas en martiall.vercel.app',
    steps: [[s(2), e(3) + 0.3, 'Low kick'], [s(4), e(5) + 0.3, 'Middle kick'], [s(6), e(8), 'High kick'], [k0 - 0.2, fin, '3 seguidas']],
    says, end: fin,
    practice: [['lowkick', 'low kick'], ['rkick', 'middle kick'], ['highkick', 'high kick']],
  };
}
CLASES.patadas = patadas(SENT_PATADAS);

function camAt(c, t) {
  const L = c.cams;
  for (let i = 0; i < L.length - 1; i++) {
    const [a, A] = L[i], [b, B] = L[i + 1];
    if (t >= a && t <= b) { const k = A === B ? 0 : ease((t - a) / (b - a)); return A.map((v, j) => v + (B[j] - v) * k); }
  }
  return L[L.length - 1][1];
}
function moveAt(c, t) {
  for (const mv of c.moves) { const [a, b] = mv, [id, m0, m1] = mv.length === 5 ? mv.slice(2) : [c.tech, mv[2], mv[3]]; if (t >= a && t <= b) return [id, m0 + (m1 - m0) * (b > a ? (t - a) / (b - a) : 0)]; }
  return [c.tech, 0];
}

// ---------- dibujo ----------
function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function wrap(x, text, maxW) {
  const out = []; let line = '';
  for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); return out;
}
const pop = k => { const c = 1.6; k = clamp(k); return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };

function overlay(x, c, t, logoImg) {
  const s = K;
  // número de paso
  const st = c.steps.find(([a, b]) => t >= a && t < b);
  const say = c.says.find(([a, b]) => t >= a && t < b);
  const low = say && say[3] === 'low';
  let y = (low ? 690 : 96) * s;
  if (st) {
    const k = clamp((t - st[0]) / 0.22) * clamp((st[1] - t) / 0.18);
    x.save(); x.globalAlpha = k; x.font = `${58 * s}px Anton, Impact, sans-serif`;
    const w = x.measureText(st[2]).width + 56 * s, hh = 92 * s, px = (low ? 620 : 560) * s;
    x.fillStyle = '#d9302a'; rr(x, px, y, w, hh, hh / 2); x.fill();
    x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(st[2], px + 28 * s, y + hh / 2 + 2 * s); x.restore();
    y += hh + 18 * s;
  } else y += 110 * s;
  if (say) {
    const k = clamp((t - say[0]) / 0.22), o = clamp((say[1] - t) / 0.18), px = (low ? 620 : 560) * s, maxW = (1080 - 44) * s - px - 72 * s;
    x.save(); x.font = `700 ${54 * s}px Barlow, system-ui, sans-serif`;
    const lines = wrap(x, say[2], maxW), lh = 62 * s, bw = Math.max(...lines.map(l => x.measureText(l).width)) + 72 * s, bh = lines.length * lh + 60 * s;
    x.globalAlpha = Math.min(k, o); x.translate(px, y + bh * 0.4); x.scale(0.86 + 0.14 * pop(k), 0.86 + 0.14 * pop(k)); x.translate(-px, -(y + bh * 0.4));
    x.shadowColor = 'rgba(14,13,18,.35)'; x.shadowBlur = 40 * s; x.shadowOffsetY = 18 * s;
    x.fillStyle = '#fff'; rr(x, px, y, bw, bh, 42 * s); x.fill(); x.shadowColor = 'transparent';
    x.beginPath(); x.moveTo(px + 2, y + 56 * s); x.lineTo(px - 38 * s, y + 76 * s); x.lineTo(px + 2, y + 96 * s); x.fill();
    x.fillStyle = '#17151c'; x.textBaseline = 'top'; lines.forEach((l, i) => x.fillText(l, px + 36 * s, y + 30 * s + i * lh)); x.restore();
  }
  // cierre: el escenario se oscurece, entra el logo con brillo, el nombre sobre una franja roja,
  // qué se aprendió (tres chips) y el llamado a practicar; cada cosa entra escalonada
  if (t >= c.end) endCard(x, c, t - c.end, logoImg, s);
}
function endCard(x, c, u, logoImg, s) {
  const a = k => clamp((u - k) / 0.5), up = k => (1 - ease(a(k))) * 40 * s;
  x.save();
  // viñeta: oscurece todo menos abajo, donde siguen el coach y la sparring
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(12,10,16,${0.86 * a(0)})`); g.addColorStop(0.58, `rgba(12,10,16,${0.7 * a(0)})`); g.addColorStop(0.8, `rgba(12,10,16,${0.15 * a(0)})`); g.addColorStop(1, 'rgba(12,10,16,0)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const cxm = W / 2;
  // logo con halo
  const lk = a(0.15), ls = (0.7 + 0.3 * ease(lk)) * 230 * s, ly = 230 * s;
  x.globalAlpha = lk;
  const halo = x.createRadialGradient(cxm, ly + ls / 2, 10, cxm, ly + ls / 2, ls); halo.addColorStop(0, 'rgba(245,184,46,.45)'); halo.addColorStop(1, 'rgba(245,184,46,0)');
  x.fillStyle = halo; x.beginPath(); x.arc(cxm, ly + ls / 2, ls, 0, Math.PI * 2); x.fill();
  if (logoImg) x.drawImage(logoImg, cxm - ls / 2, ly + (230 * s - ls) / 2, ls, ls);
  // nombre sobre franja roja inclinada
  x.globalAlpha = a(0.45); const ny = 520 * s + up(0.45);
  x.save(); x.translate(cxm, ny + 95 * s); x.rotate(-0.035); x.fillStyle = '#d9302a'; rr(x, -400 * s, -88 * s, 800 * s, 176 * s, 18 * s); x.fill(); x.fillStyle = '#a8201b'; x.fillRect(-400 * s, 70 * s, 800 * s, 18 * s); x.restore();
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = `${170 * s}px Anton, Impact, sans-serif`;
  x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 18 * s; x.shadowOffsetY = 6 * s; x.fillText('MARTIALL', cxm, ny + 98 * s); x.shadowColor = 'transparent';
  // subtítulo
  x.globalAlpha = a(0.7); x.fillStyle = '#f5b82e'; x.font = `700 ${46 * s}px Barlow, system-ui, sans-serif`; x.fillText(c.endSub || 'Clase con el coach · Muay Thai', cxm, 760 * s + up(0.7));
  // chips de lo aprendido
  const chips = c.endChips || [], cy2 = 850 * s; x.font = `${46 * s}px Anton, Impact, sans-serif`;
  const ws = chips.map(t2 => x.measureText(t2).width + 56 * s), gap = 18 * s, tot = ws.reduce((p, q) => p + q, 0) + gap * (chips.length - 1);
  let cx0 = cxm - tot / 2;
  chips.forEach((t2, i) => { const k = a(0.9 + i * 0.15); x.globalAlpha = k; const yy = cy2 + (1 - ease(k)) * 30 * s; x.fillStyle = 'rgba(255,255,255,.12)'; rr(x, cx0, yy, ws[i], 78 * s, 39 * s); x.fill(); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2 * s; rr(x, cx0, yy, ws[i], 78 * s, 39 * s); x.stroke(); x.fillStyle = '#fff'; x.fillText(t2, cx0 + ws[i] / 2, yy + 41 * s); cx0 += ws[i] + gap; });
  // llamado a practicar
  const bk = a(1.5), by = 980 * s + (1 - ease(bk)) * 30 * s; x.globalAlpha = bk;
  x.font = `700 ${44 * s}px Barlow, system-ui, sans-serif`; const bt = c.endCta || 'Practicala en martiall.vercel.app', bw = x.measureText(bt).width + 90 * s;
  x.fillStyle = '#f5b82e'; rr(x, cxm - bw / 2, by, bw, 100 * s, 50 * s); x.fill(); x.fillStyle = '#17151c'; x.fillText(bt, cxm, by + 52 * s);
  x.restore();
}

// ---------- 2.5D: el ring como plano en el piso, el sparring con focos ----------
const f1 = v => Math.round(v * 10) / 10;
const poly = (pts, fill, extra = '') => `<polygon points="${pts.map(p => f1(p[0]) + ',' + f1(p[1])).join(' ')}" fill="${fill}"${extra}/>`;
const PR = (x, y, z, yaw) => project(x, y, z, yaw);
function arena(yaw) {
  const X0 = -250, X1 = 330, Z0 = -290, Z1 = 290, A = 40, r = yaw * Math.PI / 180, dep = (x, z) => x * Math.sin(r) + z * Math.cos(r);
  const L = (p, q, col, w, ex = '') => `<line x1="${f1(p[0])}" y1="${f1(p[1])}" x2="${f1(q[0])}" y2="${f1(q[1])}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"${ex}/>`;
  let o = `<defs><radialGradient id="arSpot" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe6a8" stop-opacity=".55"/><stop offset="1" stop-color="#ffe6a8" stop-opacity="0"/></radialGradient>
    <linearGradient id="arBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".42"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></linearGradient>
    <linearGradient id="arWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0f1a"/><stop offset=".55" stop-color="#3a1418"/><stop offset="1" stop-color="#7a1d1a"/></linearGradient></defs>`;
  // estadio a oscuras: pared, estructura de luces, público y haces de luz (se corren con el giro: paralaje)
  const px = -yaw * 2.4;
  o += `<rect x="-400" y="-500" width="800" height="1000" fill="url(#arWall)"/>`;
  const FL = 34;
  o += poly([PR(X0 - 400, GROUND + FL, Z0 - 130, yaw), PR(X1 + 400, GROUND + FL, Z0 - 130, yaw), PR(X1 + 400, GROUND + FL, Z1 + 300, yaw), PR(X0 - 400, GROUND + FL, Z1 + 300, yaw)], '#1a1018');
  for (let i = -4; i <= 4; i++) o += L([px * 0.6 + i * 46 - 30, -150], [px * 0.6 + i * 46 + 30, -150], '#2a2230', 3) + L([px * 0.6 + i * 46, -150], [px * 0.6 + i * 46, -140], '#2a2230', 2);
  for (let i = -3; i <= 3; i++) { const x = px * 0.6 + i * 62; o += poly([[x - 7, -148], [x + 7, -148], [x + 4, -140], [x - 4, -140]], '#ffe6a8') + poly([[x - 6, -140], [x + 6, -140], [x + 70 + i * 6, 200], [x - 70 + i * 6, 200]], 'url(#arBeam)'); }
  // público: siluetas sin cara, en filas que suben
  const rows = [[60, '#22141f', 7], [42, '#2d1824', 6.2], [26, '#3b1d27', 5.4]];
  rows.forEach(([lift, col, rr], ri) => { const y0 = PR(0, GROUND - lift, Z0 - 150 - ri * 40, yaw)[1]; for (let i = -14; i <= 14; i++) { const x = px * (0.75 + ri * 0.08) + i * (rr * 2.3) + (ri % 2) * rr; o += poly([[x - rr * 1.1, y0 + 12], [x - rr * 0.9, y0 + 3], [x + rr * 0.9, y0 + 3], [x + rr * 1.1, y0 + 12]], col) + `<circle cx="${f1(x)}" cy="${f1(y0 - 1.5)}" r="${f1(rr * 0.62)}" fill="${col}"/>`; } });
  // base del ring (con faldón rojo y filete dorado), lona y foco de luz en el centro
  const apron = [PR(X0 - A, GROUND, Z0 - A, yaw), PR(X1 + A, GROUND, Z0 - A, yaw), PR(X1 + A, GROUND, Z1 + A, yaw), PR(X0 - A, GROUND, Z1 + A, yaw)];
  const skirt = [[X0 - A, Z1 + A], [X1 + A, Z1 + A], [X1 + A, Z0 - A]].filter(() => true);
  for (let i = 0; i < skirt.length - 1; i++) { const [a, b] = [skirt[i], skirt[i + 1]]; if (dep((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) > 0 && false) o += poly([PR(a[0], GROUND, a[1], yaw), PR(b[0], GROUND, b[1], yaw), PR(b[0], GROUND + 16, b[1], yaw), PR(a[0], GROUND + 16, a[1], yaw)], '#a8201b'); }
  // el ring es una plataforma: el piso del estadio está más abajo y se ve el borde del ring del lado de atrás
  const far = [[X0 - A, Z0 - A], [X1 + A, Z0 - A], [X1 + A, Z1 + A], [X0 - A, Z1 + A]];
  for (let i = 0; i < 4; i++) { const a = far[i], b = far[(i + 1) % 4]; if (dep((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) < 0) o += poly([PR(a[0], GROUND, a[1], yaw), PR(b[0], GROUND, b[1], yaw), PR(b[0], GROUND + FL, b[1], yaw), PR(a[0], GROUND + FL, a[1], yaw)], '#a8201b') + poly([PR(a[0], GROUND + 3, a[1], yaw), PR(b[0], GROUND + 3, b[1], yaw), PR(b[0], GROUND + 6, b[1], yaw), PR(a[0], GROUND + 6, a[1], yaw)], '#f5b82e'); }
  o += poly(apron, '#1b2f6b') + poly(apron, 'none', ' stroke="#f5b82e" stroke-width="1.6"');
  const mat = [PR(X0, GROUND, Z0, yaw), PR(X1, GROUND, Z0, yaw), PR(X1, GROUND, Z1, yaw), PR(X0, GROUND, Z1, yaw)];
  o += poly(mat, '#2b4fa0');
  for (let x = X0 + 42; x < X1; x += 42) o += L(PR(x, GROUND, Z0, yaw), PR(x, GROUND, Z1, yaw), '#3a62bd', 0.7);
  for (let z = Z0 + 42; z < Z1; z += 42) o += L(PR(X0, GROUND, z, yaw), PR(X1, GROUND, z, yaw), '#3a62bd', 0.7);
  // emblema hexagonal de Martiall pintado en la lona
  const hex = R => Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 6 + i * Math.PI / 3; return PR(40 + Math.cos(a) * R, GROUND, Math.sin(a) * R, yaw); });
  o += poly(hex(92), '#24448f') + poly(hex(92), 'none', ' stroke="#f5b82e" stroke-width="1.4" stroke-opacity=".7"') + poly(hex(60), '#d9302a', ' fill-opacity=".55"');
  const sp = PR(40, GROUND, 0, yaw); o += `<ellipse cx="${f1(sp[0])}" cy="${f1(sp[1])}" rx="150" ry="${f1(150 * Math.sin((VIEW.pitch || 16) * Math.PI / 180) * 1.4)}" fill="url(#arSpot)"/>`;
  // esquineros acolchados y cuerdas gruesas con brillo (solo los de atrás: la cámara está dentro del ring)
  const C = [[X0, Z1, '#d9302a'], [X1, Z1, '#f3efe6'], [X1, Z0, '#2346c8'], [X0, Z0, '#f3efe6']];
  const sides = [[0, 1], [1, 2], [2, 3], [3, 0]].filter(([a, b]) => dep((C[a][0] + C[b][0]) / 2, (C[a][1] + C[b][1]) / 2) < -20);
  const cols = [['#d9302a', '#ff6b5f'], ['#f3efe6', '#ffffff'], ['#2346c8', '#5b7ff0']];
  for (const [a, b] of sides) { [[0.33, 0], [0.66, 0]].forEach(([k]) => { const x = C[a][0] + (C[b][0] - C[a][0]) * k, z = C[a][1] + (C[b][1] - C[a][1]) * k; o += L(PR(x, GROUND - 150, z, yaw), PR(x, GROUND - 44, z, yaw), '#f3efe6', 2, ' stroke-opacity=".85"'); }); }
  for (const [a, b] of sides) [[148, 0], [114, 1], [80, 2], [46, 0]].forEach(([h, k]) => { const p = PR(C[a][0], GROUND - h, C[a][1], yaw), q = PR(C[b][0], GROUND - h, C[b][1], yaw); o += L(p, q, cols[k][0], 4.4) + L([p[0], p[1] - 1.1], [q[0], q[1] - 1.1], cols[k][1], 1.3, ' stroke-opacity=".8"'); });
  for (const [x, z, pc] of C) if (dep(x, z) < -20) {
    const w = 9, pts = (y) => [PR(x - w, y, z - w, yaw), PR(x + w, y, z - w, yaw), PR(x + w, y, z + w, yaw), PR(x - w, y, z + w, yaw)];
    const bot = pts(GROUND), top = pts(GROUND - 162);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; o += poly([bot[i], bot[j], top[j], top[i]], i % 2 ? '#17151c' : '#2a2630'); }
    const cb = pts(GROUND - 40), ct = pts(GROUND - 156);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; o += poly([cb[i], cb[j], ct[j], ct[i]], i % 2 ? shadeHex(pc, 0.78) : pc); }
    o += poly(ct, shadeHex(pc, 1.1));
  }
  return o;
}
const shadeHex = (h, k) => { const n = parseInt(h.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k)))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };
// El sparring sostiene los focos (paos) en los antebrazos, como en el Muay Thai: verticales y juntos para la patada
// a las costillas, arriba junto a la cabeza para la alta, y colgando sobre el muslo para la baja.
const STANDP = { t: -92, h: -90, lF: [76, 96, 0], lN: [104, 98, 8] };
const HOLD = {
  lowkick: { ...STANDP, t: -80, lF: [62, 110, 0], lN: [110, 86, 8], aN: [98, 96], aF: [38, -92] },
  rkick: { ...STANDP, aN: [60, 92], aF: [56, 94] },
  highkick: { ...STANDP, aN: [55, -90], aF: [50, -94] },
};
const AT = { lowkick: [1.75, 0.62], rkick: [0.6, 0.62], highkick: [0.65, 0.62] };   // el foco tapa la mano (calzado en el antebrazo)   // dónde va el centro del foco en cada antebrazo
const IMP = { lowkick: 0.3, rkick: 0.32, highkick: 0.36 };
const shinAt = (() => { const cache = {}; return id => cache[id] || (cache[id] = (() => { const q = poseAt(M[id], IMP[id]), J = joints(q.p, q.root), k = J.lN.k, a = J.lN.a, u = 0.62; return [k[0] + (a[0] - k[0]) * u, k[1] + (a[1] - k[1]) * u, (J.lN.zk + (J.lN.za - J.lN.zk) * u)]; })()); })();
const lerpP = (A, B, u) => Object.fromEntries(Object.keys(A).map(k => [k, Array.isArray(A[k]) ? A[k].map((v, i) => v + (B[k][i] - v) * u) : A[k] + (B[k] - A[k]) * u]));
function padAt(c, t) {
  const L = c.pads || [[0, c.tech]]; let i = 0; for (let j = 0; j < L.length; j++) if (L[j][0] <= t) i = j;
  const cur = L[i][1], prev = L[Math.max(0, i - 1)][1], u = ease((t - L[i][0]) / 0.35), mix = (A, B) => A.map((v, k) => v + (B[k] - v) * u);
  return { pose: lerpP(HOLD[prev], HOLD[cur], u), at: mix(AT[prev], AT[cur]), target: mix(shinAt(prev), shinAt(cur)) };
}
const PAD = { L: 36, W: 17, T: 10 };
// un foco: bloque con el frente acolchado (biselado), banda blanca, correa negra y manija; caras ocultas descartadas
function padMesh(cx, cy, cz, ax, yaw, toWorld, dims = PAD, pal = ['#d9302a', '#ef4b3c', '#a8201b', '#7e1712'], band = true, tw = 0.45) {
  const [dx, dy] = ax, fx = dy, fy = -dx, f = fx > 0 ? [fx, fy] : [-fx, -fy];   // eje largo (a lo largo del antebrazo) y frente (hacia el coach)
  const r = yaw * Math.PI / 180, cp = Math.cos(16 * Math.PI / 180), sp = Math.sin(16 * Math.PI / 180), V = [Math.sin(r) * cp, -sp, Math.cos(r) * cp];
  // el foco se gira ~35° sobre el antebrazo hacia la cámara, como lo inclina un entrenador: así se ve su cara acolchada
  const ct = Math.cos(tw), st = Math.sin(tw);
  const P = (l, w, t) => toWorld([cx + dx * l + f[0] * (t * ct - w * st), cy + dy * l + f[1] * (t * ct - w * st), cz + t * st + w * ct]);
  const { L, W, T } = dims, l2 = L / 2, w2 = W / 2, bev = 3;
  const F = [], C0 = P(0, 0, 0).w;
  const quad = (pts3, col) => { const p = pts3.map(q => q.w); const e1 = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], e2 = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]]; const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const L2 = Math.hypot(...n) || 1, fc = [0, 1, 2].map(k => p.reduce((s, q) => s + q[k], 0) / p.length), og = [fc[0] - C0[0], fc[1] - C0[1], fc[2] - C0[2]], sg = (n[0] * og[0] + n[1] * og[1] + n[2] * og[2]) < 0 ? -1 : 1; if (sg * (n[0] * V[0] + n[1] * V[1] + n[2] * V[2]) / L2 <= 0.01) return; F.push([p.reduce((s, q) => s + q[0] * V[0] + q[2] * V[2], 0) / p.length, pts3.map(q => q.s), col]); };
  // caja: atrás (contra el brazo), frente biselado hacia el coach
  const B = (sl, sw) => P(sl * l2, sw * w2, -T / 2), Fr = (sl, sw) => P(sl * (l2 - bev), sw * (w2 - bev), T / 2), M = (sl, sw) => P(sl * l2, sw * w2, T / 2 - bev);
  const [red, redL, redD, redDD] = pal;
  quad([B(-1, -1), B(1, -1), B(1, 1), B(-1, 1)], redDD);
  quad([B(-1, -1), B(-1, 1), M(-1, 1), M(-1, -1)], redD); quad([B(1, 1), B(1, -1), M(1, -1), M(1, 1)], redD);
  quad([B(1, -1), B(-1, -1), M(-1, -1), M(1, -1)], redD); quad([B(-1, 1), B(1, 1), M(1, 1), M(-1, 1)], redD);
  quad([M(-1, -1), M(-1, 1), Fr(-1, 1), Fr(-1, -1)], red); quad([M(1, 1), M(1, -1), Fr(1, -1), Fr(1, 1)], red);
  quad([M(1, -1), M(-1, -1), Fr(-1, -1), Fr(1, -1)], redD); quad([M(-1, 1), M(1, 1), Fr(1, 1), Fr(-1, 1)], redL);
  quad([Fr(-1, -1), Fr(-1, 1), Fr(1, 1), Fr(1, -1)], redL);
  if (!band) return F;
  // banda blanca al frente y correa negra que rodea el antebrazo
  const Fb = (l, sw) => P(l, sw * (w2 - bev), T / 2 + 0.25);
  quad([Fb(-3, -1), Fb(-3, 1), Fb(3, 1), Fb(3, -1)], '#f3efe6');
  const Bs = (l, sw, t) => P(l, sw * (w2 + 0.4), t);
  quad([Bs(-l2 * 0.55 - 2.5, -1, -T / 2 - 0.3), Bs(-l2 * 0.55 - 2.5, 1, -T / 2 - 0.3), Bs(-l2 * 0.55 + 2.5, 1, -T / 2 - 0.3), Bs(-l2 * 0.55 + 2.5, -1, -T / 2 - 0.3)], '#1d1b20');
  quad([Bs(-l2 * 0.55 - 2.5, 1, -T / 2), Bs(-l2 * 0.55 - 2.5, 1, T / 2 - bev), Bs(-l2 * 0.55 + 2.5, 1, T / 2 - bev), Bs(-l2 * 0.55 + 2.5, 1, -T / 2)], '#1d1b20');
  quad([Bs(-l2 * 0.55 + 2.5, -1, -T / 2), Bs(-l2 * 0.55 + 2.5, -1, T / 2 - bev), Bs(-l2 * 0.55 - 2.5, -1, T / 2 - bev), Bs(-l2 * 0.55 - 2.5, -1, -T / 2)], '#1d1b20');
  return F;
}
function sparring(c, t, yaw, ch, opts) {
  const { pose, at, target } = padAt(c, t), J = joints(pose, [0, 0]);
  const feet = Math.max(J.lN.a[1], J.lF.a[1], J.lN.to[1], J.lF.to[1]), oyy = GROUND - 3 - feet;
  // centro del foco del brazo cercano (en el cuerpo del sparring) -> se ubica al sparring para que el foco reciba la espinilla
  const arm = A => ({ e: A.e, w: A.w, ze: A.ze ?? 0, zw: A.zw ?? 0 });
  const aN = arm(J.aN), aF = arm(J.aF), ctr = (A, u) => [A.e[0] + (A.w[0] - A.e[0]) * u, A.e[1] + (A.w[1] - A.e[1]) * u, A.ze + (A.zw - A.ze) * u];
  const cN = ctr(aN, at[0]), ox = target[0] + 7 + cN[0] + PAD.T / 2 + 2;
  const toWorld = p => { const w = [ox - p[0], p[1] + oyy, p[2]]; return { w, s: PR(w[0], w[1], w[2], yaw) }; };
  let o = `<ellipse cx="${f1(PR(ox, GROUND, 0, yaw)[0])}" cy="${f1(PR(ox, GROUND, 0, yaw)[1] - 1)}" rx="26" ry="${f1(5 + VIEW.pitch * 0.35)}" fill="rgba(8,10,40,.26)"/>`;
  o += svgOf(figure(J, ch === 'kai' ? 'nia' : 'kai', { ...partnerOpts({ ...opts, gloves: false, mongkol: false }), yaw, mir: true, ox, oy: oyy }), { outline: '#2a1a26', outlineW: 2 });
  const faces = [];
  // protector de abdomen del entrenador
  faces.push(...padMesh(9, -14, 0, [0, -1], yaw, toWorld, { L: 30, W: 30, T: 8 }, ['#26242b', '#3a3742', '#1b1a1f', '#121116'], false, 0));
  for (const [A, u] of [[aF, at[1]], [aN, at[0]]]) {
    const d = [A.w[0] - A.e[0], A.w[1] - A.e[1]], L = Math.hypot(...d) || 1, c3 = ctr(A, u);
    faces.push(...padMesh(c3[0], c3[1], c3[2], [d[0] / L, d[1] / L], yaw, toWorld));
  }
  faces.sort((p, q) => p[0] - q[0]).forEach(([, pts, col]) => { o += poly(pts, col, ' stroke="' + col + '" stroke-width="0.4" stroke-linejoin="round"'); });
  return o;
}

// El cuadro: fondo y coach en SVG (el mismo dibujo de la app), pasado a imagen; encima los globos en canvas.
export function makeRenderer(c, ch, opts, withText = true) {
  const stage = {};
  let busy = false;
  return (x, t, logoImg) => new Promise(res => {
    if (busy) return res(false); busy = true;
    const vb = camAt(c, t), [mid, mt] = moveAt(c, t), m = M[mid];
    const yaw = c.yaw(t), pitch0 = VIEW.pitch; VIEW.pitch = 16;
    let body; try { body = arena(yaw) + sparring(c, t, yaw, ch, opts) + renderCoach(stage, m, mt, ch, opts, { yaw }); } finally { VIEW.pitch = pitch0; }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${vb.map(v => v.toFixed(2)).join(' ')}" preserveAspectRatio="xMidYMid slice">${body}</svg>`;
    const img = new Image();
    img.onload = () => { x.drawImage(img, 0, 0, W, H); if (withText) overlay(x, c, t, logoImg); busy = false; res(true); };
    img.onerror = () => { busy = false; res(false); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

// ---------- la página ----------
let RUN = null;
export function stopClase() { if (RUN) { RUN.stop(); RUN = null; } }

export function clase(view, id, hooks) {
  stopClase();
  const c = CLASES[id]; if (!c) { location.hash = '#inicio'; return; }
  const others = Object.values(CLASES).filter(x => x.id !== id);
  view.innerHTML = `<section class="sec clase">
    <a class="back" href="#t/${c.tech}">← ${esc(c.title)}</a>
    <h1>Clase con el coach</h1>
    <p class="lead">${esc(c.title)} · ${esc(c.sub)}. El coach te lo explica con su voz y te lo muestra paso a paso.</p>
    <div class="clStage"><canvas id="clC" width="${W}" height="${H}"></canvas><button class="clPlay" id="clPlay" aria-label="Reproducir la clase"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor"/></svg></button><div class="clBar"><i id="clBar"></i></div></div>
    <div class="row clCtl"><button class="btn" id="clGo">Reproducir clase</button><button class="btn alt" id="clRec">Crear reel con voz</button></div>
    <p class="vhint" id="clMsg">Subí el volumen. El reel se graba solo mientras el coach da la clase (${Math.round(c.dur)} s) y queda listo para compartir.</p>
    <div id="clOut"></div>
    <div class="clNext" id="clNext" hidden><h2>¿Te animás?</h2><p>Ahora hacela vos frente a la cámara: el coach cuenta las repeticiones y te corrige.</p>${c.practice.map(([id, n]) => `<a class="btn" href="#t/${id}">Practicar ${esc(n)}</a>`).join('')}</div>
    ${others.length ? `<h2>Más clases</h2><div class="clList">${others.map(o => `<a class="chip" href="#clase/${o.id}">${esc(o.title)}</a>`).join('')}</div>` : ''}
  </section>`;
  const cv = view.querySelector('#clC'), x = cv.getContext('2d'), draw = makeRenderer(c, hooks.ch, hooks.opts);
  const logoImg = new Image(); logoImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(LOGO.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" '));
  const fontsReady = Promise.all(['58px Anton', '700 54px Barlow', '600 44px Barlow'].map(f => document.fonts?.load(f).catch(() => {}))).catch(() => {});
  fontsReady.then(() => draw(x, 0.4, logoImg));
  const bar = view.querySelector('#clBar'), msg = view.querySelector('#clMsg'), go = view.querySelector('#clGo'), recB = view.querySelector('#clRec'), big = view.querySelector('#clPlay');

  let st = null;   // { t0, src | el, raf, rec }
  const clock = () => !st ? 0 : st.el ? st.el.currentTime : st.ac.currentTime - st.t0;
  function stop(keep) {
    if (!st) return; cancelAnimationFrame(st.raf);
    try { st.src?.stop(); } catch (e) {} try { st.el?.pause(); } catch (e) {}
    const s = st; st = null; go.textContent = 'Reproducir clase'; big.hidden = false; recB.disabled = false;
    if (s.rec && s.rec.state !== 'inactive') { if (keep) s.rec.stop(); else { s.rec.ondataavailable = null; s.rec.onstop = null; s.rec.stop(); } }
  }
  RUN = { stop: () => stop(false) };

  async function start(record) {
    stop(false); VO.stop(); await fontsReady;
    const ac = VO.unlock(); let buf = null;
    if (ac && !ac.fake) { try { buf = await VO.load(c.voice); } catch (e) {} }
    st = { ac, raf: 0 };
    let dest = null;
    if (buf && ac.state === 'running') {
      const src = ac.createBufferSource(); src.buffer = buf; src.connect(ac.destination);
      if (record) { dest = ac.createMediaStreamDestination(); src.connect(dest); }
      st.src = src; st.t0 = ac.currentTime + 0.05; src.start(st.t0);
    } else {
      // plan B (iPhone en silencio, o sin motor de audio): la voz suena con un <audio>
      const el = new Audio(`voice/${c.voice}.mp3`); el.setAttribute('playsinline', ''); st.el = el;
      try { await el.play(); } catch (e) { msg.textContent = 'No se pudo reproducir la voz: revisá el volumen y probá de nuevo.'; }
      if (record && ac && !ac.fake) { try { const n = ac.createMediaElementSource(el); n.connect(ac.destination); dest = ac.createMediaStreamDestination(); n.connect(dest); } catch (e) {} }
    }
    go.textContent = 'Detener'; big.hidden = true; recB.disabled = true; view.querySelector('#clNext').hidden = true;
    if (record) {
      const vs = cv.captureStream ? cv.captureStream(30) : null;
      if (!vs || !window.MediaRecorder) { msg.textContent = 'Este navegador no puede grabar video. Probá con Chrome o Safari actualizado.'; stop(false); return; }
      const tracks = [...vs.getVideoTracks(), ...(dest ? dest.stream.getAudioTracks() : [])];
      const type = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
      const rec = new MediaRecorder(new MediaStream(tracks), type ? { mimeType: type, videoBitsPerSecond: 5_000_000 } : {}), chunks = [];
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      rec.onstop = () => done(new Blob(chunks, { type: rec.mimeType || type || 'video/webm' }), !!dest);
      rec.start(500); st.rec = rec; msg.textContent = 'Grabando la clase… no cambies de pantalla.';
    } else msg.textContent = 'Clase en curso.';
    const loop = async () => {
      if (!st) return;
      const t = clock(); bar.style.width = Math.min(100, t / c.dur * 100) + '%';
      if (t >= c.dur) { const r = !!st.rec; stop(true); view.querySelector('#clNext').hidden = false; if (!r) msg.textContent = 'Fin de la clase. ¿La practicás?'; else msg.textContent = 'Preparando tu reel…'; return; }
      await draw(x, Math.max(0, t), logoImg);
      if (st) st.raf = requestAnimationFrame(loop);
    };
    st.raf = requestAnimationFrame(loop);
  }

  function done(blob, withVoice) {
    const ext = /mp4/.test(blob.type) ? 'mp4' : 'webm', name = `martiall-clase-${c.id}.${ext}`, url = URL.createObjectURL(blob);
    const file = new File([blob], name, { type: blob.type });
    const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
    view.querySelector('#clOut').innerHTML = `<div class="clReel"><video src="${url}" controls playsinline></video>
      <div class="row">${canShare ? '<button class="btn" id="clShare">Compartir en redes</button>' : ''}<a class="btn alt" href="${url}" download="${name}">Guardar video</a>${hooks.publish ? '<button id="clPub">Publicar en la comunidad</button>' : ''}</div></div>`;
    msg.textContent = withVoice ? 'Tu reel está listo, con la voz del coach.' : 'Tu reel está listo, pero sin voz: este navegador no dejó grabar el audio.';
    const sh = view.querySelector('#clShare'); if (sh) sh.onclick = async () => { try { await navigator.share({ files: [file], title: `Clase: ${c.title}`, text: `${c.title} con el coach de #Martiall` }); } catch (e) {} };
    const pb = view.querySelector('#clPub'); if (pb) pb.onclick = () => hooks.publish(file, { title: `Clase: ${c.title}`, disc: c.disc, kind: 'clase' });
  }

  go.onclick = () => (st ? stop(false) : start(false));
  big.onclick = () => start(false);
  recB.onclick = () => start(true);
  return RUN;
}
