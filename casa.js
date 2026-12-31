// Ejercicios en casa: una serie de videos cortos de Kai entrenando en el living, con la rutina escrita para seguirla sin mirar la pantalla.
// Los videos están en casa/<id>.mp4 y se arman con herramientas/tactica (LEEME-serie.md).
import * as VO from './voice.js';
import { shareTut } from './clase.js';

const esc = x => String(x ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// rutina: [ejercicio, cuánto]. fuente: [texto, enlace]; sin fuente, las series son criterio general de entrenamiento.
export const CASA = {
  'sin-gimnasio': {
    title: 'Sin gimnasio', sub: 'Tu cuerpo y una barra', dur: 56,
    rutina: [['Flexión explosiva', '3 × 6'], ['Dominada', '3 × 5'], ['Sentadilla con salto', '3 × 8'], ['Rodillas al pecho, colgado', '3 × 8'], ['Burpee', '3 × 8']],
    como: 'Descansá 1 minuto entre series. Hacela 3 días por semana.',
  },
  abdomen: {
    title: 'Abdomen de peleador', sub: 'Aguantes de 10 segundos', dur: 53,
    rutina: [['Plancha', '5-4-3-2-1'], ['Plancha de costado', '5-4-3-2-1 por lado'], ['Brazo y pierna contrarios', '5-4-3-2-1 por lado'], ['Plancha con una mano', '5-4-3-2-1']],
    como: 'Cada aguante dura 10 segundos. Hacé 5, descansá, después 4, 3, 2 y 1. Hacela 4 días por semana.',
    fuente: ['Basada en un estudio de 6 semanas con 12 peleadores de Muay Thai (Lee y McGill, 2016).', 'https://www.backfitpro.com/medical-scientific-articles/2016-2017/[1]-Lee,B.-(2016)-The-effect-of-core-training-on-distal-limb-performance-during-ballistic-maneuvers-[J.Sport-Sci.].pdf'],
  },
  cardio: {
    title: 'Cardio de peleador', sub: '11 minutos, sin nada', dur: 52,
    rutina: [['Burpee sin flexión', '1 min'], ['Rodillas altas', '1 min'], ['Zancada con salto', '1 min'], ['Rodillas altas con guardia', '1 min'], ['Sentadilla con salto', '1 min']],
    como: 'Caminá 1 minuto entre cada uno. Sumá 1 minuto suave para entrar en calor y 1 para aflojar. Hacela 3 días por semana.',
    fuente: ['Basada en un estudio de 6 semanas con 19 adultos que no entrenaban (Archila y otros, 2021).', 'https://pubmed.ncbi.nlm.nih.gov/34055156/'],
  },
  pies: {
    title: 'Pies rápidos', sub: 'Saltos sin soga', dur: 46,
    rutina: [['Rebote en el lugar', '2 × 8'], ['Saltos al costado', '2 × 8'], ['En una sola pierna', '2 × 8 por pierna'], ['Salto alto', '2 × 6']],
    como: 'Cada semana sumá una serie o unos saltos más. Hacela 3 días por semana.',
    fuente: ['Basada en un estudio de 8 semanas con 24 boxeadores juveniles (Chottidao y otros, 2022).', 'https://frontiersin.org/journals/bioengineering-and-biotechnology/articles/10.3389/fbioe.2022.878527/full'],
  },
  patada: {
    title: 'Patada alta', sub: 'Cadera suelta y fuerte', dur: 53,
    rutina: [['Balanceo de pierna', '2 × 10 por pierna'], ['Sentadilla de costado', '2 × 8 por lado'], ['Patada sostenida', '3 × 10 s por pierna'], ['Elongación, sentado', '4 × 30 s']],
    como: 'Juntá 10 minutos de elongación por semana para cada zona. Si duele, aflojá.',
    fuente: ['El tiempo de elongación sale de una revisión de estudios (Ingram y otros, 2025). El resto es criterio general.', 'https://fisiologiadelejercicio.com/wp-content/uploads/2024/12/Optimising-the-Dose-of-Static-Stretching-to-Improve-Flexibility.pdf'],
  },
};
const IDS = Object.keys(CASA);
const tarjeta = id => `<a href="#casa/${id}"><img src="casa/${id}.jpg" alt="" loading="lazy" width="150" height="267"><b>${esc(CASA[id].title)}</b><small>${esc(CASA[id].sub)}</small></a>`;
const tarjetas = ids => `<div class="clT">${ids.map(tarjeta).join('')}</div>`;

// la sección de Inicio
export const casaHTML = () => `<section class="sec" id="casaBox"><h2>Ejercicios en casa</h2><p class="lead2">Entrená sin gimnasio: Kai te muestra cada ejercicio y para qué golpe te sirve.</p>${tarjetas(IDS)}</section>`;

const listaHTML = () => `<section class="sec clase caT"><a class="back" href="#inicio">← Inicio</a><h1>Ejercicios en casa</h1><p class="lead">Cinco rutinas cortas para entrenar en el living. En cada una, Kai te muestra los ejercicios y para qué golpe te sirven.</p>${tarjetas(IDS)}</section>`;

function videoHTML(id) {
  const c = CASA[id], i = IDS.indexOf(id), src = `casa/${id}.mp4`;
  return `<section class="sec clase">
    <a class="back" href="#casa">← Ejercicios en casa</a>
    <h1>${esc(c.title)}</h1>
    <p class="lead">${esc(c.sub)}. Video ${i + 1} de ${IDS.length} de la serie.</p>
    <div class="clStage"><video id="caV" playsinline preload="metadata" poster="casa/${id}.jpg" src="${src}"></video><button class="clPlay" id="caPlay" aria-label="Reproducir el video"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor"/></svg></button></div>
    <p class="vhint" id="caMsg" role="status">Subí el volumen: dura ${c.dur} segundos.</p>
    <div class="row clCtl">${navigator.share ? '<button class="btn" id="caShare">Compartir</button>' : ''}<a class="btn alt" href="${src}" download="Martiall - ${esc(c.title)}.mp4">Guardar video</a></div>
    <h2 class="caH">La rutina</h2>
    <ol class="caR">${c.rutina.map(([n, d]) => `<li><span>${esc(n)}</span><b>${esc(d)}</b></li>`).join('')}</ol>
    <p>${esc(c.como)}</p>
    ${c.fuente ? `<p class="caF">${esc(c.fuente[0])} <a href="${esc(c.fuente[1])}" target="_blank" rel="noopener">Ver el estudio</a></p>` : ''}
    <h2 class="caH">Seguí con</h2>${tarjetas([...IDS.slice(i + 1), ...IDS.slice(0, i)])}
  </section>`;
}

// #casa muestra la serie; #casa/<id>, un video con su rutina
export function casa(view, id) {
  if (!CASA[id]) { view.innerHTML = listaHTML(); return; }
  view.innerHTML = videoHTML(id);
  const v = view.querySelector('#caV'), big = view.querySelector('#caPlay'), msg = view.querySelector('#caMsg'), sh = view.querySelector('#caShare');
  big.onclick = () => { VO.stop(); v.controls = true; big.hidden = true; const p = v.play(); if (p && p.catch) p.catch(() => { big.hidden = false; }); };
  v.onended = () => { big.hidden = false; v.controls = false; msg.textContent = 'Ahora te toca a vos: abajo tenés la rutina.'; };
  v.onerror = () => { big.hidden = true; msg.textContent = 'No se pudo cargar el video. Revisá la conexión y volvé a entrar.'; };
  if (sh) sh.onclick = () => shareTut(id, CASA[id].title, `casa/${id}.mp4`);
}
