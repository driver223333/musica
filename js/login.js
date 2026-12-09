// =====================================================================
// Pantalla 1 · Ingreso / Registro
// =====================================================================
import { db, TIPO_ENLACE } from './supabase.js';
import { $, ICONOS, LOGO_TEXTO, correoValido } from './comun.js';

const URL_APP = new URL('explorar.html', location.href).href;
const URL_INGRESO = new URL('index.html', location.href).href;

$('#logo').innerHTML = LOGO_TEXTO;

// ---------- Vistas ----------
const vistas = ['vista-acceso', 'vista-enviado', 'vista-clave'];
function mostrarVista(id) {
  vistas.forEach((v) => $(`#${v}`).classList.toggle('oculto', v !== id));
}

function mensaje(id, texto, tipo = 'error') {
  const el = $(`#${id}`);
  el.textContent = texto;
  el.className = `mensaje ${tipo}`;
}

// ---------- ¿Ya hay sesión? ----------
let enRecuperacion = TIPO_ENLACE === 'recovery';

db.auth.onAuthStateChange((evento) => {
  if (evento === 'PASSWORD_RECOVERY') {
    enRecuperacion = true;
    mostrarVista('vista-clave');
  }
});

const { data: { session } } = await db.auth.getSession();
if (enRecuperacion) {
  mostrarVista('vista-clave');
} else if (session) {
  location.replace('explorar.html');
}

// ---------- Pestañas ----------
document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    const destino = tab.dataset.tab;
    document.querySelectorAll('.tab').forEach((t) => {
      t.classList.toggle('activo', t === tab);
      t.setAttribute('aria-selected', t === tab);
    });
    $('#form-ingresar').classList.toggle('oculto', destino !== 'ingresar');
    $('#form-registro').classList.toggle('oculto', destino !== 'registro');
  });
});

// ---------- Mostrar / ocultar contraseña ----------
document.querySelectorAll('.js-ojo').forEach((btn) => {
  btn.innerHTML = ICONOS.ojo;
  btn.addEventListener('click', () => {
    const input = btn.previousElementSibling;
    const visible = input.type === 'text';
    input.type = visible ? 'password' : 'text';
    btn.innerHTML = visible ? ICONOS.ojo : ICONOS.ojoTachado;
    btn.setAttribute('aria-label', visible ? 'Mostrar contraseña' : 'Ocultar contraseña');
  });
});

// ---------- INGRESAR ----------
$('#form-ingresar').addEventListener('submit', async (e) => {
  e.preventDefault();
  const correo = $('#in-correo').value.trim().toLowerCase();
  const clave = $('#in-clave').value;
  $('#aviso-confirmar').classList.add('oculto');
  $('#in-correo').classList.toggle('error', !correoValido(correo));

  if (!correoValido(correo)) return mensaje('msg-ingresar', 'Escribe un correo válido');
  if (!clave) return mensaje('msg-ingresar', 'Escribe tu contraseña');

  const btn = $('#btn-ingresar');
  btn.disabled = true;
  btn.textContent = 'Ingresando...';
  const { error } = await db.auth.signInWithPassword({ email: correo, password: clave });
  btn.disabled = false;
  btn.textContent = 'Ingresar';

  if (error) {
    if (error.code === 'email_not_confirmed' || /not confirmed/i.test(error.message)) {
      mensaje('msg-ingresar', '');
      $('#aviso-confirmar').classList.remove('oculto');
      return;
    }
    if (/invalid login credentials/i.test(error.message)) {
      return mensaje('msg-ingresar', 'Correo o contraseña incorrectos');
    }
    return mensaje('msg-ingresar', error.message);
  }
  location.replace('explorar.html');
});

// ---------- Reenviar confirmación ----------
$('#btn-reenviar').addEventListener('click', async () => {
  const correo = $('#in-correo').value.trim().toLowerCase();
  const btn = $('#btn-reenviar');
  btn.disabled = true;
  const { error } = await db.auth.resend({
    type: 'signup',
    email: correo,
    options: { emailRedirectTo: URL_APP },
  });
  btn.disabled = false;
  if (error) return mensaje('msg-ingresar', 'No se pudo reenviar: ' + error.message);
  mensaje('msg-ingresar', 'Correo reenviado. Revisa tu bandeja.', 'ok');
});

