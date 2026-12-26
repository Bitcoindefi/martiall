// Modo Versus: dos amigos, cada uno con su teléfono, y la pantalla dividida: de un lado vos y del otro tu amigo. A cada uno le caen los mismos golpes por su pista, al ritmo de la música, y gana quien suma más puntos.
// Las reglas están en versus-motor.js y la conexión en sala.js; acá van las pantallas, el dibujo de las dos pistas y la música.
import * as TR from './track.js';
import * as VO from './voice.js';
import { M } from './moves.js';
import './moves2.js';
import { LAG } from './pelea-motor.js';
import { crearGestos } from './pelea-gestos.js';
import { estilos as estilosPelea, audio, corto, foto } from './pelea.js';
import { abrirSala, nuevoCodigo, limpiaCodigo } from './sala.js';
import { crearVersus, azarDe, carrilDe, tecnicasDe, peorTecnica, NIVELES, INTRO } from './versus-motor.js';

const KEY = 'mt-versus',
  TAU = Math.PI * 2;
const COLOR = ['#19d3c5', '#ff2a6d'],
  TINTA = '#07040d',
  VIOLETA = '#1a0f33',
  AMARILLO = '#ffd23f';
const CARRIL = { izq: '#ffd23f', der: '#ff7a2f', medio: '#a05cff' },
  NOTA = { p: ['¡Perfecto!', '#00e5ff'], b: ['Bien', '#ffd23f'], o: ['OK', '#ff9a3d'], f: ['Fallo', '#ff2a6d'] };
