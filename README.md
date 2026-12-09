# StudyBeats · Playlist de estudio

Aplicación web para subir audios de estudio (música de concentración, clases grabadas, podcasts), organizarlos por tema y crear playlists.

**Tecnologías:** HTML, CSS y JavaScript propios (sin Bootstrap ni Tailwind) · Supabase (Auth, base de datos con RLS y Storage) · Netlify.

## Estructura

```
studybeats/
├── index.html          1 · Ingreso / Crear cuenta
├── explorar.html       2 · Explorar (buscar, filtrar por tema, escuchar)
├── subir.html          3 · Subir pista (MP3 a Storage)
├── mis-pistas.html     4 · Mis pistas (editar y eliminar)
├── playlists.html      5 · Mis playlists (crear, editar, eliminar)
├── playlist.html       6 · Detalle de playlist (reproducir, agregar, quitar)
├── css/styles.css      Estilos (3 colores, Poppins + Inter)
├── js/supabase.js      Conexión (URL + clave publicable)
├── js/comun.js         Barra lateral, reproductor, avisos, modales
├── js/*.js             Lógica de cada pantalla
├── img/logo.svg        Logo
└── supabase.sql        Tablas, RLS, Storage y datos iniciales
```

## Paso 1 · Configurar Supabase

1. Crea un proyecto en supabase.com.
2. **SQL Editor → New query** → pega todo `supabase.sql` → **Run**.
   Crea las 5 tablas, el perfil automático, RLS, el bucket `pistas` y los temas.
3. **Authentication → Sign In / Providers → Email**: deja activo **Confirm email**.
4. **Project Settings → API Keys**: copia la **Project URL** y la **Publishable key**
   y pégalas en `js/supabase.js`. Nunca uses la secret key.

## Paso 2 · Probar en tu computadora

Abre la carpeta en VS Code y usa **Live Server** (los módulos de JavaScript no funcionan abriendo el archivo con doble clic).

En **Authentication → URL Configuration**:
- Site URL: `http://127.0.0.1:5500`
- Redirect URLs: `http://127.0.0.1:5500/**`

## Paso 3 · Publicar en Netlify

1. Entra a app.netlify.com → **Add new site → Deploy manually**.
2. Arrastra la carpeta `studybeats` completa.
3. Copia la dirección que te da (ej. `https://studybeats-xyz.netlify.app`).
4. En Supabase → **Authentication → URL Configuration**:
   - Site URL: tu dirección de Netlify
   - Redirect URLs: agrega `https://studybeats-xyz.netlify.app/**`

## Correos de confirmación

El servidor de correo gratuito de Supabase solo envía a los miembros del equipo del proyecto y unos pocos correos por hora.
- **Para probar:** agrega los correos de tu equipo en **Organization → Team**.
- **Para cualquier usuario:** configura un SMTP propio (Resend o Brevo tienen plan gratis) en **Authentication → Emails → SMTP Settings**.

## Volver admin a un usuario

```sql
update public.perfiles set rol = 'admin'
where id = (select id from auth.users where email = 'correo@ejemplo.com');
```
