// Build de Vercel: copia la app a dist/ y descarga las voces del coach (ElevenLabs).
// Las URLs firmadas llegan por la variable de entorno VOICE_SRC y no se imprimen.
// Si una voz ya no se puede descargar, se recupera del despliegue anterior.
import { mkdir, cp, writeFile, readFile } from 'node:fs/promises';
const OUT = 'dist', SITES = ['https://martiall.vercel.app', 'https://ring-de-papel.vercel.app'];
const WS = '9e191b463b0044fb9eb80b0d874558f5', EXP = process.env.VOICE_EXP || '1796486400';
await mkdir(`${OUT}/voice`, { recursive: true });
for (const f of ['index.html', 'app.js', 'coach.js', 'moves.js', 'track.js', 'fx.js', 'voice.js', 'scenes.js', 'moves2.js', 'duo.js', 'social.js', 'studio.js', 'run.js', 'clase.js', 'casa.js', 'coach3d.js', 'arena3d.js', 'stage3d.js', 'fotos.js', 'bolsa3d.js', 'impacto3d.js', 'pelea.js', 'pelea-motor.js', 'pelea-gestos.js', 'comic3d.js', 'gallos.js', 'sfx.js', 'instalar.js', 'pantalla.js', 'sw.js', 'manifest.webmanifest']) await cp(f, `${OUT}/${f}`);
await cp('icons', `${OUT}/icons`, { recursive: true }); await cp('fotos', `${OUT}/fotos`, { recursive: true });
// Coach 3D: cuerpo MakeHuman (CC0), animaciones CC0 (Mesh2Motion) y three.js; muestra3d.html es la página de prueba
await cp('creditos.html', `${OUT}/creditos.html`); await cp('3d', `${OUT}/3d`, { recursive: true }); await cp('ring', `${OUT}/ring`, { recursive: true }); await cp('sfx', `${OUT}/sfx`, { recursive: true });
await cp('casa', `${OUT}/casa`, { recursive: true });   // serie Ejercicios en casa (casa.js)
await cp('voice.json', `${OUT}/voice/voice.json`);
// Comunidad: la URL y la clave pública (anon) de Supabase van al cliente; la base se prepara con supabase/schema.sql.
const E = process.env, SBURL = E.NEXT_PUBLIC_SUPABASE_URL || E.SUPABASE_URL || '', SBKEY = E.NEXT_PUBLIC_SUPABASE_ANON_KEY || E.SUPABASE_ANON_KEY || E.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';
await writeFile(`${OUT}/config.js`, `export const SB = ${JSON.stringify({ url: SBURL, key: SBKEY })};\n`);
const DBURL = E.POSTGRES_URL_NON_POOLING || E.POSTGRES_URL || '';
if (DBURL) {
  try {
    const { default: pg } = await import('pg');
    const u = new URL(DBURL); u.searchParams.delete('sslmode'); u.searchParams.delete('supa');
    const db = new pg.Client({ connectionString: u.toString(), ssl: { rejectUnauthorized: false } });
    await db.connect(); await db.query(await readFile('supabase/schema.sql', 'utf8')); await db.end();
    console.log('comunidad: base de datos lista');
  } catch (e) { console.log('comunidad: no se pudo preparar la base:', e.message); }
} else console.log('comunidad: sin base de datos conectada');
const meta = JSON.parse(await readFile('voice.json', 'utf8'));
const src = Object.fromEntries((process.env.VOICE_SRC || '').split(';').filter(Boolean).map(s => { const [id, ses, gen, sig, exp] = s.split(':'); return [id, { ses, gen, sig, exp }]; }));
const ok = [], miss = [];
await Promise.all(Object.keys(meta).map(async id => {
  // las voces nuevas viven en el repo, en voz/
  try { await cp(`voz/${id}.mp3`, `${OUT}/voice/${id}.mp3`); ok.push(id); return; } catch { /* no está en el repo: se descarga */ }
  const c = [], s = src[id];
  if (s) c.push(`https://elevenlabsusercontent.com/database/workspace/${WS}/content_generation/${s.ses}/${s.gen}/content.mp3?Expires=${s.exp || EXP}&KeyName=assets-cdn-key-1&Signature=${s.sig}`);
  SITES.forEach(x => c.push(`${x}/voice/${id}.mp3`));
  for (const u of c) {
    try { const r = await fetch(u); if (!r.ok) continue; const b = Buffer.from(await r.arrayBuffer()); if (b.length > 2000) { await writeFile(`${OUT}/voice/${id}.mp3`, b); ok.push(id); return; } } catch (e) {}
  }
  miss.push(id);
}));
await writeFile(`${OUT}/voice/status.json`, JSON.stringify({ ok: ok.sort(), miss: miss.sort(), built: new Date().toISOString() }));
console.log(`voces: ${ok.length} listas, ${miss.length} sin descargar ${miss.join(',')}`);
// Tutoriales en video: el video de cada clase (tutoriales/<id>.mp4, sin sonido) + la voz del coach (voice/clase-<id>.mp3)
// se unen acá en dist/videos/<id>.mp4, con audio. Si no se puede, se recupera el del despliegue anterior.
const TUT = ['patadas', 'rkick', 'guardias', 'pasos', 'golpes', 'calistenia', 'yoga', 'karate'], vids = [];
await mkdir(`${OUT}/videos`, { recursive: true });
let FF = null; try { FF = (await import('ffmpeg-static')).default; } catch (e) { console.log('ffmpeg no disponible:', e.message); }
const { execFileSync } = await import('node:child_process'), { existsSync } = await import('node:fs');
for (const id of TUT) {
  if (!existsSync(`tutoriales/${id}.mp4`)) continue;
  await cp(`tutoriales/${id}.jpg`, `${OUT}/videos/${id}.jpg`);
  const a = `${OUT}/voice/clase-${id}.mp3`;
  if (FF && existsSync(a)) {
    try { execFileSync(FF, ['-y', '-loglevel', 'error', '-i', `tutoriales/${id}.mp4`, '-i', a, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', `${OUT}/videos/${id}.mp4`]); vids.push(id); continue; }
    catch (e) { console.log('video', id, ':', String(e.message).split('\n')[0]); }
  }
  for (const x of SITES) { try { const r = await fetch(`${x}/videos/${id}.mp4`); if (!r.ok) continue; const buf = Buffer.from(await r.arrayBuffer()); if (buf.length > 100000) { await writeFile(`${OUT}/videos/${id}.mp4`, buf); vids.push(id); break; } } catch (e) {} }
}
await writeFile(`${OUT}/videos/status.json`, JSON.stringify({ ok: vids, built: new Date().toISOString() }));
console.log(`videos con voz: ${vids.join(',') || 'ninguno'}`);
