// Estudio: editor simple para subir el entreno a redes.
// Elegís un video (o ninguno), lo recortás, elegís formato, plantilla con tus datos, filtro y texto, y lo exportás para compartir.
const $ = s => document.querySelector(s);
const esc = x => String(x ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const FMT = { story: ['Historia 9:16', 720, 1280], square: ['Cuadrado 1:1', 900, 900], wide: ['Horizontal 16:9', 1280, 720] };
const FIL = { none: ['Normal', ''], punch: ['Intenso', 'contrast(1.18) saturate(1.3)'], warm: ['Cálido', 'sepia(.25) saturate(1.25) contrast(1.05)'], bw: ['Blanco y negro', 'grayscale(1) contrast(1.2)'] };
const TPL = { stats: 'Datos', title: 'Solo título', clean: 'Limpio' };
const SPD = { 1: 'Normal', 0.5: 'Cámara lenta', 2: 'Rápido' };
let S = null, raf = 0;

const fmtTime = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
export const fmtPace = (sec, km) => km > 0.05 ? fmtTime(sec / km) + ' /km' : '–';
const kmStr = km => km.toFixed(2).replace('.', ',') + ' km';

// datos que se muestran en la plantilla: [etiqueta, valor] según el tipo de actividad
function rows(d) {
  if (!d) return [];
  if (d.kind === 'corrida') return [['Distancia', kmStr(d.km)], ['Tiempo', fmtTime(d.sec)], ['Ritmo', fmtPace(d.sec, d.km)]];
  const r = []; if (d.score) r.push(['Puntos', String(d.score)]); if (d.reps) r.push(['Repeticiones', String(d.reps)]); if (d.min) r.push(['Minutos', String(d.min)]);
  return r;
}

function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

// Safari no tiene ctx.filter: imitamos cada filtro con modos de fusión.
function blend(c, W, H, f) {
  const lay = (op, col, a) => { c.globalCompositeOperation = op; c.globalAlpha = a; c.fillStyle = col; c.fillRect(0, 0, W, H); };
  c.save();
  if (f === 'bw') { lay('saturation', '#808080', 1); lay('overlay', '#808080', 0.35); }
  else if (f === 'warm') { lay('soft-light', '#ffb25c', 0.45); lay('saturation', '#ff7a1a', 0.12); }
  else if (f === 'punch') { lay('color-burn', '#d9d4dc', 0.55); lay('color-dodge', '#3a2f38', 0.55); }
  c.restore();
}
// Los videos grabados en la app pueden venir sin duración: saltar al final la revela.
const realDuration = v => isFinite(v.duration) && v.duration > 0 ? Promise.resolve(v.duration) : new Promise(r => { const ok = late => { if (!isFinite(v.duration) && late !== true) return; v.removeEventListener('durationchange', ok); clearTimeout(t); const d = isFinite(v.duration) ? v.duration : Math.min(v.currentTime || 0, 600); v.currentTime = 0; r(d); }, t = setTimeout(() => ok(true), 2500); v.addEventListener('durationchange', ok); v.currentTime = 1e7; });
const seek = (v, t) => Math.abs(v.currentTime - t) < 0.02 ? Promise.resolve() : new Promise(r => { const k = setTimeout(r, 2500); v.onseeked = () => { clearTimeout(k); r(); }; v.currentTime = t; });

// Dibuja un cuadro: video recortado al formato + filtro + plantilla. k = 0..1 para animar la entrada de los datos.
export function drawFrame(c, W, H, video, o, k = 1) {
  const u = Math.min(W, H) / 720, col = o.data?.color || '#e11d48';
  c.save(); const native = 'filter' in c; if (native) c.filter = FIL[o.filter]?.[1] || 'none';
  if (video && video.videoWidth) {
    const vw = video.videoWidth, vh = video.videoHeight, s = Math.max(W / vw, H / vh);
    c.drawImage(video, (W - vw * s) / 2, (H - vh * s) / 2, vw * s, vh * s);
  } else {
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, col); g.addColorStop(1, '#17151c'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.globalAlpha = 0.08; c.fillStyle = '#fff'; for (let i = -H; i < W; i += 60 * u) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + H, H); c.lineTo(i + H + 22 * u, H); c.lineTo(i + 22 * u, 0); c.fill(); } c.globalAlpha = 1;
  }
  c.restore();
  if (!native) blend(c, W, H, o.filter);
  // marca
  c.fillStyle = 'rgba(23,21,28,.72)'; roundRect(c, 24 * u, 24 * u, 196 * u, 52 * u, 12 * u); c.fill();
  c.fillStyle = '#e11d48'; roundRect(c, 34 * u, 36 * u, 28 * u, 28 * u, 6 * u); c.fill();
  c.fillStyle = '#fff'; c.font = `800 ${30 * u}px Anton, Impact, sans-serif`; c.textBaseline = 'middle'; c.fillText('MARTIALL', 72 * u, 51 * u);
  if (o.tpl === 'clean') return;
  const e = 1 - Math.pow(1 - Math.min(1, k), 3), title = (o.title || '').trim();
  if (o.tpl === 'title') {
    if (!title) return;
    c.font = `800 ${64 * u}px Anton, Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.lineWidth = 10 * u; c.strokeStyle = 'rgba(0,0,0,.55)'; c.strokeText(title.toUpperCase(), W / 2, H * 0.2 + (1 - e) * 40 * u, W - 60 * u);
    c.fillStyle = '#fff'; c.fillText(title.toUpperCase(), W / 2, H * 0.2 + (1 - e) * 40 * u, W - 60 * u); c.textAlign = 'left'; return;
  }
  // plantilla de datos: tarjeta abajo con título, disciplina y números que cuentan hacia arriba
  const R = rows(o.data), ch = (title ? 92 : 30) * u + (o.data ? 56 * u : 0) + (R.length ? 118 * u : 0) + (o.data?.route?.length > 1 ? 0 : 0);
  const y0 = H - ch - 30 * u + (1 - e) * 60 * u;
  c.globalAlpha = e; c.fillStyle = 'rgba(23,21,28,.84)'; roundRect(c, 24 * u, y0, W - 48 * u, ch, 22 * u); c.fill();
  c.fillStyle = col; roundRect(c, 24 * u, y0, 12 * u, ch, 6 * u); c.fill();
  let y = y0 + 28 * u; c.textBaseline = 'top';
  if (o.data) { c.font = `700 ${26 * u}px Barlow, Arial, sans-serif`; const tag = (o.data.kind === 'corrida' ? 'CORRIDA' : (o.data.discName || 'ENTRENO')).toUpperCase(); const tw = c.measureText(tag).width;
    c.fillStyle = col; roundRect(c, 52 * u, y, tw + 28 * u, 40 * u, 20 * u); c.fill(); c.fillStyle = '#fff'; c.fillText(tag, 66 * u, y + 7 * u);
    if (o.data.stars) { c.fillStyle = '#f5b82e'; c.fillText('★'.repeat(o.data.stars) + '☆'.repeat(5 - o.data.stars), 66 * u + tw + 40 * u, y + 7 * u); } y += 56 * u; }
  if (title) { c.fillStyle = '#fff'; c.font = `800 ${56 * u}px Anton, Impact, sans-serif`; c.fillText(title.toUpperCase(), 52 * u, y, W - 104 * u); y += 78 * u; }
  if (R.length) {
    const cw = (W - 104 * u) / R.length;
    R.forEach(([lab, val], i) => {
      const x = 52 * u + i * cw, num = parseFloat(val.replace(',', '.')), anim = !isNaN(num) && /^\d+([.,]\d+)?( km)?$/.test(val) && e < 1;
      const shown = anim ? (val.includes(',') ? (num * e).toFixed(2).replace('.', ',') + (val.endsWith('km') ? ' km' : '') : String(Math.round(num * e))) : val;
      c.fillStyle = '#fff'; c.font = `800 ${R.length > 2 ? 46 : 56}px Anton, Impact, sans-serif`.replace(/(\d+)px/, (_, n) => n * u + 'px'); c.fillText(shown, x, y, cw - 12 * u);
      c.fillStyle = 'rgba(255,255,255,.7)'; c.font = `700 ${22 * u}px Barlow, Arial, sans-serif`; c.fillText(lab.toUpperCase(), x, y + 66 * u);
    });
  }
  // recorrido de la corrida arriba a la derecha
  const rt = o.data?.route; if (rt && rt.length > 1) {
    const box = 220 * u, bx = W - box - 30 * u, by = 100 * u, la = rt.map(p => p[0]), lo = rt.map(p => p[1]);
    const mx = Math.cos((Math.min(...la) + Math.max(...la)) / 2 * Math.PI / 180), w = (Math.max(...lo) - Math.min(...lo)) * mx || 1e-9, h = (Math.max(...la) - Math.min(...la)) || 1e-9, s = (box - 20 * u) / Math.max(w, h);
    c.fillStyle = 'rgba(23,21,28,.55)'; roundRect(c, bx, by, box, box, 18 * u); c.fill();
    c.beginPath(); rt.forEach((p, i) => { const X = bx + 10 * u + ((p[1] - Math.min(...lo)) * mx) * s + (box - 20 * u - w * s) / 2, Y = by + 10 * u + (Math.max(...la) - p[0]) * s + (box - 20 * u - h * s) / 2; i ? c.lineTo(X, Y) : c.moveTo(X, Y); });
    c.lineJoin = c.lineCap = 'round'; c.strokeStyle = col; c.lineWidth = 7 * u; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3 * u; c.stroke();
  }
  c.globalAlpha = 1;
}

// ---------- interfaz ----------
export function openStudio(src = {}, hooks = {}) {
  close();
  S = { blob: src.blob || null, data: src.data || null, fmt: 'story', filter: 'none', tpl: src.data ? 'stats' : 'title', title: src.title || '', speed: 1, sound: true, a: 0, b: 0, hooks };
  const el = document.createElement('div'); el.id = 'studio'; el.className = 'studio';
  el.innerHTML = `<header><button class="chip" id="stX">Cerrar</button><b>Editar para redes</b><span></span></header>
    <div class="stPrev"><canvas id="stC"></canvas></div>
    <div class="stBody">
      <div class="stRow"><label class="btn alt stPick">Elegir video<input type="file" id="stFile" accept="video/*" hidden></label><label class="btn alt stPick">Grabar<input type="file" id="stCam" accept="video/*" capture="environment" hidden></label></div>
      <div id="stTrim" hidden><p class="stLab">Recortar <span id="stDur"></span></p><div class="stRow"><input type="range" id="stA" min="0" max="1000" value="0" aria-label="Inicio"><input type="range" id="stB" min="0" max="1000" value="1000" aria-label="Fin"></div></div>
      <p class="stLab">Formato</p><div class="stChips" data-k="fmt">${Object.entries(FMT).map(([k, v]) => `<button class="chip" data-v="${k}">${v[0]}</button>`).join('')}</div>
      <p class="stLab">Plantilla</p><div class="stChips" data-k="tpl">${Object.entries(TPL).map(([k, v]) => `<button class="chip" data-v="${k}">${v}</button>`).join('')}</div>
      <p class="stLab">Título</p><input id="stT" maxlength="40" placeholder="Ej.: Primer 5K" value="${esc(S.title)}">
      <p class="stLab">Filtro</p><div class="stChips" data-k="filter">${Object.entries(FIL).map(([k, v]) => `<button class="chip" data-v="${k}">${v[0]}</button>`).join('')}</div>
      <div id="stVidOpts" hidden><p class="stLab">Velocidad</p><div class="stChips" data-k="speed">${Object.entries(SPD).map(([k, v]) => `<button class="chip" data-v="${k}">${v}</button>`).join('')}</div>
        <label class="stChk"><input type="checkbox" id="stSnd" checked> Sonido original</label></div>
      <button class="btn" id="stGo" style="width:100%;margin-top:18px">Exportar</button><p class="stMsg" id="stMsg" aria-live="polite"></p>
      <div id="stOut"></div>
    </div>`;
  document.body.appendChild(el); document.body.style.overflow = 'hidden';
  S.v = document.createElement('video'); S.v.playsInline = true; S.v.muted = true; S.v.loop = false; S.v.setAttribute('playsinline', '');
  el.querySelector('#stX').onclick = close;
  const load = f => { if (!f) return; S.blob = f; setVideo(); };
  el.querySelector('#stFile').onchange = e => load(e.target.files[0]);
  el.querySelector('#stCam').onchange = e => load(e.target.files[0]);
  el.querySelectorAll('.stChips').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => { const k = g.dataset.k; S[k] = k === 'speed' ? +b.dataset.v : b.dataset.v; paint(); if (k === 'fmt') size(); }));
  el.querySelector('#stT').oninput = e => { S.title = e.target.value; };
  el.querySelector('#stSnd').onchange = e => { S.sound = e.target.checked; };
  const tr = () => { const d = S.dur || 0, a = +el.querySelector('#stA').value / 1000 * d, b = +el.querySelector('#stB').value / 1000 * d; S.a = Math.min(a, b - 0.5); S.b = Math.max(b, S.a + 0.5); el.querySelector('#stDur').textContent = `${fmtTime(S.a)} – ${fmtTime(S.b)} (${Math.round(S.b - S.a)} s)`; S.v.currentTime = S.a; };
  el.querySelector('#stA').oninput = tr; el.querySelector('#stB').oninput = tr;
  el.querySelector('#stGo').onclick = exportIt;
  size(); paint(); if (S.blob) setVideo();
  const loop = () => { raf = requestAnimationFrame(loop); if (!S || S.busy) return; const c = $('#stC'); if (!c) return;
    if (S.v.src && !S.v.paused && S.v.currentTime >= S.b) S.v.currentTime = S.a;
    const k = S.v.src ? (S.v.currentTime - S.a) / 1.2 : ((performance.now() / 1000) % 4) / 1.2; drawFrame(c.getContext('2d'), c.width, c.height, S.v.src ? S.v : null, S, k); };
  loop();
}
function setVideo() {
  if (S.url) URL.revokeObjectURL(S.url); S.url = URL.createObjectURL(S.blob); S.v.src = S.url;
  const vid = S.v; vid.preload = 'auto';
  vid.onloadedmetadata = async () => { vid.onloadedmetadata = null; const D = await realDuration(vid); if (!S || S.v !== vid) return; S.dur = D; S.a = 0; S.b = D; const el = $('#studio'); if (!el) return; el.querySelector('#stTrim').hidden = false; el.querySelector('#stVidOpts').hidden = false; el.querySelector('#stA').value = 0; el.querySelector('#stB').value = 1000; el.querySelector('#stDur').textContent = `0:00 – ${fmtTime(S.b)} (${Math.round(S.b)} s)`; S.v.play().catch(() => {}); };
}
function size() { const c = $('#stC'); if (!c) return; const [, w, h] = FMT[S.fmt]; c.width = w / 2; c.height = h / 2; }
function paint() { const el = $('#studio'); if (!el) return; el.querySelectorAll('.stChips').forEach(g => g.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(String(S[g.dataset.k]) === b.dataset.v)))); }
function close() { cancelAnimationFrame(raf); const el = $('#studio'); if (el) el.remove(); if (S?.url) URL.revokeObjectURL(S.url); if (S?.outUrl) URL.revokeObjectURL(S.outUrl); S = null; document.body.style.overflow = ''; }

async function exportIt() {
  const msg = $('#stMsg'), go = $('#stGo'), [, W, H] = FMT[S.fmt]; go.disabled = true; S.busy = true;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  let blob = null, ext = 'png'; const me = S;
  try {
    if (!S.blob) { msg.textContent = 'Creando imagen…'; drawFrame(c, W, H, null, S, 1); blob = await new Promise(r => cv.toBlob(r, 'image/png')); }
    else {
      if (!window.MediaRecorder || !cv.captureStream) throw new Error('rec');
      msg.textContent = 'Exportando… dejá esta pantalla abierta.';
      const v = document.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', ''); v.src = S.url; v.muted = !S.sound; await new Promise((r, no) => { v.onloadedmetadata = r; v.onerror = no; });
      await realDuration(v); await seek(v, S.a); v.playbackRate = S.speed;
      const st = cv.captureStream(30); let ac = null;
      if (S.sound) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); const src = ac.createMediaElementSource(v), dst = ac.createMediaStreamDestination(); src.connect(dst); dst.stream.getAudioTracks().forEach(t => st.addTrack(t)); } catch (e) { ac = null; } }
      const type = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(x => MediaRecorder.isTypeSupported?.(x)) || '';
      const rec = new MediaRecorder(st, type ? { mimeType: type, videoBitsPerSecond: 4_000_000 } : {}), chunks = [];
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      const done = new Promise(r => { rec.onstop = r; });
      rec.start(500); await v.play();
      await new Promise(res => { const tick = () => { if (S !== me) return res(); const k = (v.currentTime - S.a) / S.speed / 1.2; drawFrame(c, W, H, v, S, k); msg.textContent = `Exportando… ${Math.min(100, Math.round((v.currentTime - S.a) / (S.b - S.a) * 100))}%`; if (v.currentTime >= S.b || v.ended) return res(); requestAnimationFrame(tick); }; tick(); });
      v.pause(); rec.stop(); await done; if (ac) ac.close(); if (S !== me) return;
      blob = new Blob(chunks, { type: rec.mimeType || type || 'video/webm' }); ext = /mp4/.test(blob.type) ? 'mp4' : 'webm';
    }
  } catch (e) { if (S !== me) return; msg.textContent = 'Tu navegador no puede exportar video. Probá con Chrome o Safari actualizados.'; go.disabled = false; S.busy = false; return; }
  S.busy = false; go.disabled = false; msg.textContent = '';
  if (S.outUrl) URL.revokeObjectURL(S.outUrl); S.outUrl = URL.createObjectURL(blob);
  const name = `martiall-${new Date().toISOString().slice(0, 10)}.${ext}`, file = new File([blob], name, { type: blob.type });
  const canShare = navigator.canShare?.({ files: [file] });
  $('#stOut').innerHTML = `<p class="stLab">Listo</p>${ext === 'png' ? `<img src="${S.outUrl}" alt="Tarjeta para compartir">` : `<video src="${S.outUrl}" controls playsinline></video>`}
    <div class="stRow">${canShare ? '<button class="btn" id="stShare">Compartir en redes</button>' : ''}<a class="btn alt" href="${S.outUrl}" download="${name}">Guardar</a></div>
    ${S.hooks.publish ? '<button class="btn alt" id="stPub" style="width:100%;margin-top:10px">Publicar en la comunidad</button>' : ''}
    <p class="stHint">${canShare ? 'Compartir abre Instagram, TikTok, WhatsApp y las demás apps de tu teléfono.' : 'Guardalo y subilo a Instagram, TikTok o WhatsApp desde tu galería.'}</p>`;
  const sh = $('#stShare'); if (sh) sh.onclick = async () => { try { await navigator.share({ files: [file], title: S.title || 'Martiall', text: (S.title ? S.title + ' ' : '') + '#Martiall' }); } catch (e) {} };
  const pb = $('#stPub'); if (pb) pb.onclick = () => { const h = S.hooks, meta = { title: S.title, data: S.data }; close(); h.publish(file, meta); };
  $('#stOut').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
