// Clase con el coach: el instructor de Martiall explica un movimiento con su voz (ElevenLabs),
// lo muestra paso a paso en cámara lenta y a velocidad real, con globos de texto y número de paso.
// "Crear reel con voz" graba la misma clase (imagen + voz) en un video vertical listo para compartir.
import { M } from './moves.js';
import './moves2.js';
import { renderCoach } from './fx.js';
import { sceneBack, LOGO } from './scenes.js';
import * as VO from './voice.js';

const esc = x => String(x ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const W = 720, H = 1280, K = W / 1080;          // el guion está escrito en un cuadro de 1080 × 1920
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };

// Cada clase: la voz (un mp3 con tiempos), los encuadres de la cámara, lo que hace el coach y lo que dice en los globos.
// Tiempos en segundos de la narración.
const SENT_PATADAS = [[0.0, 5.88], [6.16, 10.16], [10.64, 14.68], [14.8, 16.88], [17.28, 22.44], [22.56, 24.88], [25.2, 29.52], [29.55, 33.84], [33.92, 36.72], [36.8, 40.16], [40.2, 41.92]];

export const CLASES = {
  rkick: {
    id: 'rkick', tech: 'rkick', disc: 'mt', scene: 'ring', voice: 'clase-rkick', dur: 25,
    title: 'Patada circular', sub: 'Muay Thai · 4 pasos',
    cams: (() => {
      const WIDE = [-58, -130, 190, 337.8], UPPER = [-45, -117, 150, 266.7], FEET = [-24, -2, 120, 213.3], MID = [-51, -95, 170, 302.2], SHIN = [-38, -40, 140, 248.9], END = [-105, -150, 210, 373.3];
      return [[0, WIDE], [3.1, WIDE], [4.1, UPPER], [6.7, UPPER], [7.5, FEET], [10.8, FEET], [11.6, MID], [13.5, MID], [14.2, SHIN], [15.5, SHIN], [16.2, WIDE], [21.7, WIDE], [22.9, END], [25, END]];
    })(),
    // [desde, hasta, tiempo de la técnica al empezar, al terminar]: fuera de estos tramos, guardia
    moves: [[1.9, 2.8, 0, 0.9], [7.6, 9.6, 0, 0.17], [9.6, 11.4, 0.17, 0.17], [11.4, 13.4, 0.17, 0.32], [13.4, 15.8, 0.32, 0.32], [15.8, 17.4, 0.32, 0.9], [18.3, 19.2, 0, 0.9], [19.8, 20.7, 0, 0.9]],
    yaw: t => (t >= 19.5 && t < 21.6 ? 74 : 32),
    steps: [[2.9, 6.6, '1 · Guardia'], [6.6, 10.7, '2 · Pivote'], [10.7, 15.5, '3 · Impacto'], [15.5, 17.85, '4 · Regreso']],
    says: [
      [-1, 1.95, '¿Tu patada circular no tiene fuerza?'], [2.0, 2.9, 'Mirá esto.'],
      [3.05, 6.6, 'Primero, guardia: manos arriba, cubriendo la cara.'],
      [6.8, 10.7, 'Subí a la punta del pie de apoyo y girá el talón hacia el objetivo.', 'low'],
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
  const WIDE = [-58, -130, 190, 337.8], UPPER = [-45, -117, 150, 266.7], KICK = [-50, -80, 160, 284.4], SHIN = [-40, -45, 140, 248.9], HIGH = [-55, -122, 180, 320], END = [-105, -150, 210, 373.3];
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
    cams, moves, yaw: t => (t >= k2 - 0.2 && t < fin ? 60 : 32),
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
  let y = (low ? 690 : 140) * s;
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
  // cierre: logo, nombre y dirección sobre una tarjeta oscura
  if (t >= c.end) {
    const k = clamp((t - c.end - 0.2) / 0.6), cw = 840 * s, ch = 560 * s, cx = (W - cw) / 2, cy = 230 * s;
    x.save(); x.globalAlpha = k; x.fillStyle = 'rgba(23,21,28,.9)'; rr(x, cx, cy, cw, ch, 56 * s); x.fill();
    if (logoImg) x.drawImage(logoImg, W / 2 - 75 * s, cy + 56 * s, 150 * s, 150 * s);
    x.textAlign = 'center'; x.textBaseline = 'top'; x.fillStyle = '#fff'; x.font = `${150 * s}px Anton, Impact, sans-serif`; x.fillText('Martiall', W / 2, cy + 225 * s);
    x.fillStyle = '#f5b82e'; x.font = `600 ${44 * s}px Barlow, system-ui, sans-serif`; x.fillText('martiall.vercel.app', W / 2, cy + 410 * s); x.restore();
  }
}

// El cuadro: fondo y coach en SVG (el mismo dibujo de la app), pasado a imagen; encima los globos en canvas.
function makeRenderer(c, ch, opts) {
  const stage = {}, back = sceneBack('day', c.scene);
  let busy = false;
  return (x, t, logoImg) => new Promise(res => {
    if (busy) return res(false); busy = true;
    const vb = camAt(c, t), [mid, mt] = moveAt(c, t), m = M[mid];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${vb.map(v => v.toFixed(2)).join(' ')}" preserveAspectRatio="xMidYMid slice"><g>${back}</g>${renderCoach(stage, m, mt, ch, opts, { yaw: c.yaw(t) })}</svg>`;
    const img = new Image();
    img.onload = () => { x.drawImage(img, 0, 0, W, H); overlay(x, c, t, logoImg); busy = false; res(true); };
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
