// Comunidad: videos de combates entre personas (sparring). Cuentas con Google o mail, cada video público o privado.
// Backend: Supabase (Auth + Postgres con RLS + Storage privado). La configuración pública llega en config.js desde el build.
import { SB } from './config.js';

const esc = x => String(x ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const MAX_MB = 50, MAX_S = 180, BUCKET = 'videos';
let sb = null, me = null, tab = 'pub', ui = {};

async function client() {
  if (sb) return sb;
  if (!SB || !SB.url || !SB.key) return null;
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  sb = createClient(SB.url, SB.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' } });
  const { data } = await sb.auth.getSession();
  me = data.session?.user || null;
  if (location.search.includes('code=')) history.replaceState(null, '', location.pathname + (location.hash || '#comunidad'));
  sb.auth.onAuthStateChange((_e, s) => { const was = me?.id; me = s?.user || null; if (was !== me?.id && location.hash.startsWith('#comunidad')) draw(); });
  return sb;
}

const ago = t => { const s = (Date.now() - new Date(t)) / 1000; return s < 3600 ? `hace ${Math.max(1, Math.round(s / 60))} min` : s < 86400 ? `hace ${Math.round(s / 3600)} h` : `hace ${Math.round(s / 86400)} d`; };
const nameOf = u => u?.user_metadata?.full_name || u?.user_metadata?.name || (u?.email || '').split('@')[0] || 'Vos';

export async function social(view, opts) {
  ui = { view, ...opts };
  view.innerHTML = `<section class="sec soc" style="margin-top:20px"><h1>Comunidad</h1><p class="lead">Combates entre personas: subí tus sparrings, mirá los de otros y aprendé de cada round.</p><div id="socBody"><p class="mute" style="margin-top:18px">Cargando…</p></div></section>`;
  let c = null;
  try { c = await client(); } catch (e) { c = null; }
  if (!c) { $b().innerHTML = `<div class="soccard" style="margin-top:18px"><b>La comunidad se está preparando</b><p>Pronto vas a poder entrar con Google o con tu mail y compartir tus combates.</p></div>`; return; }
  draw();
}
const $b = () => document.getElementById('socBody');

function draw() {
  const b = $b(); if (!b) return;
  const opts = Object.entries(ui.DISC || {}).map(([k, d]) => `<option value="${k}">${esc(d.n)}</option>`).join('');
  b.innerHTML = `${me ? `<div class="socme"><span class="av">${esc(nameOf(me)[0] || '?').toUpperCase()}</span><b>${esc(nameOf(me))}</b><button class="chip" id="soOut">Salir</button></div>
    <button class="btn" id="soNew" style="width:100%;margin-top:14px">Subir un combate</button>
    <form id="soForm" class="soccard" hidden>
      <label>Video (máx. ${MAX_MB} MB y ${MAX_S / 60} min)<input type="file" id="soFile" accept="video/mp4,video/quicktime,video/webm" required></label>
      <label>Título<input id="soTitle" maxlength="80" required placeholder="Sparring de boxeo, round 2"></label>
      <label>Contra quién (opcional)<input id="soRival" maxlength="60" placeholder="Nombre o apodo"></label>
      <label>Disciplina<select id="soDisc">${opts}</select></label>
      <fieldset class="vis"><legend>Quién lo puede ver</legend>
        <label><input type="radio" name="vis" value="1" checked> Público: aparece en la comunidad</label>
        <label><input type="radio" name="vis" value="0"> Privado: solo vos</label></fieldset>
      <label class="chk"><input type="checkbox" id="soOk" required> Todas las personas que aparecen son mayores de edad y aceptan que se suba este video.</label>
      <button class="btn" id="soSend" type="submit">Subir</button><p class="mute" id="soMsg" aria-live="polite"></p>
    </form>`
    : `<div class="soccard" style="margin-top:18px"><b>Entrá para subir tus combates</b><p>Los videos públicos se pueden ver sin cuenta.</p>
      <button class="btn" id="soG" style="width:100%">Continuar con Google</button>
      <form id="soMail" class="mailrow"><input type="email" id="soEmail" required placeholder="tu@mail.com" autocomplete="email"><button class="chip" type="submit">Enviarme un link</button></form>
      <p class="mute" id="soMsg" aria-live="polite"></p></div>`}
    <div class="dchips" style="margin-top:22px"><button class="chip" data-t="pub" aria-pressed="${tab === 'pub'}">Públicos</button>${me ? `<button class="chip" data-t="mine" aria-pressed="${tab === 'mine'}">Mis videos</button>` : ''}</div>
    <div id="soList" class="soclist"><p class="mute">Cargando videos…</p></div>`;
  b.querySelectorAll('[data-t]').forEach(x => x.onclick = () => { tab = x.dataset.t; draw(); });
  if (me) {
    b.querySelector('#soOut').onclick = () => sb.auth.signOut();
    b.querySelector('#soNew').onclick = () => { const f = b.querySelector('#soForm'); f.hidden = !f.hidden; };
    b.querySelector('#soForm').onsubmit = upload;
  } else {
    b.querySelector('#soG').onclick = () => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/#comunidad' } });
    b.querySelector('#soMail').onsubmit = async e => {
      e.preventDefault(); const m = b.querySelector('#soMsg'), email = b.querySelector('#soEmail').value.trim();
      m.textContent = 'Enviando…';
      const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + '/#comunidad' } });
      m.textContent = error ? 'No se pudo enviar el link. Probá de nuevo en un minuto.' : 'Listo: abrí el link que te llegó al mail desde este mismo navegador.';
    };
  }
  if (tab === 'mine' && !me) tab = 'pub';
  list();
}

