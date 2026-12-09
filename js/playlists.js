// =====================================================================
// Pantalla 5 · Mis playlists (crear, listar, editar y eliminar)
// =====================================================================
import { db } from './supabase.js';
import {
  $, esc, ICONOS, toast, iniciarPagina, crearModal, confirmar, portadaHTML,
} from './comun.js';

let playlists = [];

async function main() {
  const usuario = await iniciarPagina('playlists');
  if (!usuario) return;

  $('#btn-nueva').insertAdjacentHTML('afterbegin', ICONOS.mas);
  $('#btn-nueva').addEventListener('click', () => abrirFormulario());
  $('#lista').addEventListener('click', alHacerClic);

  await cargarPlaylists();

  // Viene de "+ Crear playlist" en Explorar
  if (new URLSearchParams(location.search).get('nueva')) {
    history.replaceState(null, '', location.pathname);
    abrirFormulario();
  }
}

// ---------- READ (con cantidad de pistas) ----------
async function cargarPlaylists() {
  const { data, error } = await db
    .from('playlists')
    .select('id, nombre, descripcion, created_at, playlist_pistas(count)')
    .order('created_at', { ascending: false });

  if (error) return toast('No se pudieron cargar tus playlists', 'error');
  playlists = data;
  render();
}

function render() {
  $('#contador').textContent = `${playlists.length} ${playlists.length === 1 ? 'playlist' : 'playlists'}`;

  if (!playlists.length) {
    $('#lista').innerHTML = `
      <div class="vacio">
        ${ICONOS.playlist}
        <h3>Todavía no tienes playlists</h3>
        <p>Crea una para juntar las pistas que te ayudan a estudiar.</p>
        <button class="btn btn-primario js-nueva">${ICONOS.mas} Nueva playlist</button>
      </div>`;
    return;
  }

  $('#lista').innerHTML = `
    <div class="grid-playlists">
      ${playlists.map((pl, i) => {
        const total = pl.playlist_pistas?.[0]?.count ?? 0;
        return `
          <article class="tarjeta-playlist js-abrir" data-i="${i}" tabindex="0" aria-label="Abrir ${esc(pl.nombre)}">
            ${portadaHTML(pl)}
            <div class="tarjeta-playlist-cuerpo">
              <h3>${esc(pl.nombre)}</h3>
              <p>${total} ${total === 1 ? 'pista' : 'pistas'}</p>
              ${pl.descripcion ? `<p class="desc">${esc(pl.descripcion)}</p>` : ''}
              <div class="tarjeta-playlist-acciones">
                <button class="btn-icono js-editar" data-i="${i}" aria-label="Editar ${esc(pl.nombre)}" title="Editar">${ICONOS.editar}</button>
                <button class="btn-icono peligro js-borrar" data-i="${i}" aria-label="Eliminar ${esc(pl.nombre)}" title="Eliminar">${ICONOS.borrar}</button>
              </div>
            </div>
          </article>`;
      }).join('')}
    </div>`;

  // Abrir también con Enter
  document.querySelectorAll('.js-abrir').forEach((card) => {
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target === card) card.click(); });
  });
}

function alHacerClic(e) {
  if (e.target.closest('.js-nueva')) return abrirFormulario();

  const btn = e.target.closest('.js-editar, .js-borrar');
  if (btn) {
    e.stopPropagation();
    const pl = playlists[Number(btn.dataset.i)];
    return btn.classList.contains('js-editar') ? abrirFormulario(pl) : eliminar(pl);
  }

  const card = e.target.closest('.js-abrir');
  if (card) location.href = `playlist.html?id=${playlists[Number(card.dataset.i)].id}`;
}

// ---------- CREATE / UPDATE (mismo modal) ----------
function abrirFormulario(playlist = null) {
  const editando = Boolean(playlist);
  const { el, cerrar } = crearModal(`
    <div class="modal-cabecera">
      <h2>${editando ? 'Editar playlist' : 'Nueva playlist'}</h2>
      <button class="btn-icono" data-cerrar aria-label="Cerrar">${ICONOS.cerrar}</button>
    </div>
    <form id="form-playlist" novalidate>
      <div class="campo">
        <label for="pl-nombre">Nombre</label>
        <input class="input" id="pl-nombre" maxlength="60" placeholder="Ej. Repaso de redes" value="${esc(playlist?.nombre ?? '')}" required>
      </div>
      <div class="campo">
        <label for="pl-desc">Descripción <span class="texto-2">(opcional)</span></label>
        <textarea class="input" id="pl-desc" maxlength="200" placeholder="¿Para qué la vas a usar?">${esc(playlist?.descripcion ?? '')}</textarea>
      </div>
      <p class="mensaje" id="msg-playlist" role="alert"></p>
      <div class="modal-acciones">
        <button type="button" class="btn btn-secundario" data-cerrar>Cancelar</button>
        <button type="submit" class="btn btn-primario">${editando ? 'Guardar' : 'Crear'}</button>
      </div>
    </form>`);

  el.querySelector('#form-playlist').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nombre = el.querySelector('#pl-nombre').value.trim();
    const descripcion = el.querySelector('#pl-desc').value.trim() || null;
    if (!nombre) {
      el.querySelector('#pl-nombre').classList.add('error');
      el.querySelector('#msg-playlist').textContent = 'Ponle un nombre a tu playlist';
      el.querySelector('#msg-playlist').className = 'mensaje error';
      return;
    }

    const { error } = editando
      ? await db.from('playlists').update({ nombre, descripcion }).eq('id', playlist.id)
      : await db.from('playlists').insert({ nombre, descripcion }); // perfil_id = default auth.uid()

    if (error) return toast('No se pudo guardar: ' + error.message, 'error');
    cerrar();
    toast(editando ? 'Playlist actualizada' : 'Playlist creada');
    cargarPlaylists();
  });
}

// ---------- DELETE ----------
async function eliminar(playlist) {
  const ok = await confirmar({
    titulo: '¿Eliminar esta playlist?',
    mensaje: `Se borrará "${playlist.nombre}". Las pistas no se eliminan, siguen en Explorar.`,
  });
  if (!ok) return;

  const { error } = await db.from('playlists').delete().eq('id', playlist.id);
  if (error) return toast('No se pudo eliminar: ' + error.message, 'error');
  toast('Playlist eliminada');
  cargarPlaylists();
}

main();
