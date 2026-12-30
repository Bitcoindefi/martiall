// Modo Pelea: un rival con barra de vida en el ring y las técnicas que llegan al ritmo, como en un juego de baile.
// En tu turno hacés la técnica cuando su dibujo entra en el círculo: la nota (Perfecto, Bien, OK o Fallo) es el daño. En el turno del rival, avisa el golpe y te pide una defensa.
// Las reglas están en pelea-motor.js y la lectura de la esquiva y el bloqueo en pelea-gestos.js; acá van la pantalla, el rival 3D y el sonido.
import * as TR from './track.js';
import * as VO from './voice.js';
import { M } from './moves.js';
import './moves2.js';
import { crearPelea, RIVALES, ORDEN, ROUNDS, SEG, ATAQUE, DEFENSA, ordenDe, BONO_JUSTO, abierto, siguiente, tecnicasDe, aCorregir, consejo } from './pelea-motor.js';
import { crearGestos } from './pelea-gestos.js';
import * as FX from './sfx.js';

const KEY = 'mt-pelea';
const lee = () => { try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); d.ganados = d.ganados || {}; d.marca = d.marca || {}; return d; } catch (e) { return { ganados: {}, marca: {} }; } };
const guarda = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
const ajuste = () => { try { return JSON.parse(localStorage.getItem('rdp') || '{}').set || {}; } catch (e) { return {}; } };
const sonido = () => ajuste().snd !== false, zurdo = () => ajuste().stance === 's', conVoz = () => ajuste().voz !== false;
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const foto = id => `fotos/${id}.webp`;
// el bloqueo de patada: rodilla arriba, con cualquiera de las dos piernas
const CHK = M.check.hits[0].c.slice(0, 2).map(c => ({ ...c, p: c.p.map(k => k[0] === 'L' ? 'X' + k[1] : k) }));
// cómo se ve cada rival: color del pantalón, tamaño y desde dónde se lo mira (al de Muay Thai hay que verle las piernas)
const ASPECTO = { principiante: { short: [1, 1, 1], esc: 0.95, d: 3.7, y: 0.86 }, boxeador: { short: [0.05, 0.05, 0.07], esc: 1, d: 3.8, y: 0.88 }, muaythai: { short: [0.3, 2.6, 0.2], esc: 1.05, d: 4.5, y: 0.8 } };
const COLOR = { cubre: '#2f5be0', esquiva: '#ffd23f', check: '#a05cff' }, ALTO = { cara: 24, cuerpo: 36, pierna: 50 };
const CORTO = { cross: 'Directo', hook: 'Gancho', upper: 'Uppercut', elbow: 'Codo', knee: 'Rodilla', rkick: 'Patada', lowkick: 'Patada baja', teep: 'Teep' }, corto = id => CORTO[id] || M[id].n;
const NOTA = { p: '¡Perfecto!', b: 'Bien', o: 'OK', f: 'Fallo' };

// ---------- textos de la pelea ----------
const coma = n => String(n).replace('.', ',');
const masDe = bono => bono >= BONO_JUSTO ? 'x2' : '+50 %';
function textoCombo(E) {
  if (E.practica) return '';
  const mult = E.mult > 1 ? ' <b>x' + coma(E.mult) + '</b>' : '';
  const combo = E.combo >= 2 ? 'Combo ' + E.combo + mult : '';
  return E.bono > 1 ? combo + ' <em>Golpe ' + masDe(E.bono) + '</em>' : combo;
}
function textoDano(e) {
  if (e.d <= 0) return e.msg;
  const mult = e.mult > 1 ? ' · x' + coma(e.mult) : '', bono = e.bono ? ' · ' + masDe(e.bx) : '';
  return '−' + Math.round(e.d) + mult + bono;
}
function textoEsquives(S) {
  if (!S.justos) return 'esquives';
  return 'esquives, ' + S.justos + (S.justos > 1 ? ' justos' : ' justo');
}
const nombreMarca = m => {
  if (m.k !== 'defensa') return corto(m.id);
  return m.pide === 'esquiva' ? ordenDe(m).n : DEFENSA[m.pide].n;
};
function textoFrenado(e) {
  if (e.justo) return '¡Justo!';
  return e.pide === 'esquiva' ? '¡Esquivado!' : '¡Bloqueado!';
}
function textoRecibido(e) {
  if (e.res === 'limpio') return 'Te entró: ' + ordenDe(e).como.toLowerCase();
  if (e.otro) return 'Ese lado no: ' + ordenDe(e).como.toLowerCase();
  return 'A medias: pedía ' + DEFENSA[e.pide].n.toLowerCase();
}
// los tres renglones de lo que toca ahora: de quién es el turno, qué hacer y qué golpe viene
function textoAhora(m, nombre) {
  if (!m) return ['', '', ''];
  if (m.k !== 'defensa') return ['Tu turno', corto(m.id), ''];
  const conLado = m.avisado && (m.lado === 'izq' || m.lado === 'der'), golpe = ATAQUE[m.id].n, un = golpe.split(' ')[0].endsWith('a') ? 'una ' : 'un ';
  return [conLado ? 'Esquivá a tu' : 'Ataca ' + nombre, ordenDe(m).orden, m.avisado ? 'Viene ' + un + golpe : ''];
}
// la flecha de hacia dónde esquivar; verde cuando ya te estás moviendo bien
function claseFlecha(m) {
  if (!m?.avisado || m.pide !== 'esquiva') return 'flecha';
  const ya = m.desde == null ? '' : ' ya';
  return 'flecha ' + (m.lado || 'libre') + ya;
}
function textoCamara(g) {
  if (!g?.ok) return 'No te veo';
  if (g.abajo) return 'Esquivando abajo';
  if (g.izq) return 'Esquivando a la izquierda';
  if (g.der) return 'Esquivando a la derecha';
  if (g.cubre) return 'Cubierto';
  return g.guardia ? 'En guardia' : 'Guardia baja';
}