const ESPERA = 1.5; // segundos sin verte antes de frenar la canción
const MIO = 0.6; // tu mitad es un poco más ancha: es la que mirás de lejos
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.codePointAt(0)};`);
const ajuste = () => {
  try {
    return JSON.parse(localStorage.getItem('rdp') || '{}').set || {};
  } catch (e) {
    return {};
  }
};
function lee() {
  let d = {};
  try {
    d = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch (e) {
    d = {};
  }
  return { nombre: typeof d.nombre === 'string' ? d.nombre.slice(0, 12) : '', zurdo: d.zurdo === true, nivel: NIVELES[d.nivel] ? d.nivel : 'facil' };
}
const guarda = d => {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch (e) {
    /* sin lugar o en privado: se juega igual */
  }
};

const CSS = `
.pl.vs .escena{position:absolute;inset:0;width:100%;height:100%;display:block}
.pl.vs .hud{background:linear-gradient(#1a0f33e6 50%,#1a0f3300);grid-template-columns:1fr minmax(120px,30%) 1fr;pointer-events:none}
.pl.vs .pts{font:400 clamp(30px,8.5vmin,58px)/1 Anton,sans-serif;-webkit-text-stroke:5px var(--ink);paint-order:stroke fill;font-variant-numeric:tabular-nums}
.pl.vs .who:first-child .pts{color:var(--tq)}.pl.vs .who.r .pts{color:var(--rs)}
.pl.vs .soga{height:22px;border-radius:8px;border:3px solid var(--ink);box-shadow:3px 3px 0 var(--ink),0 0 0 2px #fff;background:var(--rs);position:relative;overflow:hidden}
.pl.vs .soga i{position:absolute;inset:0;background:var(--tq);transform-origin:left;transform:scaleX(.5);transition:transform .35s ease-out;border-right:4px solid #fff}
.pl.vs .mid{min-width:0}.pl.vs .mid span{display:block;font-size:24px;margin-top:9px}.pl.vs .mid.doble span{color:var(--am)}
.pl.vs .viene{position:absolute;left:50%;top:calc(88px + env(safe-area-inset-top));transform:translateX(-50%);font:400 clamp(30px,10vmin,72px)/1 Anton,sans-serif;-webkit-text-stroke:6px var(--ink);paint-order:stroke fill;text-shadow:4px 4px 0 var(--ink);white-space:nowrap;pointer-events:none;text-transform:uppercase}
.pl.vs .viene:empty{display:none}
.pl.vs.pre .viene{display:none}.pl.vs .ko{text-align:center;overflow-wrap:anywhere}.pl.vs .ko.chico{font-size:clamp(50px,14vmin,130px)}.pl.vs.fuera .hud{display:none}.pl.vs .cuentas+.fila>*{flex:1 1 28%}.pl.vs .top2{left:50%;right:auto;transform:translateX(-50%)}
.pl.vs .top2 [hidden]{display:none}.pl.vs .demo{position:absolute;left:10px;bottom:calc(12px + env(safe-area-inset-bottom));padding:6px 12px;border-radius:99px;background:var(--am);color:var(--ink);font:700 15px/1.2 "Barlow Condensed",sans-serif;letter-spacing:.05em;text-transform:uppercase}.pl.vs .demo[hidden]{display:none}
.pl.vs .duo{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.pl.vs .duo>div{display:grid;gap:8px;align-content:start;background:#2b1a55;border-top:6px solid var(--c);border-radius:14px;padding:10px}
.pl.vs label{display:grid;gap:4px;font-size:14px;font-weight:600;color:#cfc8d8}
.pl.vs input{font:700 22px/1.2 "Barlow Condensed",sans-serif;color:#fff;background:#1a0f33;border:2.5px solid var(--ink);border-radius:10px;padding:8px 10px;min-height:46px;width:100%;box-sizing:border-box;user-select:text;-webkit-user-select:text}
.pl.vs input:focus-visible{outline:3px solid var(--am);outline-offset:1px}
.pl.vs .niv{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.pl.vs .niv button{display:grid;gap:3px;align-content:start;text-align:left;font:700 21px/1.1 "Barlow Condensed",sans-serif;padding:10px}.pl.vs .niv small{font:500 13px/1.25 Barlow,sans-serif;color:#cfc8d8}
.pl.vs .ficha{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:end}.pl.vs .codigo{font:400 clamp(44px,14vmin,72px)/1 Anton,sans-serif;letter-spacing:.06em;color:var(--am);text-align:center;background:#2b1a55;border-radius:14px;padding:16px 8px;user-select:text;-webkit-user-select:text}
.pl.vs .niv button[aria-pressed=true]{background:var(--am);color:var(--ink)}.pl.vs .niv button[aria-pressed=true] small{color:var(--ink)}
.pl.vs .cuentas b.n{font:700 22px/1.1 "Barlow Condensed",sans-serif;overflow:hidden;text-overflow:ellipsis}.pl.vs .cuentas b.t{font:400 clamp(34px,10vmin,54px)/1 Anton,sans-serif;color:var(--c)}.pl.vs .cuentas .gano{outline:4px solid var(--am)}
.pl.vs .cuentas dl{margin:0;display:grid;grid-template-columns:1fr auto;gap:3px 8px;font-size:15px;color:#d9d3df}.pl.vs .cuentas dd{margin:0;font-weight:700;color:#fff}
.pl.vs .cuentas p{font-size:14px}
@media (max-height:480px){.pl.vs .capa{padding-top:calc(12px + env(safe-area-inset-top))}.pl.vs.pre .caja{gap:9px}.pl.vs.pre h2{font-size:28px}.pl.vs .cuentas dl{grid-template-columns:1fr auto 1fr auto;column-gap:10px}.pl.vs .ko.chico{font-size:64px}.pl.vs .hud{padding-top:calc(6px + env(safe-area-inset-top))}.pl.vs .viene{top:calc(62px + env(safe-area-inset-top));font-size:34px}.pl.vs .caja{width:min(100%,720px)}}
@media (orientation:portrait){.pl.vs .viene{top:calc(112px + env(safe-area-inset-top))}.pl.vs .hud{grid-template-columns:1fr minmax(96px,26%) 1fr}}
`;
const HTML = `
<canvas class="escena" id="vsCv" aria-hidden="true"></canvas>
<div class="hud"><div class="who"><span id="vsN0"></span><div class="pts" id="vsP0">0</div></div>
  <div class="mid" id="vsMid"><div class="soga"><i id="vsSoga"></i></div><span id="vsT"></span></div>
  <div class="who r"><span id="vsN1"></span><div class="pts" id="vsP1">0</div></div></div>
<div class="viene" id="vsViene" role="status" aria-live="off"></div>
<div class="ko chico" id="vsKo" hidden><span></span></div>
<div class="demo" id="vsDemo" hidden>Demo</div>
<div class="top2"><button id="vsPausa" hidden>Pausa</button><button id="vsSalir" aria-label="Salir del versus">Salir</button></div>
<div class="capa" id="vsCapa"><div class="caja" id="vsCaja"></div></div>
<video id="vsVid" playsinline muted hidden></video>`;
let puesto = false;
function estilos() {
  estilosPelea();
  if (puesto) return;
  puesto = true;
  const s = document.createElement('style');
  s.textContent = CSS;
  document.head.appendChild(s);
}

// ---------- música ----------
// Una base de batería y bajo sintetizada sobre los mismos pulsos que las notas. suena(t) agenda lo que entra en la próxima décima de segundo, así queda clavada aunque un cuadro llegue tarde.
const BAJO = [55, 55, 65.4, 49];
function crearMusica(AC, beat, total) {
  let prox = 0,
    sal = null,
    ruido = null;
  if (AC) {
    sal = AC.createGain();
    sal.gain.value = 0.5;
    sal.connect(AC.destination);
    const n = Math.floor(AC.sampleRate * 0.2),
      b = AC.createBuffer(1, n, AC.sampleRate),
      a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
    ruido = b;
  }
  const sobre = (v, t, d) => {
    const g = AC.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    g.connect(sal);
    return g;
  };
  const tono = (tipo, f, f2, v, t, d) => {
    const o = AC.createOscillator();
    o.type = tipo;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f2, t + d);
    o.connect(sobre(v, t, d));
    o.start(t);
    o.stop(t + d + 0.02);
  };
  const golpe = (v, t, d, tipo, f) => {
    const s = AC.createBufferSource(),
      q = AC.createBiquadFilter();
    s.buffer = ruido;
    q.type = tipo;
    q.frequency.value = f;
    s.connect(q).connect(sobre(v, t, d));
    s.start(t);
    s.stop(t + d + 0.02);
  };
  function medio(i, t, final) {
    // i cuenta medios pulsos
    const p = i / 2,
      c = p % 4;
    if (p < INTRO) {
      if (Number.isInteger(p)) golpe(p >= INTRO - 4 ? 0.7 : 0.35, t, 0.05, 'highpass', 5000);
      return;
    }
    golpe(Number.isInteger(p) ? 0.16 : 0.26, t, 0.05, 'highpass', 7000);
    if (c === 0 || c === 2 || (final && c === 2.5)) tono('sine', 130, 42, 0.95, t, 0.24);
    if (c === 1 || c === 3) {
      golpe(0.55, t, 0.16, 'bandpass', 1900);
      tono('triangle', 210, 120, 0.3, t, 0.1);
    }
    if (c !== 1 && c !== 3) {
      const f = BAJO[Math.floor(p / 4) % 4] * (final ? 2 : 1);
      tono('sawtooth', f, f * 0.98, 0.16, t, beat * 0.42);
    }
  }
  return {
    suena(t, final) {
      if (!sal) return;
      while (prox / 2 < total && (prox * beat) / 2 <= t + 0.1) {
        const falta = (prox * beat) / 2 - t;
        if (falta > -0.05) medio(prox, AC.currentTime + Math.max(0, falta), final);
        prox++;
      }
    },
    corta() {
      if (sal)
        try {
          sal.gain.setTargetAtTime(0.0001, AC.currentTime, 0.1);
        } catch (e) {
          /* el audio ya se cerró */
        }
    }
  };
}

// ---------- dibujo ----------
const fotos = new Map();
function imagen(id) {
  let i = fotos.get(id);
  if (!i) {
    i = new Image();
    i.src = foto(id);
    fotos.set(id, i);
  }
  return i.complete && i.naturalWidth ? i : null;
}
const LEJOS = 2.3;
// la pista en perspectiva: z = 0 es la línea donde se pega y z = 1 el fondo
function pista(x, w, h, carriles) {
  const cx = x + w / 2,
    yG = h * (h > w ? 0.8 : 0.74),
    yF = h * 0.02,
    ancho = Math.min(w * 0.94, h * 0.95),
    paso = ancho / carriles.length;
  const esc1 = z => 1 / (1 + LEJOS * z);
  return {
    cx,
    yG,
    ancho,
    paso,
    r: Math.min(paso * 0.43, h * 0.13),
    esc: esc1,
    y: z => yF + (yG - yF) * esc1(z),
    lado: (u, z) => cx + u * ancho * esc1(z),
    x: (c, z) => cx + ((carriles.indexOf(c) + 0.5) / carriles.length - 0.5) * ancho * esc1(z)
  };
}
function texto(c, t, x, y, px, color, fuente = 'Anton') {
  c.font = `${fuente === 'Anton' ? 400 : 700} ${Math.round(px)}px ${fuente === 'Anton' ? 'Anton' : '"Barlow Condensed"'},sans-serif`;
  c.lineJoin = 'round';
  c.lineWidth = Math.max(3, px * 0.16);
  c.strokeStyle = TINTA;
  c.strokeText(t, x, y);
  c.fillStyle = color;
  c.fillText(t, x, y);
}
function disco(c, x, y, r, relleno, borde, grueso) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  if (relleno) {
    c.fillStyle = relleno;
    c.fill();
  }
  c.lineWidth = grueso + 4;
  c.strokeStyle = TINTA;
  c.stroke();
  c.lineWidth = grueso;
  c.strokeStyle = borde;
  c.stroke();
}
function ficha(c, [x, y, r], { id, doble }, color, al) {
  if (al <= 0.01) return;
  c.save();
  c.globalAlpha = al;
  disco(c, x, y, r, color, doble ? AMARILLO : '#fff', Math.max(2, r * 0.09));
  const f = imagen(id);
  if (f) {
    c.save();
    c.beginPath();
    c.arc(x, y, r * 0.95, 0, TAU);
    c.clip();
    c.drawImage(f, x - r * 1.12, y - r * 1.12, r * 2.24, r * 2.24);
    c.restore();
  }
  if (r > 18) {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    texto(c, corto(id).toUpperCase(), x, y + r * 0.8, r * 0.46, '#fff', 'BC');
  }
  c.restore();
}
function dibujaPista(c, G, D) {
  const { carriles, E, ver, color, luz } = D,
    borde = (u, z) => [G.lado(u, z), G.y(z)],
    z0 = -0.12;
  const trapecio = (a, b) => {
    c.beginPath();
    c.moveTo(...borde(a, z0));
    c.lineTo(...borde(a, 1));
    c.lineTo(...borde(b, 1));
    c.lineTo(...borde(b, z0));
    c.closePath();
  };
  const fondo = c.createLinearGradient(0, G.y(1), 0, G.y(0));
  fondo.addColorStop(0, VIOLETA + '00');
  fondo.addColorStop(0.35, VIOLETA + 'a8');
  fondo.addColorStop(1, VIOLETA + 'd9');
  trapecio(-0.5, 0.5);
  c.fillStyle = fondo;
  c.fill();
  carriles.forEach((k, i) => {
    const al = luz[k] || 0;
    if (al > 0.02) {
      trapecio(i / carriles.length - 0.5, (i + 1) / carriles.length - 0.5);
      c.globalAlpha = al * 0.4;
      c.fillStyle = CARRIL[k];
      c.fill();
      c.globalAlpha = 1;
    }
  });
  // las rayas del compás corren hacia la persona, al mismo paso que las notas
  for (let p = Math.ceil(E.t / E.beat); p * E.beat - E.t < ver; p++) {
    const z = (p * E.beat - E.t) / ver,
      fuerte = p % 4 === 0;
    c.strokeStyle = '#ffffff';
    c.globalAlpha = (1 - z) * (fuerte ? 0.6 : 0.22);
    c.lineWidth = (fuerte ? 5 : 2) * G.esc(z);
    c.beginPath();
    c.moveTo(...borde(-0.5, z));
    c.lineTo(...borde(0.5, z));
    c.stroke();
  }
  c.globalAlpha = 1;
  for (let i = 0; i <= carriles.length; i++) {
    const u = i / carriles.length - 0.5,
      orilla = i === 0 || i === carriles.length;
    c.beginPath();
    c.moveTo(...borde(u, z0));
    c.lineTo(...borde(u, 1));
    if (orilla) {
      c.lineWidth = 9;
      c.strokeStyle = TINTA;
      c.stroke();
    }
    c.lineWidth = orilla ? 5 : 2;
    c.strokeStyle = orilla ? color : '#ffffff55';
    c.stroke();
  }
}
function dibujaNotas(c, G, D) {
  const { carriles, E, V, j, zurdo, ver, luz } = D;
  for (const k of carriles) {
    const al = luz[k] || 0;
    disco(c, G.x(k, 0), G.yG, G.r * (1.06 + 0.12 * al), al > 0.05 ? CARRIL[k] + 'aa' : TINTA + '88', CARRIL[k], G.r * 0.13);
  }
  for (let i = E.notas.length - 1; i >= 0; i--) {
    const m = E.notas[i],
      z = (m.at - E.t) / ver;
    if (z > 1 || z < -0.16 || V.estado(j, m.n)) continue;
    const k = carrilDe(m.id, zurdo),
      pasada = z < 0,
      e = pasada ? 1 : G.esc(z);
    ficha(c, [G.x(k, pasada ? 0 : z), pasada ? G.yG : G.y(z), G.r * e], m, CARRIL[k], pasada ? cl(1 + z * 5, 0.25) : cl((1 - z) * 5));
  }
}
// el golpe estalla en rayos de historieta
function dibujaEfectos(c, G, lista) {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const f of lista) {
    const k = cl(f.t / 0.8),
      x = G.x(f.k, 0),
      [txt, col] = NOTA[f.g],
      ap = 1 - Math.pow(1 - cl(f.t / 0.3), 3);
    c.save();
    if (f.g !== 'f' && f.t < 0.4) {
      c.globalAlpha = 1 - f.t / 0.4;
      c.translate(x, G.yG);
      c.rotate(f.n);
      for (let i = 0; i < 12; i++) {
        c.rotate(TAU / 12);
        c.fillStyle = i % 2 ? col : '#fff';
        c.beginPath();
        c.moveTo(G.r * (0.7 + 0.5 * ap), -G.r * 0.13);
        c.lineTo(G.r * (1 + 1.15 * ap), 0);
        c.lineTo(G.r * (0.7 + 0.5 * ap), G.r * 0.13);
        c.fill();
      }
    }
    c.restore();
    c.save();
    c.globalAlpha = 1 - k * k;
    const y = G.yG - G.r * (1.45 + 1.1 * ap),
      px = Math.min(G.ancho * 0.17, G.r * 0.85);
    texto(c, txt, G.cx, y, px, col);
    if (f.pts) texto(c, '+' + f.pts, G.cx, y + px * 0.95, px * 0.62, '#fff', 'BC');
    c.restore();
  }
}
// parte un texto en renglones que entran en ese ancho
function parte(c, t, max, px) {
  c.font = `700 ${Math.round(px)}px "Barlow Condensed",sans-serif`;
  const r = [''];
  for (const p of t.split(' ')) {
    const n = (r.at(-1) + ' ' + p).trim();
    if (c.measureText(n).width > max && r.at(-1)) r.push(p);
    else r[r.length - 1] = n;
  }
  return r;
}
// tu cámara, recortada alrededor tuyo y en espejo
function dibujaCamara(c, vid, [X, w, h], cx, l, color) {
  const vw = vid.videoWidth,
    vh = vid.videoHeight;
  if (!vw || !vh) return;
  const e = Math.max(w / vw, h / vh),
    sw = w / e,
    sh = h / e,
    sx = cl(cx * vw - sw / 2, 0, vw - sw),
    sy = cl((vh - sh) / 2, 0, vh - sh);
  c.save();
  c.translate(X + w, 0);
  c.scale(-1, 1);
  c.drawImage(vid, sx, sy, sw, sh, 0, 0, w, h);
  if (l) {
    const P = i => [(l[i].x * vw - sx) * e, (l[i].y * vh - sy) * e],
      ve = i => (l[i].visibility ?? 1) > 0.3;
    c.lineCap = 'round';
    for (const [g, col] of [
      [9, TINTA],
      [5, color]
    ]) {
      c.lineWidth = g;
      c.strokeStyle = col;
      c.beginPath();
      for (const [a, b] of TR.BONES)
        if (ve(a) && ve(b)) {
          c.moveTo(...P(a));
          c.lineTo(...P(b));
        }
      c.stroke();
    }
  }
  c.restore();
}

// la figura del amigo: solo viaja su postura (13 puntos), así que en su mitad se lo ve como un muñeco de historieta
const PUNTAS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28],
  HUESOS = [
    [1, 2],
    [1, 3],
    [3, 5],
    [2, 4],
    [4, 6],
    [1, 7],
    [2, 8],
    [7, 8],
    [7, 9],
    [9, 11],
    [8, 10],
    [10, 12]
  ];
// en milésimas del alto de la cámara, centrada en la persona y ya en espejo
function empaca(l, vw, vh) {
  const cx = centroX(l);
  return PUNTAS.flatMap(i => [Math.round((((cx - l[i].x) * vw) / vh) * 1000), Math.round(l[i].y * 1000), (l[i].visibility ?? 1) > 0.3 ? 1 : 0]);
}
const posturaOk = p => Array.isArray(p) && p.length === PUNTAS.length * 3 && p.every(n => Number.isFinite(n) && Math.abs(n) < 5000);
const centroX = l => (l[11].x + l[12].x + l[23].x + l[24].x) / 4;
function dibujaFigura(c, p, X, w, h, color) {
  const e = Math.min(h * 0.92, w * 1.9),
    P = i => [X + w / 2 + (p[i * 3] / 1000) * e, h * 0.07 + (p[i * 3 + 1] / 1000) * e],
    ve = i => p[i * 3 + 2] > 0.5,
    g = Math.max(8, e * 0.035);
  c.lineCap = c.lineJoin = 'round';
  const tronco = [1, 2, 8, 7];
  if (tronco.every(ve)) {
    c.beginPath();
    tronco.forEach((i, n) => (n ? c.lineTo(...P(i)) : c.moveTo(...P(i))));
    c.closePath();
    c.lineWidth = g + 8;
    c.strokeStyle = TINTA;
    c.stroke();
    c.fillStyle = color;
    c.fill();
  }
  for (const [ancho, col] of [
    [g + 8, TINTA],
    [g, color]
  ]) {
    c.lineWidth = ancho;
    c.strokeStyle = col;
    c.beginPath();
    for (const [a, b] of HUESOS)
      if (ve(a) && ve(b)) {
        c.moveTo(...P(a));
        c.lineTo(...P(b));
      }
    c.stroke();
  }
  const alto = Math.abs(P(1)[1] - P(7)[1]);
  if (ve(0)) disco(c, ...P(0), Math.max(12, alto * 0.26), color, '#fff', 3);
  for (const i of [5, 6]) if (ve(i)) disco(c, ...P(i), Math.max(8, alto * 0.17), AMARILLO, '#fff', 3);
}

// ---------- la partida ----------
// sala: el código de un link de invitación; sin código se arma una sala nueva. En la pantalla, la mitad izquierda sos vos y la derecha es tu amigo, en los dos teléfonos.
export function abrirVersus({ alCerrar, sala: invitado = null } = {}) {
  estilos();
  const el = document.createElement('div');
  el.className = 'pl vs pre';
  el.innerHTML = HTML;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Versus con un amigo');
  document.body.appendChild(el);
  document.body.style.overflow = 'hidden';
  const $ = s => el.querySelector(s),
    vid = $('#vsVid'),
    cv = $('#vsCv'),
    ctx = cv.getContext('2d'),
    capa = $('#vsCapa'),
    caja = $('#vsCaja'),
    A = audio(),
    CF = lee(),
    marcador = [0, 0],
    conVoz = ajuste().voz !== false;
  // jefe: el teléfono que invitó. Elige el nivel, lleva el reloj y decide cuándo la canción arranca, frena y sigue
  let modo = 'puerta',
    cam = false,
    demo = false,
    jefe = !invitado,
    S = null,
    V = null,
    mus = null,
    raf = 0,
    last = 0,
    cerrado = false,
    rotulo = 0,
    dicho = 0,
    cuenta = 9,
    finT = 0,
    carriles = [],
    base = 0,
    corre = false,
    nivel = CF.nivel,
    tPose = 0,
    ahora = 0;
  const persona = () => ({ luz: {}, fx: [], pausa: false, listo: false, otra: false });
  let yo = persona(),
    el2 = persona(); // el2: el amigo
  const amigo = { nombre: '', zurdo: false, p: null, meta: null };
  const nombre = j => (j ? amigo.nombre || 'Tu amigo' : 'Vos'),
    zurdo = j => (j ? amigo.zurdo : CF.zurdo),
    quien = j => (j ? el2 : yo);
  const manda = (k, x) => {
      if (S) S.manda(k, x);
    },
    comun = () => (S && !demo ? S.reloj.corrimiento + ahora : ahora);

  const muestra = (html, clara = false) => {
    caja.innerHTML = html;
    capa.hidden = false;
    capa.scrollTop = 0;
    capa.classList.toggle('clara', clara);
  };
  const oculta = () => {
    capa.hidden = true;
  };
  const anuncia = (t, seg = 1.1) => {
    const k = $('#vsKo');
    k.hidden = false;
    k.innerHTML = '<span></span>';
    k.firstChild.textContent = t;
    rotulo = seg;
  };
  const viene = t => {
    const e = $('#vsViene');
    if (e.textContent !== t) e.textContent = t;
  };
  const dice = t => {
    const e = $('#vsEst');
    if (e) e.textContent = t;
  };

  // ---------- antes de jugar ----------
  const niveles = () =>
    `<div class="niv" role="group" aria-label="Nivel">${Object.entries(NIVELES)
      .map(([k, n]) => `<button data-niv="${k}" aria-pressed="${k === nivel}">${n.n}<small>${n.pide}</small></button>`)
      .join('')}</div>`;
  function cableaNiveles() {
    caja.querySelectorAll('[data-niv]').forEach(b => {
      b.onclick = () => {
        nivel = CF.nivel = b.dataset.niv;
        guarda(CF);
        manda('nivel', { nivel });
        caja.querySelectorAll('[data-niv]').forEach(x => x.setAttribute('aria-pressed', x === b));
      };
    });
  }
  function puerta(aviso = '') {
    modo = 'puerta';
    el.classList.remove('fuera');
    el.classList.add('pre');
    $('#vsDemo').hidden = true;
    demo = false;
    muestra(`<div class="cab"><h2>Versus<small>${jefe ? 'Contra un amigo, cada uno con su teléfono' : 'Te invitaron a pelear'}</small></h2><button id="vsX">Cerrar</button></div>
      <p>A los dos les caen los mismos golpes. Tirá cada uno cuando llega al círculo: gana quien suma más puntos.</p>
      <div class="ficha"><label>Tu nombre<input id="vsNom" maxlength="12" autocomplete="off" placeholder="Opcional" value="${esc(CF.nombre)}"></label><button id="vsZur" aria-pressed="${CF.zurdo}">Guardia ${CF.zurdo ? 'zurda' : 'diestra'}</button></div>
      ${jefe ? niveles() : ''}
      <div class="pie"><p class="est" id="vsEst" role="status">${esc(aviso)}</p><div class="fila"><button class="go" id="vsIr">${jefe ? 'Invitar a un amigo' : 'Entrar'}</button><button id="vsVer">Ver una demo</button></div></div>
      ${jefe ? '<form class="ficha" id="vsForm"><label>¿Te pasaron un código?<input id="vsCod" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="ABCD2345"></label><button>Entrar</button></form>' : ''}
      <p class="chico">Teléfono a la altura del pecho, a unos 2 metros. A tu amigo le llegan tu nombre, tus puntos y tu postura; el video de la cámara no sale de tu teléfono. La conexión la arma PeerJS, un servicio público.</p>`);
    $('#vsNom').oninput = e => {
      CF.nombre = e.target.value.slice(0, 12);
      guarda(CF);
    };
    $('#vsZur').onclick = e => {
      CF.zurdo = !CF.zurdo;
      guarda(CF);
      e.target.setAttribute('aria-pressed', CF.zurdo);
      e.target.textContent = 'Guardia ' + (CF.zurdo ? 'zurda' : 'diestra');
    };
    cableaNiveles();
    $('#vsX').onclick = cierra;
    $('#vsIr').onclick = () => void entra(invitado || nuevoCodigo());
    $('#vsVer').onclick = () => {
      despierta();
      demo = true;
      nivel = CF.nivel;
      Object.assign(amigo, { nombre: 'Rival de prueba', zurdo: false, p: null });
      prepara();
    };
    const f = $('#vsForm');
    if (f)
      f.onsubmit = e => {
        e.preventDefault();
        const c = limpiaCodigo($('#vsCod').value);
        if (!c) return dice('Ese código no es válido: son 8 letras y números.');
        jefe = false;
        invitado = c;
        void entra(c);
      };
  }
  function despierta() {
    A.despierta();
    if (conVoz)
      try {
        VO.unlock();
        void VO.init()
          .then(() => VO.loadCallouts())
          .catch(() => {});
      } catch (e) {
        /* sin voz se juega igual */
      }
  }
  async function entra(codigo) {
    despierta();
    $('#vsIr').disabled = true;
    dice('Conectando…');
    let nueva;
    try {
      nueva = await abrirSala({ codigo, crea: jefe, alMensaje: mensaje, alEstado: estadoSala });
    } catch (e) {
      $('#vsIr').disabled = false;
      return dice('No se pudo conectar. Revisá tu conexión.');
    }
    if (cerrado) return nueva.cierra();
    S = nueva;
    espera();
  }
  const enlace = () => `${location.origin}${location.pathname}#versus/${S.codigo}`;
  function espera(aviso = '') {
    modo = 'espera';
    el.classList.remove('fuera');
    el.classList.add('pre');
    const c = S.codigo;
    muestra(
      jefe
        ? `<div class="cab"><h2>Invitá a tu amigo<small>${NIVELES[nivel].n}: ${NIVELES[nivel].pide.toLowerCase()}</small></h2><button id="vsX">Cancelar</button></div>
        <p>Mandale el link. Cuando lo abra en su teléfono, empiezan.</p><div class="codigo" aria-label="Código de la sala">${c.slice(0, 4)} ${c.slice(4)}</div>
        <div class="fila"><button class="go" id="vsManda">Mandar link</button><button id="vsCopia">Copiar link</button></div><p class="est" id="vsEst" role="status">${esc(aviso || 'Esperando a tu amigo…')}</p>`
        : `<div class="cab"><h2>Entrando a la sala</h2><button id="vsX">Cancelar</button></div><p class="est" id="vsEst" role="status">${esc(aviso || 'Buscando a tu amigo… Si tarda, pedile que tenga Martiall abierta en la pantalla.')}</p>`
    );
    $('#vsX').onclick = cierra;
    if (!jefe) return;
    const copia = async () => {
      try {
        await navigator.clipboard.writeText(enlace());
        dice('Link copiado. Esperando a tu amigo…');
      } catch {
        // sin permiso para copiar: se muestra el link para copiarlo a mano
        dice(enlace());
      }
    };
    $('#vsCopia').onclick = copia;
    $('#vsManda').onclick = async () => {
      if (!navigator.share) return copia();
      try {
        await navigator.share({ title: 'Martiall', text: 'Te desafío a pelear en Martiall', url: enlace() });
      } catch (e) {
        if (e.name !== 'AbortError') await copia();
      }
    };
  }
  function estadoSala(e) {
    if (cerrado) return;
    if (e === 'unida') {
      el2 = persona();
      manda('hola', { nombre: CF.nombre.trim(), zurdo: CF.zurdo, nivel });
    } else if (e === 'red') dice('No se pudo conectar. Probando otra vez…');
    else if (e === 'llena') {
      S = null;
      puerta('En esa sala ya hay dos personas.');
    } else if (e === 'corte') {
      const n = nombre(1);
      frena();
      if (mus) mus.corta();
      A.ambiente(false);
      TR.stopCam();
      cam = false;
      V = null;
      viene('');
      $('#vsKo').hidden = true;
      el2 = persona();
      espera(`Se cortó la conexión con ${n}. Esperando que vuelva…`);
    }
  }
  // ya están los dos: cada uno prende su cámara
  function juntos() {
    modo = 'juntos';
    el.classList.remove('fuera');
    el.classList.add('pre');
    muestra(`<div class="cab"><h2>Vos contra ${esc(nombre(1))}<small id="vsNivT"></small></h2><button id="vsX">Salir</button></div>${jefe ? niveles() : ''}
      <p>Apoyá el teléfono a la altura del pecho y alejate unos 2 metros. La canción arranca cuando los dos están en guardia.</p>
      <div class="pie"><p class="est" id="vsEst" role="status"></p><div class="fila"><button class="go" id="vsCam">${cam ? 'Estoy listo' : 'Activar cámara'}</button></div></div>`);
    pintaNivel();
    cableaNiveles();
    $('#vsX').onclick = cierra;
    $('#vsCam').onclick = conCamara;
  }
  const pintaNivel = () => {
    const e = $('#vsNivT');
    if (e) e.textContent = `Nivel ${NIVELES[nivel].n.toLowerCase()}`;
  };
  async function conCamara() {
    despierta();
    const b = $('#vsCam');
    b.disabled = true;
    const falla = t => {
      TR.stopCam();
      cam = false;
      dice(t);
      b.disabled = false;
    };
    if (!cam) {
      dice('Abriendo la cámara…');
      try {
        await TR.startCam(vid, 'user');
      } catch (error_) {
        return falla(error_?.name === 'NotAllowedError' ? 'Permiso de cámara denegado. Activalo en el navegador.' : 'No se pudo abrir la cámara.');
      }
      dice('Cargando el detector de postura (unos segundos la primera vez)…');
      try {
        await TR.loadPose();
      } catch (error_) {
        return falla('No se pudo cargar el detector. Revisá tu conexión.');
      }
    }
    if (cerrado || modo !== 'juntos') return TR.stopCam();
    cam = true;
    prepara();
  }
  function prepara() {
    el.classList.remove('pre', 'fuera');
    oculta();
    const l2 = el2.listo;
    yo = persona();
    el2 = persona();
    el2.listo = l2;
    V = null;
    viene('');
    yo.G = crearGestos({ zurdo: CF.zurdo });
    yo.L = TR.crearLector();
    yo.x = 0.5;
    yo.sin = 0;
    yo.t = 0;
    $('#vsDemo').hidden = !demo;
    [0, 1].forEach(j => {
      $('#vsN' + j).textContent = nombre(j);
      $('#vsP' + j).textContent = '0';
    });
    $('#vsSoga').style.transform = 'scaleX(.5)';
    $('#vsT').textContent = '';
    $('#vsMid').classList.remove('doble');
    modo = 'calibra';
    if (demo) {
      ahora = performance.now();
      empieza({ semilla: Math.floor(Math.random() * 1e9), nivel, en: ahora });
    }
  }
  function empieza({ semilla, nivel: n, en }) {
    nivel = n;
    const usa = new Set(tecnicasDe(nivel).map(id => carrilDe(id)));
    carriles = ['izq', 'medio', 'der'].filter(k => k !== 'medio' || usa.has(k));
    tecnicasDe(nivel).forEach(imagen);
    V = crearVersus({ nivel, rng: azarDe(semilla), remoto: !demo });
    if (mus) mus.corta();
    mus = crearMusica(ajuste().snd === false ? null : A.ctx, V.E.beat, NIVELES[nivel].pulsos);
    base = en;
    corre = true;
    modo = 'juega';
    dicho = 0;
    cuenta = 9;
    viene('');
    A.pausa(false);
    A.ambiente(true);
    A.abre();
  }

  // ---------- lo que dice el otro teléfono ----------
  // cada mensaje se revisa antes de usarlo
  const MENSAJES = {
    hola(d) {
      amigo.nombre = typeof d.nombre === 'string' ? d.nombre.slice(0, 12) : '';
      amigo.zurdo = !!d.zurdo;
      if (!jefe && NIVELES[d.nivel]) nivel = d.nivel;
      if (modo === 'espera') {
        A.abre();
        juntos();
      }
    },
    nivel(d) {
      if (jefe || !NIVELES[d.nivel] || modo === 'juega') return;
      nivel = d.nivel;
      pintaNivel();
    },
    listo(d) {
      el2.listo = !!d.v;
    },
    empieza(d) {
      if (jefe || modo !== 'calibra' || !NIVELES[d.nivel] || !Number.isFinite(d.semilla) || !Number.isFinite(d.en)) return;
      empieza(d);
    },
    pose(d) {
      if (posturaOk(d.p)) {
        amigo.meta = d.p;
        if (!amigo.p) amigo.p = d.p.slice();
      }
    },
    nota(d) {
      if (V) {
        V.recibe(d.n, d.s);
        if (modo === 'juega') V.eventos().forEach(evento);
      }
    },
    pausa(d) {
      el2.pausa = !!d.v;
      arbitra();
    },
    frena() {
      if (!jefe) frena();
    },
    sigue(d) {
      if (!jefe && Number.isFinite(d.t) && Number.isFinite(d.en)) sigue(d);
    },
    otra() {
      el2.otra = true;
      revancha();
    }
  };
  function mensaje(d) {
    ahora = performance.now();
    if (Object.hasOwn(MENSAJES, d.k)) MENSAJES[d.k](d);
  }
  function frena() {
    if (!corre) return;
    corre = false;
    A.pausa(true);
  }
  function sigue({ t, en }) {
    base = en - t * 1000;
    corre = true;
    A.pausa(false);
  }
  // la canción corre solo si nadie está en pausa. Lo decide el jefe, así los dos teléfonos frenan y siguen juntos
  function arbitra() {
    if (!(jefe || demo) || modo !== 'juega') return;
    const para = yo.pausa || el2.pausa;
    if (para && corre) {
      frena();
      manda('frena');
    } else if (!para && !corre) {
      const x = { t: V.E.t, en: comun() + 1000 };
      sigue(x);
      manda('sigue', x);
    }
  }
  function pausaYo() {
    const v = !!(yo.boton || document.hidden || yo.sin > ESPERA);
    if (v === yo.pausa) return;
    yo.pausa = v;
    manda('pausa', { v });
    arbitra();
  }
  function revancha() {
    if (modo !== 'fin') return;
    if (yo.otra && el2.otra) {
      yo.otra = el2.otra = false;
      el2.listo = false;
      prepara();
    } else if (el2.otra) dice(`${nombre(1)} quiere la revancha`);
  }

  // ---------- lo que ve la cámara ----------
  function mira(dt) {
    const vw = vid.videoWidth || 640,
      vh = vid.videoHeight || 480,
      d = TR.detectAll(vid, ahora),
      l = (yo.l = d?.l);
    yo.L.lee(l, d?.w, vw, vh, ahora / 1000);
    yo.g = yo.G.lee(l, d?.w, vw, vh, ahora / 1000);
    if (l) {
      yo.x += (centroX(l) - yo.x) * 0.12;
      if (ahora - tPose > 160) {
        tPose = ahora;
        manda('pose', { p: empaca(l, vw, vh) });
      }
    }
    if (modo === 'juega') yo.sin = yo.g.ok ? 0 : yo.sin + dt;
  }
  function puntua() {
    if (demo) {
      [0, 1].forEach(lectorDemo);
      return;
    }
    const vw = vid.videoWidth || 640,
      vh = vid.videoHeight || 480;
    for (const m of V.abiertas(0)) {
      const r = yo.L.puntua(m.id, M[m.id].hits[0].c, vw, vh, CF.zurdo);
      if (r) V.punto(0, m.n, r.s, r.worst?.m);
    }
  }
  const visto = [new Set(), new Set()];
  function lectorDemo(j) {
    for (const m of V.abiertas(j)) {
      if (V.E.t < m.at + 0.05 || visto[j].has(m)) continue;
      visto[j].add(m);
      V.punto(j, m.n, cl((j ? 0.8 : 0.86) + (Math.random() - 0.5) * 0.55));
    }
  }
  function consejo(lejos) {
    if (!yo.g?.ok) return 'No te veo de la cadera para arriba';
    if (lejos) return 'Alejate: te tengo que ver los pies';
    return yo.g.guardia ? 'Quieto…' : 'Subí los puños a la cara';
  }
  function largaSiEstan() {
    if (!jefe || !yo.listo || !el2.listo) return;
    const x = { semilla: crypto.getRandomValues(new Uint32Array(1))[0] % 1e9, nivel, en: comun() + 700 };
    manda('empieza', x);
    empieza(x);
  }
  function calibra(dt) {
    const alto = NIVELES[nivel].cuerpo,
      lejos = alto && TR.bodyVisible(yo.l) <= 0.6,
      ok = !!yo.G.base && !!yo.g?.ok && !lejos;
    yo.dice = ok ? '¡Listo!' : consejo(lejos);
    yo.t = ok ? yo.t + dt : 0;
    const v = yo.t > 0.4;
    if (v !== yo.listo) {
      yo.listo = v;
      manda('listo', { v });
    }
    viene(yo.listo && !el2.listo ? `Falta ${nombre(1)}` : 'En guardia');
    largaSiEstan();
  }

  function notaDe(e) {
    if (e.j === 0 && !demo) manda('nota', { n: e.n, s: Math.round(e.s * 1000) / 1000 });
    const q = quien(e.j);
    q.fx.push({ t: 0, k: carrilDe(e.id, zurdo(e.j)), g: e.g, pts: e.pts, n: e.n });
    if (e.g !== 'f') {
      q.luz[carrilDe(e.id, zurdo(e.j))] = 1;
      if (e.j === 0) {
        A.pega(e.g === 'p' ? 0.75 : 0.35);
        if (e.combo && e.combo % 8 === 0) A.anima(1);
      }
    }
    $('#vsP' + e.j).textContent = V.E.J[e.j].puntos;
  }
  const gritoFinal = q => {
    if (q === 'empate') return '¡EMPATE!';
    return q ? `GANA ${nombre(1).toUpperCase()}` : '¡GANASTE!';
  };
  function evento(e) {
    if (e.k === 'nota') notaDe(e);
    else if (e.k === 'pasa') {
      A.anima(1);
      if (V.E.enFinal) anuncia(e.j ? `¡Pasa ${nombre(1)}!` : '¡Pasaste al frente!', 0.9);
    } else if (e.k === 'final') {
      A.campana(1);
      anuncia('PUNTOS DOBLES', 1.2);
      $('#vsMid').classList.add('doble');
    } else if (e.k === 'fin') {
      mus.corta();
      A.campana(3);
      A.ovacion(e.quien === 0 ? 0.9 : 0.4);
      viene('');
      if (e.quien !== 'empate') marcador[e.quien]++;
      anuncia(gritoFinal(e.quien), 9);
      modo = 'cierre';
      finT = 2.6;
    }
  }
  function canta() {
    const E = V.E,
      prox = E.notas.find(m => m.at > E.t - 0.1),
      b = Math.ceil((INTRO * E.beat - E.t) / E.beat);
    if (b >= 1 && b <= 3) {
      if (b !== cuenta) {
        cuenta = b;
        anuncia(String(b), E.beat * 0.9);
      }
    } else if (b === 0 && cuenta === 1) {
      cuenta = 0;
      anuncia('¡YA!', 0.6);
    }
    viene(prox && prox.at - E.t < 2 * E.beat + 0.2 ? corto(prox.id) : '');
    if (conVoz && prox && prox.n > dicho && prox.at - E.t < 0.6) {
      dicho = prox.n;
      VO.callout(prox.id);
    }
    const s = Math.max(0, Math.ceil(E.dur - E.t));
    $('#vsT').textContent = E.enFinal ? `x2 · ${s}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    $('#vsSoga').style.transform = `scaleX(${(1 - V.ventaja()) / 2})`;
  }
  function fin() {
    modo = 'fin';
    el.classList.add('fuera');
    $('#vsDemo').hidden = true;
    A.ambiente(false);
    $('#vsKo').hidden = true;
    const E = V.E,
      g = E.gana;
    const lado = j => {
      const J = E.J[j],
        T = J.st,
        peor = peorTecnica(T);
      let nota = '<p>Técnica limpia en todo.</p>';
      if (peor) nota = '<p>Para practicar: <b>' + M[peor.id].n + '</b></p>';
      if (j) nota = '';
      return `<div class="${g === j ? 'gano' : ''}" style="--c:${COLOR[j]}"><b class="n">${esc(nombre(j))}</b><b class="t">${J.puntos}</b><dl><dt>Perfecto</dt><dd>${T.p}</dd><dt>Bien</dt><dd>${T.b}</dd><dt>OK</dt><dd>${T.o}</dd><dt>Fallo</dt><dd>${T.f}</dd><dt>Mejor combo</dt><dd>${T.mejor}</dd></dl>${nota}</div>`;
    };
    let titulo = g ? 'Ganó ' + esc(nombre(1)) : '¡Ganaste!';
    if (g === 'empate') titulo = '¡Empate!';
    const van = marcador[0] + marcador[1] > 1 ? `<p>Van ${marcador[0]} a ${marcador[1]}.</p>` : '';
    muestra(
      `<h2>${titulo}</h2>${van}<div class="duo cuentas">${lado(0)}${lado(1)}</div>
      <p class="est" id="vsEst" role="status"></p><div class="fila"><button class="go" id="vsOtra">${demo ? 'Volver' : 'Revancha'}</button>${jefe && !demo ? '<button id="vsNiv">Cambiar nivel</button>' : ''}<button id="vsFin">Salir</button></div>`,
      true
    );
    $('#vsFin').onclick = cierra;
    const n = $('#vsNiv');
    if (n)
      n.onclick = () => {
        const p = $('#vsNiv').parentNode;
        p.insertAdjacentHTML('beforebegin', niveles());
        n.remove();
        cableaNiveles();
      };
    $('#vsOtra').onclick = e => {
      if (demo) {
        marcador.fill(0);
        V = null;
        return puerta();
      }
      A.despierta();
      e.target.disabled = true;
      yo.otra = true;
      manda('otra');
      dice(`Esperando a ${nombre(1)}…`);
      revancha();
    };
    revancha();
  }

  // ---------- cada cuadro ----------
  function dibuja(dt) {
    const W = el.clientWidth,
      H = el.clientHeight,
      r = Math.min(2, devicePixelRatio || 1);
    if (!W || !H) return;
    if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) {
      cv.width = Math.round(W * r);
      cv.height = Math.round(H * r);
    }
    const c = ctx,
      w0 = Math.round(W * MIO);
    c.setTransform(r, 0, 0, r, 0, 0);
    c.fillStyle = VIOLETA;
    c.fillRect(0, 0, W, H);
    if (el.classList.contains('pre')) return;
    [0, 1].forEach(j => {
      const X = j ? w0 : 0,
        w = j ? W - w0 : w0,
        q = quien(j);
      c.save();
      c.beginPath();
      c.rect(X, 0, w, H);
      c.clip();
      fondo(c, X, w, H, j, dt);
      const s = c.createLinearGradient(0, H * 0.35, 0, H);
      s.addColorStop(0, COLOR[j] + '10');
      s.addColorStop(1, VIOLETA + 'cc');
      c.fillStyle = s;
      c.fillRect(X, 0, w, H);
      if (V) mitad(c, X, w, H, q, j, dt);
      else if (modo === 'calibra') avisoCalibra(c, X, w, H, comoVa(j));
      c.restore();
    });
    c.fillStyle = TINTA;
    c.fillRect(w0 - 5, 0, 10, H);
    c.fillStyle = '#fff';
    c.fillRect(w0 - 1.5, 0, 3, H);
  }
  // cómo viene cada uno antes de arrancar
  function comoVa(j) {
    const { listo, g, dice: d } = quien(j);
    if (listo) return { listo, p: 1, dice: '¡Listo!' };
    return j ? { listo, p: 0, dice: 'Preparándose…' } : { listo, p: g?.listo || 0, dice: d || 'Buscándote…' };
  }
  function fondo(c, X, w, H, j, dt) {
    if (demo) fondoDemo(c, X, w, H, j);
    else if (j) fondoAmigo(c, X, w, H, dt);
    else if (cam) dibujaCamara(c, vid, [X, w, H], yo.x, yo.l, COLOR[0]);
  }
  function mitad(c, X, w, H, q, j, dt) {
    const G = pista(X, w, H, carriles),
      D = { carriles, E: V.E, V, j, zurdo: zurdo(j), ver: 4.2 * V.E.beat, color: COLOR[j], luz: q.luz };
    for (const k in q.luz) q.luz[k] *= Math.exp(-dt * 6);
    q.fx.forEach(f => {
      f.t += dt;
    });
    q.fx = q.fx.filter(f => f.t < 0.8).slice(-2);
    dibujaPista(c, G, D);
    dibujaNotas(c, G, D);
    dibujaEfectos(c, G, q.fx);
    const J = V.E.J[j];
    if (J.combo >= 2) {
      const x = j ? X + w - 12 : 12,
        y = H * 0.36,
        px = Math.min(w * 0.18, 54);
      c.textAlign = j ? 'right' : 'left';
      c.textBaseline = 'middle';
      if (J.mult > 1) texto(c, 'x' + String(J.mult).replace('.', ','), x, y, px, AMARILLO);
      texto(c, `Combo ${J.combo}`, x, y + px * 0.85, px * 0.45, '#fff', 'BC');
    }
  }
  function avisoCalibra(c, X, w, H, q) {
    const x = X + w / 2,
      y = H * 0.56,
      R = Math.min(w * 0.3, H * 0.19),
      px = Math.min(30, w * 0.11);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 14;
    c.strokeStyle = TINTA + 'cc';
    c.beginPath();
    c.arc(x, y, R, 0, TAU);
    c.stroke();
    c.strokeStyle = q.listo ? '#19d3c5' : AMARILLO;
    c.lineWidth = 10;
    c.beginPath();
    c.arc(x, y, R, -TAU / 4, -TAU / 4 + TAU * q.p);
    c.stroke();
    parte(c, q.dice, w * 0.88, px).forEach((t, i) => texto(c, t, x, y + R + px * (1.4 + i * 1.15), px, '#fff', 'BC'));
  }
  function fondoAmigo(c, X, w, H, dt) {
    c.fillStyle = '#5a1440';
    c.fillRect(X, 0, w, H);
    const { p, meta } = amigo;
    if (!p) return;
    const k = 1 - Math.exp(-dt * 14);
    for (let i = 0; i < p.length; i++) p[i] += (meta[i] - p[i]) * k;
    dibujaFigura(c, p, X, w, H, COLOR[1]);
  }
  function fondoDemo(c, X, w, H, j) {
    const E = V?.E,
      m = E?.notas.find(n => Math.abs(E.t - n.at - LAG) < 0.28),
      f = imagen(m ? m.id : 'gbx'),
      e = Math.min(w * 1.15, H * 0.8);
    c.fillStyle = j ? '#5a1440' : '#0f4a55';
    c.fillRect(X, 0, w, H);
    if (f) c.drawImage(f, X + (w - e) / 2, H * 0.12, e, e);
  }
  function cuadro(now) {
    if (cerrado) return;
    raf = requestAnimationFrame(cuadro);
    paso(now);
  }
  function porQueEspera() {
    if (yo.sin > ESPERA) return 'Volvé al cuadro';
    if (yo.pausa) return '';
    return el2.pausa ? `${nombre(1)} está en pausa` : '¡Seguimos!';
  }
  function juega() {
    if (!corre) return viene(porQueEspera());
    const dt = Math.max(0, (comun() - base) / 1000 - V.E.t);
    puntua();
    if (dt > 0) V.tick(dt);
    mus.suena(V.E.t, V.E.enFinal);
    canta();
    for (const e of V.eventos()) evento(e);
  }
  function avanza(dt) {
    if (modo === 'calibra') calibra(dt);
    else if (modo === 'juega') {
      pausaYo();
      juega();
    } else if (modo === 'cierre') {
      finT -= dt;
      if (finT <= 0) fin();
    }
  }
  function paso(now) {
    ahora = now;
    const dt = Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    if (cam && TR.camOn() && ['calibra', 'juega', 'cierre'].includes(modo)) mira(dt);
    avanza(dt);
    if (rotulo > 0 && (corre || modo !== 'juega')) {
      rotulo -= dt;
      if (rotulo <= 0 && modo !== 'cierre') $('#vsKo').hidden = true;
    }
    const jugando = modo === 'juega';
    $('#vsPausa').hidden = !jugando || !!yo.boton;
    $('#vsSalir').hidden = modo !== 'calibra';
    dibuja(jugando && !corre ? 0 : dt);
  }
  function pausar(v) {
    if (modo !== 'juega' || !!yo.boton === v) return;
    yo.boton = v;
    ahora = performance.now();
    pausaYo();
    if (v) {
      muestra('<h2>Pausa</h2><div class="fila"><button class="go" id="vsVuelve">Seguir</button><button id="vsDeja">Salir</button></div>', true);
      $('#vsVuelve').onclick = () => pausar(false);
      $('#vsDeja').onclick = cierra;
    } else oculta();
  }
  function cierra() {
    if (cerrado) return;
    cerrado = true;
    cancelAnimationFrame(raf);
    TR.stopCam();
    if (S) S.cierra();
    A.cierra();
    removeEventListener('keydown', kd);
    document.removeEventListener('visibilitychange', vis);
    el.remove();
    document.body.style.overflow = '';
    if (alCerrar) alCerrar();
  }
  const kd = e => {
    if (e.repeat || e.key !== 'Escape') return;
    if (modo === 'juega') pausar(!yo.boton);
    else cierra();
  };
  const vis = () => {
    if (document.hidden) pausar(true);
  }; // al volver, sigue cuando la persona toca Seguir
  addEventListener('keydown', kd);
  document.addEventListener('visibilitychange', vis);
  $('#vsPausa').onclick = () => pausar(true);
  $('#vsSalir').onclick = cierra;
  puerta();
  raf = requestAnimationFrame(cuadro);
  // para las pruebas: frenar el reloj y avanzar a mano
  return {
    cierra,
    get estado() {
      return {
        modo,
        cam,
        demo,
        jefe,
        corre,
        codigo: S?.codigo,
        E: V?.E,
        yo: { pausa: yo.pausa, listo: yo.listo, dice: yo.dice },
        amigo: { ...amigo, pausa: el2.pausa, listo: el2.listo },
        demora: S?.reloj.demora
      };
    },
    aMano() {
      cancelAnimationFrame(raf);
      return paso;
    }
  };
}