// ---------- Olvidé mi contraseña ----------
$('#btn-olvide').addEventListener('click', async () => {
  const correo = $('#in-correo').value.trim().toLowerCase();
  if (!correoValido(correo)) {
    $('#in-correo').classList.add('error');
    $('#in-correo').focus();
    return mensaje('msg-ingresar', 'Escribe tu correo arriba y vuelve a pulsar el enlace');
  }
  const { error } = await db.auth.resetPasswordForEmail(correo, { redirectTo: URL_INGRESO });
  if (error) return mensaje('msg-ingresar', error.message);
  mensaje('msg-ingresar', 'Si el correo está registrado, te llegó un enlace para cambiar la contraseña.', 'ok');
});

// ---------- CREAR CUENTA ----------
$('#form-registro').addEventListener('submit', async (e) => {
  e.preventDefault();
  const nombre = $('#re-nombre').value.trim();
  const carrera = $('#re-carrera').value.trim();
  const correo = $('#re-correo').value.trim().toLowerCase();
  const clave = $('#re-clave').value;
  const clave2 = $('#re-clave2').value;

  ['re-nombre', 're-correo', 're-clave', 're-clave2'].forEach((id) => $(`#${id}`).classList.remove('error'));
  if (nombre.length < 2) { $('#re-nombre').classList.add('error'); return mensaje('msg-registro', 'Escribe tu nombre'); }
  if (!correoValido(correo)) { $('#re-correo').classList.add('error'); return mensaje('msg-registro', 'Escribe un correo válido (ej. nombre@gmail.com)'); }
  if (clave.length < 6) { $('#re-clave').classList.add('error'); return mensaje('msg-registro', 'La contraseña debe tener al menos 6 caracteres'); }
  if (clave !== clave2) { $('#re-clave2').classList.add('error'); return mensaje('msg-registro', 'Las contraseñas no coinciden'); }

  const btn = $('#btn-registrar');
  btn.disabled = true;
  btn.textContent = 'Creando cuenta...';
  const { data, error } = await db.auth.signUp({
    email: correo,
    password: clave,
    options: {
      data: { nombre, carrera },          // el trigger crea el perfil con estos datos
      emailRedirectTo: URL_APP,           // a dónde vuelve el enlace del correo
    },
  });
  btn.disabled = false;
  btn.textContent = 'Crear cuenta';

  if (error) {
    if (/already registered/i.test(error.message)) return mensaje('msg-registro', 'Ese correo ya tiene una cuenta. Ingresa con él.');
    return mensaje('msg-registro', error.message);
  }
  // Supabase devuelve un usuario sin identidades si el correo ya existía
  if (data.user && data.user.identities?.length === 0) {
    return mensaje('msg-registro', 'Ese correo ya tiene una cuenta. Ingresa con él.');
  }
  if (data.session) {
    // La confirmación por correo está desactivada: entra directo
    location.replace('explorar.html');
    return;
  }
  $('#correo-enviado').textContent = correo;
  $('#form-registro').reset();
  mostrarVista('vista-enviado');
});

$('#btn-volver-ingreso').addEventListener('click', () => {
  mostrarVista('vista-acceso');
  document.querySelector('.tab[data-tab="ingresar"]').click();
});

// ---------- NUEVA CONTRASEÑA ----------
$('#vista-clave').addEventListener('submit', async (e) => {
  e.preventDefault();
  const c1 = $('#nc-clave').value;
  const c2 = $('#nc-clave2').value;
  if (c1.length < 6) return mensaje('msg-clave', 'Mínimo 6 caracteres');
  if (c1 !== c2) return mensaje('msg-clave', 'Las contraseñas no coinciden');

  const { error } = await db.auth.updateUser({ password: c1 });
  if (error) return mensaje('msg-clave', error.message);
  location.replace('explorar.html');
});
