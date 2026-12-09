// =====================================================================
// Pantalla 2 · Explorar (listar, buscar, filtrar por tema y escuchar)
// =====================================================================
import { db } from './supabase.js';
import {
  $, esc, ICONOS, formatDuracion, debounce, toast,
  iniciarPagina, cargarTemas, alternarPista, marcarSonando,
} from './comun.js';

let pistas = [];
let temaActivo = null;
let misPlaylists = [];

async function main() {
  const usuario = await iniciarPagina('explorar');
  if (!usuario) return;

  $('#saludo').textContent = `Hola, ${usuario.perfil.nombre.split(' ')[0]} 👋`;
  $('#icono-buscar').outerHTML = ICONOS.buscar;

  const temas = await cargarTemas();
  renderChips(temas);

  $('#buscar').addEventListener('input', debounce(cargarPistas, 300));
  $('#grid-pistas').addEventListener('click', alHacerClic);

  cargarMisPlaylists();
  await cargarPistas();
}

// ---------- Chips de tema ----------
function renderChips(temas) {
  const chips = [{ id: null, nombre: 'Todos' }, ...temas];
  $('#chips').innerHTML = chips.map((t) =>
    `<button class="chip ${t.id === temaActivo ? 'activo' : ''}" data-tema="${t.id ?? ''}" aria-pressed="${t.id === temaActivo}">${esc(t.nombre)}</button>`).join('');

  $('#chips').onclick = (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    temaActivo = chip.dataset.tema ? Number(chip.dataset.tema) : null;
    document.querySelectorAll('#chips .chip').forEach((c) => {
      const activo = c === chip;
      c.classList.toggle('activo', activo);
      c.setAttribute('aria-pressed', activo);
    });
    cargarPistas();
  };
}

// ---------- READ: listar pistas ----------
async function cargarPistas() {
  let consulta = db
    .from('pistas')
    .select('id, titulo, autor, duracion_seg, archivo_ruta, tema_id, temas(nombre)')
    .order('created_at', { ascending: false });

  if (temaActivo) consulta = consulta.eq('tema_id', temaActivo);

  const texto = $('#buscar').value.trim().replace(/[,()%*\\]/g, '');
  if (texto) consulta = consulta.or(`titulo.ilike.%${texto}%,autor.ilike.%${texto}%`);

  const { data, error } = await consulta;
  if (error) return toast('No se pudieron cargar las pistas', 'error');
  pistas = data;
  render();
}

function render() {
  const grid = $('#grid-pistas');
  if (!pistas.length) {
    const filtrando = temaActivo || $('#buscar').value.trim();
    grid.innerHTML = `
      <div class="vacio" style="grid-column: 1 / -1">
        ${ICONOS.musica}
        <h3>${filtrando ? 'No hay pistas con ese filtro' : 'Todavía no hay pistas'}</h3>
        <p>${filtrando ? 'Prueba con otro tema o búsqueda.' : 'Sé el primero en compartir un audio para estudiar.'}</p>
        <a href="subir.html" class="btn btn-primario">${ICONOS.subir} Subir pista</a>
      </div>`;
    return;
  }

  grid.innerHTML = pistas.map((p, i) => `
    <article class="tarjeta-pista" data-pista-id="${p.id}">
      <div class="tarjeta-pista-top">
        <button class="btn-play js-play" data-i="${i}" aria-label="Reproducir">${ICONOS.play}</button>
        <div class="tarjeta-pista-info">
          <h3 title="${esc(p.titulo)}">${esc(p.titulo)}</h3>
          <p>${esc(p.autor || 'Autor desconocido')}</p>
        </div>
      </div>
      <div class="tarjeta-pista-pie">
        <span class="chip chip-sm">${esc(p.temas?.nombre ?? '')}</span>
        <span class="duracion">${formatDuracion(p.duracion_seg)}</span>
        <button class="btn-icono js-agregar" data-id="${p.id}" aria-label="Agregar a una playlist" title="Agregar a una playlist">${ICONOS.mas}</button>
      </div>
    </article>`).join('');

  marcarSonando();
}

function alHacerClic(e) {
  const play = e.target.closest('.js-play');
  if (play) return alternarPista(pistas, Number(play.dataset.i));

  const agregar = e.target.closest('.js-agregar');
  if (agregar) return abrirMenuPlaylists(agregar, Number(agregar.dataset.id));
}

// ---------- Agregar a playlist (menú desplegable) ----------
async function cargarMisPlaylists() {
  const { data } = await db.from('playlists').select('id, nombre').order('created_at', { ascending: false });
  misPlaylists = data ?? [];
}

function cerrarMenu() {
  document.querySelector('.menu')?.remove();
  document.removeEventListener('mousedown', clicFuera);
}
function clicFuera(e) {
  if (!e.target.closest('.menu') && !e.target.closest('.js-agregar')) cerrarMenu();
}

function abrirMenuPlaylists(boton, pistaId) {
  const yaAbierto = document.querySelector('.menu');
  cerrarMenu();
  if (yaAbierto?.dataset.pista === String(pistaId)) return;

  const menu = document.createElement('div');
  menu.className = 'menu';
  menu.dataset.pista = pistaId;
  menu.innerHTML = `
    <p class="menu-titulo">Agregar a playlist</p>
    ${misPlaylists.length
      ? misPlaylists.map((pl) => `<button data-playlist="${pl.id}">${esc(pl.nombre)}</button>`).join('')
      : '<p class="vacio-menu">Aún no tienes playlists.</p>'}
    <a href="playlists.html?nueva=1">+ Crear playlist</a>`;
  document.body.appendChild(menu);

  // Posición junto al botón, sin salirse de la pantalla
  const r = boton.getBoundingClientRect();
  const left = Math.min(r.right - menu.offsetWidth, window.innerWidth - menu.offsetWidth - 12);
  let top = r.bottom + window.scrollY + 6;
  if (r.bottom + menu.offsetHeight + 100 > window.innerHeight) top = r.top + window.scrollY - menu.offsetHeight - 6;
  menu.style.left = `${Math.max(12, left + window.scrollX)}px`;
  menu.style.top = `${top}px`;

  menu.addEventListener('click', async (e) => {
    const item = e.target.closest('[data-playlist]');
    if (!item) return;
    cerrarMenu();
    await agregarAPlaylist(Number(item.dataset.playlist), pistaId, item.textContent);
  });
  setTimeout(() => document.addEventListener('mousedown', clicFuera), 0);
}

// CREATE en playlist_pistas
async function agregarAPlaylist(playlistId, pistaId, nombrePlaylist) {
  const { count } = await db
    .from('playlist_pistas')
    .select('id', { count: 'exact', head: true })
    .eq('playlist_id', playlistId);

  const { error } = await db
    .from('playlist_pistas')
    .insert({ playlist_id: playlistId, pista_id: pistaId, orden: (count ?? 0) + 1 });

  if (error?.code === '23505') return toast(`Esa pista ya está en "${nombrePlaylist}"`, 'error');
  if (error) return toast('No se pudo agregar: ' + error.message, 'error');
  toast(`Agregada a "${nombrePlaylist}"`);
}

main();
