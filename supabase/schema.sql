-- Martiall · Comunidad. Idempotente: el build lo aplica en cada despliegue si hay base de datos conectada.
-- Perfiles con @usuario, amigos, videos con visibilidad (público, amigos, privado), likes, comentarios y denuncias.

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default 'Atleta' check (char_length(name) <= 60),
  created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists username text;
create unique index if not exists profiles_username on public.profiles (lower(username));
alter table public.profiles drop constraint if exists profiles_username_ok;
alter table public.profiles add constraint profiles_username_ok check (username ~ '^[a-z0-9_.]{3,24}$');
alter table public.profiles enable row level security;
drop policy if exists "perfiles visibles" on public.profiles;
create policy "perfiles visibles" on public.profiles for select using (true);
drop policy if exists "editar mi perfil" on public.profiles;
create policy "editar mi perfil" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
revoke update on public.profiles from anon, authenticated;
grant update (name, username) on public.profiles to authenticated;

-- @usuario inicial a partir del nombre (nunca del mail, que es privado), con números si ya existe
create or replace function public.mt_handle(base text) returns text language plpgsql security definer set search_path = public as $$
declare h text := left(regexp_replace(translate(lower(coalesce(base, 'atleta')), 'áéíóúüñ', 'aeiouun'), '[^a-z0-9_.]', '', 'g'), 18); c text; i int := 0;
begin
  if char_length(h) < 3 then h := 'atleta'; end if;
  c := h;
  while exists (select 1 from public.profiles where lower(username) = c) loop i := i + 1; c := h || (floor(random() * 9000) + 1000)::int; exit when i > 20; end loop;
  return c;