async function videoLen(file) {
  return new Promise(res => { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => { URL.revokeObjectURL(v.src); res(v.duration); }; v.onerror = () => res(0); v.src = URL.createObjectURL(file); });
}

async function upload(e) {
  e.preventDefault();
  const b = $b(), msg = b.querySelector('#soMsg'), btn = b.querySelector('#soSend'), file = b.querySelector('#soFile').files[0];
  if (!file) return;
  if (file.size > MAX_MB * 1048576) { msg.textContent = `El video pesa ${Math.round(file.size / 1048576)} MB. El máximo es ${MAX_MB} MB: recortalo o bajá la calidad.`; return; }
  const len = await videoLen(file);
  if (len > MAX_S + 1) { msg.textContent = `El video dura ${Math.round(len)} s. El máximo es ${MAX_S / 60} minutos.`; return; }
  btn.disabled = true; msg.textContent = 'Subiendo… no cierres la app.';
  const ext = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'mp4';
  const path = `${me.id}/${crypto.randomUUID()}.${ext}`;
  const up = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type || 'video/mp4', upsert: false });
  if (up.error) { btn.disabled = false; msg.textContent = 'No se pudo subir el video. Revisá tu conexión y probá de nuevo.'; return; }
  const row = { user_id: me.id, path, title: b.querySelector('#soTitle').value.trim(), rival: b.querySelector('#soRival').value.trim() || null, disc: b.querySelector('#soDisc').value, public: b.querySelector('input[name=vis]:checked').value === '1' };
  const ins = await sb.from('videos').insert(row);
  if (ins.error) { await sb.storage.from(BUCKET).remove([path]); btn.disabled = false; msg.textContent = 'No se pudo guardar el video. Probá de nuevo.'; return; }
  ui.toast?.(row.public ? 'Combate publicado' : 'Combate guardado en privado');
  tab = row.public ? 'pub' : 'mine'; draw();
}

