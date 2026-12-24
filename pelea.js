// Pelea de boxeo: un rival en el ring y tu cuerpo como control. La cámara lee jab, directo, esquive y cubrirse.
// Las reglas están en pelea-motor.js y la lectura de la cámara en pelea-gestos.js; acá van la pantalla, el rival 3D y el sonido.
import * as TR from './track.js';
import { crearPelea, NIVEL, ROUNDS, consejo } from './pelea-motor.js';
import { crearGestos } from './pelea-gestos.js';

const KEY = 'mt-pelea', RIVAL = 'Rojo';
const lee = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
const guarda = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
const sonido = () => { try { return JSON.parse(localStorage.getItem('rdp') || '{}').set?.snd !== false; } catch (e) { return true; } };
const zurdo = () => { try { return JSON.parse(localStorage.getItem('rdp') || '{}').set?.stance === 's'; } catch (e) { return false; } };
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

const CSS = `
.pl{position:fixed;inset:0;z-index:50;background:#0f0d13;color:#fff;overflow:hidden;font-family:Barlow,system-ui,sans-serif;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.pl canvas.c3d{position:absolute;inset:0;width:100%;height:100%;display:block}
.pl .sin3d{position:absolute;inset:0;display:grid;place-items:center;color:#6d6678;font-weight:600;text-align:center;padding:24px}.pl .sin3d[hidden]{display:none}
.pl .hud{position:absolute;left:0;right:0;top:0;padding:calc(8px + env(safe-area-inset-top)) 12px 8px;display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:start;background:linear-gradient(#0f0d13e6,#0f0d1300)}
.pl .who{display:grid;gap:3px;font:700 14px/1 "Barlow Condensed",sans-serif;letter-spacing:.04em;text-transform:uppercase}
.pl .who.r{text-align:right}
.pl .bar{height:14px;border-radius:7px;background:#2a2633;overflow:hidden;position:relative}
.pl .bar i{position:absolute;inset:0;transform-origin:left;background:#35d07f;border-radius:7px}
.pl .who.r .bar i{transform-origin:right;background:#d9302a}
.pl .bar.ag{height:7px}.pl .bar.ag i{background:#f5b82e}.pl .bar.ag.bajo i{background:#ff7a3d}
.pl .who small{font:600 12px/1.2 Barlow,sans-serif;letter-spacing:0;text-transform:none;color:#cfc8d8;min-height:15px}
.pl .mid{text-align:center;font:400 30px/1 Anton,sans-serif;min-width:64px}
.pl .mid small{display:block;font:700 12px/1 "Barlow Condensed",sans-serif;letter-spacing:.06em;color:#cfc8d8;margin-bottom:3px}
.pl .sign{position:absolute;left:50%;top:calc(74px + env(safe-area-inset-top));transform:translateX(-50%);min-width:210px;padding:12px 18px 14px;border-radius:16px;text-align:center;font:400 34px/1 Anton,sans-serif;letter-spacing:.02em;background:#17151c;border:3px solid #fff;box-shadow:0 10px 30px #0009}
.pl .sign[hidden]{display:none}
.pl .sign small{display:block;font:600 14px/1.2 Barlow,sans-serif;letter-spacing:0;margin-top:4px}
.pl .sign u{display:block;height:6px;border-radius:3px;background:#0005;margin-top:9px;overflow:hidden;text-decoration:none}.pl .sign u i{display:block;height:100%;background:currentColor;transform-origin:left}
.pl .sign.esq{background:#f5b82e;color:#17151c;border-color:#17151c}.pl .sign.cub{background:#2f5be0;color:#fff}.pl .sign.pega{background:#1f9d6b;color:#fff}.pl .sign.info{font-size:22px;border-color:#f5b82e}
.pl .mira{position:absolute;width:74px;height:74px;margin:-37px 0 0 -37px;border-radius:50%;border:5px solid #ff4d40;box-shadow:0 0 22px #ff4d40;pointer-events:none}
.pl .mira[hidden]{display:none}
.pl .pop{position:absolute;left:50%;top:40%;transform:translate(-50%,0);font:400 28px/1 Anton,sans-serif;text-shadow:0 2px 0 #000,0 0 14px #000;pointer-events:none;white-space:nowrap;transition:transform .7s ease-out,opacity .7s ease-in}
.pl .pop.va{transform:translate(-50%,-70px);opacity:0}
.pl .pop.b{color:#35e0a0}.pl .pop.m{color:#ff6a5c}.pl .pop.n{color:#f5b82e}
.pl .dolor{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle,#d9302a00 45%,#d9302acc 100%);opacity:0}
.pl .pip{position:absolute;left:10px;bottom:calc(12px + env(safe-area-inset-bottom));width:min(30vw,150px);aspect-ratio:3/4;border-radius:14px;overflow:hidden;border:2px solid #ffffff55;background:#000}
.pl .pip canvas{width:100%;height:100%;display:block}.pl .pip[hidden]{display:none}
.pl .pip b{position:absolute;left:0;right:0;bottom:0;padding:3px 6px;font:600 12px/1.2 Barlow,sans-serif;background:#000a;text-align:center}
.pl .top2{position:absolute;right:10px;bottom:calc(12px + env(safe-area-inset-bottom));display:flex;gap:8px}
.pl button{font:inherit;color:#fff;background:#26222e;border:1.5px solid #3a3442;border-radius:12px;min-height:48px;padding:8px 14px;font-weight:700;cursor:pointer}
.pl button:focus-visible{outline:3px solid #f5b82e;outline-offset:2px}
.pl .go{background:#d9302a;border-color:#d9302a;font:400 22px/1 Anton,sans-serif;letter-spacing:.02em;min-height:56px;padding:12px 20px}
.pl .pad{position:absolute;left:10px;right:10px;bottom:calc(72px + env(safe-area-inset-bottom));display:grid;grid-template-columns:1fr 1fr;gap:8px}
.pl .pad[hidden]{display:none}.pl .pad button{min-height:62px;font-size:18px}.pl .pad button small{display:block;font-weight:500;color:#a59db0;font-size:12px}
.pl .pad .es{background:#f5b82e;border-color:#f5b82e;color:#17151c}.pl .pad .cu{background:#2f5be0;border-color:#2f5be0}.pl .pad .es small,.pl .pad .cu small{color:inherit;opacity:.8}
.pl .capa{position:absolute;inset:0;background:#0f0d13f2;display:flex;padding:calc(70px + env(safe-area-inset-top)) 18px calc(16px + env(safe-area-inset-bottom));overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y}
.pl.pre .capa{padding-top:calc(12px + env(safe-area-inset-top));padding-bottom:0;background:#0f0d13}.pl.pre .hud,.pl.pre .top2,.pl.pre .pad,.pl.pre .pip,.pl.pre .sin3d{display:none}
.pl .capa[hidden]{display:none}.pl .capa.clara{background:#0f0d13b8}
.pl .caja{width:min(100%,520px);display:grid;gap:12px;margin:auto}
.pl .cab{display:flex;align-items:center;justify-content:space-between;gap:10px}.pl .cab button{min-height:44px}
.pl .pie{position:sticky;bottom:0;display:grid;gap:8px;margin:0 -18px;padding:12px 18px calc(12px + env(safe-area-inset-bottom));background:#0f0d13;border-top:1px solid #2a2633}
.pl h2{font:400 clamp(30px,8vw,44px)/1.05 Anton,sans-serif;margin:0}.pl p{margin:0;color:#d9d3df;font-size:16px;line-height:1.45}
.pl ul{margin:0;padding:0;list-style:none;display:grid;gap:8px}.pl li{display:grid;grid-template-columns:26px 1fr;gap:10px;color:#d9d3df;font-size:15px;line-height:1.4}
.pl li i{width:26px;height:26px;border-radius:8px;display:block}.pl li b{color:#fff}
.pl .fila{display:flex;gap:8px;flex-wrap:wrap}.pl .fila>*{flex:1}
.pl .chip2{min-height:44px;border-radius:99px;padding:6px 12px}.pl .chip2[aria-pressed=true]{background:#fff;color:#17151c;border-color:#fff}
.pl label.chk{display:flex;gap:10px;align-items:flex-start;font-size:15px;color:#d9d3df}.pl label.chk input{width:22px;height:22px;accent-color:#d9302a;flex:none}
.pl .est{font-size:14px;color:#f5b82e}.pl .est:empty{display:none}
.pl .cuenta{font:400 120px/1 Anton,sans-serif;text-align:center}
.pl .aro{width:150px;height:150px;border-radius:50%;margin:0 auto;display:grid;place-items:center;font:700 16px Barlow,sans-serif;background:conic-gradient(#35d07f var(--p,0%),#2a2633 0)}
.pl .aro span{width:122px;height:122px;border-radius:50%;background:#0f0d13;display:grid;place-items:center;text-align:center;padding:10px}
.pl .nums{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.pl .nums div{background:#1b1822;border-radius:14px;padding:10px 6px;text-align:center}
.pl .nums b{display:block;font:400 28px/1.1 Anton,sans-serif}.pl .nums span{font-size:12px;color:#a59db0}
.pl .tip{background:#1b1822;border-left:5px solid #f5b82e;border-radius:12px;padding:12px 14px;color:#fff}
.pelea-in{max-width:760px;padding-bottom:calc(110px + env(safe-area-inset-bottom))}.pelea-in .pasos{display:grid;gap:10px;margin:16px 0}.pelea-in .pasos div{background:var(--soft);border-radius:16px;padding:14px}.pelea-in .pasos b{display:block;font:700 20px/1.15 "Barlow Condensed",sans-serif}.pelea-in .pasos span{color:var(--mute);font-size:15px}
.pelea-in .marca{color:var(--mute);margin:10px 0 0}.pelea-in .prueba{display:inline-block;font:700 13px/1 "Barlow Condensed",sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#17151c;background:var(--gold);padding:7px 10px;border-radius:8px;margin:18px 0 10px}
`;
const HTML = `
<div class="sin3d" hidden>Rival sin 3D en este teléfono.<br>Se juega igual con los carteles.</div>
<div class="dolor"></div>
<div class="hud"><div class="who"><span>Vos</span><div class="bar"><i id="plV"></i></div><div class="bar ag" id="plAb"><i id="plA"></i></div><small id="plAt"></small></div>
  <div class="mid"><small id="plR">Round 1</small><span id="plT">0:45</span></div>
  <div class="who r"><span>${RIVAL}</span><div class="bar"><i id="plRv"></i></div><small id="plRt"></small></div></div>
<div class="mira" id="plMira" hidden></div>
<div class="sign" id="plSign" hidden role="status" aria-live="assertive"><span></span><small></small><u><i></i></u></div>
<div class="pip" id="plPip" hidden><canvas id="plCv"></canvas><b id="plPipT"></b></div>
<div class="pad" id="plPad" hidden><button data-g="jab">Jab<small>tecla J</small></button><button data-g="cross">Directo<small>tecla K</small></button><button class="es" data-d="esquiva">Esquivar<small>mantener · A</small></button><button class="cu" data-d="cubre">Cubrirse<small>mantener · S</small></button></div>
<div class="top2"><button id="plPausa">Pausa</button><button id="plSalir" aria-label="Salir de la pelea">Salir</button></div>
<div class="capa" id="plCapa"><div class="caja" id="plCaja"></div></div>
<video id="plVid" playsinline muted hidden></video>`;