const CSS = `
.pl{position:fixed;inset:0;z-index:50;background:#1a0f33;--ink:#07040d;--vio:#1a0f33;--vio2:#2b1a55;--am:#ffd23f;--rs:#ff2a6d;--tq:#19d3c5;--cy:#00e5ff;--pt:radial-gradient(circle,#ffffff1f 0 1.6px,#0000 2px) 0 0/9px 9px;color:#fff;overflow:hidden;font-family:Barlow,system-ui,sans-serif;touch-action:manipulation;user-select:none;-webkit-user-select:none;--s:clamp(104px,30vmin,170px)}
.pl canvas.c3d{position:absolute;inset:0;width:100%;height:100%;display:block}
.pl .sin3d{position:absolute;inset:0;display:grid;place-items:center;align-content:center;gap:6px;color:#a59db0;font-weight:600;text-align:center;padding:24px 24px 30vh}.pl .sin3d[hidden]{display:none}
.pl .sin3d img{width:min(78vw,52vh);aspect-ratio:1;transform:scaleX(-1);filter:brightness(.8) contrast(1.1) drop-shadow(0 12px 30px #000)}
.pl .borde{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .15s;box-shadow:inset 0 0 0 10px var(--c,#fff),inset 0 0 90px var(--c,#fff)}.pl .borde.on{opacity:.9}
.pl .hud{position:absolute;left:0;right:0;top:0;padding:calc(10px + env(safe-area-inset-top)) 12px 26px;display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:start;background:linear-gradient(#1a0f33f2 55%,#1a0f3300)}
.pl .who{display:grid;gap:5px;font:700 18px/1 "Barlow Condensed",sans-serif;letter-spacing:.05em;text-transform:uppercase;min-width:0}
.pl .who.r{text-align:right}.pl .who>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pl .bar{height:24px;border-radius:8px;background:#3a2670 var(--pt);overflow:hidden;position:relative;border:3px solid var(--ink);box-shadow:3px 3px 0 var(--ink),0 0 0 2px #fff}
.pl .bar i{position:absolute;inset:0;transform-origin:left;background:#19d3c5;transition:transform .25s ease-out}.pl .bar u{position:absolute;inset:0;transform-origin:left;background:#fff;transition:transform .7s .2s ease-in;text-decoration:none}
.pl .who.r .bar i,.pl .who.r .bar u{transform-origin:right}.pl .who.r .bar i{background:#ff2a6d}
.pl .who small{font:700 19px/1.1 "Barlow Condensed",sans-serif;letter-spacing:.03em;color:#fff;min-height:26px;white-space:nowrap}.pl .who small b{color:#ffd23f;font:400 26px/1 Anton,sans-serif;margin-left:2px}.pl .who small em{font-style:normal;color:#19d3c5}
.pl .mid{text-align:center;font:400 38px/1 Anton,sans-serif;min-width:76px}
.pl .mid small{display:block;font:700 14px/1 "Barlow Condensed",sans-serif;letter-spacing:.06em;color:#cfc8d8;margin-bottom:3px;text-transform:uppercase}
.pl .aviso2{position:absolute;left:50%;top:calc(92px + env(safe-area-inset-top));transform:translateX(-50%);padding:6px 14px;border-radius:99px;background:#ffd23f;color:#07040d;font:700 15px/1.2 "Barlow Condensed",sans-serif;letter-spacing:.05em;text-transform:uppercase;white-space:nowrap}.pl .aviso2[hidden]{display:none}
.pl .sign{position:absolute;left:50%;top:calc(126px + env(safe-area-inset-top));transform:translateX(-50%);width:min(92vw,520px);padding:12px 16px 14px;border-radius:18px;text-align:center;font:400 clamp(34px,10.5vmin,64px)/1 Anton,sans-serif;letter-spacing:.02em;background:#07040d;border:4px solid var(--ink);box-shadow:6px 6px 0 var(--ink),0 0 0 3px #fff}
.pl .sign[hidden]{display:none}
.pl .sign small{display:block;font:700 clamp(17px,4.6vmin,26px)/1.2 "Barlow Condensed",sans-serif;letter-spacing:.03em;margin-top:5px;text-transform:uppercase}
.pl .sign u{display:block;height:8px;border-radius:4px;background:#0005;margin-top:9px;overflow:hidden;text-decoration:none}.pl .sign u i{display:block;height:100%;background:currentColor;transform-origin:left}
.pl .sign.esquiva{background:#ffd23f;color:#07040d}.pl .sign.cubre{background:#2f5be0;color:#fff}.pl .sign.check{background:#a05cff;color:#fff}.pl .sign.info{font-size:clamp(24px,7vmin,40px);border-color:#ffd23f}
.pl .mira{position:absolute;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;border:6px solid var(--c,#ff2a6d);box-shadow:0 0 26px var(--c,#ff2a6d);pointer-events:none}.pl .mira[hidden]{display:none}
.pl .pop{width:max-content;max-width:94vw;z-index:2;position:absolute;left:50%;top:40%;transform:translate(-50%,0);font:400 clamp(34px,10vmin,60px)/1 Anton,sans-serif;-webkit-text-stroke:6px var(--ink);paint-order:stroke fill;text-shadow:4px 4px 0 var(--ink);pointer-events:none;white-space:nowrap;transition:transform .8s ease-out,opacity .8s ease-in;text-align:center}
.pl .pop small{display:block;white-space:normal;-webkit-text-stroke:4px var(--ink);text-shadow:2px 2px 0 var(--ink);font:700 .5em/1.1 "Barlow Condensed",sans-serif;letter-spacing:.03em}
.pl .pop.va{transform:translate(-50%,-80px);opacity:0}
.pl .pop.p{color:#00e5ff}.pl .pop.b{color:#ffd23f}.pl .pop.o{color:#ff9a3d}.pl .pop.f{color:#ff2a6d}.pl .pop.ok{color:#19d3c5}.pl .pop.m{color:#ff2a6d}
.pl .flecha{position:absolute;inset:0;pointer-events:none;visibility:hidden}.pl .flecha i{position:absolute;display:none;filter:drop-shadow(0 0 0 var(--ink)) drop-shadow(4px 4px 0 var(--ink))}.pl .flecha i::before{content:"";display:block;width:clamp(74px,21vmin,150px);height:clamp(74px,21vmin,150px);background:var(--am);clip-path:polygon(50% 6%,100% 52%,72% 52%,72% 96%,28% 96%,28% 52%,0 52%)}
.pl .flecha .fi{left:10px;top:38%;--g:-90deg}.pl .flecha .fd{right:10px;top:38%;--g:90deg}.pl .flecha .fa{left:50%;top:46%;margin-left:calc(clamp(74px,21vmin,150px)/-2);--g:180deg}.pl .flecha i{transform:rotate(var(--g));animation:plFl .5s ease-in-out infinite alternate}
.pl .flecha.izq,.pl .flecha.der,.pl .flecha.abajo,.pl .flecha.libre{visibility:visible}.pl .flecha.izq .fi,.pl .flecha.der .fd,.pl .flecha.abajo .fa,.pl .flecha.libre .fi,.pl .flecha.libre .fd{display:block}.pl .flecha.ya i{animation:none}.pl .flecha.ya i::before{background:var(--tq)}
@keyframes plFl{from{transform:rotate(var(--g)) translateY(8px)}to{transform:rotate(var(--g)) translateY(-8px)}}@media (prefers-reduced-motion:reduce){.pl .flecha i{animation:none}}
.pl.fuera .flecha{display:none}
.pl .dolor{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle,#0000 0 2.4px,#ff2a6d 2.9px) 0 0/11px 11px;-webkit-mask:radial-gradient(circle,#0000 42%,#000 100%);mask:radial-gradient(circle,#0000 42%,#000 100%);opacity:0}
.pl .ko{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;font:400 clamp(90px,34vmin,220px)/1 Anton,sans-serif;color:var(--am);-webkit-text-stroke:10px var(--ink);paint-order:stroke fill;text-shadow:8px 8px 0 var(--rs);letter-spacing:.04em}.pl .ko[hidden]{display:none}.pl .ko span{animation:plKo .5s cubic-bezier(.2,2,.4,1) both}
@keyframes plKo{from{transform:scale(2.6);opacity:0}to{transform:none;opacity:1}}
.pl .ahora{position:absolute;left:14px;right:14px;bottom:calc(126px + var(--s) + env(safe-area-inset-bottom));pointer-events:none}.pl .ahora b,.pl .ahora em{-webkit-text-stroke:5px var(--ink);paint-order:stroke fill;text-shadow:3px 3px 0 var(--ink)}.pl .ahora em{-webkit-text-stroke-width:3px}
.pl .ahora small{display:table;font:700 16px/1 "Barlow Condensed",sans-serif;letter-spacing:.08em;text-transform:uppercase;padding:5px 10px;border-radius:8px;background:var(--tq);color:var(--ink);border:2px solid var(--ink);box-shadow:3px 3px 0 var(--ink);text-shadow:none}.pl .ahora.rv small{background:var(--rs);color:#fff}.pl .ahora small:empty{display:none}
.pl .ahora b{display:table;max-width:100%;font:400 clamp(40px,13vmin,84px)/1.02 Anton,sans-serif;letter-spacing:.02em;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pl .ahora em{display:block;font:700 clamp(17px,4.8vmin,26px)/1.1 "Barlow Condensed",sans-serif;font-style:normal;text-transform:uppercase;letter-spacing:.04em;margin-top:5px}.pl .ahora em:empty{display:none}
.pl .ahora u{display:none;height:12px;border-radius:6px;background:#000a;margin-top:6px;overflow:hidden;width:min(72vw,380px);border:2px solid #fff;text-decoration:none;box-sizing:border-box}.pl .ahora u i{display:block;height:100%;background:var(--c);transform-origin:left}
.pl .ahora.al u{display:block}.pl .ahora.al b{box-sizing:border-box;background:var(--c);color:var(--t,#fff);padding:2px 14px 7px;border-radius:14px;-webkit-text-stroke:0;text-shadow:none;border:3px solid var(--ink);box-shadow:5px 5px 0 var(--ink),0 0 0 2px #fff;animation:plAl .3s ease-out;transform-origin:left bottom}
@keyframes plAl{from{transform:scale(1.3)}to{transform:none}}
.pl .estalla{position:absolute;width:0;height:0;pointer-events:none}.pl .estalla i{position:absolute;left:0;top:0;width:var(--d,260px);height:var(--d,260px);margin:calc(var(--d,260px)/-2) 0 0 calc(var(--d,260px)/-2);border-radius:50%;opacity:0}
.pl .estalla i:nth-child(1){background:repeating-conic-gradient(from 6deg,var(--am) 0 8deg,#0000 8deg 20deg,var(--rs) 20deg 26deg,#0000 26deg 40deg,var(--tq) 40deg 45deg,#0000 45deg 60deg);-webkit-mask:radial-gradient(circle,#0000 22%,#000 26%,#000 52%,#0000 70%);mask:radial-gradient(circle,#0000 22%,#000 26%,#000 52%,#0000 70%)}
.pl .estalla i:nth-child(2){background:radial-gradient(circle,#fff 0 3px,#0000 3.6px) 0 0/12px 12px;-webkit-mask:radial-gradient(circle,#000 0 30%,#0000 62%);mask:radial-gradient(circle,#000 0 30%,#0000 62%)}
.pl .estalla i:nth-child(3){width:calc(var(--d,260px)*.42);height:calc(var(--d,260px)*.42);margin:calc(var(--d,260px)*-.21) 0 0 calc(var(--d,260px)*-.21);border:5px solid var(--cy);box-shadow:6px -2px 0 -1px var(--rs),-6px 2px 0 -1px var(--cy);box-sizing:border-box}
.pl .estalla.va i{animation:plEst .36s cubic-bezier(.2,.9,.3,1)}.pl .estalla.va i:nth-child(1){animation-name:plEstR}
@keyframes plEst{0%{opacity:1;transform:scale(.3)}60%{opacity:1}100%{opacity:0;transform:scale(1.1)}}@keyframes plEstR{0%{opacity:1;transform:scale(.25) rotate(-12deg)}60%{opacity:1}100%{opacity:0;transform:scale(1.25) rotate(8deg)}}
@media (prefers-reduced-motion:reduce){.pl .estalla.va i{animation-duration:.01s}}
.pl .mid.poco span{color:#ff2a6d}
.pl .ko.chico{font-size:clamp(60px,21vmin,150px)}
.pl .blanco.flash{animation:plFlash .45s ease-out}@keyframes plFlash{from{box-shadow:0 0 0 10px var(--f,#fff),0 0 50px 12px var(--f,#fff),inset 0 0 30px var(--f,#fff);border-color:var(--f,#fff);transform:scale(1.14)}to{transform:none}}
.pl .carril{position:absolute;left:0;right:0;bottom:calc(112px + env(safe-area-inset-bottom));height:var(--s);pointer-events:none;overflow:hidden}
.pl .carril::before{content:"";position:absolute;left:0;right:0;top:22%;bottom:22%;background:linear-gradient(90deg,#1a0f33d9,#1a0f3399 60%,#1a0f3300)}
.pl .blanco{position:absolute;left:20%;top:50%;width:var(--s);height:var(--s);margin:calc(var(--s)/-2) 0 0 calc(var(--s)/-2);border-radius:50%;border:6px solid var(--am);box-shadow:0 0 0 4px var(--ink),inset 0 0 0 3px var(--ink);background:radial-gradient(circle,#ffd23f55 0 1.8px,#0000 2.2px) 0 0/9px 9px;box-sizing:border-box}
.pl .marca{position:absolute;left:0;top:50%;width:calc(var(--s)*.88);height:calc(var(--s)*.88);margin:calc(var(--s)*-.44) 0 0 calc(var(--s)*-.44);border-radius:50%;background:var(--tq) radial-gradient(circle,#ffffff66 0 1.8px,#0000 2.2px) 0 0/9px 9px;border:4px solid #fff;overflow:hidden;will-change:transform;box-sizing:border-box;box-shadow:0 0 0 3px var(--ink),5px 5px 0 var(--ink)}
.pl .marca img{position:absolute;left:-9%;top:-4%;width:118%;height:118%;object-fit:cover;display:block}
.pl .marca b{position:absolute;left:0;right:0;bottom:0;padding:3px 0 7px;font:700 15px/1 "Barlow Condensed",sans-serif;letter-spacing:.04em;text-transform:uppercase;text-align:center;background:var(--c,#000c)}
.pl .marca.defensa{border-color:var(--c);border-width:6px;background:color-mix(in srgb,var(--c) 45%,#07040d)}.pl .marca.defensa b{color:#fff}.pl .marca.esquiva b{color:#07040d}
.pl .marca.ya{transition:transform .4s ease-out,opacity .4s ease-in;opacity:0}
.pl .marca.ya.p{border-color:#00e5ff;box-shadow:0 0 30px #00e5ff}.pl .marca.ya.b{border-color:#ffd23f;box-shadow:0 0 30px #ffd23f}.pl .marca.ya.o{border-color:#ff9a3d}.pl .marca.ya.f{border-color:#ff2a6d;filter:grayscale(1)}.pl .marca.ya.ok{border-color:#19d3c5;box-shadow:0 0 30px #19d3c5}
.pl .pip{position:absolute;left:10px;bottom:calc(10px + env(safe-area-inset-bottom));width:72px;height:96px;border-radius:12px;overflow:hidden;border:2px solid #ffffff55;background:#000}
.pl .pip canvas{width:100%;height:100%;display:block}.pl .pip[hidden]{display:none}
.pl .pipT{position:absolute;left:92px;right:178px;bottom:calc(12px + env(safe-area-inset-bottom));min-height:44px;display:flex;align-items:center;font:600 14px/1.25 Barlow,sans-serif;color:#d9d3df;text-shadow:0 1px 4px #000}
.pl .top2{position:absolute;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));display:flex;gap:8px}
.pl button{font:inherit;color:#fff;background:#33206a;border:2.5px solid var(--ink);box-shadow:3px 3px 0 var(--ink);border-radius:12px;min-height:48px;padding:8px 14px;font-weight:700;cursor:pointer}
.pl button:focus-visible{outline:3px solid #ffd23f;outline-offset:2px}.pl button:disabled{opacity:.6}
.pl .go{background:#ff2a6d;border-color:#ff2a6d;font:400 22px/1 Anton,sans-serif;letter-spacing:.02em;min-height:56px;padding:12px 20px}
.pl .capa{position:absolute;inset:0;background:var(--pt),#1a0f33f2;display:flex;padding:calc(70px + env(safe-area-inset-top)) 18px calc(16px + env(safe-area-inset-bottom));overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y}
.pl.pre .capa{padding-top:calc(12px + env(safe-area-inset-top));padding-bottom:0;background:var(--pt),#1a0f33}.pl.pre .hud,.pl.pre .top2,.pl.pre .pip,.pl.pre .pipT,.pl.pre .sin3d,.pl.pre .carril,.pl.pre .ahora,.pl.pre .aviso2{display:none}
.pl.fuera .carril,.pl.fuera .ahora{visibility:hidden}
.pl .capa[hidden]{display:none}.pl .capa.clara{background:#1a0f33b8}
.pl .caja{width:min(100%,520px);display:grid;gap:12px;margin:auto}
.pl .cab{display:flex;align-items:center;justify-content:space-between;gap:10px}.pl .cab button{min-height:44px}
.pl .pie{position:sticky;bottom:0;display:grid;gap:8px;margin:0 -18px;padding:12px 18px calc(12px + env(safe-area-inset-bottom));background:#1a0f33;border-top:1px solid #3a2670}
.pl h2{font:400 clamp(30px,8vw,44px)/1.05 Anton,sans-serif;margin:0}.pl p{margin:0;color:#d9d3df;font-size:16px;line-height:1.45}
.pl ul{margin:0;padding:0;list-style:none;display:grid;gap:8px}.pl li{display:grid;grid-template-columns:26px 1fr;gap:10px;color:#d9d3df;font-size:15px;line-height:1.4}
.pl li i{width:26px;height:26px;border-radius:50%;display:block;border:3px solid #fff;box-sizing:border-box}.pl li b{color:#fff}
.pl .cab h2 small{display:block;font:700 16px/1.2 "Barlow Condensed",sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#ff2a6d;margin-top:2px}
.pl h3{font:700 19px/1.15 "Barlow Condensed",sans-serif;letter-spacing:.02em;margin:6px 0 -4px;color:#fff}.pl p.chico{font-size:14px;color:#a59db0}
.pl .datos{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.pl .datos div{background:#2b1a55;border-radius:14px;padding:10px 4px;text-align:center}.pl .datos b{display:block;font:400 24px/1.1 Anton,sans-serif;text-transform:capitalize}.pl .datos span{font-size:13px;color:#a59db0;font-weight:600}
.pl .defs{display:grid;gap:6px}.pl .defs div{display:grid;grid-template-columns:56px 1fr;gap:10px;align-items:center;background:#2b1a55;border-left:6px solid var(--c);border-radius:12px;padding:6px 10px 6px 6px}.pl .defs img{width:56px;height:56px;border-radius:50%;background:color-mix(in srgb,var(--c) 45%,#07040d);object-fit:cover}.pl .defs span{font-size:14px;line-height:1.3;color:#d9d3df}.pl .defs b{display:block;font:700 19px/1.1 "Barlow Condensed",sans-serif;color:#fff}
.pl .fila{display:flex;gap:8px;flex-wrap:wrap}.pl .fila>*{flex:1 1 40%}
.pl .est{font-size:14px;color:#ffd23f}.pl .est:empty{display:none}
.pl .cuenta{font:400 clamp(120px,44vmin,260px)/1 Anton,sans-serif;text-align:center;text-shadow:0 6px 0 #000}
.pl .cuenta.txt{font-size:clamp(64px,23vmin,150px)}
.pl .aro{width:150px;height:150px;border-radius:50%;margin:0 auto;display:grid;place-items:center;font:700 16px Barlow,sans-serif;background:conic-gradient(#19d3c5 var(--p,0%),#3a2670 0)}
.pl .aro span{width:122px;height:122px;border-radius:50%;background:#1a0f33;display:grid;place-items:center;text-align:center;padding:10px}
.pl .nums{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.pl .nums div{border-radius:14px;padding:10px 4px;text-align:center;color:#07040d}
.pl .nums b{display:block;font:400 30px/1.1 Anton,sans-serif}.pl .nums span{font-size:13px;font-weight:700}
.pl .nums.g{grid-template-columns:repeat(4,1fr)}.pl .nums.g div{background:#2b1a55;color:#fff}.pl .nums.g span{color:#a59db0;font-weight:600}
.pl .tip{background:#2b1a55;border-left:5px solid #ffd23f;border-radius:12px;padding:12px 14px;color:#fff}
.pl .corr{display:grid;grid-template-columns:76px 1fr;gap:12px;align-items:center;background:#2b1a55;border-radius:14px;padding:10px}.pl .corr img{width:76px;height:76px;border-radius:12px;background:#33206a}.pl .corr small{display:block;color:#a59db0;font-weight:600;font-size:13px}.pl .corr b{display:block;font:700 22px/1.1 "Barlow Condensed",sans-serif}.pl .corr span{color:#d9d3df;font-size:15px}
.pl .abre{background:#12a89d;border-radius:14px;padding:12px 14px;font-weight:700;font-size:17px}
.pl .tecs{display:flex;gap:8px;overflow-x:auto;padding-bottom:2px}.pl .tecs figure{margin:0;flex:none;width:74px;text-align:center;font:700 13px/1.15 "Barlow Condensed",sans-serif;letter-spacing:.02em;text-transform:uppercase;color:#d9d3df}.pl .tecs img{width:74px;height:74px;border-radius:50%;background:#2b1a55;border:3px solid #fff;box-sizing:border-box;object-fit:cover;display:block;margin-bottom:4px}.pl .tecs figure.d img{border-color:var(--c)}
.pelea-in{max-width:760px;padding-bottom:calc(110px + env(safe-area-inset-bottom))}
.pelea-in .rivs{display:grid;gap:10px;margin:18px 0}
.pelea-in .riv{display:grid;grid-template-columns:auto 1fr auto;gap:4px 14px;align-items:center;text-align:left;width:100%;font:inherit;color:inherit;background:var(--soft);border:2px solid transparent;border-radius:18px;padding:14px;cursor:pointer}
.pelea-in .riv i{grid-row:1/3;width:54px;height:54px;border-radius:50%;display:grid;place-items:center;font:400 26px/1 Anton,sans-serif;font-style:normal;color:#fff;background:#ff2a6d}
.pelea-in .riv b{font:700 24px/1.1 "Barlow Condensed",sans-serif}.pelea-in .riv b small{font:600 15px/1 Barlow,sans-serif;color:var(--mute);margin-left:6px}
.pelea-in .riv span{grid-column:2;color:var(--mute);font-size:15px;line-height:1.35}
.pelea-in .riv em{grid-row:1/3;grid-column:3;font:700 14px/1.1 "Barlow Condensed",sans-serif;font-style:normal;letter-spacing:.06em;text-transform:uppercase;padding:7px 10px;border-radius:8px;background:var(--gold);color:#07040d;text-align:center}
.pelea-in .riv.ganado em{background:#12a89d;color:#fff}.pelea-in .riv.cerrado{opacity:.6;cursor:default}.pelea-in .riv.cerrado i{background:#6d6678}.pelea-in .riv.cerrado em{background:transparent;color:var(--mute);border:1.5px solid currentColor}
.pelea-in .riv:not(.cerrado):hover,.pelea-in .riv:focus-visible{border-color:#ff2a6d;outline:none}
.pelea-in .pasos{display:grid;gap:10px;margin:16px 0}.pelea-in .pasos div{background:var(--soft);border-radius:16px;padding:14px}.pelea-in .pasos b{display:block;font:700 20px/1.15 "Barlow Condensed",sans-serif}.pelea-in .pasos span{color:var(--mute);font-size:15px}
.pelea-in .prueba{display:inline-block;font:700 13px/1 "Barlow Condensed",sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#07040d;background:var(--gold);padding:7px 10px;border-radius:8px;margin:18px 0 10px}
`;
const HTML = `
<div class="sin3d" hidden><img id="plFoto" src="${foto('gbx')}" alt=""><span>Rival sin 3D en este teléfono. Se juega igual.</span></div>
<div class="dolor"></div><div class="estalla" id="plEst"><i></i><i></i><i></i></div><div class="borde" id="plBorde"></div>
<div class="hud"><div class="who"><span>Vos</span><div class="bar"><u id="plVu"></u><i id="plV"></i></div><small id="plCombo"></small></div>
  <div class="mid"><small id="plR">Round 1</small><span id="plT">1:00</span></div>
  <div class="who r"><span id="plNom"></span><div class="bar"><u id="plRu"></u><i id="plRv"></i></div><small id="plRt"></small></div></div>
<div class="aviso2" id="plPrac" hidden>Práctica sin cámara: no suma puntos ni daño</div>
<div class="mira" id="plMira" hidden></div>
<div class="flecha" id="plFle" aria-hidden="true"><i class="fi"></i><i class="fd"></i><i class="fa"></i></div>
<div class="ahora" id="plAhora"><small></small><b></b><em></em><u><i></i></u></div>
<div class="carril" id="plCarril"><div class="blanco" id="plBlanco"></div></div>
<div class="sign" id="plSign" hidden role="status" aria-live="assertive"><span></span><small></small><u><i></i></u></div>
<div class="ko" id="plKo" hidden><span></span></div>
<div class="pip" id="plPip" hidden><canvas id="plCv"></canvas></div><div class="pipT" id="plPipT"></div>
<div class="top2"><button id="plPausa">Pausa</button><button id="plSalir" aria-label="Salir de la pelea">Salir</button></div>
<div class="capa" id="plCapa"><div class="caja" id="plCaja"></div></div>
<video id="plVid" playsinline muted hidden></video>`;

