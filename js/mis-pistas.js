// =====================================================================
// Pantalla 4 · Mis pistas (listar, editar y eliminar las propias)
// =====================================================================
import { db, BUCKET } from './supabase.js';
import {
  $, esc, ICONOS, formatDuracion, formatFecha, toast,
  iniciarPagina, cargarTemas, opcionesTemas, crearModal, confirmar,
  alternarPista, marcarSonando,
} from './comun.js';

let usuario = null;
let pistas = [];
let temas = [];

async function main() {
  usuario = await iniciarPagina('mis-pistas');
  if (!usuario) return;

  $('#btn-nueva').insertAdjacentHTML('afterbegin', ICONOS.mas);
  temas = await cargarTemas();
  $('#lista').addEventListener('click', alHacerClic);
  await cargarPistas();
}

// ---------- READ ----------
async function cargarPistas() {
  const { data, error } = await db
    .from('pistas')
    .select('id, titulo, autor, duracion_seg, archivo_ruta, tema_id, created_at, temas(nombre)')
    .eq('perfil_id', usuario.id)
    .order('created_at', { ascending: false });

  if (error) return toast('No se pudieron cargar tus pistas', 'error');
  pistas = data;
  render();
}

function render() {
  $('#contador').textContent = `${pistas.length} ${pistas.length === 1 ? 'pista' : 'pistas'}`;

  if (!pistas.length) {
    $('#lista').innerHTML = `
      <div class="vacio">
        ${ICONOS.subir}
        <h3>Aún no subiste ninguna pista</h3>
        <p>Comparte tu primer audio de estudio.</p>
        <a href="subir.html" class="btn btn-primario">Subir pista</a>
      </div>`;
    return;
  }

  $('#lista').innerHTML = `
    <div class="tabla-wrap">
      <table class="tabla">
        <thead>
          <tr>
            <th class="num"><span class="sr-only">Reproducir</span></th>
            <th>Título</th>
            <th>Tema</th>
            <th>Duración</th>
            <th>Subida</th>
            <th class="acciones"><span class="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          ${pistas.map((p, i) => `
            <tr data-pista-id="${p.id}">
              <td class="num"><button class="btn-play sm js-play" data-i="${i}" aria-label="Reproducir">${ICONOS.play}</button></td>
              <td class="celda-titulo"><strong>${esc(p.titulo)}</strong><small>${esc(p.autor || 'Autor desconocido')}</small></td>
              <td><span class="chip chip-sm">${esc(p.temas?.nombre ?? '')}</span></td>
              <td class="texto-2">${formatDuracion(p.duracion_seg)}</td>
              <td class="texto-2">${formatFecha(p.created_at)}</td>
              <td class="acciones">
                <div>
                  <button class="btn-icono js-editar" data-i="${i}" aria-label="Editar ${esc(p.titulo)}" title="Editar">${ICONOS.editar}</button>
                  <button class="btn-icono peligro js-borrar" data-i="${i}" aria-label="Eliminar ${esc(p.titulo)}" title="Eliminar">${ICONOS.borrar}</button>
                </div>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
  marcarSonando();
}

function alHacerClic(e) {
  const btn = e.target.closest('button');
  if (!btn) return;
  const i = Number(btn.dataset.i);
  if (btn.classList.contains('js-play')) alternarPista(pistas, i);
  if (btn.classList.contains('js-editar')) abrirEditar(pistas[i]);
  if (btn.classList.contains('js-borrar')) eliminar(pistas[i]);
}

// ---------- UPDATE (panel lateral) ----------
function abrirEditar(pista) {
  const { el, cerrar } = crearModal(`
    <div class="modal-cabecera">
      <h2>Editar pista</h2>
      <button class="btn-icono" data-cerrar aria-label="Cerrar">${ICONOS.cerrar}</button>
    </div>
    <form id="form-editar" novalidate>
      <div class="campo">
        <label for="ed-titulo">Título</label>
        <input class="input" id="ed-titulo" maxlength="100" value="${esc(pista.titulo)}" required>
      </div>
      <div class="campo">
        <label for="ed-autor">Autor</label>
        <input class="input" id="ed-autor" maxlength="80" value="${esc(pista.autor ?? '')}">
      </div>
      <div class="campo">
        <label for="ed-tema">Tema</label>
        <select class="input" id="ed-tema">${opcionesTemas(temas, pista.tema_id)}</select>
      </div>
      <p class="mensaje" id="msg-editar" role="alert"></p>
      <div class="modal-acciones">
        <button type="button" class="btn btn-secundario" data-cerrar>Cancelar</button>
        <button type="submit" class="btn btn-primario">Guardar cambios</button>
      </div>
    </form>`, { tipo: 'panel' });

  el.querySelector('#form-editar').addEventListener('submit', async (e) => {
    e.preventDefault();
    const titulo = el.querySelector('#ed-titulo').value.trim();
    if (!titulo) {
      el.querySelector('#msg-editar').textContent = 'El título no puede estar vacío';
      el.querySelector('#msg-editar').className = 'mensaje error';
      return;
    }
    const { error } = await db.from('pistas').update({
      titulo,
      autor: el.querySelector('#ed-autor').value.trim() || null,
      tema_id: Number(el.querySelector('#ed-tema').value),
    }).eq('id', pista.id);

    if (error) return toast('No se pudo guardar: ' + error.message, 'error');
    cerrar();
    toast('Pista actualizada');
    cargarPistas();
  });
}

// ---------- DELETE (fila + archivo de Storage) ----------
async function eliminar(pista) {
  const ok = await confirmar({
    titulo: '¿Eliminar esta pista?',
    mensaje: `"${pista.titulo}" se borrará para siempre y saldrá de todas las playlists.`,
  });
  if (!ok) return;

  const { error } = await db.from('pistas').delete().eq('id', pista.id);
  if (error) return toast('No se pudo eliminar: ' + error.message, 'error');

  await db.storage.from(BUCKET).remove([pista.archivo_ruta]);
  toast('Pista eliminada');
  cargarPistas();
}

main();
