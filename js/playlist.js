// =====================================================================
// Pantalla 6 · Detalle de playlist (reproducir, agregar y quitar pistas)
// =====================================================================
import { db } from './supabase.js';
import {
  $, esc, ICONOS, formatDuracion, toast, iniciarPagina, crearModal,
  portadaHTML, reproducir, alternarPista, marcarSonando,
} from './comun.js';

const playlistId = Number(new URLSearchParams(location.search).get('id'));
let playlist = null;
let filas = [];     // filas de playlist_pistas (con la pista dentro)
let pistas = [];    // solo las pistas, en orden (para el reproductor)

async function main() {
  const usuario = await iniciarPagina('playlists');
  if (!usuario) return;

  $('#volver').insertAdjacentHTML('afterbegin', ICONOS.volver);
  $('#lista').addEventListener('click', alHacerClic);
  $('#cabecera').addEventListener('click', (e) => {
    if (e.target.closest('#btn-todo')) reproducir(pistas, 0);
    if (e.target.closest('#btn-agregar')) abrirAgregar();
  });

  await cargar();
}

// ---------- READ ----------
async function cargar() {
  if (!playlistId) return noEncontrada();

  const [{ data: pl }, { data: rel, error }] = await Promise.all([
    db.from('playlists').select('id, nombre, descripcion').eq('id', playlistId).maybeSingle(),
    db.from('playlist_pistas')
      .select('id, orden, pistas(id, titulo, autor, duracion_seg, archivo_ruta, temas(nombre))')
      .eq('playlist_id', playlistId)
      .order('orden'),
  ]);

  if (!pl) return noEncontrada(); // no existe o no es tuya (RLS)
  if (error) return toast('No se pudieron cargar las pistas', 'error');

  playlist = pl;
  filas = rel.filter((r) => r.pistas);
  pistas = filas.map((r) => r.pistas);
  document.title = `${pl.nombre} · StudyBeats`;
  renderCabecera();
  renderLista();
}

function noEncontrada() {
  $('#cabecera').innerHTML = '';
  $('#lista').innerHTML = `
    <div class="vacio">
      ${ICONOS.playlist}
      <h3>Playlist no encontrada</h3>
      <p>Puede que se haya eliminado o que no sea tuya.</p>
      <a href="playlists.html" class="btn btn-primario">Ir a Mis playlists</a>
    </div>`;
}

function renderCabecera() {
  const segundos = pistas.reduce((s, p) => s + (p.duracion_seg || 0), 0);
  const minutos = Math.round(segundos / 60);
  $('#cabecera').innerHTML = `
    ${portadaHTML(playlist)}
    <div>
      <p class="etiqueta">PLAYLIST</p>
      <h1>${esc(playlist.nombre)}</h1>
      ${playlist.descripcion ? `<p class="desc">${esc(playlist.descripcion)}</p>` : ''}
      <p class="meta">${pistas.length} ${pistas.length === 1 ? 'pista' : 'pistas'} · ${minutos} min</p>
      <div class="playlist-botones">
        <button class="btn btn-coral" id="btn-todo" ${pistas.length ? '' : 'disabled'}>${ICONOS.play} Reproducir todo</button>
        <button class="btn btn-secundario" id="btn-agregar">${ICONOS.mas} Agregar pistas</button>
      </div>
    </div>`;
}

function renderLista() {
  if (!filas.length) {
    $('#lista').innerHTML = `
      <div class="vacio">
        ${ICONOS.musica}
        <h3>Esta playlist está vacía</h3>
        <p>Agrega pistas desde aquí o con el botón + en Explorar.</p>
      </div>`;
    return;
  }

  $('#lista').innerHTML = `
    <div class="tabla-wrap">
      <table class="tabla">
        <thead>
          <tr><th class="num">#</th><th>Título</th><th>Tema</th><th>Duración</th><th class="acciones"><span class="sr-only">Acciones</span></th></tr>
        </thead>
        <tbody>
          ${filas.map((f, i) => `
            <tr data-pista-id="${f.pistas.id}">
              <td class="num"><button class="btn-play sm js-play" data-i="${i}" aria-label="Reproducir">${ICONOS.play}</button></td>
              <td class="celda-titulo"><strong>${i + 1}. ${esc(f.pistas.titulo)}</strong><small>${esc(f.pistas.autor || 'Autor desconocido')}</small></td>
              <td><span class="chip chip-sm">${esc(f.pistas.temas?.nombre ?? '')}</span></td>
              <td class="texto-2">${formatDuracion(f.pistas.duracion_seg)}</td>
              <td class="acciones"><button class="btn btn-texto btn-sm js-quitar" data-i="${i}">Quitar</button></td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
  marcarSonando();
}