end $$;
create or replace function public.mt_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare nm text := left(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', 'Atleta'), 60);
begin
  insert into public.profiles (id, name, username) values (new.id, nm, public.mt_handle(nm)) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists mt_on_auth_user on auth.users;
create trigger mt_on_auth_user after insert on auth.users for each row execute function public.mt_new_user();
insert into public.profiles (id, name) select id, left(coalesce(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', 'Atleta'), 60) from auth.users on conflict (id) do nothing;
do $$ declare r record; begin for r in select id, name from public.profiles where username is null loop update public.profiles set username = public.mt_handle(r.name) where id = r.id; end loop; end $$;

-- amigos: una solicitud que el otro acepta
create table if not exists public.friends (
  from_id uuid not null references public.profiles (id) on delete cascade,
  to_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (from_id, to_id),
  check (from_id <> to_id)
);
alter table public.friends enable row level security;
drop policy if exists "ver mis amistades" on public.friends;
create policy "ver mis amistades" on public.friends for select using (auth.uid() in (from_id, to_id));
-- si el otro ya te mandó una solicitud, no se crea otra al revés
create or replace function public.mt_linked(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.friends where from_id = b and to_id = a);
$$;
drop policy if exists "pedir amistad" on public.friends;
create policy "pedir amistad" on public.friends for insert with check (auth.uid() = from_id and status = 'pending' and not public.mt_linked(from_id, to_id));
drop policy if exists "aceptar amistad" on public.friends;
create policy "aceptar amistad" on public.friends for update using (auth.uid() = to_id) with check (auth.uid() = to_id and status = 'accepted');
-- al aceptar sólo se puede tocar el estado: si se pudiera cambiar from_id, alguien podría inventarse un amigo y ver sus videos
revoke update on public.friends from anon, authenticated;
grant update (status) on public.friends to authenticated;
drop policy if exists "borrar amistad" on public.friends;
create policy "borrar amistad" on public.friends for delete using (auth.uid() in (from_id, to_id));
create or replace function public.are_friends(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.friends where status = 'accepted' and ((from_id = a and to_id = b) or (from_id = b and to_id = a)));
$$;

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  rival text check (char_length(rival) <= 60),
  disc text check (char_length(disc) <= 8),
  path text not null unique,
  hidden boolean not null default false,
  likes integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.videos add column if not exists visibility text not null default 'friends';
alter table public.videos drop constraint if exists videos_visibility_ok;
alter table public.videos add constraint videos_visibility_ok check (visibility in ('public', 'friends', 'private'));
alter table public.videos add column if not exists kind text not null default 'entreno';
alter table public.videos add column if not exists stats jsonb;
alter table public.videos add column if not exists comments integer not null default 0;
create index if not exists videos_pub on public.videos (created_at desc) where visibility = 'public' and not hidden;
create index if not exists videos_user on public.videos (user_id, created_at desc);
alter table public.videos enable row level security;
create or replace function public.can_see(owner uuid, vis text, hid boolean) returns boolean language sql stable security definer set search_path = public as $$
  select owner = auth.uid() or (not hid and (vis = 'public' or (vis = 'friends' and public.are_friends(auth.uid(), owner))));
$$;
drop policy if exists "ver videos" on public.videos;
create policy "ver videos" on public.videos for select using (public.can_see(user_id, visibility, hidden));
drop policy if exists "subir videos" on public.videos;
create policy "subir videos" on public.videos for insert with check (auth.uid() = user_id and path like auth.uid()::text || '/%' and not hidden and likes = 0 and comments = 0);
drop policy if exists "editar mis videos" on public.videos;
create policy "editar mis videos" on public.videos for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "borrar mis videos" on public.videos;
create policy "borrar mis videos" on public.videos for delete using (auth.uid() = user_id);
revoke update on public.videos from anon, authenticated;
grant update (title, rival, disc, visibility) on public.videos to authenticated;

create table if not exists public.likes (
  video_id uuid not null references public.videos (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (video_id, user_id)
);
alter table public.likes enable row level security;
drop policy if exists "ver likes" on public.likes;
create policy "ver likes" on public.likes for select using (auth.uid() = user_id);
drop policy if exists "dar like" on public.likes;
create policy "dar like" on public.likes for insert with check (auth.uid() = user_id and exists (select 1 from public.videos v where v.id = video_id));
drop policy if exists "sacar like" on public.likes;
create policy "sacar like" on public.likes for delete using (auth.uid() = user_id);
create or replace function public.mt_count_likes() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.videos set likes = (select count(*) from public.likes where video_id = coalesce(new.video_id, old.video_id)) where id = coalesce(new.video_id, old.video_id);
  return null;
end $$;
drop trigger if exists mt_likes on public.likes;
create trigger mt_likes after insert or delete on public.likes for each row execute function public.mt_count_likes();

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists comments_video on public.comments (video_id, created_at);
alter table public.comments enable row level security;
drop policy if exists "ver comentarios" on public.comments;
create policy "ver comentarios" on public.comments for select using (exists (select 1 from public.videos v where v.id = video_id));
drop policy if exists "comentar" on public.comments;
create policy "comentar" on public.comments for insert with check (auth.uid() = user_id and exists (select 1 from public.videos v where v.id = video_id));
drop policy if exists "borrar mi comentario" on public.comments;
create policy "borrar mi comentario" on public.comments for delete using (auth.uid() = user_id or exists (select 1 from public.videos v where v.id = video_id and v.user_id = auth.uid()));
create or replace function public.mt_count_comments() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.videos set comments = (select count(*) from public.comments where video_id = coalesce(new.video_id, old.video_id)) where id = coalesce(new.video_id, old.video_id);
  return null;
end $$;
drop trigger if exists mt_comments on public.comments;
create trigger mt_comments after insert or delete on public.comments for each row execute function public.mt_count_comments();

create table if not exists public.reports (
  video_id uuid not null references public.videos (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  reason text check (char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  primary key (video_id, user_id)
);
alter table public.reports enable row level security;
drop policy if exists "denunciar" on public.reports;
create policy "denunciar" on public.reports for insert with check (auth.uid() = user_id);
-- con 3 denuncias de personas distintas el video se oculta hasta que se revise
create or replace function public.mt_reports() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.reports where video_id = new.video_id) >= 3 then update public.videos set hidden = true where id = new.video_id; end if;
  return null;
end $$;
drop trigger if exists mt_reports on public.reports;
create trigger mt_reports after insert on public.reports for each row execute function public.mt_reports();

-- videos en un bucket privado: se ven con URLs firmadas si el video es tuyo, público o de un amigo
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', false, 52428800, array['video/mp4', 'video/quicktime', 'video/webm', 'image/png'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "mt subir video" on storage.objects;
create policy "mt subir video" on storage.objects for insert to authenticated with check (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "mt ver video" on storage.objects;
create policy "mt ver video" on storage.objects for select using (bucket_id = 'videos' and ((storage.foldername(name))[1] = auth.uid()::text or exists (select 1 from public.videos v where v.path = name)));
drop policy if exists "mt borrar video" on storage.objects;
create policy "mt borrar video" on storage.objects for delete to authenticated using (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Comentarios en los tutoriales fijados del coach (no son videos de usuarios: se identifican por el id del tutorial)
create table if not exists public.tut_comments (
  id uuid primary key default gen_random_uuid(),
  tut text not null,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);
alter table public.tut_comments drop constraint if exists tut_comments_tut_check;
alter table public.tut_comments add constraint tut_comments_tut_check check (tut ~ '^[a-z]{3,20}$');
create index if not exists tut_comments_tut on public.tut_comments (tut, created_at);
alter table public.tut_comments enable row level security;
drop policy if exists "ver comentarios de tutoriales" on public.tut_comments;
create policy "ver comentarios de tutoriales" on public.tut_comments for select using (true);
drop policy if exists "comentar tutoriales" on public.tut_comments;
create policy "comentar tutoriales" on public.tut_comments for insert with check (auth.uid() = user_id);
drop policy if exists "borrar mi comentario de tutorial" on public.tut_comments;
create policy "borrar mi comentario de tutorial" on public.tut_comments for delete using (auth.uid() = user_id);