// ---------- sonido ----------
// Efectos generados con ElevenLabs (sfx/pelea, ver sfx/FUENTE.md). Si un archivo todavía no cargó o no hay red, suena la versión sintetizada.
const SFX = ['campana', 'golpe-1', 'golpe-2', 'golpe-3', 'jab-1', 'jab-2', 'jab-3', 'bloqueo', 'aire', 'esquive', 'recibido', 'ovacion', 'publico', 'aviso', 'abre', 'tac'].map(n => 'pelea/' + n).concat(['ritmo', 'perfecto', 'bien', 'ok', 'fallo'].map(n => 'ui/' + n));
function audio() {
  let AC = null; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
  const on = sonido(); let amb = null, quiere = false, turno = 0;
  const tono = (f, d, tipo = 'sine', v = 0.2, t0 = 0, f2) => { if (!AC || !on) return; try { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + t0; o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.05); } catch (e) {} };
  const ruido = (d, v, f) => { if (!AC || !on) return; try { const n = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = AC.createBufferSource(), g = AC.createGain(), q = AC.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.buffer = b; s.connect(q).connect(g).connect(AC.destination); s.start(); } catch (e) {} };
  const toca = (n, v = 1, vel = 1, t0 = 0) => on && !!FX.toca(AC, 'pelea/' + n, v, vel, t0);
  function ambiente(v) {
    quiere = v; if (!AC || !on) return;
    if (v && !amb && FX.listo('pelea/publico')) { const a = FX.toca(AC, 'pelea/publico', 0.0001); if (!a) return; try { a.s.loop = true; a.s.loopStart = 0.08; a.s.loopEnd = a.s.buffer.duration - 0.08; a.g.gain.setValueAtTime(0.0001, AC.currentTime); a.g.gain.linearRampToValueAtTime(0.2, AC.currentTime + 1.2); amb = a; } catch (e) {} }
    else if (!v && amb) { const a = amb; amb = null; try { a.g.gain.cancelScheduledValues(AC.currentTime); a.g.gain.setTargetAtTime(0.0001, AC.currentTime, 0.4); a.s.stop(AC.currentTime + 2); } catch (e) {} }
  }
  if (AC && on) FX.carga(AC, SFX).then(() => { if (quiere) ambiente(true); });
  return { despierta() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} if (AC && AC.state === 'suspended') AC.resume().catch(() => {}); },   // en iPhone, para que suene con el interruptor de silencio
    cierra() { try { AC && AC.close(); } catch (e) {} }, pausa(v) { if (!AC) return; try { v ? AC.suspend() : AC.resume(); } catch (e) {} },
    ambiente, get listos() { return SFX.filter(FX.listo).length; }, usos: FX.usos,
    // el público se levanta un momento con un buen golpe
    anima(k) { if (!amb) return; try { const t = AC.currentTime; amb.g.gain.cancelScheduledValues(t); amb.g.gain.setTargetAtTime(0.2 + 0.3 * k, t, 0.08); amb.g.gain.setTargetAtTime(0.2, t + 0.5, 0.6); } catch (e) {} },
    ovacion: v => toca('ovacion', v),
    // la nota de cada golpe y la marca del ritmo suenan igual que en el juego de siempre
    nota: k => { const n = { p: 'perfecto', b: 'bien', o: 'ok', f: 'fallo' }[k]; if (!(on && FX.toca(AC, 'ui/' + n, 0.6))) k === 'f' ? tono(160, 0.2, 'sawtooth', 0.1) : tono(k === 'p' ? 1320 : k === 'b' ? 988 : 660, 0.15, 'triangle', 0.16); },
    ritmo: () => { if (!(on && FX.toca(AC, 'ui/ritmo', 0.5))) tono(150, 0.14, 'sine', 0.3, 0, 45); },
    aviso: () => { if (!toca('aviso', 0.8)) tono(520, 0.09, 'square', 0.12); },
    abre: () => { if (!toca('abre', 0.8)) { tono(660, 0.08, 'triangle', 0.16); tono(990, 0.14, 'triangle', 0.16, 0.07); } },
    tic: () => { if (!toca('tac', 0.7)) tono(880, 0.07, 'square', 0.1); },
    // k de 0 a 1: los golpes flojos suenan a jab, seco y corto; los fuertes, a golpe lleno y más grave
    pega: k => { turno = (turno + 1) % 3; const ok = k < 0.4 ? toca('jab-' + (turno + 1), 0.55 + 0.6 * k, 1.05) : toca('golpe-' + (turno + 1), 0.4 + 0.6 * k, 1.15 - 0.2 * k); if (!ok) { ruido(0.12, 0.25 + 0.5 * k, 900 + 1600 * k); tono(140, 0.14, 'sine', 0.2 + 0.35 * k, 0, 50); } },
    guardia: () => { if (!toca('bloqueo', 0.75)) ruido(0.07, 0.18, 500); },
    aire: () => { if (!toca('aire', 0.5)) ruido(0.12, 0.07, 2600); },
    duele: (k = 1) => { if (!toca('recibido', 0.6 + 0.4 * k)) { ruido(0.2, 0.7, 700); tono(90, 0.25, 'sine', 0.5, 0, 38); } },
    esquive: () => { if (!toca('esquive', 0.6)) ruido(0.2, 0.12, 3400); },
    campana: (n = 1) => { for (let i = 0; i < n; i++) if (!toca('campana', 0.8, 1, i * 0.42)) { tono(1318, 0.9, 'sine', 0.22, i * 0.28); tono(2637, 0.5, 'sine', 0.08, i * 0.28); } } };
}