function alHacerClic(e) {
  const play = e.target.closest('.js-play');
  if (play) return alternarPista(pistas, Number(play.dataset.i));
  const quitar = e.target.closest('.js-quitar');
  if (quitar) return quitarPista(filas[Number(quitar.dataset.i)]);
}

// ---------- DELETE en playlist_pistas ----------
async function quitarPista(fila) {
  const { error } = await db.from('playlist_pistas').delete().eq('id', fila.id);
  if (error) return toast('No se pudo quitar: ' + error.message, 'error');
  toast(`"${fila.pistas.titulo}" se quitó de la playlist`);
  cargar();
}

// ---------- CREATE en playlist_pistas (modal con buscador) ----------
async function abrirAgregar() {
  const { data: todas, error } = await db
    .from('pistas')
    .select('id, titulo, autor, temas(nombre)')
    .order('titulo');
  if (error) return toast('No se pudieron cargar las pistas', 'error');

  const enPlaylist = new Set(pistas.map((p) => p.id));
  let siguienteOrden = Math.max(0, ...filas.map((f) => f.orden)) + 1;
  let cambios = false;

  const { el } = crearModal(`
    <div class="modal-cabecera">
      <h2>Agregar pistas</h2>
      <button class="btn-icono" data-cerrar aria-label="Cerrar">${ICONOS.cerrar}</button>
    </div>
    <div class="buscador" style="margin-bottom: 0">
      ${ICONOS.buscar}
      <input class="input" type="search" id="buscar-modal" placeholder="Buscar pista" aria-label="Buscar pista">
    </div>
    <div class="lista-modal" id="lista-modal"></div>`, {
    alCerrar: () => { if (cambios) cargar(); },
  });

  const pintar = (filtro = '') => {
    const f = filtro.toLowerCase();
    const visibles = todas.filter((p) =>
      p.titulo.toLowerCase().includes(f) || (p.autor ?? '').toLowerCase().includes(f));
    el.querySelector('#lista-modal').innerHTML = visibles.length
      ? visibles.map((p) => `
          <div class="lista-modal-item">
            <div><strong>${esc(p.titulo)}</strong><small>${esc(p.autor || 'Autor desconocido')} · ${esc(p.temas?.nombre ?? '')}</small></div>
            ${enPlaylist.has(p.id)
              ? `<span class="texto-2" style="font-size:13px">Agregada</span>`
              : `<button class="btn btn-secundario btn-sm" data-id="${p.id}">Agregar</button>`}
          </div>`).join('')
      : '<p class="texto-2" style="padding: 12px">No hay pistas con ese nombre.</p>';
  };
  pintar();

  el.querySelector('#buscar-modal').addEventListener('input', (e) => pintar(e.target.value));
  el.querySelector('#lista-modal').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-id]');
    if (!btn) return;
    btn.disabled = true;
    const pistaId = Number(btn.dataset.id);
    const { error: err } = await db.from('playlist_pistas')
      .insert({ playlist_id: playlistId, pista_id: pistaId, orden: siguienteOrden });
    if (err) { btn.disabled = false; return toast('No se pudo agregar: ' + err.message, 'error'); }
    siguienteOrden++;
    enPlaylist.add(pistaId);
    cambios = true;
    pintar(el.querySelector('#buscar-modal').value);
    toast('Pista agregada');
  });
}

main();
