// =====================================================================
// Código compartido por todas las pantallas:
// sesión, barra lateral, reproductor, avisos, modales y utilidades.
// =====================================================================
import { db, BUCKET } from './supabase.js';

// ---------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------
export const $ = (sel, el = document) => el.querySelector(sel);

export function esc(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function formatDuracion(seg) {
  if (seg == null || isNaN(seg)) return '--:--';
  const total = Math.round(seg);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatFecha(iso) {
  return new Date(iso).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function debounce(fn, ms = 300) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

export function correoValido(email) {
  return /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email);
}

// ---------------------------------------------------------------------
// Íconos (SVG en línea, heredan el color del texto)
// ---------------------------------------------------------------------
const svg = (d, extra = '') =>
  `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;

export const ICONOS = {
  play: `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>`,
  pausa: `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4.5" height="14" rx="1.2"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.2"/></svg>`,
  anterior: `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 6.3v11.4a1 1 0 0 1-1.55.83L8 13v4.5a1 1 0 0 1-2 0v-11a1 1 0 0 1 2 0V11l8.45-5.53A1 1 0 0 1 18 6.3Z"/></svg>`,
  siguiente: `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 6.3v11.4a1 1 0 0 0 1.55.83L16 13v4.5a1 1 0 0 0 2 0v-11a1 1 0 0 0-2 0V11L7.55 5.47A1 1 0 0 0 6 6.3Z"/></svg>`,
  mas: svg('<path d="M12 5v14M5 12h14"/>'),
  editar: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
  borrar: svg('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>'),
  salir: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
  volumen: svg('<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>'),
  musica: svg('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
  explorar: svg('<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12Z"/>'),
  subir: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>'),
  misPistas: svg('<path d="M3 12h4l3-8 4 16 3-8h4"/>'),
  playlist: svg('<path d="M3 6h12M3 12h12M3 18h8"/><path d="M17 18V9l4-1"/><circle cx="15" cy="18" r="2"/>'),
  cerrar: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
  buscar: svg('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35"/>'),
  ojo: svg('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>'),
  ojoTachado: svg('<path d="M9.9 4.24A9 9 0 0 1 12 4c6.5 0 10 8 10 8a17 17 0 0 1-2.16 3.19M6.6 6.6A16 16 0 0 0 2 12s3.5 8 10 8a9.7 9.7 0 0 0 5.4-1.6M2 2l20 20"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/>'),
  volver: svg('<path d="M19 12H5M12 19l-7-7 7-7"/>'),
  check: svg('<path d="M20 6 9 17l-5-5"/>'),
};

export const LOGO = `<svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
  <path d="M15 9.5c5.5-4 12.5-4 18 0" stroke="#7C4DFF" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M19 13c3-2 7-2 10 0" stroke="#7C4DFF" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M5 18.5c6.5-2.6 13-2 18 1.8V41c-5-3.6-11.5-4.2-18-1.6V18.5Z" fill="#7C4DFF"/>
  <path d="M43 18.5c-6.5-2.6-13-2-18 1.8V41c5-3.6 11.5-4.2 18-1.6V18.5Z" fill="#7C4DFF"/>
  <circle cx="24" cy="30" r="8.5" fill="#1E1433"/>
  <path d="M21.5 25.8v8.4l6.8-4.2-6.8-4.2Z" fill="#FF6B6B"/>
</svg>`;

export const LOGO_TEXTO = `${LOGO}<span>Study<b>Beats</b></span>`;

// ---------------------------------------------------------------------
// Avisos (toast)
// ---------------------------------------------------------------------
export function toast(mensaje, tipo = 'ok') {
  let cont = $('.toasts');
  if (!cont) {
    cont = document.createElement('div');
    cont.className = 'toasts';
    cont.setAttribute('role', 'status');
    document.body.appendChild(cont);
  }
  const el = document.createElement('div');
  el.className = `toast ${tipo === 'error' ? 'error' : ''}`;
  el.innerHTML = `${tipo === 'error' ? '' : ICONOS.check}<span>${esc(mensaje)}</span>`;
  el.querySelector('svg')?.setAttribute('width', '18');
  cont.appendChild(el);
  setTimeout(() => {
    el.classList.add('saliendo');
    setTimeout(() => el.remove(), 300);
  }, 3200);
}

// Mensajes que llegan por la URL después de redirigir (ej. ?ok=subida)
const MENSAJES_URL = {
  subida: 'Pista subida correctamente',
};
function mostrarAvisoDeURL() {
  const params = new URLSearchParams(location.search);
  const clave = params.get('ok');
  if (clave && MENSAJES_URL[clave]) {
    toast(MENSAJES_URL[clave]);
    params.delete('ok');
    const resto = params.toString();
    history.replaceState(null, '', location.pathname + (resto ? `?${resto}` : ''));
  }
}

// ---------------------------------------------------------------------
// Modales
// ---------------------------------------------------------------------
/**
 * Crea un modal. Devuelve { el, cerrar }.
 * tipo 'panel' lo muestra como panel lateral derecho.
 */
export function crearModal(html, { tipo = 'modal', alCerrar } = {}) {
  const fondo = document.createElement('div');
  fondo.className = `modal-fondo ${tipo === 'panel' ? 'panel-fondo' : ''}`;
  fondo.innerHTML = `<div class="modal ${tipo === 'panel' ? 'panel' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(fondo);

  const cerrar = () => {
    fondo.remove();
    document.removeEventListener('keydown', alTeclear);
    alCerrar?.();
  };
  const alTeclear = (e) => { if (e.key === 'Escape') cerrar(); };
  document.addEventListener('keydown', alTeclear);
  fondo.addEventListener('mousedown', (e) => { if (e.target === fondo) cerrar(); });
  fondo.querySelectorAll('[data-cerrar]').forEach((b) => b.addEventListener('click', cerrar));

  setTimeout(() => fondo.querySelector('input, textarea, select, button:not([data-cerrar])')?.focus(), 50);
  return { el: fondo.querySelector('.modal'), cerrar };
}

/** Modal de confirmación. Devuelve una promesa true/false. */
export function confirmar({ titulo, mensaje, textoOk = 'Eliminar' }) {
  return new Promise((resolve) => {
    let respondido = false;
    const { el, cerrar } = crearModal(`
      <div class="modal-cabecera"><h2>${esc(titulo)}</h2></div>
      <p class="texto-2">${esc(mensaje)}</p>
      <div class="modal-acciones">
        <button class="btn btn-secundario" data-cerrar>Cancelar</button>
        <button class="btn btn-peligro" id="btn-confirmar">${esc(textoOk)}</button>
      </div>`, { alCerrar: () => { if (!respondido) resolve(false); } });
    el.querySelector('#btn-confirmar').addEventListener('click', () => {
      respondido = true;
      cerrar();
      resolve(true);
    });
  });
}

// ---------------------------------------------------------------------
// Sesión
// ---------------------------------------------------------------------
export async function obtenerUsuario() {
  const { data: { session } } = await db.auth.getSession();
  return session?.user ?? null;
}

/**
 * Inicia una pantalla protegida: si no hay sesión, vuelve al ingreso.
 * Dibuja la barra lateral y el reproductor.
 */
export async function iniciarPagina(activo) {
  const usuario = await obtenerUsuario();
  if (!usuario) {
    location.replace('index.html');
    return null;
  }
  db.auth.onAuthStateChange((evento) => {
    if (evento === 'SIGNED_OUT') location.replace('index.html');
  });

  const { data: perfil } = await db.from('perfiles').select('nombre, carrera').eq('id', usuario.id).maybeSingle();
  usuario.perfil = perfil ?? { nombre: usuario.email.split('@')[0] };

  renderSidebar(activo, usuario);
  renderPlayer();
  mostrarAvisoDeURL();
  return usuario;
}

// ---------------------------------------------------------------------
// Barra lateral (componente reutilizado en todas las pantallas)
// ---------------------------------------------------------------------
const NAV = [
  { id: 'explorar', texto: 'Explorar', href: 'explorar.html', icono: ICONOS.explorar },
  { id: 'subir', texto: 'Subir pista', href: 'subir.html', icono: ICONOS.subir },
  { id: 'mis-pistas', texto: 'Mis pistas', href: 'mis-pistas.html', icono: ICONOS.misPistas },
  { id: 'playlists', texto: 'Mis playlists', href: 'playlists.html', icono: ICONOS.playlist },
];

function renderSidebar(activo, usuario) {
  const aside = $('#sidebar');
  if (!aside) return;
  const nombre = usuario.perfil.nombre;
  aside.innerHTML = `
    <a class="logo" href="explorar.html" aria-label="StudyBeats, ir a Explorar">${LOGO_TEXTO}</a>
    <nav class="nav" aria-label="Principal">
      ${NAV.map((n) => `
        <a href="${n.href}" class="${n.id === activo ? 'activo' : ''}" ${n.id === activo ? 'aria-current="page"' : ''}>
          ${n.icono}<span>${n.texto}</span>
        </a>`).join('')}
    </nav>
    <div class="sidebar-pie">
      <div class="usuario">
        <span class="avatar">${esc(nombre.charAt(0).toUpperCase())}</span>
        <div><strong>${esc(nombre)}</strong><small>${esc(usuario.email)}</small></div>
      </div>
      <button class="btn btn-secundario btn-sm" id="btn-salir">${ICONOS.salir}<span>Cerrar sesión</span></button>
    </div>`;

  $('#btn-salir').addEventListener('click', async () => {
    await db.auth.signOut();
    location.replace('index.html');
  });
}

// ---------------------------------------------------------------------
// Reproductor (componente fijo abajo)
// ---------------------------------------------------------------------
const reproductor = {
  audio: new Audio(),
  cola: [],
  indice: -1,
  arrastrando: false,
};
const cacheUrls = new Map();

/** URL firmada (el bucket es privado) con caché de 50 minutos. */
async function urlAudio(ruta) {
  const guardada = cacheUrls.get(ruta);
  if (guardada && guardada.vence > Date.now()) return guardada.url;
  const { data, error } = await db.storage.from(BUCKET).createSignedUrl(ruta, 3600);
  if (error) return null;
  cacheUrls.set(ruta, { url: data.signedUrl, vence: Date.now() + 50 * 60 * 1000 });
  return data.signedUrl;
}

export function pistaActualId() {
  return reproductor.cola[reproductor.indice]?.id ?? null;
}

function renderPlayer() {
  const el = document.createElement('div');
  el.className = 'player';
  el.id = 'player';
  el.innerHTML = `
    <div class="player-info">
      <div class="player-cover">${ICONOS.musica}</div>
      <div>
        <p class="player-titulo" id="pl-titulo">Elige una pista para empezar</p>
        <p class="player-autor" id="pl-autor">StudyBeats</p>
      </div>
    </div>
    <div class="player-centro">
      <div class="player-botones">
        <button class="btn-icono" id="pl-anterior" aria-label="Pista anterior">${ICONOS.anterior}</button>
        <button class="btn-play" id="pl-play" aria-label="Reproducir">${ICONOS.play}</button>
        <button class="btn-icono" id="pl-siguiente" aria-label="Pista siguiente">${ICONOS.siguiente}</button>
      </div>
      <div class="player-progreso">
        <span id="pl-actual">0:00</span>
        <input type="range" id="pl-barra" min="0" max="100" step="0.1" value="0" aria-label="Progreso">
        <span id="pl-total">0:00</span>
      </div>
    </div>
    <div class="player-volumen">
      ${ICONOS.volumen}
      <input type="range" id="pl-volumen" min="0" max="1" step="0.01" value="0.8" aria-label="Volumen">
    </div>`;
  document.body.appendChild(el);

  const { audio } = reproductor;
  audio.volume = 0.8;
  const barra = $('#pl-barra');

  $('#pl-play').addEventListener('click', () => {
    if (reproductor.indice < 0) return toast('Elige una pista para reproducir', 'error');
    audio.paused ? audio.play() : audio.pause();
  });
  $('#pl-anterior').addEventListener('click', () => {
    if (audio.currentTime > 3) { audio.currentTime = 0; return; }
    if (reproductor.indice > 0) { reproductor.indice--; cargarActual(); }
  });
  $('#pl-siguiente').addEventListener('click', siguiente);
  $('#pl-volumen').addEventListener('input', (e) => { audio.volume = Number(e.target.value); });

  barra.addEventListener('input', () => { reproductor.arrastrando = true; });
  barra.addEventListener('change', () => {
    if (audio.duration) audio.currentTime = (barra.value / 100) * audio.duration;
    reproductor.arrastrando = false;
  });

  audio.addEventListener('timeupdate', () => {
    if (!audio.duration || reproductor.arrastrando) return;
    barra.value = (audio.currentTime / audio.duration) * 100;
    $('#pl-actual').textContent = formatDuracion(audio.currentTime);
  });
  audio.addEventListener('loadedmetadata', () => {
    $('#pl-total').textContent = formatDuracion(audio.duration);
  });
  audio.addEventListener('play', actualizarEstado);
  audio.addEventListener('pause', actualizarEstado);
  audio.addEventListener('ended', siguiente);
}

function siguiente() {
  if (reproductor.indice < reproductor.cola.length - 1) {
    reproductor.indice++;
    cargarActual();
  } else {
    reproductor.audio.pause();
    reproductor.audio.currentTime = 0;
  }
}

async function cargarActual() {
  const pista = reproductor.cola[reproductor.indice];
  if (!pista) return;
  $('#pl-titulo').textContent = pista.titulo;
  $('#pl-autor').textContent = pista.autor || 'Autor desconocido';
  $('#pl-total').textContent = formatDuracion(pista.duracion_seg);
  $('#pl-barra').value = 0;
  $('#pl-actual').textContent = '0:00';

  const url = await urlAudio(pista.archivo_ruta);
  if (!url) return toast('No se pudo cargar el audio', 'error');
  reproductor.audio.src = url;
  try {
    await reproductor.audio.play();
  } catch {
    toast('El navegador bloqueó la reproducción. Pulsa play.', 'error');
  }
  actualizarEstado();
}

/** Reproduce una lista desde la posición indicada. */
export function reproducir(lista, indice = 0) {
  if (!lista.length) return toast('No hay pistas para reproducir', 'error');
  reproductor.cola = [...lista];
  reproductor.indice = indice;
  cargarActual();
}

/** Si la pista ya está sonando, pausa/reanuda; si no, la reproduce. */
export function alternarPista(lista, indice) {
  const pista = lista[indice];
  if (pista && pista.id === pistaActualId()) {
    reproductor.audio.paused ? reproductor.audio.play() : reproductor.audio.pause();
  } else {
    reproducir(lista, indice);
  }
}

/** Marca en la página la pista que está sonando (elementos con data-pista-id). */
export function marcarSonando() {
  const id = pistaActualId();
  const sonando = !reproductor.audio.paused;
  document.querySelectorAll('[data-pista-id]').forEach((el) => {
    const esActual = Number(el.dataset.pistaId) === id;
    el.classList.toggle('sonando', esActual);
    const btn = el.querySelector('.js-play');
    if (btn) {
      btn.innerHTML = esActual && sonando ? ICONOS.pausa : ICONOS.play;
      btn.setAttribute('aria-label', esActual && sonando ? 'Pausar' : 'Reproducir');
    }
  });
}

function actualizarEstado() {
  const sonando = !reproductor.audio.paused;
  const btn = $('#pl-play');
  btn.innerHTML = sonando ? ICONOS.pausa : ICONOS.play;
  btn.setAttribute('aria-label', sonando ? 'Pausar' : 'Reproducir');
  $('#player').classList.toggle('sonando', sonando);
  marcarSonando();
}

// ---------------------------------------------------------------------
// Datos compartidos
// ---------------------------------------------------------------------
let temasCache = null;
export async function cargarTemas() {
  if (temasCache) return temasCache;
  const { data, error } = await db.from('temas').select('id, nombre').order('nombre');
  if (error) { toast('No se pudieron cargar los temas', 'error'); return []; }
  temasCache = data;
  return data;
}

export function opcionesTemas(temas, seleccionado) {
  return temas.map((t) =>
    `<option value="${t.id}" ${t.id === seleccionado ? 'selected' : ''}>${esc(t.nombre)}</option>`).join('');
}

/** Portada geométrica a partir del nombre de la playlist. */
export function portadaHTML(playlist) {
  const forma = playlist.id % 3;
  const letra = (playlist.nombre || '?').trim().charAt(0).toUpperCase();
  return `<div class="portada" data-forma="${forma}"><span>${esc(letra)}</span></div>`;
}
