// Escenarios de papel por disciplina: ring, parque de barras, dojo con tatami, bosque, zona urbana en ruinas y pista.
import { stageBack, GROUND } from './coach.js';

export const SCENE = { mt: 'ring', kb: 'ring', ca: 'park', fu: 'park', ru: 'track', ka: 'dojo', ju: 'dojo', km: 'ruins', sy: 'forest', bj: 'dojo', mm: 'cage', bx: 'ring', kf: 'temple', yo: 'studio', wr: 'mat', gr: 'mat', sb: 'dagestan' };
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
function mat(n) {
  const C = n ? { wall: '#1a2233', ban: ['#7a1f1f', '#1f3f7a', '#7a5a1f'], seat: '#232c40', seat2: '#1d2536', mat: '#1d3f8f', zone: '#c26a12', ring: '#b8901a', edge: '#0f1a33' }
    : { wall: '#2f4f86', ban: ['#d23b2e', '#2a62c9', '#e3a21a'], seat: '#3b5b92', seat2: '#33507f', mat: '#2a5bd6', zone: '#f08c1c', ring: '#f2c230', edge: '#17306f' };
  let s = rect(-800, -400, 1600, 1200, C.wall);
  for (let y = 30; y < GROUND - 20; y += 16) s += rect(-800, y, 1600, 9, y % 32 ? C.seat : C.seat2);
  [-240, -60, 120, 300].forEach((x, i) => { s += pg(`${x},-30 ${x + 50},-30 ${x + 50},20 ${x + 25},34 ${x},20`, C.ban[i % 3], 3); });
  // colchoneta de lucha: zona central azul, zona de pasividad naranja y borde
  s += rect(-900, GROUND - 4, 1800, 700, C.mat) + rect(-900, GROUND - 4, 1800, 7, C.zone) + rect(-900, GROUND + 3, 1800, 3, C.ring);
  for (const x of [-420, 420]) s += rect(x - 40, GROUND - 4, 80, 700, C.zone);
  return s + rect(-900, GROUND - 6, 1800, 3, C.edge);
}
function dagestan(n) {
  const C = n ? { sky: '#121a2e', sky2: '#1c2742', moon: '#e9e4cf', m1: '#2b3550', m2: '#232c44', m3: '#1b2338', snow: '#c9d2e4', stone: '#4a4438', stone2: '#3b362c', win: '#f2c25a', roof: '#2e2a22', grass: '#1f3324', mat: '#7a1d1d', mat2: '#1d3a7a' }
    : { sky: '#9cc7ea', sky2: '#d8ecf7', moon: '#fff6d8', m1: '#8a97ad', m2: '#6f7f96', m3: '#56667e', snow: '#ffffff', stone: '#b9a688', stone2: '#9c8a6d', win: '#3b2f22', roof: '#7a6448', grass: '#7aa35a', mat: '#c62d24', mat2: '#2457c4' };
  let s = rect(-800, -400, 1600, 1200, C.sky) + rect(-800, 40, 1600, 120, C.sky2) + `<circle cx="-150" cy="-8" r="16" fill="${C.moon}"/>`;
  // cordillera del Cáucaso con nieve en las cumbres
  const peaks = (pts, col, snow) => { s += pg(pts.map(p => p.join(',')).join(' ') + ' 900,400 -900,400', col, 0); if (snow) pts.forEach((p, i) => { if (i && i < pts.length - 1 && p[1] < pts[i - 1][1] && p[1] < pts[i + 1][1]) s += pg(`${p[0]},${p[1]} ${p[0] + 16},${p[1] + 18} ${p[0] + 5},${p[1] + 14} ${p[0] - 4},${p[1] + 20} ${p[0] - 15},${p[1] + 17}`, C.snow); }); };
  peaks([[-900, 120], [-640, 10], [-520, 60], [-360, -20], [-220, 50], [-60, -34], [90, 40], [230, -12], [380, 56], [540, 0], [700, 64], [900, 30]], C.m1, true);
  peaks([[-900, 150], [-700, 80], [-480, 120], [-300, 70], [-120, 112], [60, 76], [260, 118], [460, 74], [640, 120], [900, 96]], C.m2, false);
  // aul de piedra escalonado en la ladera
  peaks([[-900, 170], [-500, 120], [-250, 104], [-60, 132], [200, 150], [500, 160], [900, 172]], C.m3, false);
  const r = rng(5); let houses = '';
  for (let i = 0; i < 16; i++) { const x = -330 + i * 26 + r() * 8, base = 112 + Math.abs(i - 5) * 3.5 + r() * 6, w = 18 + r() * 8, h = 12 + r() * 9;
    houses += rect(x, base - h, w, h, i % 2 ? C.stone : C.stone2, 2) + rect(x - 1, base - h - 2, w + 2, 2.5, C.roof) + rect(x + w * 0.35, base - h * 0.62, 3.5, 4.5, C.win); }
  s += houses + rect(-900, GROUND - 26, 1800, 30, C.grass);
  // colchoneta de sambo roja y azul sobre la meseta
  s += rect(-900, GROUND - 4, 1800, 700, C.mat2) + rect(-300, GROUND - 4, 600, 700, C.mat) + rect(-900, GROUND - 6, 1800, 3, n ? '#0e0e14' : '#5a4632');
  return s;
}
function temple(n) {
  const C = n ? { sky: '#141a2c', sky2: '#22293f', moon: '#efe7cf', m1: '#2a3a3a', m2: '#203030', wall: '#5a1f1a', wall2: '#46160f', roof: '#7a5a1c', roof2: '#5c4214', beam: '#2a120c', stone: '#4a463e', stone2: '#3c3832', lamp: '#f2b33a' }
    : { sky: '#f3dcb8', sky2: '#fbeedb', moon: '#fff4d6', m1: '#7f9a86', m2: '#5f7d6a', wall: '#b8342a', wall2: '#9a2a22', roof: '#e0a83a', roof2: '#b8862a', beam: '#5a2a1a', stone: '#cdbfa6', stone2: '#b9aa90', lamp: '#d83a2a' };
  let s = rect(-800, -400, 1600, 1200, C.sky) + rect(-800, 30, 1600, 110, C.sky2) + `<circle cx="140" cy="-10" r="15" fill="${C.moon}"/>`;
  s += pg('-900,120 -700,40 -560,90 -420,10 -300,70 -180,-10 -40,60 90,0 220,64 360,16 520,80 700,30 900,90 900,400 -900,400', C.m1);
  s += pg('-900,140 -640,90 -480,120 -260,84 -60,118 160,92 380,124 600,96 900,130 900,400 -900,400', C.m2);
  // pagoda al fondo
  for (let i = 0; i < 5; i++) { const w = 46 - i * 7, y = 112 - i * 18; s += rect(-200 - w / 2, y - 12, w, 12, C.wall2) + pg(`${-200 - w / 2 - 10},${y - 10} ${-200 + w / 2 + 10},${y - 10} ${-200 + w / 2},${y - 18} ${-200 - w / 2},${y - 18}`, C.roof2); }
  s += rect(-202, 4, 4, 14, C.roof2);
  // muro rojo del templo con tejado dorado de aleros curvos
  s += rect(-900, 96, 1800, GROUND - 96, C.wall) + rect(-900, 96, 1800, 6, C.wall2);
  for (let x = -880; x < 900; x += 120) s += rect(x, 104, 10, GROUND - 104, C.beam);
  s += pg('-900,96 900,96 900,84 -900,84', C.roof2) + pg('-900,86 900,86 900,72 -900,72', C.roof);
  for (let x = -900; x < 900; x += 14) s += rect(x, 72, 2, 14, C.roof2);
  // puerta y faroles
  s += rect(20, 118, 70, GROUND - 118, C.beam) + rect(26, 124, 27, GROUND - 124, C.wall2) + rect(57, 124, 27, GROUND - 124, C.wall2) + rect(40, 104, 30, 10, C.roof);
  for (const x of [-120, 0, 110]) s += rect(x - 1, 102, 2, 8, C.beam) + `<ellipse cx="${x}" cy="118" rx="7" ry="9" fill="${C.lamp}"/>` + rect(x - 4, 108, 8, 2, C.beam) + rect(x - 4, 126, 8, 2, C.beam);
  // patio de losas de piedra
  s += rect(-900, GROUND - 4, 1800, 700, C.stone);
  for (let y = GROUND - 4, r = 0; y < GROUND + 240; y += 18, r++) { s += rect(-900, y, 1800, 1.5, C.stone2); for (let x = -900 + (r % 2) * 30; x < 900; x += 60) s += rect(x, y, 1.5, 18, C.stone2); }
  return s;
}
function studio(n) {
  const C = n ? { wall: '#2b2a3a', wall2: '#242333', sky: '#1d2550', sky2: '#3a3f78', sun: '#f3e3b0', win: '#4a3a2c', floor: '#5a4330', floor2: '#4d3928', mat: '#3f8f86', pot: '#7a4a32', leaf: '#2f6a4a', leaf2: '#245a3c' }
    : { wall: '#f4ece0', wall2: '#ebe0cf', sky: '#ffd9a8', sky2: '#ffb38a', sun: '#fff3c9', win: '#b88a5a', floor: '#d9b48a', floor2: '#c9a074', mat: '#2a9d8f', pot: '#c0714a', leaf: '#5f9e6e', leaf2: '#3f7f55' };
  let s = rect(-800, -400, 1600, 1200, C.wall) + rect(-800, 150, 1600, GROUND - 150, C.wall2);
  // ventanal con el amanecer
  for (const x0 of [-260, -40, 180]) { s += rect(x0, -10, 150, 150, C.win) + rect(x0 + 6, -4, 138, 138, C.sky) + rect(x0 + 6, 70, 138, 64, C.sky2);
    s += `<circle cx="${x0 + 75}" cy="78" r="${x0 === -40 ? 26 : 0}" fill="${C.sun}"/>` + rect(x0 + 72, -4, 6, 138, C.win) + rect(x0 + 6, 62, 138, 5, C.win); }
  // plantas en macetas
  for (const [x, h] of [[-330, 70], [330, 90], [-140, 50]]) { s += pg(`${x - 14},${GROUND - 4} ${x + 14},${GROUND - 4} ${x + 10},${GROUND - 30} ${x - 10},${GROUND - 30}`, C.pot);
    for (let i = 0; i < 5; i++) { const a = -1.9 + i * 0.45, lx = x + Math.cos(a) * h * 0.5, ly = GROUND - 30 + Math.sin(a) * h; s += pg(`${x},${GROUND - 30} ${f1(lx - 6)},${f1(ly + 10)} ${f1(lx)},${f1(ly)} ${f1(lx + 6)},${f1(ly + 10)}`, i % 2 ? C.leaf : C.leaf2); } }
  // piso de madera y colchoneta
  s += rect(-900, GROUND - 4, 1800, 700, C.floor);
  for (let y = GROUND + 8; y < GROUND + 260; y += 16) s += rect(-900, y, 1800, 1.4, C.floor2);
  for (let i = 0; i < 40; i++) s += rect(-900 + i * 47 + (i % 3) * 13, GROUND - 4 + (i % 5) * 16, 1.4, 16, C.floor2);
  return s + pg(`-170,${GROUND - 1} 170,${GROUND - 1} 200,${GROUND + 18} -200,${GROUND + 18}`, C.mat);
}
export function sceneBack(theme, scene) {
  const n = theme === 'night';
  return scene === 'park' ? park(n) : scene === 'dojo' ? dojo(n) : scene === 'forest' ? forest(n) : scene === 'ruins' ? ruins(n) : scene === 'track' ? track(n) : scene === 'cage' ? cage(n) : scene === 'mat' ? mat(n) : scene === 'dagestan' ? dagestan(n) : scene === 'temple' ? temple(n) : scene === 'studio' ? studio(n) : stageBack(theme);
}
export const LOGO = '<svg viewBox="0 0 64 64" aria-hidden="true"><polygon points="32,1.5 59,17 59,47 32,62.5 5,47 5,17" fill="#d9302a"/><polygon points="32,1.5 59,17 32,32" fill="#f15b44"/><polygon points="59,17 59,47 32,32" fill="#c4271f"/><polygon points="5,47 32,62.5 32,32" fill="#a8201b"/><polygon points="5,17 32,1.5 32,32" fill="#e23a2f"/><polygon points="17.968,22.08 19.312,17.04 23.68,17.04 25.024,22.08" fill="#ffd36b"/><polygon points="17.968,22.08 25.024,22.08 25.024,27.54 17.968,27.54" fill="#f5b82e"/><polygon points="22.672,22.08 25.024,22.08 25.024,27.54 23.344,27.54" fill="#d99400"/><polygon points="25.192,19.98 26.536,14.94 30.904,14.94 32.248,19.98" fill="#ffd36b"/><polygon points="25.192,19.98 32.248,19.98 32.248,27.54 25.192,27.54" fill="#f5b82e"/><polygon points="29.896,19.98 32.248,19.98 32.248,27.54 30.568,27.54" fill="#d99400"/><polygon points="32.416,20.652 33.76,15.612 38.128,15.612 39.472,20.652" fill="#ffd36b"/><polygon points="32.416,20.652 39.472,20.652 39.472,27.54 32.416,27.54" fill="#f5b82e"/><polygon points="37.12,20.652 39.472,20.652 39.472,27.54 37.792,27.54" fill="#d99400"/><polygon points="39.64,22.5 40.984,17.46 45.352,17.46 46.696,22.5" fill="#ffd36b"/><polygon points="39.64,22.5 46.696,22.5 46.696,27.54 39.64,27.54" fill="#f5b82e"/><polygon points="44.344,22.5 46.696,22.5 46.696,27.54 45.016,27.54" fill="#d99400"/><polygon points="17.968,27.54 46.864,27.54 46.528,33.84 18.64,33.84" fill="#d99400"/><polygon points="24.436,27.54 25.948,27.54 25.192,32.16" fill="#b47700"/><polygon points="31.66,27.54 33.172,27.54 32.416,32.16" fill="#b47700"/><polygon points="38.884,27.54 40.396,27.54 39.64,32.16" fill="#b47700"/><polygon points="16.96,33.42 47.2,32.16 47.62,40.14 44.26,45.6 20.32,45.6 16.54,40.14" fill="#d99400"/><polygon points="32.08,38.46 47.2,32.16 47.62,40.14 44.26,45.6" fill="#b47700"/><polygon points="14.44,29.64 21.58,27.12 36.7,30.9 39.22,35.1 35.44,38.88 18.64,37.62 14.02,33.84" fill="#f5b82e"/><polygon points="14.44,29.64 21.58,27.12 36.7,30.9 28.72,33 15.28,32.58" fill="#ffd36b"/><polygon points="28.72,33 36.7,30.9 39.22,35.1 35.44,38.88" fill="#d99400"/><polygon points="20.32,45.6 44.26,45.6 43.42,52.74 21.16,52.74" fill="#f6f1e6"/><polygon points="25.36,45.6 29.14,45.6 26.62,52.74 22.84,52.74" fill="#d9d1c0"/><polygon points="34.6,45.6 38.38,45.6 35.86,52.74 32.08,52.74" fill="#d9d1c0"/></svg>';
