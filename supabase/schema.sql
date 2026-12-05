-- Martiall · Comunidad. Idempotente: el build lo aplica en cada despliegue si hay base de datos conectada.
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default 'Peleador' check (char_length(name) <= 60),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "perfiles visibles" on public.profiles;
create policy "perfiles visibles" on public.profiles for select using (true);
drop policy if exists "editar mi perfil" on public.profiles;
create policy "editar mi perfil" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create or replace function public.mt_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1), 'Peleador'), 60))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists mt_on_auth_user on auth.users;
create trigger mt_on_auth_user after insert on auth.users for each row execute function public.mt_new_user();
insert into public.profiles (id, name)
  select id, left(coalesce(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', split_part(email, '@', 1), 'Peleador'), 60) from auth.users
  on conflict (id) do nothing;

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  rival text check (char_length(rival) <= 60),
  disc text check (char_length(disc) <= 8),
  path text not null unique,
  public boolean not null default false,
  hidden boolean not null default false,
  likes integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists videos_feed on public.videos (created_at desc) where public and not hidden;
create index if not exists videos_user on public.videos (user_id, created_at desc);
alter table public.videos enable row level security;
drop policy if exists "ver videos" on public.videos;
create policy "ver videos" on public.videos for select using ((public and not hidden) or auth.uid() = user_id);
drop policy if exists "subir videos" on public.videos;
create policy "subir videos" on public.videos for insert with check (auth.uid() = user_id and path like auth.uid()::text || '/%' and not hidden and likes = 0);
drop policy if exists "editar mis videos" on public.videos;
create policy "editar mis videos" on public.videos for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "borrar mis videos" on public.videos;
create policy "borrar mis videos" on public.videos for delete using (auth.uid() = user_id);
-- Cada usuario solo puede cambiar título, rival, disciplina y visibilidad; likes y ocultamiento los manejan los triggers.
revoke update on public.videos from anon, authenticated;
grant update (title, rival, disc, public) on public.videos to authenticated;

create table if not exists public.likes (
  video_id uuid not null references public.videos (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (video_id, user_id)
);
alter table public.likes enable row level security;
drop policy if exists "ver likes" on public.likes;
create policy "ver likes" on public.likes for select using (true);
drop policy if exists "dar like" on public.likes;
create policy "dar like" on public.likes for insert with check (auth.uid() = user_id);
drop policy if exists "sacar like" on public.likes;
create policy "sacar like" on public.likes for delete using (auth.uid() = user_id);
create or replace function public.mt_count_likes() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.videos set likes = (select count(*) from public.likes where video_id = coalesce(new.video_id, old.video_id)) where id = coalesce(new.video_id, old.video_id);
  return null;
end $$;
drop trigger if exists mt_likes on public.likes;
create trigger mt_likes after insert or delete on public.likes for each row execute function public.mt_count_likes();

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
-- Con 3 denuncias de personas distintas el video se oculta del feed hasta que se revise.
create or replace function public.mt_reports() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.reports where video_id = new.video_id) >= 3 then
    update public.videos set hidden = true where id = new.video_id;
  end if;
  return null;
end $$;
drop trigger if exists mt_reports on public.reports;
create trigger mt_reports after insert on public.reports for each row execute function public.mt_reports();

-- Videos en un bucket privado: se ven con URLs firmadas si el video es público o es tuyo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', false, 52428800, array['video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "mt subir video" on storage.objects;
create policy "mt subir video" on storage.objects for insert to authenticated with check (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "mt ver video" on storage.objects;
create policy "mt ver video" on storage.objects for select using (bucket_id = 'videos' and ((storage.foldername(name))[1] = auth.uid()::text or exists (select 1 from public.videos v where v.path = name and v.public and not v.hidden)));
drop policy if exists "mt borrar video" on storage.objects;
create policy "mt borrar video" on storage.objects for delete to authenticated using (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);