async function list() {
  const el = document.getElementById('soList'); if (!el) return;
  let q = sb.from('videos').select('id,user_id,title,rival,disc,path,public,likes,created_at,profiles(name)').order('created_at', { ascending: false }).limit(30);
  q = tab === 'mine' ? q.eq('user_id', me.id) : q.eq('public', true).eq('hidden', false);
  const { data, error } = await q;
  if (error) { el.innerHTML = `<p class="mute">No se pudieron cargar los videos.</p>`; return; }
  if (!data.length) { el.innerHTML = `<p class="mute">${tab === 'mine' ? 'Todavía no subiste combates.' : 'Todavía no hay combates públicos. ¡Subí el primero!'}</p>`; return; }
  const { data: urls } = await sb.storage.from(BUCKET).createSignedUrls(data.map(v => v.path), 3600);
  const U = Object.fromEntries((urls || []).map(u => [u.path, u.signedUrl]));
  let liked = new Set();
  if (me) { const { data: l } = await sb.from('likes').select('video_id').eq('user_id', me.id).in('video_id', data.map(v => v.id)); liked = new Set((l || []).map(x => x.video_id)); }
  el.innerHTML = data.map(v => { const d = ui.DISC?.[v.disc], mine = me && v.user_id === me.id;
    return `<article class="socv" data-id="${v.id}">
      ${U[v.path] ? `<video controls playsinline preload="metadata" src="${esc(U[v.path])}#t=0.1"></video>` : '<div class="novid">Video no disponible</div>'}
      <div class="meta"><b>${esc(v.title)}</b><span>${esc(v.profiles?.name || 'Peleador')}${v.rival ? ` vs ${esc(v.rival)}` : ''} · ${ago(v.created_at)}</span>
        ${d ? `<span class="dtag" style="background:${d.c}">${esc(d.n)}</span>` : ''}${mine ? `<span class="dtag" style="background:${v.public ? '#2e7d32' : '#555'}">${v.public ? 'Público' : 'Privado'}</span>` : ''}</div>
      <div class="acts">
        <button class="chip" data-a="like" aria-pressed="${liked.has(v.id)}" ${me ? '' : 'disabled'}>❤ ${v.likes}</button>
        ${mine ? `<button class="chip" data-a="vis">${v.public ? 'Hacer privado' : 'Hacer público'}</button><button class="chip" data-a="del">Borrar</button>`
          : me ? `<button class="chip" data-a="rep">Denunciar</button>` : ''}
      </div></article>`; }).join('');
  el.querySelectorAll('.socv').forEach(card => card.querySelectorAll('[data-a]').forEach(btn => btn.onclick = () => act(card.dataset.id, btn.dataset.a, btn, data.find(v => v.id === card.dataset.id))));
}

async function act(id, a, btn, v) {
  if (!me) return;
  btn.disabled = true;
  if (a === 'like') {
    const on = btn.getAttribute('aria-pressed') === 'true';
    const r = on ? await sb.from('likes').delete().eq('video_id', id).eq('user_id', me.id) : await sb.from('likes').insert({ video_id: id, user_id: me.id });
    if (!r.error) { v.likes += on ? -1 : 1; btn.setAttribute('aria-pressed', String(!on)); btn.textContent = `❤ ${v.likes}`; }
  } else if (a === 'vis') {
    const r = await sb.from('videos').update({ public: !v.public }).eq('id', id);
    if (!r.error) { ui.toast?.(v.public ? 'Ahora es privado' : 'Ahora es público'); return list(); }
  } else if (a === 'del') {
    if (btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = '¿Seguro? Tocá de nuevo'; btn.disabled = false; return; }
    await sb.storage.from(BUCKET).remove([v.path]); await sb.from('videos').delete().eq('id', id);
    ui.toast?.('Video borrado'); return list();
  } else if (a === 'rep') {
    const r = await sb.from('reports').insert({ video_id: id, user_id: me.id, reason: 'inapropiado' });
    btn.textContent = r.error ? 'Ya lo denunciaste' : 'Denunciado, gracias'; return;
  }
  btn.disabled = false;
}