// Un rival con modelo propio: si 3d/rivales/manifest.json trae { "<rival>": { "dir": "rivales/beto" } } se carga esa carpeta (mismo formato que 3d/coach, con los guantes en la malla).
// Si no está o falla, pelea el personaje que la app ya tiene, con el pantalón de otro color.
// Con "escenario": "escenarios/barrio/escenario.glb" el rival pelea en su lugar: piso en y=0, centrado, pared del fondo hacia Z negativo. Si no carga, queda el ring.
// el material cómic a mano en un teléfono: localStorage 'mt-comic' = '0' lo apaga y '1' lo deja fijo aunque los cuadros vengan lentos
const comicFijo = () => { try { return localStorage.getItem('mt-comic'); } catch (e) { return null; } }, sinComic = () => comicFijo() === '0';
async function lugar(T, S, ruta) {
  S.lugares = S.lugares || {};
  if (!S.lugares[ruta]) S.lugares[ruta] = new Promise((ok, ko) => new T.GLTFLoader().load(S.base + ruta, g => ok(g.scene), undefined, ko)).catch(e => { console.warn('escenario:', e && e.message); delete S.lugares[ruta]; return null; });
  return S.lugares[ruta];
}
// El rival de siempre: el luchador de la app con el casco de gallo y los guantes, en una copia propia para poder vestirlo de cada rival.
async function gallo(T, S) {
  if (!S.gallo) S.gallo = (async () => { const { createCoach } = await import('./coach3d.js'), S3 = await import('./stage3d.js'), c = await createCoach(T, { base: S.base, face: S3.FACE, gear: 'box' }), g = new T.Group(); g.add(c.root); S.sc.add(g); await c.setMask(S3.CASCO); c.setGear('box'); c.setHand('fist'); g.visible = false; return { g, c, gallo: true, texturas: new Map() }; })().catch(e => { console.warn('rival:', e && e.message); S.gallo = null; return null; });
  return S.gallo;
}
async function propio(T, S, rival) {
  try { const r = await fetch(S.base + 'rivales/manifest.json'); if (!r.ok) return null; const m = (await r.json())[rival]; if (!m || !m.dir) return null;
    const { createCoach } = await import('./coach3d.js'), c = await createCoach(T, { base: S.base, dir: m.dir, gear: 'none' }), g = new T.Group(); g.add(c.root); S.sc.add(g); return { g, c, propio: true, esc: m.escenario || null }; } catch (e) { return null; }
}
// ---------- rival 3D: usa el ring y el personaje que la app ya tiene cargados ----------
async function escena(el, rival) {
  let S3, S; try { S3 = await import('./stage3d.js'); S = await S3.load(); } catch (e) { S = null; }
  if (!S) return null;
  try {
    S3.unmount(); const T = S.T, par = await propio(T, S, rival) || await gallo(T, S) || S.par || (S.par = await S3.pareja(T, S.base, S.sc)), c = par.c, A = ASPECTO[rival] || ASPECTO.principiante;
    await c.prepare([...new Set(RIVALES[rival].ataques.map(a => ATAQUE[a[0]].mov)), 'esquiva']);
    const { createImpacto } = await import('./impacto3d.js'), imp = createImpacto(T); S.sc.add(imp.g);
    // el rival va con el material cómic; si falla o el teléfono no da, queda con el material con que vino
    let comic = null, traje = null, ritmo = null;
    // el escenario del rival reemplaza al ring mientras dura la pelea
    const esc = par.esc ? await lugar(T, S, par.esc) : null, fondo = S.sc.background; let trajeEsc = null;
    if (esc) { esc.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } }); S.sc.add(esc); S.arena.root.visible = false; S.sc.background = new T.Color('#ffd23f'); }
    const cam = new T.PerspectiveCamera(36, 1, 0.1, 40), EX = new T.Vector3(1, 0, 0), Q = new T.Quaternion(), mira = new T.Vector3(0, A.y, 0), st = c.state;
    const fuera = [S.mir, S.bag && S.bag.g, S.el && S.el.g, S.imp && S.imp.g].filter(Boolean).map(o => [o, o.visible]);
    fuera.forEach(([o]) => { o.visible = false; }); par.g.visible = true; par.g.position.set(0, 0, 0); par.g.scale.setScalar(A.esc); par.g.rotation.set(0, 0, 0); if (!par.propio && !par.gallo) { c.setGear('box'); c.setHand('fist'); }   // el modelo propio ya trae los guantes puestos
    // el pantalón de cada rival: se tiñe el material y al salir vuelve a como estaba
    const tela = []; if (S.par && par !== S.par) S.par.g.visible = false; if (!par.propio && !par.gallo) par.g.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) if (/short/i.test(o.name + ' ' + (m.name || '')) && m.color) { tela.push([m, m.color.clone()]); m.color.setRGB(...A.short); } });
    // cada rival con su gallo: casco, piel, pantalón, guantes y proporciones propias
    let deshace = null; if (par.gallo) try { const GL = await import('./gallos.js'); deshace = GL.visteGallo(T, c, rival, par.texturas); par.g.scale.setScalar(GL.GALLOS[rival] ? GL.GALLOS[rival].esc : A.esc); } catch (e) { console.warn('gallo:', e && e.message); }
    // el efecto cómic va sobre el luchador ya vestido: guantes puestos y pantalón teñido
    if (sinComic() !== true) try { const K = await import('./comic3d.js'); comic = K.createComic(T); traje = comic.viste(c.root); ritmo = comicFijo() === '1' ? null : K.cuidaRitmo(traje); if (esc) trajeEsc = comic.viste(esc, { ancho: 0, borde: 0 }); } catch (e) { console.warn('material cómic:', e && e.message); comic = null; }
    c.mix.stopAllAction(); st.idle.reset(); st.idle.play(); st.act = st.idle; st.cur = null; st.cap = null;
    el.insertBefore(S.cv, el.firstChild); let w = 0, h = 0, luzG = 0, rec = 0, dobla = 0, cojea = 0, cae = 0, cayendo = false, tiembla = 0, cerca = 0, viene = 0, t = 0, ex = 0, ey = 0, vaX = 0, vaY = 0;
    const HUESO = { cara: 'head', cuerpo: 'spine_02', pierna: 'calf_l' };
    return {
      juega(n) { c.play(n); }, golpeado(k) { tiembla = Math.max(tiembla, k); }, cae() { cayendo = true; }, levanta() { cayendo = false; cae = 0; }, amaga(v) { viene = v ? 1 : 0; },
      // la vista acompaña tu cabeza al esquivar: x de -1 (tu izquierda) a 1 (tu derecha), y de 0 a 1 agachado
      esquiva(x, y) { vaX = cl(x, -1, 1); vaY = cl(y); },
      // recibe el golpe donde corresponde: la cabeza se va atrás, el cuerpo se dobla, la pierna cede
      recibe(zona, k) { luzG = Math.max(luzG, 0.55 + 0.45 * k); if (zona === 'cara') rec = Math.max(rec, k); else if (zona === 'cuerpo') dobla = Math.max(dobla, k); else cojea = Math.max(cojea, k); },
      impacto(zona, k = 1) { const p = c.wpos(c.bone(HUESO[zona] || 'spine_02')); p.z += 0.14; if (zona === 'cara') p.y -= 0.05; imp.golpe(t, p, new T.Vector3(0, 0, -1), k); },
      zona(z) { const p = c.wpos(c.bone(HUESO[z] || 'spine_02')).project(cam); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h]; },
      // dónde queda en pantalla la mano o el pie que va a pegar
      mano(l) { const p = c.wpos(c.bone(l.length === 1 ? 'hand_' + l : l)).project(cam); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h]; },
      dibuja(dt) {
        const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return; t += dt;
        if (W !== w || H !== h) { w = W; h = H; S.R.setPixelRatio(Math.min(S.pr, 1.6)); S.R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w > h ? 30 : 36; cam.updateProjectionMatrix(); }
        c.update(dt); rec *= Math.exp(-dt * 7); dobla *= Math.exp(-dt * 6); cojea *= Math.exp(-dt * 5); tiembla *= Math.exp(-dt * 9); cerca += (viene - cerca) * (1 - Math.exp(-dt * 6));
        const gira = (lista, a) => { for (const [n, k] of lista) { const b = c.bone(n); c.setWorld(b, Q.setFromAxisAngle(EX, a * k).clone().multiply(c.wq(b))); } c.root.updateMatrixWorld(true); };
        if (rec > 0.01) gira([['spine_02', 0.16], ['spine_03', 0.16], ['head', 0.3]], -rec);
        if (dobla > 0.01) gira([['spine_01', 0.2], ['spine_02', 0.22], ['head', -0.12]], dobla);
        cae = cl(cae + (cayendo ? dt / 0.45 : -dt * 3)); const e = cae * cae * (3 - 2 * cae); par.g.rotation.x = -1.48 * e; par.g.rotation.z = 0.1 * cojea; par.g.position.set(0, 0.16 * e - 0.05 * cojea, -0.5 * e - 0.1 * dobla); par.g.updateMatrixWorld(true);
        const d = (w > h ? A.d - 0.3 : A.d) * (1 - 0.07 * cerca); const sigue = 1 - Math.exp(-dt * 11); ex += (vaX - ex) * sigue; ey += (vaY - ey) * sigue;
        cam.position.set(Math.sin(t * 31) * 0.035 * tiembla + 0.8 * ex, 1.42 + Math.cos(t * 37) * 0.03 * tiembla - 0.6 * ey - 0.12 * Math.abs(ex), d); mira.set(0.32 * ex, A.y + 0.12 * ey, 0); cam.lookAt(mira); cam.rotateZ(-0.13 * ex); cam.updateMatrixWorld(true);
        if (comic) { cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); comic.luz(cam, S.R.getPixelRatio()); luzG *= Math.exp(-dt * 14); comic.destello(luzG > 0.02 ? luzG : 0); if (ritmo && ritmo(dt) > 1) { ritmo = null; traje = null; } }
        S.R.setViewport(0, 0, w, h); S.R.setScissor(0, 0, w, h); S.arena.update(cam, c); imp.update(t, cam); S.R.shadowMap.autoUpdate = true; S.R.clear(); S.R.render(S.sc, cam);
      },
      get comic() { return !comic || !traje ? 'no' : traje.tinta ? 'completo' : 'sin tinta'; },
      get lugar() { return !!esc; },
      cierra() { if (traje) traje.quita(); if (trajeEsc) trajeEsc.quita(); if (esc) { S.sc.remove(esc); S.arena.root.visible = true; S.sc.background = fondo; } S.sc.remove(imp.g); tela.forEach(([m, col]) => m.color.copy(col)); if (deshace) deshace(); par.g.visible = false; par.g.rotation.set(0, 0, 0); par.g.position.set(0, 0, 0); par.g.scale.set(1, 1, 1); if (par.propio) S.sc.remove(par.g); else if (!par.gallo) c.setGear('wraps'); fuera.forEach(([o, v]) => { o.visible = v; }); if (S.cv.parentNode === el) S.cv.remove(); S.w = 0; S.pose = null; }
    };
  } catch (e) { console.warn('pelea 3D:', e && e.message); return null; }
}

