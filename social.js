// Comunidad: crear y compartir videos del entreno, correr con GPS, amigos y feed.
// Backend: Supabase (Auth + Postgres con RLS + Storage privado). La configuración pública llega en config.js desde el build.
import { SB } from './config.js';
import { CLASES, tutVideos, tutOfDay, shareTut } from './clase.js';

const esc = x => String(x ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const MAX_MB = 50, MAX_S = 180, BUCKET = 'videos', VIS = { friends: 'Amigos', public: 'Público', private: 'Solo yo' };
let sb = null, me = null, prof = null, tab = 'amigos', ui = {}, pending = null, visit = null;

async function client() {
  if (sb) return sb;
  if (!SB || !SB.url || !SB.key) return null;
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  sb = createClient(SB.url, SB.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' } });
  const { data } = await sb.auth.getSession(); me = data.session?.user || null;
  if (location.search.includes('code=')) history.replaceState(null, '', location.pathname + (location.hash || '#comunidad'));
  sb.auth.onAuthStateChange((_e, s) => { const was = me?.id; me = s?.user || null; prof = null; if (was !== me?.id && location.hash.startsWith('#comunidad')) setTimeout(draw, 0); });
  return sb;
}
const ago = t => { const s = (Date.now() - new Date(t)) / 1000; return s < 3600 ? `hace ${Math.max(1, Math.round(s / 60))} min` : s < 86400 ? `hace ${Math.round(s / 3600)} h` : `hace ${Math.round(s / 86400)} d`; };
const statLine = (k, s) => !s ? '' : k === 'corrida' ? `${(+s.km || 0).toFixed(2).replace('.', ',')} km · ${s.time || ''} · ${s.pace || ''}` : [s.discName, s.score && s.score + ' puntos', s.reps && s.reps + ' rep.'].filter(Boolean).join(' · ');
const $b = () => document.getElementById('socBody');
const inviteUrl = () => `${location.origin}/#comunidad/${prof?.username || ''}`;

// Desde el estudio: guardar el archivo editado y abrir el formulario de publicación
export function publishFile(file, meta) { pending = { file, meta }; if (location.hash.startsWith('#comunidad')) draw(); else location.hash = '#comunidad'; }

export async function social(view, opts, arg) {
  ui = { view, ...opts }; visit = arg || null;
  view.innerHTML = `<section class="sec soc" style="margin-top:20px"><h1>Comunidad</h1><p class="lead">Grabá tu entreno o tu corrida, editalo con tus datos y compartilo con tus amigos o en tus redes.</p>
    <div class="socacts"><button class="socact" id="soStudio"><b>Crear video</b><span>Recortá, poné tus datos y compartilo en Instagram, TikTok o WhatsApp</span></button><button class="socact" id="soRun"><b>Salir a correr</b><span>Distancia, tiempo, ritmo y recorrido con GPS</span></button></div>
    <div id="socPins"></div>${opts.runsHTML || ''}<div id="socBody"><p class="mute" style="margin-top:18px">Cargando…</p></div></section>`;
  view.querySelector('#soStudio').onclick = () => opts.studio();
  view.querySelector('#soRun').onclick = () => opts.run();
  opts.wireRuns?.(view);
  let c = null; try { c = await client(); } catch (e) { c = null; }
  pins();
  if (!c) { $b().innerHTML = `<div class="soccard" style="margin-top:18px"><b>Amigos y feed: muy pronto</b><p>Ya podés crear videos y compartirlos en tus redes. Pronto vas a poder entrar con Google o tu mail, agregar amigos y ver sus entrenos acá.</p></div>`; return; }
  draw();
}

// Publicaciones fijadas del coach: el tutorial del día en video (con voz) y los demás a un toque. Con la comunidad conectada, se comentan.
async function pins() {
  const el = document.getElementById('socPins'); if (!el) return;
  const ok = await tutVideos(); let cur = tutOfDay(ok); if (!cur) { el.innerHTML = ''; return; }
  const paint = () => {
    const c = CLASES[cur];
    el.innerHTML = `<h2 class="pinH">Fijado por el coach</h2><article class="socv pin"><video controls playsinline preload="none" poster="videos/${cur}.jpg" src="videos/${cur}.mp4"></video>
      <div class="meta"><b>Tutorial: ${esc(c.title)}</b><span>Coach Martiall · ${esc(c.sub)}</span><span class="dtag" style="background:#d9302a">Con voz</span></div>
      <div class="acts">${sb ? '<button class="chip" data-p="com">💬 Comentarios</button>' : ''}<button class="chip" data-p="share">Compartir</button><a class="chip" href="#clase/${cur}" style="text-decoration:none">Ver la clase</a></div><div class="coms" hidden></div></article>
      <div class="dchips pinMore">${ok.filter(x => x !== cur && CLASES[x]).map(x => `<button class="chip" data-pt="${x}">${esc(CLASES[x].title)}</button>`).join('')}</div>`;
    el.querySelector('[data-p=share]').onclick = () => shareTut(cur, c.title);
    const cb = el.querySelector('[data-p=com]'); if (cb) cb.onclick = () => tutComments(el.querySelector('.pin'), cur);
    el.querySelectorAll('[data-pt]').forEach(b => b.onclick = () => { cur = b.dataset.pt; paint(); });
  };
  paint();
}
async function tutComments(card, tut) {
  const box = card.querySelector('.coms'); box.hidden = !box.hidden; if (box.hidden) return;
  const { data, error } = await sb.from('tut_comments').select('id,body,created_at,profiles(username)').eq('tut', tut).order('created_at').limit(50);
  if (error) { box.innerHTML = '<p class="mute">Los comentarios no están disponibles ahora.</p>'; return; }
  box.innerHTML = (data || []).map(c => `<p><b>@${esc(c.profiles?.username || 'atleta')}</b> ${esc(c.body)}</p>`).join('') + (me ? `<form class="mailrow"><input maxlength="300" placeholder="Escribí un comentario" required><button class="chip">Enviar</button></form>` : '<p class="mute">Entrá para comentar.</p>');
  const f = box.querySelector('form'); if (f) f.onsubmit = async e => { e.preventDefault(); const i = f.querySelector('input'), body = i.value.trim(); if (!body) return; const r = await sb.from('tut_comments').insert({ tut, user_id: me.id, body }); if (!r.error) { box.hidden = true; tutComments(card, tut); } };
}

async function loadProf() { if (!me || prof?.ok) return; const { data } = await sb.from('profiles').select('id,name,username').eq('id', me.id).maybeSingle(); prof = data ? { ...data, ok: true } : { id: me.id, name: 'Atleta', username: '' }; }
const like = x => x.replace(/[\\%_]/g, '\\$&');   // _ y % son comodines en la búsqueda

async function draw() {
  const b = $b(); if (!b) return;
  if (!me) {
    b.innerHTML = `<div class="soccard" style="margin-top:18px"><b>Entrá para sumar amigos y publicar</b><p>Los videos públicos se pueden ver sin cuenta.</p>
      <button class="btn" id="soG" style="width:100%">Continuar con Google</button>
      <form id="soMail" class="mailrow"><input type="email" id="soEmail" required placeholder="tu@mail.com" autocomplete="email"><button class="chip" type="submit">Enviarme un link</button></form><p class="mute" id="soMsg" aria-live="polite"></p></div>
      ${visit ? `<p class="mute" style="margin-top:12px">Entrá para agregar a @${esc(visit)} como amigo.</p>` : ''}<div class="dchips" style="margin-top:22px"><button class="chip" aria-pressed="true">Públicos</button></div><div id="soList" class="soclist"></div>`;
    b.querySelector('#soG').onclick = () => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/' + (location.hash || '#comunidad') } });
    b.querySelector('#soMail').onsubmit = async e => { e.preventDefault(); const m = b.querySelector('#soMsg'); m.textContent = 'Enviando…';
      const { error } = await sb.auth.signInWithOtp({ email: b.querySelector('#soEmail').value.trim(), options: { emailRedirectTo: location.origin + '/' + (location.hash || '#comunidad') } });
      m.textContent = error ? 'No se pudo enviar el link. Probá de nuevo en un minuto.' : 'Listo: abrí el link que te llegó al mail desde este mismo navegador.'; };
    tab = 'public'; return list();
  }
  await loadProf();
  b.innerHTML = `<div class="socme"><span class="av">${esc((prof.name || '?')[0]).toUpperCase()}</span><div><b>${esc(prof.name)}</b><small>@${esc(prof.username)}</small></div><button class="chip" id="soEdit">Editar</button><button class="chip" id="soOut">Salir</button></div>
    <form id="soProf" class="soccard" style="margin-top:14px" hidden><label>Nombre<input id="soName" maxlength="60" required value="${esc(prof.name)}"></label><label>@usuario<input id="soUser" maxlength="24" required autocapitalize="none" autocomplete="off" spellcheck="false" value="${esc(prof.username)}"></label><div class="stRow"><button class="btn" type="submit">Guardar</button></div><p class="mute" id="soPMsg" aria-live="polite"></p></form>
    ${visit && visit !== prof.username ? '<div id="soVisit" class="soccard" style="margin-top:14px"></div>' : ''}
    <div class="soccard" style="margin-top:14px"><b>Amigos</b><div class="stRow"><button class="btn" id="soInv">Invitar amigos</button><button class="btn alt" id="soFind">Buscar por @usuario</button></div>
      <form id="soSearch" class="mailrow" hidden><input id="soQ" placeholder="@usuario" autocapitalize="none" autocomplete="off"><button class="chip" type="submit">Buscar</button></form><div id="soFriends"></div></div>
    <form id="soForm" class="soccard" hidden></form>
    <div class="dchips" style="margin-top:22px">${[['amigos', 'Amigos'], ['public', 'Públicos'], ['mine', 'Mis videos']].map(([k, v]) => `<button class="chip" data-t="${k}" aria-pressed="${tab === k}">${v}</button>`).join('')}</div>
    <div id="soList" class="soclist"><p class="mute">Cargando videos…</p></div>`;
  b.querySelectorAll('[data-t]').forEach(x => x.onclick = () => { tab = x.dataset.t; draw(); });
  b.querySelector('#soEdit').onclick = () => { const f = b.querySelector('#soProf'); f.hidden = !f.hidden; };
  b.querySelector('#soProf').onsubmit = saveProf;
  b.querySelector('#soOut').onclick = () => sb.auth.signOut();
  b.querySelector('#soInv').onclick = async () => { const url = inviteUrl(), text = `Entrená conmigo en Martiall: ${url}`; try { if (navigator.share) await navigator.share({ title: 'Martiall', text, url }); else { await navigator.clipboard.writeText(url); ui.toast?.('Link copiado'); } } catch (e) {} };
  b.querySelector('#soFind').onclick = () => { const f = b.querySelector('#soSearch'); f.hidden = !f.hidden; f.querySelector('input').focus(); };
  b.querySelector('#soSearch').onsubmit = async e => { e.preventDefault(); const q = b.querySelector('#soQ').value.trim().replace(/^@/, '').toLowerCase(); if (q.length < 2) return;
    const { data } = await sb.from('profiles').select('id,name,username').ilike('username', like(q) + '%').neq('id', me.id).limit(8);
    friendsBox(data || [], true); };
  if (visit && visit !== prof.username) visitBox();
  if (pending) openForm();
  friendsBox(); list();
}

async function saveProf(e) {
  e.preventDefault(); const f = e.target, m = f.querySelector('#soPMsg'), name = f.querySelector('#soName').value.trim(), username = f.querySelector('#soUser').value.trim().replace(/^@/, '').toLowerCase();
  if (!name) { m.textContent = 'Poné tu nombre.'; return; }
  if (!/^[a-z0-9_.]{3,24}$/.test(username)) { m.textContent = 'El @usuario lleva de 3 a 24 letras sin acento, números, punto o guion bajo.'; return; }
  m.textContent = 'Guardando…'; const { error } = await sb.from('profiles').update({ name, username }).eq('id', me.id);
  if (error) { m.textContent = error.code === '23505' ? 'Ese @usuario ya está en uso. Probá con otro.' : 'No se pudo guardar. Probá de nuevo.'; return; }
  prof = null; ui.toast?.('Perfil guardado'); draw();
}

async function visitBox() {
  const el = document.getElementById('soVisit'); const { data: p } = await sb.from('profiles').select('id,name,username').eq('username', visit.toLowerCase()).maybeSingle();
  if (!p) { el.innerHTML = `<p>No encontramos a @${esc(visit)}.</p>`; return; }
  el.innerHTML = `<b>${esc(p.name)}</b><small class="mute">@${esc(p.username)} te invitó a entrenar juntos</small><button class="btn" id="soAddV">Agregar como amigo</button>`;
  el.querySelector('#soAddV').onclick = async () => { const r = await addFriend(p.id); el.innerHTML = `<p>${r.error ? `Ya hay una solicitud entre vos y @${esc(p.username)}. Fijate en Amigos.` : `Solicitud enviada a @${esc(p.username)}.`}</p>`; visit = null; history.replaceState(null, '', '#comunidad'); };
}
async function addFriend(id) { const r = await sb.from('friends').insert({ from_id: me.id, to_id: id }); if (!r.error) ui.toast?.('Solicitud enviada'); else ui.toast?.('No se pudo enviar la solicitud'); return r; }

async function friendsBox(found, search) {
  const el = document.getElementById('soFriends'); if (!el) return;
  const { data: rel } = await sb.from('friends').select('from_id,to_id,status');
  const ids = [...new Set((rel || []).flatMap(r => [r.from_id, r.to_id]).filter(x => x !== me.id))];
  const { data: ps } = ids.length ? await sb.from('profiles').select('id,name,username').in('id', ids) : { data: [] };
  const P = Object.fromEntries((ps || []).map(p => [p.id, p]));
  const inReq = (rel || []).filter(r => r.status === 'pending' && r.to_id === me.id), outReq = (rel || []).filter(r => r.status === 'pending' && r.from_id === me.id), fr = (rel || []).filter(r => r.status === 'accepted').map(r => P[r.from_id === me.id ? r.to_id : r.from_id]).filter(Boolean);
  const rowP = (p, btn) => `<div class="frow"><span class="av">${esc((p.name || '?')[0]).toUpperCase()}</span><div><b>${esc(p.name)}</b><small>@${esc(p.username)}</small></div>${btn}</div>`;
  let h = '';
  if (search) h += found.length ? found.map(p => rowP(p, (rel || []).some(r => [r.from_id, r.to_id].includes(p.id)) ? '<small class="mute">Ya conectados</small>' : `<button class="chip" data-add="${p.id}">Agregar</button>`)).join('') : '<p class="mute">Nadie con ese usuario.</p>';
  if (inReq.length) h += `<p class="stLab">Te quieren agregar</p>` + inReq.map(r => P[r.from_id] && rowP(P[r.from_id], `<button class="chip" data-ok="${r.from_id}">Aceptar</button><button class="chip" data-no="${r.from_id}">No</button>`)).join('');
  if (outReq.length) h += `<p class="stLab">Esperando respuesta</p>` + outReq.map(r => P[r.to_id] && rowP(P[r.to_id], '<small class="mute">Pendiente</small>')).join('');
  h += fr.length ? `<p class="stLab">Tus amigos (${fr.length})</p><div class="fchips">${fr.map(p => `<button class="fchip" data-un="${p.id}" aria-label="Quitar a @${esc(p.username)}">@${esc(p.username)} ×</button>`).join('')}</div>` : (!search ? '<p class="mute" style="margin-top:10px">Todavía no tenés amigos en Martiall. Invitalos con tu link.</p>' : '');
  el.innerHTML = h;
  el.querySelectorAll('[data-add]').forEach(x => x.onclick = async () => { x.disabled = true; await addFriend(x.dataset.add); friendsBox(); });
  el.querySelectorAll('[data-ok]').forEach(x => x.onclick = async () => { await sb.from('friends').update({ status: 'accepted' }).eq('from_id', x.dataset.ok).eq('to_id', me.id); ui.toast?.('¡Ahora son amigos!'); friendsBox(); if (tab === 'amigos') list(); });
  el.querySelectorAll('[data-un]').forEach(x => x.onclick = async () => { if (x.dataset.sure !== '1') { x.dataset.sure = '1'; x.textContent = '¿Quitar? Tocá de nuevo'; return; } const id = x.dataset.un;
    await sb.from('friends').delete().or(`and(from_id.eq.${id},to_id.eq.${me.id}),and(from_id.eq.${me.id},to_id.eq.${id})`); friendsBox(); if (tab === 'amigos') list(); });
  el.querySelectorAll('[data-no]').forEach(x => x.onclick = async () => { await sb.from('friends').delete().eq('from_id', x.dataset.no).eq('to_id', me.id); friendsBox(); });
}

async function videoLen(file) { if (!file.type.startsWith('video')) return 0; return new Promise(res => { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => { URL.revokeObjectURL(v.src); res(v.duration); }; v.onerror = () => res(0); v.src = URL.createObjectURL(file); }); }

function openForm() {
  const f = document.getElementById('soForm'); if (!f) return; const pre = pending; f.hidden = false;
  const opts = Object.entries(ui.DISC || {}).map(([k, d]) => `<option value="${k}" ${pre?.meta?.data?.disc === k ? 'selected' : ''}>${esc(d.n)}</option>`).join('');
  f.innerHTML = `<b>Publicar en la comunidad</b>${pre ? `<p>${esc(pre.file.name)} · ${Math.round(pre.file.size / 1048576 * 10) / 10} MB</p>` : `<label>Video (máx. ${MAX_MB} MB y ${MAX_S / 60} min)<input type="file" id="soFile" accept="video/*,image/png" required></label>`}
    <label>Título<input id="soTitle" maxlength="80" required value="${esc(pre?.meta?.title || '')}" placeholder="Mi entreno de hoy"></label>
    <label>Disciplina<select id="soDisc">${opts}</select></label>
    <fieldset class="vis"><legend>Quién lo puede ver</legend>${Object.entries(VIS).map(([k, v], i) => `<label><input type="radio" name="vis" value="${k}" ${i === 0 ? 'checked' : ''}> ${v}</label>`).join('')}</fieldset>
    <label class="chk"><input type="checkbox" id="soOk" required> Las personas que aparecen son mayores de edad y aceptan que se publique.</label>
    <div class="stRow"><button class="btn" type="submit" id="soSend">Publicar</button><button class="chip" type="button" id="soCancel">Cancelar</button></div><p class="mute" id="soFMsg" aria-live="polite"></p>`;
  f.querySelector('#soCancel').onclick = () => { pending = null; f.hidden = true; };
  f.onsubmit = upload; f.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function upload(e) {
  e.preventDefault();
  const f = document.getElementById('soForm'), msg = f.querySelector('#soFMsg'), btn = f.querySelector('#soSend'), file = pending?.file || f.querySelector('#soFile')?.files[0];
  if (!file) return;
  if (file.size > MAX_MB * 1048576) { msg.textContent = `Pesa ${Math.round(file.size / 1048576)} MB; el máximo es ${MAX_MB} MB. Recortalo en Crear video.`; return; }
  if ((await videoLen(file)) > MAX_S + 1) { msg.textContent = `Dura más de ${MAX_S / 60} minutos. Recortalo en Crear video.`; return; }
  btn.disabled = true; msg.textContent = 'Subiendo… no cierres la app.';
  const ext = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'mp4', path = `${me.id}/${crypto.randomUUID()}.${ext}`;
  const up = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type || 'video/mp4', upsert: false });
  if (up.error) { btn.disabled = false; msg.textContent = 'No se pudo subir. Revisá tu conexión y probá de nuevo.'; return; }
  const d = pending?.meta?.data, row = { user_id: me.id, path, title: f.querySelector('#soTitle').value.trim(), disc: f.querySelector('#soDisc').value, visibility: f.querySelector('input[name=vis]:checked').value, kind: d?.kind === 'corrida' ? 'corrida' : 'entreno', stats: d ? (d.kind === 'corrida' ? { km: d.km, time: d.time, pace: d.pace } : { discName: d.discName, score: d.score, reps: d.reps }) : null };
  const ins = await sb.from('videos').insert(row);
  if (ins.error) { await sb.storage.from(BUCKET).remove([path]); btn.disabled = false; msg.textContent = 'No se pudo guardar. Probá de nuevo.'; return; }
  pending = null; ui.toast?.(row.visibility === 'private' ? 'Guardado solo para vos' : 'Publicado'); tab = row.visibility === 'public' ? 'public' : row.visibility === 'friends' ? 'amigos' : 'mine'; draw();
}

let listN = 0;
async function list() {
  const el = document.getElementById('soList'); if (!el) return; const n = ++listN;   // si cambiás de pestaña rápido, gana la última
  let q = sb.from('videos').select('id,user_id,title,disc,path,visibility,likes,comments,kind,stats,created_at,profiles(name,username)').order('created_at', { ascending: false }).limit(30);
  if (tab === 'mine') q = q.eq('user_id', me.id);
  else if (tab === 'public') q = q.eq('visibility', 'public').eq('hidden', false);
  else { const { data: rel } = await sb.from('friends').select('from_id,to_id').eq('status', 'accepted'); const ids = (rel || []).map(r => r.from_id === me.id ? r.to_id : r.from_id);
    if (!ids.length) { el.innerHTML = '<p class="mute">Cuando tus amigos publiquen sus entrenos, los vas a ver acá.</p>'; return; } q = q.in('user_id', ids).neq('visibility', 'private').eq('hidden', false); }
  const { data, error } = await q; if (n !== listN) return;
  if (error) { el.innerHTML = '<p class="mute">No se pudieron cargar los videos.</p>'; return; }
  if (!data.length) { el.innerHTML = `<p class="mute">${tab === 'mine' ? 'Todavía no publicaste nada. Tocá Crear video.' : 'Todavía no hay publicaciones.'}</p>`; return; }
  const { data: urls } = await sb.storage.from(BUCKET).createSignedUrls(data.map(v => v.path), 3600);
  const U = Object.fromEntries((urls || []).map(u => [u.path, u.signedUrl]));
  let liked = new Set(); if (me) { const { data: l } = await sb.from('likes').select('video_id').eq('user_id', me.id).in('video_id', data.map(v => v.id)); liked = new Set((l || []).map(x => x.video_id)); }
  if (n !== listN) return;
  el.innerHTML = data.map(v => { const d = ui.DISC?.[v.disc], mine = me && v.user_id === me.id, img = /\.png$/.test(v.path), src = U[v.path];
    return `<article class="socv" data-id="${v.id}">
      ${src ? (img ? `<img src="${esc(src)}" alt="">` : `<video controls playsinline preload="metadata" src="${esc(src)}#t=0.1"></video>`) : '<div class="novid">No disponible</div>'}
      <div class="meta"><b>${esc(v.title)}</b><span>${esc(v.profiles?.name || 'Atleta')}${v.profiles?.username ? ' @' + esc(v.profiles.username) : ''} · ${ago(v.created_at)}</span>
        ${statLine(v.kind, v.stats) ? `<span class="sline">${esc(statLine(v.kind, v.stats))}</span>` : ''}
        ${d ? `<span class="dtag" style="background:${d.c}">${esc(d.n)}</span>` : ''}${mine ? `<span class="dtag" style="background:#555">${VIS[v.visibility]}</span>` : ''}</div>
      <div class="acts"><button class="chip" data-a="like" aria-pressed="${liked.has(v.id)}" ${me ? '' : 'disabled'}>❤ ${v.likes}</button><button class="chip" data-a="com">💬 ${v.comments}</button>
        ${mine ? `<button class="chip" data-a="vis">Cambiar a ${VIS[v.visibility === 'friends' ? 'public' : v.visibility === 'public' ? 'private' : 'friends']}</button><button class="chip" data-a="del">Borrar</button>` : me ? '<button class="chip" data-a="rep">Denunciar</button>' : ''}</div>
      <div class="coms" hidden></div></article>`; }).join('');
  el.querySelectorAll('.socv').forEach(card => card.querySelectorAll('[data-a]').forEach(btn => btn.onclick = () => act(card, btn, data.find(v => v.id === card.dataset.id))));
}

async function comments(card, v) {
  const box = card.querySelector('.coms'); box.hidden = !box.hidden; if (box.hidden) return;
  const { data } = await sb.from('comments').select('id,user_id,body,created_at,profiles(username)').eq('video_id', v.id).order('created_at').limit(50);
  box.innerHTML = (data || []).map(c => `<p><b>@${esc(c.profiles?.username || 'atleta')}</b> ${esc(c.body)}</p>`).join('') + (me ? `<form class="mailrow"><input maxlength="300" placeholder="Escribí un comentario" required><button class="chip">Enviar</button></form>` : '<p class="mute">Entrá para comentar.</p>');
  const f = box.querySelector('form'); if (f) f.onsubmit = async e => { e.preventDefault(); const i = f.querySelector('input'), body = i.value.trim(); if (!body) return; const r = await sb.from('comments').insert({ video_id: v.id, user_id: me.id, body }); if (!r.error) { v.comments++; card.querySelector('[data-a=com]').textContent = `💬 ${v.comments}`; box.hidden = true; comments(card, v); } };
}

async function act(card, btn, v) {
  if (btn.dataset.a === 'com') return comments(card, v);
  if (!me) return; btn.disabled = true; const a = btn.dataset.a;
  if (a === 'like') { const on = btn.getAttribute('aria-pressed') === 'true'; const r = on ? await sb.from('likes').delete().eq('video_id', v.id).eq('user_id', me.id) : await sb.from('likes').insert({ video_id: v.id, user_id: me.id });
    if (!r.error) { v.likes += on ? -1 : 1; btn.setAttribute('aria-pressed', String(!on)); btn.textContent = `❤ ${v.likes}`; } }
  else if (a === 'vis') { const nx = v.visibility === 'friends' ? 'public' : v.visibility === 'public' ? 'private' : 'friends'; const r = await sb.from('videos').update({ visibility: nx }).eq('id', v.id); if (!r.error) { ui.toast?.('Ahora lo ve: ' + VIS[nx]); return list(); } }
  else if (a === 'del') { if (btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = '¿Seguro? Tocá de nuevo'; btn.disabled = false; return; } await sb.storage.from(BUCKET).remove([v.path]); await sb.from('videos').delete().eq('id', v.id); ui.toast?.('Borrado'); return list(); }
  else if (a === 'rep') { const r = await sb.from('reports').insert({ video_id: v.id, user_id: me.id, reason: 'inapropiado' }); btn.textContent = r.error ? 'Ya lo denunciaste' : 'Denunciado, gracias'; return; }
  btn.disabled = false;
}
