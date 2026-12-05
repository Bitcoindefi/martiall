// Escenarios de papel por disciplina: ring, parque de barras, dojo con tatami, bosque, zona urbana en ruinas y pista.
import { stageBack, GROUND } from './coach.js';

export const SCENE = { mt: 'ring', kb: 'ring', ca: 'park', fu: 'park', ru: 'track', ka: 'dojo', ju: 'dojo', km: 'ruins', sy: 'forest', bj: 'dojo', mm: 'cage' };
const f1 = n => Math.round(n * 10) / 10;
const pg = (pts, col, sh) => (sh ? `<polygon points="${pts}" fill="rgba(30,10,20,.18)" transform="translate(0 ${sh})"/>` : '') + `<polygon points="${pts}" fill="${col}"/>`;
const rect = (x, y, w, h, col, sh) => pg(`${x},${y} ${x + w},${y} ${x + w},${y + h} ${x},${y + h}`, col, sh);
const rng = seed => { let s = seed; return () => (s = s * 16807 % 2147483647) / 2147483647; };
const floor = (c1, c2) => rect(-900, GROUND - 4, 1800, 700, c1) + rect(-900, GROUND - 6, 1800, 6, c2);

function park(n) {
  const C = n ? { sky: '#1d2a4a', sun: '#f4e7b0', h1: '#26453a', h2: '#1d382f', tree: '#24503a', floor: '#2a2c36', edge: '#3a3d4a', steel: '#9aa3b5' } : { sky: '#8fd1f0', sun: '#ffd36b', h1: '#7cc576', h2: '#5fae5c', tree: '#3f8f4e', floor: '#3a3d4a', edge: '#55596a', steel: '#2d3240' };
  const r = rng(3); let clouds = '';
  for (let i = 0; i < 4; i++) { const x = -260 + i * 170 + r() * 40, y = -10 + r() * 30; clouds += pg(`${f1(x)},${f1(y + 10)} ${f1(x + 20)},${f1(y - 4)} ${f1(x + 46)},${f1(y - 2)} ${f1(x + 64)},${f1(y + 10)}`, n ? '#2b3a60' : '#ffffff', 3); }
  let trees = ''; for (let i = 0; i < 9; i++) { const x = -380 + i * 95, y = 150; trees += pg(`${x},${y} ${x + 18},${y - 52} ${x + 36},${y}`, C.tree, 3); }
  const post = (x, top) => rect(x - 3, top, 6, GROUND - top, C.steel, 0);
  return rect(-800, -400, 1600, 1200, C.sky) + `<circle cx="120" cy="10" r="22" fill="${C.sun}"/>` + clouds +
    pg('-800,160 -500,100 -300,130 -100,95 120,135 320,100 520,128 800,160 800,400 -800,400', C.h1, 5) + trees +
    pg('-800,176 -420,150 -160,168 120,150 420,170 800,176 800,400 -800,400', C.h2, 5) +
    post(-178, 30) + post(-112, 30) + rect(-182, 30, 74, 5, C.steel) + post(-80, 70) + rect(-112, 70, 36, 4, C.steel) +
    post(100, 128) + post(160, 128) + rect(96, 126, 30, 4, C.steel) + rect(134, 126, 30, 4, C.steel) + floor(C.floor, C.edge) +
    rect(-900, GROUND + 18, 1800, 2, n ? '#33364a' : '#4b4f60');
}
function dojo(n) {
  const C = n ? { wall: '#3a3226', grid: '#2c261d', beam: '#2a1a10', mat: '#6e6a44', mat2: '#5e5a38', edge: '#1d2b20', scroll: '#d9cfb8' } : { wall: '#efe3c4', grid: '#d6c49c', beam: '#6b4428', mat: '#cfc37f', mat2: '#bdb26c', edge: '#2f4a32', scroll: '#fbf6ea' };
  let s = rect(-800, -400, 1600, 1200, C.wall);
  for (let x = -800; x < 800; x += 22) s += rect(x, -40, 1.2, 180, C.grid);
  for (let y = -30; y < 140; y += 26) s += rect(-800, y, 1600, 1.2, C.grid);
  for (let x = -770; x < 800; x += 110) s += rect(x, -60, 7, GROUND, C.beam);
  s += rect(-800, 12, 1600, 7, C.beam) + rect(-800, 140, 1600, 8, C.beam);
  s += rect(-150, 26, 40, 96, C.scroll, 3) + rect(-153, 24, 46, 4, C.beam) + rect(-153, 120, 46, 4, C.beam) + `<circle cx="-130" cy="58" r="10" fill="#c8211b"/>`;
  s += rect(-900, GROUND - 4, 1800, 700, C.mat);
  for (let x = -900; x < 900; x += 120) s += rect(x, GROUND - 4, 60, 700, C.mat2);
  for (let x = -900; x < 900; x += 60) s += rect(x, GROUND - 4, 2, 700, C.edge);
  return s + rect(-900, GROUND - 6, 1800, 4, C.edge) + rect(-900, GROUND + 22, 1800, 3, C.edge);
}
function forest(n) {
  const C = n ? { sky: '#16241e', mist: 'rgba(120,160,140,.12)', t: ['#24423a', '#1b3530', '#122822'], ground: '#2c2318', leaf: '#3d2f1e' } : { sky: '#d6e8d9', mist: 'rgba(255,255,255,.35)', t: ['#7aa486', '#4f7f61', '#2f5c45'], ground: '#6b5236', leaf: '#8a6a3f' };
  let s = rect(-800, -400, 1600, 1200, C.sky); const r = rng(11);
  C.t.forEach((col, d) => {
    const base = 120 + d * 30, h = 70 + d * 25, step = 70 - d * 12;
    for (let x = -420 + d * 20; x < 420; x += step + r() * 20) {
      const w = 26 + d * 8 + r() * 10, hh = h + r() * 30;
      s += pg(`${f1(x)},${base} ${f1(x + w / 2)},${f1(base - hh)} ${f1(x + w)},${base}`, col, d ? 3 : 0) + pg(`${f1(x - 4)},${f1(base - hh * 0.35)} ${f1(x + w / 2)},${f1(base - hh * 0.95)} ${f1(x + w + 4)},${f1(base - hh * 0.35)}`, col);
    }
    s += rect(-800, base - 10, 1600, 14, C.mist);
  });
  s += floor(C.ground, n ? '#3a2f20' : '#7d6142');
  for (let i = 0; i < 26; i++) { const x = -420 + r() * 840, y = GROUND + 4 + r() * 100; s += pg(`${f1(x)},${f1(y)} ${f1(x + 6)},${f1(y + 3)} ${f1(x + 1)},${f1(y + 6)}`, C.leaf); }
  return s;
}
function ruins(n) {
  const C = n ? { sky: '#1e1b20', far: '#2b272c', wall: '#3a3438', wall2: '#2f2a2e', bag: '#5a503c', bag2: '#4a4230', ground: '#262226', smoke: 'rgba(160,150,140,.10)' } : { sky: '#d8c6ad', far: '#9d8f80', wall: '#a49686', wall2: '#8c7f71', bag: '#b8a174', bag2: '#9c875e', ground: '#5a5249', smoke: 'rgba(90,80,70,.18)' };
  let s = rect(-800, -400, 1600, 1200, C.sky);
  s += `<circle cx="-60" cy="-10" r="40" fill="${C.smoke}"/><circle cx="-30" cy="-40" r="30" fill="${C.smoke}"/><circle cx="10" cy="-70" r="24" fill="${C.smoke}"/>`;
  s += pg('-800,170 -800,60 -700,60 -700,20 -620,20 -600,80 -520,80 -520,40 -470,30 -440,90 -340,90 -340,10 -280,0 -250,60 -180,60 -180,30 -100,40 -90,100 0,100 0,50 80,40 90,90 180,90 180,20 230,20 260,70 330,70 340,30 420,30 430,90 520,90 520,40 600,30 620,80 800,80 800,170', C.far, 4);
  s += pg('-200,190 -200,70 -170,60 -150,90 -120,75 -110,110 -60,110 -60,190', C.wall, 5) + rect(-180, 120, 20, 22, C.sky) + rect(-150, 150, 18, 16, C.sky);
  for (let i = 0; i < 4; i++) s += rect(-190 + i * 16, 60 - i * 3, 2, 26, '#5b5048');
  const bag = (x, y) => pg(`${x},${y} ${x + 4},${y - 9} ${x + 30},${y - 10} ${x + 34},${y} ${x + 30},${y + 3} ${x + 4},${y + 3}`, C.bag, 2) + rect(x + 6, y - 6, 22, 2, C.bag2);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) s += bag(100 + i * 32 + row * 16, GROUND - 6 - row * 12);
  s += floor(C.ground, n ? '#322d31' : '#6c6359');
  const r = rng(5); for (let i = 0; i < 24; i++) { const x = -420 + r() * 840, y = GROUND + 4 + r() * 100, k = 3 + r() * 6; s += pg(`${f1(x)},${f1(y)} ${f1(x + k)},${f1(y - k * 0.6)} ${f1(x + k * 1.6)},${f1(y + k * 0.3)}`, n ? '#3a3438' : '#7a7066'); }
  return s;
}
function track(n) {
  const C = n ? { sky: '#18223a', stand: '#2a3048', seat: ['#7a2a2a', '#2a3f7a', '#7a6a2a'], grass: '#1f3d26', run: '#6b2a20', line: '#c9c2bd' } : { sky: '#9ad0f2', stand: '#e6e8ef', seat: ['#d9302a', '#2453c9', '#f5b82e'], grass: '#5aa25a', run: '#c8452f', line: '#fff' };
  let s = rect(-800, -400, 1600, 1200, C.sky) + rect(-800, 40, 1600, 120, C.stand, 4);
  for (let row = 0; row < 5; row++) for (let x = -800; x < 800; x += 14) s += rect(x + (row % 2) * 7, 50 + row * 20, 9, 8, C.seat[(row + Math.floor(x / 14)) % 3]);
  s += rect(-800, 150, 1600, 40, C.grass) + floor(C.run, C.line);
  for (let i = 1; i < 6; i++) s += rect(-900, GROUND - 4 + i * 22, 1800, 2, C.line);
  return s;
}
function cage(n) {
  const C = n ? { bg: '#0c0b10', glow: 'rgba(255,240,200,.07)', crowd: '#17151d', fence: '#5b6170', post: '#16151b', pad: '#a8201b', mat: '#cfd2da', mat2: '#bfc3cc', edge: '#16151b', logo: 'rgba(168,32,27,.35)' }
    : { bg: '#1b1a22', glow: 'rgba(255,240,200,.16)', crowd: '#25232d', fence: '#8a90a0', post: '#1d1c24', pad: '#c4271f', mat: '#ecedf1', mat2: '#dcdee5', edge: '#1d1c24', logo: 'rgba(196,39,31,.32)' };
  let s = rect(-800, -400, 1600, 1200, C.bg);
  for (const x of [-180, 0, 180]) s += pg(`${x - 20},-60 ${x + 20},-60 ${x + 120},${GROUND} ${x - 120},${GROUND}`, C.glow);
  const r = rng(7); for (let i = 0; i < 70; i++) { const x = -420 + r() * 840, y = 40 + r() * 60; s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(5 + r() * 4)}" fill="${C.crowd}"/>`; }
  // reja de la jaula: rombos de alambre entre postes acolchados
  let w = ''; for (let x = -460; x < 460; x += 16) { w += `<line x1="${x}" y1="0" x2="${x + 90}" y2="${GROUND - 6}" stroke="${C.fence}" stroke-width=".9" opacity=".55"/><line x1="${x + 90}" y1="0" x2="${x}" y2="${GROUND - 6}" stroke="${C.fence}" stroke-width=".9" opacity=".55"/>`; }
  s += w + rect(-800, -4, 1600, 6, C.post);
  for (const x of [-250, -90, 90, 250]) s += rect(x - 6, -4, 12, GROUND, C.post) + rect(x - 7, 60, 14, 50, C.pad);
  s += rect(-900, GROUND - 4, 1800, 700, C.mat) + `<ellipse cx="0" cy="${GROUND + 30}" rx="150" ry="22" fill="${C.logo}"/>`;
  for (let x = -900; x < 900; x += 140) s += rect(x, GROUND - 4, 70, 700, C.mat2);
  return s + rect(-900, GROUND - 6, 1800, 4, C.edge);
}
export function sceneBack(theme, scene) {
  const n = theme === 'night';
  return scene === 'park' ? park(n) : scene === 'dojo' ? dojo(n) : scene === 'forest' ? forest(n) : scene === 'ruins' ? ruins(n) : scene === 'track' ? track(n) : scene === 'cage' ? cage(n) : stageBack(theme);
}
export const LOGO = '<svg viewBox="0 0 64 64" aria-hidden="true"><polygon points="32,1.5 59,17 59,47 32,62.5 5,47 5,17" fill="#d9302a"/><polygon points="32,1.5 59,17 32,32" fill="#f15b44"/><polygon points="59,17 59,47 32,32" fill="#c4271f"/><polygon points="5,47 32,62.5 32,32" fill="#a8201b"/><polygon points="5,17 32,1.5 32,32" fill="#e23a2f"/><polygon points="17.968,22.08 19.312,17.04 23.68,17.04 25.024,22.08" fill="#ffd36b"/><polygon points="17.968,22.08 25.024,22.08 25.024,27.54 17.968,27.54" fill="#f5b82e"/><polygon points="22.672,22.08 25.024,22.08 25.024,27.54 23.344,27.54" fill="#d99400"/><polygon points="25.192,19.98 26.536,14.94 30.904,14.94 32.248,19.98" fill="#ffd36b"/><polygon points="25.192,19.98 32.248,19.98 32.248,27.54 25.192,27.54" fill="#f5b82e"/><polygon points="29.896,19.98 32.248,19.98 32.248,27.54 30.568,27.54" fill="#d99400"/><polygon points="32.416,20.652 33.76,15.612 38.128,15.612 39.472,20.652" fill="#ffd36b"/><polygon points="32.416,20.652 39.472,20.652 39.472,27.54 32.416,27.54" fill="#f5b82e"/><polygon points="37.12,20.652 39.472,20.652 39.472,27.54 37.792,27.54" fill="#d99400"/><polygon points="39.64,22.5 40.984,17.46 45.352,17.46 46.696,22.5" fill="#ffd36b"/><polygon points="39.64,22.5 46.696,22.5 46.696,27.54 39.64,27.54" fill="#f5b82e"/><polygon points="44.344,22.5 46.696,22.5 46.696,27.54 45.016,27.54" fill="#d99400"/><polygon points="17.968,27.54 46.864,27.54 46.528,33.84 18.64,33.84" fill="#d99400"/><polygon points="24.436,27.54 25.948,27.54 25.192,32.16" fill="#b47700"/><polygon points="31.66,27.54 33.172,27.54 32.416,32.16" fill="#b47700"/><polygon points="38.884,27.54 40.396,27.54 39.64,32.16" fill="#b47700"/><polygon points="16.96,33.42 47.2,32.16 47.62,40.14 44.26,45.6 20.32,45.6 16.54,40.14" fill="#d99400"/><polygon points="32.08,38.46 47.2,32.16 47.62,40.14 44.26,45.6" fill="#b47700"/><polygon points="14.44,29.64 21.58,27.12 36.7,30.9 39.22,35.1 35.44,38.88 18.64,37.62 14.02,33.84" fill="#f5b82e"/><polygon points="14.44,29.64 21.58,27.12 36.7,30.9 28.72,33 15.28,32.58" fill="#ffd36b"/><polygon points="28.72,33 36.7,30.9 39.22,35.1 35.44,38.88" fill="#d99400"/><polygon points="20.32,45.6 44.26,45.6 43.42,52.74 21.16,52.74" fill="#f6f1e6"/><polygon points="25.36,45.6 29.14,45.6 26.62,52.74 22.84,52.74" fill="#d9d1c0"/><polygon points="34.6,45.6 38.38,45.6 35.86,52.74 32.08,52.74" fill="#d9d1c0"/></svg>';