// ---------- sonido ----------
// Golpes, campana y público: efectos generados con ElevenLabs (sfx/pelea, ver FUENTE.md). Avisos y cuenta: sintetizados.
// Si un archivo todavía no cargó o no hay red, suena la versión sintetizada.
const SFX = ['campana', 'golpe-1', 'golpe-2', 'golpe-3', 'bloqueo', 'aire', 'esquive', 'recibido', 'ovacion', 'publico'];
function audio() {
  let AC = null; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
  const on = sonido(), B = {}, usos = {}; let amb = null, quiere = false, turno = 0;
  const tono = (f, d, tipo = 'sine', v = 0.2, t0 = 0, f2) => { if (!AC || !on) return; try { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + t0; o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.05); } catch (e) {} };
  const ruido = (d, v, f) => { if (!AC || !on) return; try { const n = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = AC.createBufferSource(), g = AC.createGain(), q = AC.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.buffer = b; s.connect(q).connect(g).connect(AC.destination); s.start(); } catch (e) {} };
  // devuelve false si ese sonido no está: quien llama pone el sintetizado
  const toca = (n, v = 1, vel = 1, t0 = 0) => { const b = B[n]; if (!b || !AC || !on) return false; try { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = vel; g.gain.value = v; s.connect(g).connect(AC.destination); s.start(AC.currentTime + t0); usos[n] = (usos[n] || 0) + 1; return true; } catch (e) { return false; } };
  function ambiente(v) {
    quiere = v; if (!AC || !on) return;
    if (v && !amb && B.publico) { try { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = B.publico; s.loop = true; s.loopStart = 0.08; s.loopEnd = B.publico.duration - 0.08; g.gain.setValueAtTime(0.0001, AC.currentTime); g.gain.linearRampToValueAtTime(0.2, AC.currentTime + 1.2); s.connect(g).connect(AC.destination); s.start(0, 0.08); amb = { s, g }; usos.publico = 1; } catch (e) {} }
    else if (!v && amb) { const a = amb; amb = null; try { a.g.gain.setTargetAtTime(0.0001, AC.currentTime, 0.4); a.s.stop(AC.currentTime + 2); } catch (e) {} }
  }
  if (AC && on) for (const n of SFX) fetch(`sfx/pelea/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => new Promise((ok, ko) => AC.decodeAudioData(a, ok, ko))).then(b => { B[n] = b; if (n === 'publico' && quiere) ambiente(true); }).catch(() => {});
  return { despierta() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} if (AC && AC.state === 'suspended') AC.resume().catch(() => {}); },   // en iPhone, para que suene con el interruptor de silencio
    cierra() { try { AC && AC.close(); } catch (e) {} }, pausa(v) { if (!AC) return; try { v ? AC.suspend() : AC.resume(); } catch (e) {} },
    ambiente, get listos() { return Object.keys(B).length; }, usos,
    // el público se levanta un momento con un buen golpe
    anima(k) { if (!amb) return; try { const t = AC.currentTime; amb.g.gain.cancelScheduledValues(t); amb.g.gain.setTargetAtTime(0.2 + 0.3 * k, t, 0.08); amb.g.gain.setTargetAtTime(0.2, t + 0.5, 0.6); } catch (e) {} },
    ovacion: v => toca('ovacion', v),
    aviso: () => tono(520, 0.09, 'square', 0.12), abre: () => { tono(660, 0.08, 'triangle', 0.16); tono(990, 0.14, 'triangle', 0.16, 0.07); }, tic: () => tono(880, 0.07, 'square', 0.1),
    // k de 0 a 1: un golpe flojo suena más corto y agudo, uno fuerte más grave y lleno
    pega: k => { turno = (turno + 1) % 3; if (!toca('golpe-' + (turno + 1), 0.4 + 0.6 * k, 1.3 - 0.35 * k)) { ruido(0.12, 0.25 + 0.5 * k, 900 + 1600 * k); tono(140, 0.14, 'sine', 0.2 + 0.35 * k, 0, 50); } },
    guardia: () => { if (!toca('bloqueo', 0.75)) ruido(0.07, 0.18, 500); },
    aire: () => { if (!toca('aire', 0.5)) ruido(0.12, 0.07, 2600); },
    duele: (k = 1) => { if (!toca('recibido', 0.6 + 0.4 * k)) { ruido(0.2, 0.7, 700); tono(90, 0.25, 'sine', 0.5, 0, 38); } },
    esquive: () => { if (!toca('esquive', 0.6)) ruido(0.2, 0.12, 3400); },
    campana: (n = 1) => { for (let i = 0; i < n; i++) if (!toca('campana', 0.8, 1, i * 0.42)) { tono(1318, 0.9, 'sine', 0.22, i * 0.28); tono(2637, 0.5, 'sine', 0.08, i * 0.28); } } };
}

// ---------- rival 3D: usa el ring y el personaje que la app ya tiene cargados ----------
async function escena(el) {
  let S3, S; try { S3 = await import('./stage3d.js'); S = await S3.load(); } catch (e) { S = null; }
  if (!S) return null;
  try {
    S3.unmount(); const T = S.T, par = S.par || (S.par = await S3.pareja(T, S.base, S.sc)), c = par.c; await c.prepare(['jab', 'cross', 'hook', 'esquiva']);
    const { createImpacto } = await import('./impacto3d.js'), imp = createImpacto(T); S.sc.add(imp.g);
    const cam = new T.PerspectiveCamera(36, 1, 0.1, 40), EX = new T.Vector3(1, 0, 0), Q = new T.Quaternion(), mira = new T.Vector3(0, 1.02, 0), st = c.state;
    const fuera = [S.mir, S.bag && S.bag.g, S.el && S.el.g, S.imp && S.imp.g].filter(Boolean).map(o => [o, o.visible]);
    fuera.forEach(([o]) => { o.visible = false; }); par.g.visible = true; par.g.position.set(0, 0, 0); par.g.scale.set(1, 1, 1); par.g.rotation.set(0, 0, 0); c.setGear('box'); c.setHand('fist');
    c.mix.stopAllAction(); st.idle.reset(); st.idle.play(); st.act = st.idle; st.cur = null; st.cap = null;
    el.insertBefore(S.cv, el.firstChild); let w = 0, h = 0, rec = 0, cae = 0, cayendo = false, tiembla = 0, t = 0;
    return {
      juega(n) { c.play(n); }, sacude(k) { rec = Math.max(rec, k); }, golpeado(k) { tiembla = Math.max(tiembla, k); }, cae() { cayendo = true; }, levanta() { cayendo = false; cae = 0; },
      impacto() { const p = c.wpos(c.bone('head')); p.z += 0.14; p.y -= 0.05; imp.golpe(t, p, new T.Vector3(0, 0, -1)); },
      // dónde queda en pantalla la mano que va a pegar
      mano(l) { const p = c.wpos(c.bone('hand_' + l)).project(cam); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h]; },
      dibuja(dt) {
        const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return; t += dt;
        if (W !== w || H !== h) { w = W; h = H; S.R.setPixelRatio(Math.min(S.pr, 1.6)); S.R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w > h ? 30 : 36; cam.updateProjectionMatrix(); }
        c.update(dt); rec *= Math.exp(-dt * 7); tiembla *= Math.exp(-dt * 9);
        if (rec > 0.01) { for (const [n, k] of [['spine_02', 0.16], ['spine_03', 0.16], ['head', 0.3]]) { const b = c.bone(n); c.setWorld(b, Q.setFromAxisAngle(EX, -rec * k).clone().multiply(c.wq(b))); } c.root.updateMatrixWorld(true); }
        cae = cl(cae + (cayendo ? dt / 0.9 : -dt * 3)); const e = cae * cae * (3 - 2 * cae); par.g.rotation.x = -1.48 * e; par.g.position.set(0, 0.16 * e, -0.5 * e); par.g.updateMatrixWorld(true);
        const d = w > h ? 3.3 : 3.15; cam.position.set(Math.sin(t * 31) * 0.035 * tiembla, 1.42 + Math.cos(t * 37) * 0.03 * tiembla, d); cam.lookAt(mira); cam.updateMatrixWorld(true);
        S.R.setViewport(0, 0, w, h); S.R.setScissor(0, 0, w, h); S.arena.update(cam, c); imp.update(t, cam); S.R.shadowMap.autoUpdate = true; S.R.clear(); S.R.render(S.sc, cam);
      },
      cierra() { S.sc.remove(imp.g); par.g.visible = false; par.g.rotation.set(0, 0, 0); par.g.position.set(0, 0, 0); c.setGear('wraps'); fuera.forEach(([o, v]) => { o.visible = v; }); if (S.cv.parentNode === el) S.cv.remove(); S.w = 0; S.pose = null; }
    };
  } catch (e) { console.warn('pelea 3D:', e && e.message); return null; }
}

let estilo = false, abierta = null;
export const estadoPelea = () => abierta && abierta();
function estilos() { if (estilo) return; estilo = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }

// ---------- la pelea ----------
export function abrirPelea({ nivel = 'normal', alCerrar } = {}) {
  estilos();
  const el = document.createElement('div'); el.className = 'pl'; el.innerHTML = HTML; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Pelea de boxeo'); document.body.appendChild(el); document.body.style.overflow = 'hidden';
  const $ = s => el.querySelector(s), vid = $('#plVid'), cv = $('#plCv'), ctx = cv.getContext('2d'), capa = $('#plCapa'), caja = $('#plCaja'), sign = $('#plSign'), A = audio();
  let modo = 'puerta', cam = false, suave = false, P = null, G = null, R = null, raf = 0, last = 0, pausa = false, sinVerte = 0, cuenta = 0, cerrado = false, signT = 0, signD = 0, miraL = null, dolor = 0, tic = 9, finT = 0;
  const tec = { esquiva: false, cubre: false };
  escena(el).then(r => { if (cerrado) { r && r.cierra(); return; } R = r; if (!r) $('.sin3d').hidden = false; });

  const cartel = (cls, txt, sub = '', dur = 0) => { sign.hidden = false; sign.className = 'sign ' + cls; sign.children[0].textContent = txt; sign.children[1].textContent = sub; sign.children[2].hidden = !dur; signT = 0; signD = dur; };
  const pop = (txt, cls = 'n', y = 40) => { const e = document.createElement('div'); e.className = 'pop ' + cls; e.textContent = txt; e.style.top = y + '%'; el.appendChild(e); requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('va'))); setTimeout(() => e.remove(), 800); };
  const muestra = html => { caja.innerHTML = html; capa.hidden = false; capa.classList.remove('clara'); const b = caja.querySelector('button'); if (b) b.focus({ preventScroll: true }); };

  function puerta() {
    modo = 'puerta'; el.classList.add('pre');
    muestra(`<div class="cab"><h2>Pelea de boxeo</h2><button id="plX">Cerrar</button></div><p>Tres rounds de 45 segundos contra ${RIVAL}. Pegás, esquivás y te cubrís con tu cuerpo.</p>
      <ul><li><i style="background:#f5b82e"></i><span><b>Amarillo: esquivá.</b> Tronco a un costado, o agachate.</span></li>
      <li><i style="background:#2f5be0"></i><span><b>Azul: cubrite.</b> Los dos guantes pegados a la cara.</span></li>
      <li><i style="background:#1f9d6b"></i><span><b>Verde: pegá.</b> Jab y directo, con la otra mano arriba.</span></li></ul>
      <div class="fila" role="group" aria-label="Nivel">${Object.entries(NIVEL).map(([k, v]) => `<button class="chip2" data-n="${k}" aria-pressed="${k === nivel}">${v.n}</button>`).join('')}</div>
      <label class="chk"><input type="checkbox" id="plSuave"><span>Movimientos chicos: alcanza con inclinarte un poco, sin agacharte.</span></label>
      <p style="font-size:14px">Dejá 2 metros libres. Teléfono a la altura del pecho, a 2 metros, y parate un poco en diagonal. Si te mareás o algo duele, pará. El video no sale del teléfono.</p>
      <div class="pie"><p class="est" id="plEst"></p><div class="fila"><button class="go" id="plCam">Activar cámara</button><button id="plBot">Jugar con botones</button></div></div>`);
    $('#plX').onclick = cierra;
    caja.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { nivel = b.dataset.n; caja.querySelectorAll('[data-n]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    $('#plBot').onclick = () => { A.despierta(); suave = $('#plSuave').checked; cam = false; arranca(); };
    $('#plCam').onclick = async () => {
      A.despierta(); suave = $('#plSuave').checked; const e = $('#plEst'), b = $('#plCam'); b.disabled = true; e.textContent = 'Abriendo la cámara…';
      try { await TR.startCam(vid, 'user'); } catch (x) { e.textContent = x && x.name === 'NotAllowedError' ? 'Permiso de cámara denegado. Activalo en el navegador o jugá con botones.' : 'No se pudo abrir la cámara. Podés jugar con botones.'; b.disabled = false; return; }
      e.textContent = 'Cargando el detector de postura (unos segundos la primera vez)…';
      try { await TR.loadPose(); } catch (x) { TR.stopCam(); e.textContent = 'No se pudo cargar el detector. Podés jugar con botones.'; b.disabled = false; return; }
      if (cerrado) { TR.stopCam(); return; } cam = true; arranca();
    };
  }
  function arranca() {
    el.classList.remove('pre'); P = crearPelea({ nivel }); P.tolerancia(cam ? 0.22 : 0.03); G = crearGestos({ zurdo: zurdo(), suave }); if (R) R.levanta();
    $('#plPip').hidden = !cam; $('#plPad').hidden = cam; sign.hidden = true; pinta();
    if (cam) { modo = 'calibra'; muestra(`<h2>Ponete en guardia</h2><div class="aro" id="plAro"><span id="plAroT">Buscándote…</span></div><p style="text-align:center">Los dos puños a la altura de la cara, quieto un segundo. Tenés que verte de la cadera para arriba.</p>`); capa.classList.add('clara'); }
    else cuentaAtras();
  }
  function cuentaAtras() { modo = 'cuenta'; cuenta = 3.3; muestra('<div class="cuenta" id="plN">3</div>'); capa.classList.add('clara'); }
  function descanso(n) {
    modo = 'descanso';
    muestra(`<h2>Fin del round ${n}</h2><p class="tip">${consejo(P.E.st)}</p><p>Round ${n + 1} en <b id="plDs">20</b> s. Respirá y soltá los hombros.</p><div class="fila"><button class="go" id="plSigue">Seguir ya</button></div>`);
    $('#plSigue').onclick = () => { A.despierta(); P.seguir(); };
  }
  function fin() {
    modo = 'fin'; A.ambiente(false); const E = P.E, S = E.st, D = lee(), tit = E.gana === 'vos' ? '¡Ganaste!' : E.gana === 'rival' ? 'Ganó ' + RIVAL : 'Empate', sig = { facil: 'normal', normal: 'dificil' }[nivel];
    D.peleas = (D.peleas || 0) + 1; D[nivel] = D[nivel] || { g: 0, p: 0 }; D[nivel][E.gana === 'vos' ? 'g' : 'p']++; guarda(D);
    muestra(`<h2>${tit}</h2><p>${E.por === 'KO' ? 'Por nocaut en el round ' + E.round : 'Por puntos, después de ' + ROUNDS + ' rounds'} · nivel ${NIVEL[nivel].n}</p>
      <div class="nums"><div><b>${S.llegaron}/${S.tirados}</b><span>golpes que llegaron</span></div><div><b>${S.tirados ? Math.round(S.qs / S.tirados * 100) : 0}%</b><span>técnica media</span></div><div><b>${S.contras}</b><span>contragolpes</span></div>
      <div><b>${S.esquives}</b><span>esquives</span></div><div><b>${S.cubiertos}</b><span>cubiertos</span></div><div><b>${S.comidos}</b><span>te llegaron</span></div></div>
      <p class="tip">${consejo(S)}</p>
      <div class="fila"><button class="go" id="plOtra">Revancha</button>${E.gana === 'vos' && sig ? `<button id="plSube">Subir a ${NIVEL[sig].n}</button>` : ''}<button id="plFin">Salir</button></div>`);
    $('#plOtra').onclick = () => { A.despierta(); arranca(); }; $('#plFin').onclick = cierra; const s = $('#plSube'); if (s) s.onclick = () => { nivel = sig; A.despierta(); arranca(); };
  }
  function pinta() {
    const E = P.E, r = Math.max(0, Math.ceil(E.reloj));
    $('#plV').style.transform = `scaleX(${E.vos / 100})`; $('#plRv').style.transform = `scaleX(${E.rival / E.max})`; $('#plA').style.transform = `scaleX(${E.aguante / 100})`;
    $('#plAb').classList.toggle('bajo', E.aguante < 20); $('#plAt').textContent = E.aguante < 20 ? 'Sin aire: pegás la mitad' : 'Aguante';
    $('#plR').textContent = E.fase === 'descanso' ? 'Descanso' : 'Round ' + E.round + ' de ' + ROUNDS; $('#plT').textContent = Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0');
  }
  function evento(e) {
    if (e.k === 'aviso') { A.aviso(); miraL = e.tipo === 'cross' ? 'r' : 'l'; cartel(e.pide === 'esquiva' ? 'esq' : 'cub', e.pide === 'esquiva' ? 'ESQUIVÁ' : 'CUBRITE', 'Viene un ' + { jab: 'jab', cross: 'directo', hook: 'gancho' }[e.tipo], e.dur); }
    else if (e.k === 'sale') { if (R) R.juega(e.tipo); A.aire(); }
    else if (e.k === 'llega') {
      miraL = null; if (sign.classList.contains('esq') || sign.classList.contains('cub')) sign.hidden = true;
      if (e.res === 'esquive') { A.esquive(); pop('¡Esquive!', 'b', 52); }
      else if (e.res === 'cubre') { A.guardia(); pop(e.d ? 'Cubierto −' + Math.round(e.d) : 'Bloqueado', 'b', 52); }
      else { A.duele(e.res === 'limpio' ? 1 : 0.5); dolor = e.res === 'limpio' ? 1 : 0.6; if (R) R.golpeado(e.res === 'limpio' ? 1 : 0.6); pop((e.res === 'limpio' ? '¡Sin guardia! −' : 'Te llegó −') + Math.round(e.d), 'm', 52); if (navigator.vibrate) try { navigator.vibrate(60); } catch (x) {} }
    }
    else if (e.k === 'abre') { A.abre(); cartel('pega', '¡PEGÁ!', 'Está abierto', e.dur); }
    else if (e.k === 'pega') { const f = e.mult > 1; A.pega(cl(e.d / 9)); if (f) A.anima(cl(e.d / 9)); if (R) { R.sacude(cl(e.d / 6, 0.15, 1)); if (f) R.impacto(); } pop(f ? TR.grade(e.q)[0] + ' ' + Math.round(e.d) : e.cansado ? 'Sin aire' : 'En la guardia', f ? 'b' : 'n', 30); }
    else if (e.k === 'aire') pop('Al aire', 'n', 30);
    else if (e.k === 'leido') { if (R) R.juega('esquiva'); cartel('info', 'Te leyó', 'Variá los golpes', 1); A.aire(); }
    else if (e.k === 'descanso') { A.campana(2); sign.hidden = true; miraL = null; descanso(e.n); }
    else if (e.k === 'round') { A.campana(1); modo = 'pelea'; capa.hidden = true; }
    else if (e.k === 'fin') { A.campana(3); A.ovacion(e.por === 'KO' ? 0.9 : 0.55); sign.hidden = true; miraL = null; if (e.quien === 'vos' && e.por === 'KO' && R) R.cae(); if (e.quien === 'rival' && e.por === 'KO') dolor = 1.6; modo = 'cierre'; finT = 1.7; }
  }
  function cuadro(now) {
    if (cerrado) return; raf = requestAnimationFrame(cuadro); const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    let g = null;
    if (cam && TR.camOn()) {
      const r = Math.min(2, devicePixelRatio || 1), cw = Math.round(cv.clientWidth * r), ch = Math.round(cv.clientHeight * r); if (cw && (cv.width !== cw || cv.height !== ch)) { cv.width = cw; cv.height = ch; }
      const d = TR.detectAll(vid, now); g = G && modo !== 'puerta' ? G.lee(d && d.l, d && d.w, vid.videoWidth || 640, vid.videoHeight || 480, now / 1000) : null;
      TR.drawCam(ctx, vid, d && d.l, true, g && g.ok ? (g.esquiva ? 0.7 : g.cubre ? 0.9 : g.guardia ? 0.9 : 0.3) : null);
      $('#plPipT').textContent = !g || !g.ok ? 'No te veo' : g.esquiva ? 'Esquivando' : g.cubre ? 'Cubierto' : g.guardia ? 'En guardia' : 'Guardia baja';
    }
    if (modo === 'calibra' && g) { $('#plAro').style.setProperty('--p', Math.round(g.listo * 100) + '%'); $('#plAroT').textContent = !g.ok ? 'No te veo de la cadera para arriba' : g.guardia ? 'Quieto…' : 'Subí los puños a la cara'; if (G.base) cuentaAtras(); }
    else if (modo === 'cuenta' && !pausa) { const a = Math.ceil(cuenta - 0.3); cuenta -= dt; const b = Math.ceil(cuenta - 0.3); if (b !== a && b > 0) A.tic(); $('#plN').textContent = b > 0 ? b : '¡Pelea!'; if (cuenta <= 0) { modo = 'pelea'; capa.hidden = true; A.campana(1); A.ambiente(true); } }
    else if ((modo === 'pelea' || modo === 'descanso') && !pausa) {
      // si la cámara te pierde, la pelea espera: nadie recibe un golpe por salirse del cuadro
      if (cam && modo === 'pelea') { sinVerte = g && g.ok ? 0 : sinVerte + dt; if (sinVerte > 1.2) { cartel('info', 'No te veo', 'Volvé al cuadro: la pelea espera'); R && R.dibuja(dt); return; } if (sign.classList.contains('info') && sign.children[0].textContent === 'No te veo') sign.hidden = true; }
      if (cam && g && g.ok) { P.defensa({ esquiva: g.esquiva, cubre: g.cubre, guardia: g.guardia }); if (modo === 'pelea') for (const x of g.golpes) P.golpe(x); } else if (!cam) P.defensa({ esquiva: tec.esquiva, cubre: tec.cubre, guardia: true });
      P.tick(dt); for (const e of P.eventos()) evento(e); pinta();
      if (modo === 'descanso') { const s = $('#plDs'); if (s) s.textContent = Math.max(0, Math.ceil(P.E.reloj)); }
      if (P.E.fase === 'pelea' && P.E.reloj < 5.05) { const k = Math.ceil(P.E.reloj); if (k < tic && k > 0) A.tic(); tic = k; } else tic = 9;
    }
    else if (modo === 'cierre') { finT -= dt; if (finT <= 0) fin(); }
    if (!sign.hidden && signD) { signT += pausa ? 0 : dt; sign.children[2].firstChild.style.transform = `scaleX(${cl(1 - signT / signD)})`; if (signT > signD + 0.25) sign.hidden = true; }
    const m = $('#plMira'); if (miraL && R && !pausa) { const [x, y] = R.mano(miraL); m.hidden = false; m.style.left = x + 'px'; m.style.top = y + 'px'; } else m.hidden = true;
    dolor = Math.max(0, dolor - dt * 2.2); $('.dolor').style.opacity = cl(dolor);
    if (R) R.dibuja(pausa ? 0 : dt);
  }
  function pausar(v) {
    if (modo !== 'pelea' && modo !== 'cuenta') return; pausa = v; $('#plPausa').textContent = v ? 'Seguir' : 'Pausa'; A.pausa(v);
    if (v) { muestra('<h2>Pausa</h2><div class="fila"><button class="go" id="plVuelve">Seguir</button><button id="plDeja">Salir</button></div>'); $('#plVuelve').onclick = () => pausar(false); $('#plDeja').onclick = cierra; }
    else if (modo === 'cuenta') { muestra('<div class="cuenta" id="plN"></div>'); capa.classList.add('clara'); } else capa.hidden = true;
  }
  function cierra() {
    if (cerrado) return; cerrado = true; cancelAnimationFrame(raf); TR.stopCam(); if (R) R.cierra(); A.cierra(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', vis);
    el.remove(); document.body.style.overflow = ''; if (alCerrar) alCerrar();
  }
  const pegaBoton = tipo => { if (modo === 'pelea' && !pausa && !cam) P.golpe({ tipo, q: 0.7, otra: true }); };
  const kd = e => { if (e.repeat) return; const k = e.key.toLowerCase(); if (k === 'escape') { if (modo === 'pelea' || modo === 'cuenta') pausar(!pausa); else cierra(); } else if (k === 'j') pegaBoton('jab'); else if (k === 'k') pegaBoton('cross'); else if (k === 'a') tec.esquiva = true; else if (k === 's') tec.cubre = true; };
  const ku = e => { const k = e.key.toLowerCase(); if (k === 'a') tec.esquiva = false; else if (k === 's') tec.cubre = false; };
  const vis = () => { if (document.hidden) pausar(true); };
  addEventListener('keydown', kd); addEventListener('keyup', ku); document.addEventListener('visibilitychange', vis);
  el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => pegaBoton(b.dataset.g));
  el.querySelectorAll('[data-d]').forEach(b => { const on = v => e => { e.preventDefault(); tec[b.dataset.d] = v; }; b.onpointerdown = on(true); b.onpointerup = b.onpointercancel = b.onpointerleave = on(false); });
  $('#plPausa').onclick = () => pausar(!pausa); $('#plSalir').onclick = cierra;
  puerta(); raf = requestAnimationFrame(cuadro); abierta = () => ({ modo, pausa, sonidos: A.listos, usos: A.usos });
  return { cierra, get estado() { return { modo, pausa, cam, E: P && P.E, base: G && G.base, sonidos: A.listos, usos: A.usos }; } };
}

// ---------- página de entrada (#pelea) ----------
export function pelea(view) {
  estilos(); const D = lee(), marca = Object.entries(NIVEL).filter(([k]) => D[k]).map(([k, v]) => `${v.n}: ${D[k].g} ganadas, ${D[k].p} perdidas`).join(' · ');
  view.innerHTML = `<section class="sec pelea-in"><span class="prueba">Nuevo · en prueba</span><h1>Pelea de boxeo</h1>
    <p class="lead2">Ya no es solo imitar al coach: enfrente hay un rival que ataca. Esquivás y te cubrís de verdad, y pegás cuando queda abierto. Cuanto mejor la técnica, más daño.</p>
    <div class="ctas" style="margin-top:16px"><button class="btn big" id="plAbre">Pelear</button></div>
    <div class="pasos"><div><b>Leé el golpe</b><span>${RIVAL} avisa antes de pegar. Amarillo se esquiva, azul se cubre.</span></div><div><b>Contragolpeá</b><span>Después de una buena defensa queda abierto un segundo: ahí tus golpes valen el doble.</span></div><div><b>Cuidá el aire</b><span>Tirar golpes sin parar te deja sin aguante y pegás la mitad.</span></div></div>
    <div class="ctas"><a class="btn alt" href="#d/bx">Practicar boxeo antes</a></div>
    ${marca ? `<p class="marca">Tu marca. ${marca}</p>` : ''}</section>`;
  view.querySelector('#plAbre').onclick = () => abrirPelea({ alCerrar: () => { if (location.hash === '#pelea') pelea(view); } });
}