let estilo = false, abierta = null;
export const estadoPelea = () => abierta && abierta();
function estilos() { if (estilo) return; estilo = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }

// ---------- la pelea ----------
// lector: para probar sin cámara. Recibe lo que hay que hacer en este cuadro y devuelve lo que "vio": { puntos: [[n, nota, aviso]], def: { cubre, esquiva, check, izq, der, abajo } }
export function abrirPelea({ rival = 'principiante', alCerrar, lector = null } = {}) {
  estilos(); if (!RIVALES[rival]) rival = 'principiante';
  const RV = RIVALES[rival], el = document.createElement('div'); el.className = 'pl'; el.innerHTML = HTML; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Pelea contra ' + RV.nombre); document.body.appendChild(el); document.body.style.overflow = 'hidden';
  const $ = s => el.querySelector(s), vid = $('#plVid'), cv = $('#plCv'), ctx = cv.getContext('2d'), capa = $('#plCapa'), caja = $('#plCaja'), sign = $('#plSign'), carril = $('#plCarril'), ahora = $('#plAhora'), A = audio();
  let rotulo = 0, modo = 'puerta', cam = false, P = null, G = null, LC = null, R = null, raf = 0, last = 0, pausa = false, sinVerte = 0, cuenta = 0, cerrado = false, signT = 0, signD = 0, miraL = null, dolor = 0, tic = 9, finT = 0, lento = 1, dicho = 0, sonado = 0, q = null;
  const marcas = new Map();
  $('#plNom').textContent = RV.nombre;
  escena(el, rival).then(r => { if (cerrado) { r && r.cierra(); return; } R = r; if (!r) $('.sin3d').hidden = false; });

  const cartel = (cls, txt, sub = '', dur = 0) => { sign.hidden = false; sign.className = 'sign ' + cls; sign.children[0].textContent = txt; sign.children[1].textContent = sub; sign.children[2].hidden = !dur; signT = 0; signD = dur; };
  const pop = (txt, cls = 'n', y = 40, sub = '') => { const e = document.createElement('div'); e.className = 'pop ' + cls; e.textContent = txt; if (sub) { const s = document.createElement('small'); s.textContent = sub; e.appendChild(s); } e.style.top = y + '%'; el.appendChild(e); requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('va'))); setTimeout(() => e.remove(), 900); };
  const muestra = html => { caja.innerHTML = html; capa.hidden = false; capa.classList.remove('clara'); el.classList.add('fuera'); const b = caja.querySelector('button'); if (b) b.focus({ preventScroll: true }); };
  const oculta = () => { capa.hidden = true; el.classList.remove('fuera'); };
  const borde = c => { const b = $('#plBorde'); b.classList.toggle('on', !!c); if (c) b.style.setProperty('--c', c); };
  const limpia = () => {
    for (const e of marcas.values()) e.remove();
    marcas.clear(); for (let i = 0; i < 3; i++) ahora.children[i].textContent = ''; ahora.classList.remove('al'); sign.hidden = true; miraL = null; $('#plFle').className = 'flecha'; borde(null); if (R) { R.amaga(false); R.esquiva(0, 0); }
    $('#plFoto').src = foto('gbx');
  };

  function puerta() {
    modo = 'puerta'; el.classList.add('pre'); const tec = tecnicasDe(rival), defs = [...new Set(RV.ataques.map(a => a[1]))], conLado = RV.ataques.some(a => a[2] && a[2] !== 'libre');
    muestra(`<div class="cab"><h2>${RV.nombre}<small>${RV.n}</small></h2><button id="plX">Cerrar</button></div>
      <div class="datos"><div><b>${RV.vida}</b><span>de vida</span></div><div><b>${RV.ritmo}</b><span>ritmo</span></div><div><b>${ROUNDS} × ${SEG} s</b><span>rounds</span></div></div>
      <h3>Tu turno: pegá cuando el dibujo entra en el círculo</h3>
      <div class="tecs">${tec.map(id => `<figure><img src="${foto(id)}" alt="">${corto(id)}</figure>`).join('')}</div>
      <p class="chico">Perfecto saca 10 de vida, Bien 7 y OK 4. Tres seguidas bien hechas multiplican el daño.</p>
      <h3>Su turno: avisa con un color, defendete</h3>
      <div class="defs">${defs.map(d => `<div style="--c:${COLOR[d]}"><img src="${foto(DEFENSA[d].foto)}" alt=""><span><b>${DEFENSA[d].n}</b>${d === 'esquiva' && conLado ? 'Seguí la flecha: a tu izquierda, a tu derecha o agachate' : DEFENSA[d].como}</span></div>`).join('')}</div>
      <p class="chico">Si lo frenás, tu próximo golpe pega un 50 % más. Si esquivás justo cuando sale el golpe, pega el doble.</p>
      <div class="pie"><p class="est" id="plEst"></p><div class="fila"><button class="go" id="plCam">Activar cámara</button><button id="plBot">Practicar sin cámara</button></div><p class="chico">Teléfono a la altura del pecho, a 2 metros.${RV.cuerpo ? ' Te tiene que ver de pies a cabeza.' : ''} El video no sale del teléfono. Sin cámara no hay notas ni daño.</p></div>`);
    $('#plX').onclick = cierra;
    $('#plBot').onclick = () => { A.despierta(); voz(); cam = false; arranca(); };
    $('#plCam').onclick = async () => {
      A.despierta(); voz(); const e = $('#plEst'), b = $('#plCam'); b.disabled = true; e.textContent = 'Abriendo la cámara…';
      try { await TR.startCam(vid, 'user'); } catch (x) { e.textContent = x && x.name === 'NotAllowedError' ? 'Permiso de cámara denegado. Activalo en el navegador o practicá sin cámara.' : 'No se pudo abrir la cámara. Podés practicar sin cámara.'; b.disabled = false; return; }
      e.textContent = 'Cargando el detector de postura (unos segundos la primera vez)…';
      try { await TR.loadPose(); } catch (x) { TR.stopCam(); e.textContent = 'No se pudo cargar el detector. Podés practicar sin cámara.'; b.disabled = false; return; }
      if (cerrado) { TR.stopCam(); return; } cam = true; arranca();
    };
  }
  function voz() { if (!conVoz()) return; try { VO.unlock(); VO.init().then(() => VO.loadCallouts()).catch(() => {}); } catch (e) {} }
  function arranca() {
    el.classList.remove('pre'); limpia(); P = crearPelea({ rival, practica: !cam && !lector }); P.tolerancia(cam ? 0.25 : 0.05); P.eventos(); G = crearGestos({ zurdo: zurdo() }); LC = TR.crearLector(); if (R) R.levanta(); lento = 1; dicho = 0; sonado = 0; dolor = 0;
    $('#plPip').hidden = !cam; $('#plPipT').hidden = !cam; $('#plPrac').hidden = !P.E.practica; $('#plKo').hidden = true; pinta();
    if (cam) { modo = 'calibra'; muestra(`<h2>Ponete en guardia</h2><div class="aro" id="plAro"><span id="plAroT">Buscándote…</span></div><p style="text-align:center">Los dos puños a la altura de la cara, quieto un segundo.${RV.cuerpo ? ' Alejate hasta verte de pies a cabeza.' : ' Tenés que verte de la cadera para arriba.'}</p>`); capa.classList.add('clara'); }
    else cuentaAtras();
  }
  function cuentaAtras() { modo = 'cuenta'; cuenta = 3.3; muestra('<div class="cuenta" id="plN">3</div>'); capa.classList.add('clara'); }
  function descanso(n) {
    modo = 'descanso'; limpia();
    muestra(`<h2>Fin del round ${n}</h2>${P.E.practica ? '' : `<p class="tip">${consejo(P.E.st)}</p>`}<p>Round ${n + 1} en <b id="plDs">15</b> s. Respirá y soltá los hombros.</p><div class="fila"><button class="go" id="plSigue">Seguir ya</button></div>`); capa.classList.add('clara');
    $('#plSigue').onclick = () => { A.despierta(); P.seguir(); };
  }
  function fin() {
    modo = 'fin'; A.ambiente(false); limpia(); $('#plKo').hidden = true; const E = P.E, S = E.st, D = lee(), gano = E.gana === 'vos', sig = siguiente(rival), nuevo = gano && sig && !D.ganados[rival];
    if (!E.practica) { D.peleas = (D.peleas || 0) + 1; const m = D.marca[rival] || (D.marca[rival] = { g: 0, p: 0 }); m[gano ? 'g' : 'p']++; if (gano) D.ganados[rival] = true; guarda(D); }
    const c = aCorregir(S), tit = E.practica ? 'Práctica terminada' : gano ? '¡Ganaste!' : E.gana === 'rival' ? 'Ganó ' + RV.nombre : 'Empate';
    const sub = E.practica ? 'Sin cámara no hay notas ni daño. Activala para pelear de verdad.' : E.por === 'KO' ? `Por nocaut en el round ${E.round}` : `Por decisión, después de ${ROUNDS} rounds: te quedó ${Math.round(E.vos)} % de vida y a ${RV.nombre} ${Math.round(E.rival / E.max * 100)} %`;
    muestra(`<h2>${tit}</h2><p>${sub}</p>
      ${E.practica ? '' : `${nuevo ? `<p class="abre">Desbloqueaste a ${RIVALES[sig].nombre}, ${RIVALES[sig].n.toLowerCase()}.</p>` : ''}
      <div class="nums"><div style="background:#00e5ff"><b>${S.p}</b><span>Perfecto</span></div><div style="background:#ffd23f"><b>${S.b}</b><span>Bien</span></div><div style="background:#ff9a3d"><b>${S.o}</b><span>OK</span></div><div style="background:#ff2a6d"><b>${S.f}</b><span>Fallo</span></div></div>
      <div class="nums g"><div><b>${S.mejor}</b><span>mejor combo</span></div><div><b>${S.frenados}/${S.ataques}</b><span>ataques frenados</span></div><div><b>${S.esquives}</b><span>${textoEsquives(S)}</span></div><div><b>${Math.round(S.dano)}</b><span>daño hecho</span></div></div>
      ${c ? `<div class="corr"><img src="${foto(c.id)}" alt=""><div><small>Técnica a corregir</small><b>${M[c.id].n} · ${Math.round(c.a * 100)} %</b><span>${c.msg || 'Hacela justo cuando el dibujo entra en el círculo.'}</span></div></div>` : S.notas ? '<p class="tip">Técnica limpia en todos los golpes.</p>' : ''}
      ${c && consejo(S) === c.msg + '.' ? '' : `<p class="tip">${consejo(S)}</p>`}`}
      <div class="fila"><button class="go" id="plOtra">Revancha</button>${gano && sig ? `<button id="plSube">Pelear con ${RIVALES[sig].nombre}</button>` : ''}${c ? '<button id="plVer">Ver la técnica</button>' : ''}<button id="plFin">Salir</button></div>`);
    $('#plOtra').onclick = () => { A.despierta(); arranca(); }; $('#plFin').onclick = cierra;
    const s = $('#plSube'); if (s) s.onclick = () => { cierra(); abrirPelea({ rival: sig, alCerrar, lector }); };
    const v = $('#plVer'); if (v) v.onclick = () => { cierra(); location.hash = '#t/' + c.id; };
  }
  const anuncia = (txt, seg = 1.1) => { const k = $('#plKo'); k.hidden = false; k.classList.add('chico'); k.innerHTML = '<span></span>'; k.firstChild.textContent = txt; rotulo = seg; };
  function pinta() {
    const E = P.E, r = Math.max(0, Math.ceil(E.reloj)), a = E.vos / 100, b = E.rival / E.max;
    for (const [id, v] of [['#plV', a], ['#plVu', a], ['#plRv', b], ['#plRu', b]]) $(id).style.transform = `scaleX(${v})`;
    $('#plCombo').innerHTML = textoCombo(E);
    $('#plRt').textContent = E.practica ? '' : Math.ceil(E.rival) + ' / ' + E.max;
    $('#plR').textContent = E.fase === 'descanso' ? 'Descanso' : 'Round ' + E.round + ' de ' + ROUNDS; $('.mid').classList.toggle('poco', E.fase === 'pelea' && r <= 10); $('#plT').textContent = Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0');
  }
  // las marcas viajan de derecha a izquierda y llegan al círculo justo en su momento
  function pista() {
    const E = P.E, W = carril.clientWidth, x0 = W * 0.2, ver = 2 * E.beat + 0.4, vel = (W - x0) / ver; let prox = null;
    for (const m of E.cola) {
      const falta = m.at - E.tr; if (falta > ver + 0.6) continue; if (!prox) prox = m;
      let e = marcas.get(m.n);
      if (!e) {
        const d = m.k === 'defensa', dibujo = foto(d ? DEFENSA[m.pide].foto : m.id); e = document.createElement('div');
        e.className = 'marca ' + (d ? 'defensa ' + m.pide : 'golpe'); if (d) e.style.setProperty('--c', COLOR[m.pide]);
        e.innerHTML = `<img src="${dibujo}" alt=""><b>${nombreMarca(m)}</b>`; carril.appendChild(e); marcas.set(m.n, e);
      }
      e._x = x0 + falta * vel; const ya = Math.abs(falta) < E.hw; e.style.zIndex = ya ? 2 : 1; e.style.transform = `translateX(${e._x.toFixed(1)}px) scale(${ya ? 1.12 : 1})`;
    }
    const d = prox && prox.k === 'defensa'; ahora.classList.toggle('rv', !!d);
    const al = !!(d && prox.avisado); ahora.classList.toggle('al', al); if (d) { ahora.style.setProperty('--c', COLOR[prox.pide]); ahora.style.setProperty('--t', prox.pide === 'esquiva' ? '#07040d' : '#fff'); }
    const fle = $('#plFle'), cls = claseFlecha(prox); if (fle.className !== cls) fle.className = cls;
    textoAhora(prox, RV.nombre).forEach((x, i) => { if (ahora.children[i].textContent !== x) ahora.children[i].textContent = x; });
    if (al) ahora.children[3].firstChild.style.transform = `scaleX(${cl((prox.at - E.tr) / (prox.at - prox.aviso || 1))})`;
    // la voz del coach canta la combinación un poco antes, y el golpe de ritmo marca cada llegada
    for (const m of E.cola) { if (m.k !== 'golpe') continue;
      if (m.n > dicho && m.frase[0] === m.id && m.frase.indexOf(m.id) === E.cola.filter(x => x.frase === m.frase && x.n < m.n).length && m.at - E.tr < 0.7 * m.frase.length + 0.6 && !E.cola.some(x => x.frase === m.frase && x.n < m.n)) { dicho = m.n + m.frase.length - 1; if (conVoz()) m.frase.forEach((id, i) => setTimeout(() => { if (!cerrado && !pausa && modo === 'pelea') VO.callout(id); }, i * 640)); }
      if (m.n > sonado && E.tr >= m.at) { sonado = m.n; A.ritmo(); } }
  }
  const TINTE = { p: '#00e5ff', b: '#ffd23f', o: '#ff9a3d', f: '#ff2a6d', ok: '#19d3c5' };
  // el golpe estalla en color sobre el rival; queda por debajo del carril y de los textos
  function estalla(p, k) {
    const x = $('#plEst'); x.style.left = p[0] + 'px'; x.style.top = p[1] + 'px'; x.style.setProperty('--d', Math.round(Math.min(el.clientWidth, el.clientHeight) * (0.45 + 0.4 * k)) + 'px');
    x.classList.remove('va'); x.getBoundingClientRect(); x.classList.add('va');
  }
  function saca(n, cls) { const e = marcas.get(n); if (!e) return; marcas.delete(n); const bl = $('#plBlanco'); bl.style.setProperty('--f', TINTE[cls] || '#fff'); bl.classList.remove('flash'); void bl.offsetWidth; bl.classList.add('flash'); e.classList.add('ya', cls); e.style.transform = `translateX(${(carril.clientWidth * 0.2).toFixed(1)}px) scale(1.25)`; setTimeout(() => e.remove(), 420); }
  function frenado(e) {
    if (e.pide === 'esquiva') A.esquive(); else A.guardia();
    if (e.justo) A.anima(0.8);
    pop(textoFrenado(e), 'ok', 46, 'Próximo golpe ' + masDe(e.bx));
  }
  function recibido(e) {
    const limpio = e.res === 'limpio', fuerza = limpio ? 1 : 0.6;
    A.duele(limpio ? 1 : 0.5); dolor = fuerza; R?.golpeado(fuerza);
    pop('−' + Math.round(e.d), 'm', 46, textoRecibido(e));
    navigator.vibrate?.(60);
  }
  function evento(e) {
    if (e.k === 'aviso') { const At = ATAQUE[e.tipo]; A.aviso(); miraL = At.mano; $('#plMira').style.setProperty('--c', COLOR[e.pide]); borde(COLOR[e.pide]); if (R) R.amaga(true); $('#plFoto').src = foto(e.tipo); }
    else if (e.k === 'sale') { if (R) R.juega(ATAQUE[e.tipo].mov); A.aire(); }
    else if (e.k === 'llega') {
      miraL = null; borde(null); sign.hidden = true; if (R) R.amaga(false); $('#plFoto').src = foto('gbx'); saca(e.n, e.res === 'bien' ? 'ok' : 'f');
      if (e.res === 'practica') return;
      if (e.res === 'bien') frenado(e); else recibido(e);
    }
    else if (e.k === 'nota') {
      saca(e.n, e.g || 'ok'); if (!e.g) return;
      if (e.d > 0) { const k = cl(e.d / 30, 0.2, 1); A.pega(k); A.nota(e.g); if (e.mult > 1 || e.g === 'p') A.anima(k); if (R) { R.recibe(e.zona, cl(e.d / 20, 0.25, 1)); R.impacto(e.zona, 0.7 + 0.6 * k); estalla(R.zona(e.zona), k); } }
      else { A.aire(); A.nota('f'); }
      pop(NOTA[e.g], e.g, ALTO[e.zona] || 36, textoDano(e));
    }
    else if (e.k === 'descanso') { A.campana(2); descanso(e.n); }
    else if (e.k === 'round') { if (e.n > 1) { A.campana(1); modo = 'pelea'; oculta(); anuncia(e.n === ROUNDS ? 'ÚLTIMO ROUND' : 'ROUND ' + e.n); } }
    else if (e.k === 'fin') {
      A.campana(3); limpia(); const ko = e.por === 'KO'; if (e.por !== 'practica') A.ovacion(ko ? 0.9 : 0.55);
      if (ko) { lento = 0.35; if (e.quien === 'vos' && R) R.cae(); if (e.quien === 'rival') dolor = 1.8; }   // el nocaut se ve en cámara lenta
      const k = $('#plKo'); rotulo = 0; k.classList.remove('chico'); k.hidden = false; k.innerHTML = '<span></span>'; k.firstChild.textContent = ko ? 'K.O.' : e.por === 'practica' ? 'FIN' : 'TIEMPO'; modo = 'cierre'; finT = ko ? 3 : 1.6;
    }
  }
  // lo que ve la cámara en este cuadro: la nota de las técnicas con la ventana abierta y la defensa que estás haciendo
  // la vista se corre con vos. Sin cámara, muestra sola el movimiento que pide cada ataque
  const vista = d => { R?.esquiva((d.der ? 1 : 0) - (d.izq ? 1 : 0), d.abajo ? 1 : 0); };
  function miraLector() {
    const x = lector({ t: P.E.tr, abiertas: P.abiertas(), cola: P.E.cola }) || {}, def = x.def || {};
    for (const a of x.puntos || []) P.punto(...a);
    P.defensa(def); vista(def);
  }
  function muestraEsquiva(viene) {
    const ya = viene?.pide === 'esquiva' && P.E.tr > viene.at - 0.4, lado = viene?.lado || 'libre';
    vista(ya ? { [lado === 'libre' ? 'der' : lado]: true } : {});
  }
  function miraGolpes(vw, vh, z) {
    for (const m of P.abiertas()) {
      const r = LC.puntua(m.id, M[m.id].hits[0].c, vw, vh, z); if (!r) continue;
      q = r.s; P.punto(m.n, r.s, r.worst?.m);
    }
  }
  function mira(l, g) {
    q = null; const viene = P.E.cola.find(m => m.k === 'defensa' && m.avisado); G?.fija(!!viene);
    if (lector) { miraLector(); return; }
    if (!cam) { muestraEsquiva(viene); P.defensa({}); return; }
    if (!l || !g?.ok) { vista({}); P.defensa({}); return; }
    vista(g);
    const vw = vid.videoWidth || 640, vh = vid.videoHeight || 480, z = zurdo(); miraGolpes(vw, vh, z);
    const check = P.E.cola.some(m => m.avisado && m.pide === 'check') && LC.puntua(null, CHK, vw, vh, z)?.s >= 0.6;
    P.defensa({ cubre: g.cubre, esquiva: g.esquiva, izq: g.izq, der: g.der, abajo: g.abajo, check });
  }
  function cuadro(now) {
    if (cerrado) return; raf = requestAnimationFrame(cuadro); const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    let g = null, l = null;
    if (cam && TR.camOn()) {
      const r = Math.min(2, devicePixelRatio || 1), cw = Math.round(cv.clientWidth * r), ch = Math.round(cv.clientHeight * r); if (cw && (cv.width !== cw || cv.height !== ch)) { cv.width = cw; cv.height = ch; }
      const d = TR.detectAll(vid, now); l = d && d.l; if (LC) LC.lee(l, d && d.w, vid.videoWidth || 640, vid.videoHeight || 480, now / 1000); g = G && modo !== 'puerta' ? G.lee(l, d && d.w, vid.videoWidth || 640, vid.videoHeight || 480, now / 1000) : null;
      TR.drawCam(ctx, vid, l, true, q != null ? q : g && g.ok ? (g.esquiva || g.cubre || g.guardia ? 0.9 : 0.5) : null);
      $('#plPipT').textContent = textoCamara(g);
    }
    if (modo === 'calibra' && g) { const entero = !RV.cuerpo || TR.bodyVisible(l) > 0.6; $('#plAro').style.setProperty('--p', Math.round(g.listo * 100) + '%'); $('#plAroT').textContent = !g.ok ? 'No te veo de la cadera para arriba' : !entero ? 'Alejate: necesito verte los pies' : g.guardia ? 'Quieto…' : 'Subí los puños a la cara'; if (G.base && entero) cuentaAtras(); }
    else if (modo === 'cuenta' && !pausa) { const a = Math.ceil(cuenta - 0.3); cuenta -= dt; const b = Math.ceil(cuenta - 0.3); if (b !== a && b > 0) A.tic(); $('#plN').textContent = b > 0 ? b : '¡Pelea!'; $('#plN').classList.toggle('txt', b <= 0); if (cuenta <= 0) { modo = 'pelea'; oculta(); A.campana(1); A.ambiente(true); anuncia('ROUND 1'); } }
    else if ((modo === 'pelea' || modo === 'descanso') && !pausa) {
      // si la cámara te pierde, la pelea espera: nadie recibe un golpe por salirse del cuadro
      if (cam && modo === 'pelea') { sinVerte = g && g.ok ? 0 : sinVerte + dt; if (sinVerte > 1.2) { cartel('info', 'No te veo', 'Volvé al cuadro: la pelea espera'); R && R.dibuja(dt); return; } if (sign.classList.contains('info')) sign.hidden = true; }
      if (modo === 'pelea') mira(l, g);
      P.tick(dt); for (const e of P.eventos()) evento(e); pinta(); if (modo === 'pelea') pista();
      if (modo === 'descanso') { const s = $('#plDs'); if (s) s.textContent = Math.max(0, Math.ceil(P.E.reloj)); }
      if (P.E.fase === 'pelea' && P.E.reloj < 5.05) { const k = Math.ceil(P.E.reloj); if (k < tic && k > 0) A.tic(); tic = k; } else tic = 9;
    }
    else if (modo === 'cierre') { finT -= dt; if (finT <= 0) fin(); }
    if (rotulo > 0 && !pausa) { rotulo -= dt; if (rotulo <= 0 && modo !== 'cierre') $('#plKo').hidden = true; }
    if (!sign.hidden && signD) { signT += pausa ? 0 : dt; sign.children[2].firstChild.style.transform = `scaleX(${cl(1 - signT / signD)})`; if (signT > signD + 0.25) sign.hidden = true; }
    const m = $('#plMira'); if (miraL && R && !pausa) { const [x, y] = R.mano(miraL); m.hidden = false; m.style.left = x + 'px'; m.style.top = y + 'px'; } else m.hidden = true;
    dolor = Math.max(0, dolor - dt * 2.2 * lento); $('.dolor').style.opacity = cl(dolor);
    if (R) R.dibuja(pausa ? 0 : dt * lento);
  }
  function pausar(v) {
    if (modo !== 'pelea' && modo !== 'cuenta') return; pausa = v; $('#plPausa').textContent = v ? 'Seguir' : 'Pausa'; A.pausa(v);
    if (v) { muestra('<h2>Pausa</h2><div class="fila"><button class="go" id="plVuelve">Seguir</button><button id="plDeja">Salir</button></div>'); $('#plVuelve').onclick = () => pausar(false); $('#plDeja').onclick = cierra; }
    else if (modo === 'cuenta') { muestra('<div class="cuenta" id="plN"></div>'); capa.classList.add('clara'); } else oculta();
  }
  function cierra() {
    if (cerrado) return; cerrado = true; abierta = null; cancelAnimationFrame(raf); TR.stopCam(); if (R) R.cierra(); A.cierra(); removeEventListener('keydown', kd); document.removeEventListener('visibilitychange', vis);
    el.remove(); document.body.style.overflow = ''; if (alCerrar) alCerrar();
  }
  const kd = e => { if (e.repeat || e.key !== 'Escape') return; if (modo === 'pelea' || modo === 'cuenta') pausar(!pausa); else cierra(); };
  const vis = () => { if (document.hidden) pausar(true); };
  addEventListener('keydown', kd); document.addEventListener('visibilitychange', vis);
  $('#plPausa').onclick = () => pausar(!pausa); $('#plSalir').onclick = cierra;
  puerta(); raf = requestAnimationFrame(cuadro); abierta = () => ({ modo, pausa, rival, cam, E: P && P.E, sonidos: A.listos, usos: A.usos, r3d: !!R, comic: R ? R.comic : 'no', lugar: !!(R && R.lugar) });
  return { cierra, arranca: () => { A.despierta(); arranca(); }, get estado() { return abierta ? abierta() : { modo: 'cerrada' }; } };
}

