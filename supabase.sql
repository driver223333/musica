-- =====================================================================
-- StudyBeats · Script completo para Supabase
-- Pégalo entero en SQL Editor → New query → Run
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. TABLAS (5)
-- ---------------------------------------------------------------------

-- perfiles: 1 fila por usuario de Supabase Auth
create table public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null,
  carrera text,
  rol text not null default 'estudiante' check (rol in ('estudiante', 'admin')),
  created_at timestamptz not null default now()
);

-- temas: categorías de las pistas (Lo-fi, Inglés, TI...)
create table public.temas (
  id bigint generated always as identity primary key,
  nombre text not null unique,
  descripcion text
);

-- pistas: cada audio subido (el archivo vive en Storage, aquí solo la ruta)
create table public.pistas (
  id bigint generated always as identity primary key,
  perfil_id uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  tema_id bigint not null references public.temas(id),
  titulo text not null,
  autor text,
  duracion_seg integer,
  archivo_ruta text not null unique,
  created_at timestamptz not null default now()
);

-- playlists: listas de cada usuario
create table public.playlists (
  id bigint generated always as identity primary key,
  perfil_id uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  nombre text not null,
  descripcion text,
  created_at timestamptz not null default now()
);

-- playlist_pistas: une playlists y pistas (relación N:M) y guarda el orden
create table public.playlist_pistas (
  id bigint generated always as identity primary key,
  playlist_id bigint not null references public.playlists(id) on delete cascade,
  pista_id bigint not null references public.pistas(id) on delete cascade,
  orden integer not null default 0,
  unique (playlist_id, pista_id)
);

-- Índices para las claves foráneas
create index on public.pistas (perfil_id);
create index on public.pistas (tema_id);
create index on public.playlists (perfil_id);
create index on public.playlist_pistas (playlist_id);
create index on public.playlist_pistas (pista_id);

-- ---------------------------------------------------------------------
-- 2. PERFIL AUTOMÁTICO al registrarse (toma nombre y carrera del registro)
-- ---------------------------------------------------------------------
create or replace function public.crear_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (id, nombre, carrera)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nombre', ''), split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'carrera'
  );
  return new;
end;
$$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.crear_perfil();

-- ¿El usuario actual es admin?
create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.perfiles
    where id = (select auth.uid()) and rol = 'admin'
  );
$$;

-- ---------------------------------------------------------------------
-- 3. RLS: activo en las 5 tablas
-- ---------------------------------------------------------------------
alter table public.perfiles        enable row level security;
alter table public.temas           enable row level security;
alter table public.pistas          enable row level security;
alter table public.playlists       enable row level security;
alter table public.playlist_pistas enable row level security;

-- perfiles: todos los usuarios con sesión pueden verlos; cada uno edita solo el suyo
create policy "ver perfiles" on public.perfiles
  for select to authenticated using (true);
create policy "editar mi perfil" on public.perfiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
-- nadie puede cambiarse el rol desde la web
revoke update on public.perfiles from authenticated;
grant update (nombre, carrera) on public.perfiles to authenticated;

-- temas: todos leen; solo el admin crea, edita o borra
create policy "ver temas" on public.temas
  for select to authenticated using (true);
create policy "admin crea temas" on public.temas
  for insert to authenticated with check (public.es_admin());
create policy "admin edita temas" on public.temas
  for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin borra temas" on public.temas
  for delete to authenticated using (public.es_admin());

-- pistas: todos escuchan la biblioteca; cada uno sube, edita y borra solo las suyas
create policy "ver pistas" on public.pistas
  for select to authenticated using (true);
create policy "subir mis pistas" on public.pistas
  for insert to authenticated with check ((select auth.uid()) = perfil_id);
create policy "editar mis pistas" on public.pistas
  for update to authenticated
  using ((select auth.uid()) = perfil_id)
  with check ((select auth.uid()) = perfil_id);
create policy "borrar mis pistas" on public.pistas
  for delete to authenticated using ((select auth.uid()) = perfil_id);

-- playlists: privadas, solo el dueño
create policy "ver mis playlists" on public.playlists
  for select to authenticated using ((select auth.uid()) = perfil_id);
create policy "crear mis playlists" on public.playlists
  for insert to authenticated with check ((select auth.uid()) = perfil_id);
create policy "editar mis playlists" on public.playlists
  for update to authenticated
  using ((select auth.uid()) = perfil_id)
  with check ((select auth.uid()) = perfil_id);
create policy "borrar mis playlists" on public.playlists
  for delete to authenticated using ((select auth.uid()) = perfil_id);

-- playlist_pistas: solo dentro de playlists propias
create policy "ver pistas de mis playlists" on public.playlist_pistas
  for select to authenticated using (
    exists (select 1 from public.playlists pl
            where pl.id = playlist_id and pl.perfil_id = (select auth.uid()))
  );
create policy "agregar a mis playlists" on public.playlist_pistas
  for insert to authenticated with check (
    exists (select 1 from public.playlists pl
            where pl.id = playlist_id and pl.perfil_id = (select auth.uid()))
  );
create policy "ordenar mis playlists" on public.playlist_pistas
  for update to authenticated
  using (
    exists (select 1 from public.playlists pl
            where pl.id = playlist_id and pl.perfil_id = (select auth.uid()))
  )
  with check (
    exists (select 1 from public.playlists pl
            where pl.id = playlist_id and pl.perfil_id = (select auth.uid()))
  );
create policy "quitar de mis playlists" on public.playlist_pistas
  for delete to authenticated using (
    exists (select 1 from public.playlists pl
            where pl.id = playlist_id and pl.perfil_id = (select auth.uid()))
  );

-- ---------------------------------------------------------------------
-- 4. STORAGE: bucket privado "pistas" (solo MP3, máx. 10 MB)
--    Ruta de cada archivo: {id_del_usuario}/{nombre}.mp3
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pistas', 'pistas', false, 10485760, array['audio/mpeg', 'audio/mp3'])
on conflict (id) do nothing;

create policy "escuchar audios" on storage.objects
  for select to authenticated
  using (bucket_id = 'pistas');

create policy "subir a mi carpeta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'pistas' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "editar en mi carpeta" on storage.objects
  for update to authenticated
  using (bucket_id = 'pistas' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "borrar de mi carpeta" on storage.objects
  for delete to authenticated
  using (bucket_id = 'pistas' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------------
-- 5. DATOS INICIALES
-- ---------------------------------------------------------------------
insert into public.temas (nombre, descripcion) values
  ('Lo-fi', 'Música tranquila para estudiar'),
  ('Concentración', 'Sonidos y música sin letra para enfocarse'),
  ('Clases de TI', 'Clases grabadas de redes, bases de datos y programación'),
  ('Inglés', 'Audios de vocabulario, listening y gramática'),
  ('Matemática', 'Explicaciones y repasos de matemática'),
  ('Podcasts', 'Episodios educativos');

-- Para volver admin a un usuario (después de registrarlo):
-- update public.perfiles set rol = 'admin' where id = (select id from auth.users where email = 'correo@ejemplo.com');
