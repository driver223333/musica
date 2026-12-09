// =====================================================================
// Pantalla 3 · Subir pista (Storage + tabla pistas)
// =====================================================================
import { db, BUCKET, MAX_MB } from './supabase.js';
import { $, ICONOS, iniciarPagina, cargarTemas, opcionesTemas } from './comun.js';

let usuario = null;
let archivo = null;
let duracion = null;

async function main() {
  usuario = await iniciarPagina('subir');
  if (!usuario) return;

  $('#icono-zona').outerHTML = ICONOS.musica;
  $('#icono-elegido').outerHTML = ICONOS.musica;
  $('#btn-quitar').innerHTML = ICONOS.cerrar;

  const temas = await cargarTemas();
  $('#tema').insertAdjacentHTML('beforeend', opcionesTemas(temas));

  const zona = $('#zona-archivo');
  $('#archivo').addEventListener('change', (e) => elegirArchivo(e.target.files[0]));
  zona.addEventListener('dragover', (e) => { e.preventDefault(); zona.classList.add('arrastrando'); });
  zona.addEventListener('dragleave', () => zona.classList.remove('arrastrando'));
  zona.addEventListener('drop', (e) => {
    e.preventDefault();
    zona.classList.remove('arrastrando');
    elegirArchivo(e.dataTransfer.files[0]);
  });
  $('#btn-quitar').addEventListener('click', quitarArchivo);
  $('#form-subir').addEventListener('submit', subir);
}

function mensaje(texto, tipo = 'error') {
  const el = $('#msg-subir');
  el.textContent = texto;
  el.className = `mensaje ${tipo}`;
}

// ---------- Elegir y validar archivo ----------
async function elegirArchivo(file) {
  if (!file) return;
  const esMp3 = file.type === 'audio/mpeg' || file.type === 'audio/mp3' || /\.mp3$/i.test(file.name);
  if (!esMp3) {
    $('#zona-archivo').classList.add('error');
    return mensaje('Solo se permiten archivos MP3');
  }
  if (file.size > MAX_MB * 1024 * 1024) {
    $('#zona-archivo').classList.add('error');
    return mensaje(`El archivo supera los ${MAX_MB} MB`);
  }

  archivo = file;
  duracion = await leerDuracion(file);
  $('#zona-archivo').classList.remove('error');
  $('#zona-archivo').classList.add('oculto');
  $('#archivo-elegido').classList.remove('oculto');
  $('#archivo-nombre').textContent = file.name;
  const mb = (file.size / 1024 / 1024).toFixed(1);
  const min = duracion ? ` · ${Math.floor(duracion / 60)}:${String(duracion % 60).padStart(2, '0')} min` : '';
  $('#archivo-info').textContent = `${mb} MB${min}`;
  mensaje('');

  // Sugerir título con el nombre del archivo
  if (!$('#titulo').value) {
    $('#titulo').value = file.name.replace(/\.mp3$/i, '').replace(/[_-]+/g, ' ').trim();
  }
}

function quitarArchivo() {
  archivo = null;
  duracion = null;
  $('#archivo').value = '';
  $('#archivo-elegido').classList.add('oculto');
  $('#zona-archivo').classList.remove('oculto');
}

function leerDuracion(file) {
  return new Promise((resolve) => {
    const audio = document.createElement('audio');
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      URL.revokeObjectURL(audio.src);
      resolve(isFinite(audio.duration) ? Math.round(audio.duration) : null);
    };
    audio.onerror = () => resolve(null);
    audio.src = URL.createObjectURL(file);
  });
}

function nombreSeguro(texto) {
  return texto
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    .slice(0, 50) || 'pista';
}

// ---------- CREATE: subir a Storage y guardar en la tabla ----------
async function subir(e) {
  e.preventDefault();
  const titulo = $('#titulo').value.trim();
  const autor = $('#autor').value.trim();
  const temaId = Number($('#tema').value);

  $('#titulo').classList.toggle('error', !titulo);
  $('#tema').classList.toggle('error', !temaId);
  if (!archivo) { $('#zona-archivo').classList.add('error'); return mensaje('Elige un archivo MP3'); }
  if (!titulo) return mensaje('Escribe un título');
  if (!temaId) return mensaje('Elige un tema');

  const btn = $('#btn-subir');
  btn.disabled = true;
  btn.textContent = 'Subiendo...';
  $('#progreso').classList.remove('oculto');
  mensaje('');

  // 1) Archivo al bucket, dentro de la carpeta del usuario: {user_id}/{fecha}-{titulo}.mp3
  const ruta = `${usuario.id}/${Date.now()}-${nombreSeguro(titulo)}.mp3`;
  const { error: errSubida } = await db.storage
    .from(BUCKET)
    .upload(ruta, archivo, { contentType: 'audio/mpeg', upsert: false });

  if (errSubida) return fallo('No se pudo subir el archivo: ' + errSubida.message);

  // 2) Fila en la tabla pistas (perfil_id lo pone default auth.uid())
  const { error: errFila } = await db.from('pistas').insert({
    titulo,
    autor: autor || null,
    tema_id: temaId,
    duracion_seg: duracion,
    archivo_ruta: ruta,
  });

  if (errFila) {
    await db.storage.from(BUCKET).remove([ruta]); // no dejar archivos huérfanos
    return fallo('No se pudo guardar la pista: ' + errFila.message);
  }

  location.href = 'mis-pistas.html?ok=subida';
}

function fallo(texto) {
  const btn = $('#btn-subir');
  btn.disabled = false;
  btn.textContent = 'Subir pista';
  $('#progreso').classList.add('oculto');
  mensaje(texto);
}

main();