// ---------- página de entrada (#pelea): los tres rivales ----------
export function pelea(view) {
  estilos(); const D = lee();
  view.innerHTML = `<section class="sec pelea-in"><span class="prueba">Nuevo · en prueba</span><h1>Pelea</h1>
    <p class="lead2">Como un juego de baile, pero enfrente hay un rival con barra de vida. Hacé cada técnica cuando llega su dibujo: cuanto mejor te sale, más vida le sacás. Y cuando ataca él, defendete.</p>
    <div class="rivs">${ORDEN.map((k, i) => { const r = RIVALES[k], ok = abierto(k, D.ganados), g = D.ganados[k], m = D.marca[k]; return `<button class="riv${ok ? '' : ' cerrado'}${g ? ' ganado' : ''}" data-rival="${k}"${ok ? '' : ' aria-disabled="true"'}><i>${i + 1}</i><b>${r.nombre}<small>${r.n}</small></b><span>${r.vida} de vida · ritmo ${r.ritmo}. Pide ${r.pide}.${m ? ` Ganaste ${m.g} y perdiste ${m.p}.` : ''}</span><em>${g ? 'Ganado' : ok ? 'Pelear' : 'Ganale a ' + RIVALES[r.abre].nombre}</em></button>`; }).join('')}</div>
    <div class="pasos"><div><b>Tu turno</b><span>Perfecto saca 10 de vida, Bien 7, OK 4 y Fallo nada. Tres golpes seguidos bien hechos multiplican el daño, hasta por 3.</span></div><div><b>Turno del rival</b><span>Avisa el golpe con un color antes de tirarlo: azul es cubrirse, amarillo esquivar y violeta levantar la rodilla. Si lo frenás, tu próximo golpe pega más fuerte.</span></div><div><b>Esquivar</b><span>Mové el tronco para donde marca la flecha, o agachate. Con Beto vale cualquier lado; Ramos y Niran piden el correcto. Si te movés justo cuando sale el golpe, tu próximo golpe pega el doble.</span></div><div><b>Tres rounds</b><span>De ${SEG} segundos. Gana quien deja al otro en cero; si se acaba el tiempo, quien conserva más vida.</span></div></div>
    <div class="ctas"><a class="btn alt" href="#tecnicas">Repasar las técnicas antes</a></div></section>`;
  const de = view.querySelector('.riv:not(.cerrado):not(.ganado)') || view.querySelector('.riv:not(.cerrado)');
  view.querySelectorAll('.riv').forEach(b => b.onclick = () => { if (b.classList.contains('cerrado')) return; abrirPelea({ rival: b.dataset.rival, alCerrar: () => { if (location.hash === '#pelea') pelea(view); } }); });
  return de;
}
