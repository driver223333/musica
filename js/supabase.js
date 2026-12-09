// =====================================================================
// Conexión con Supabase
// Copia tus datos de: Project Settings → API Keys
// Usa SOLO la clave publicable (sb_publishable_...), nunca la secret key.
// =====================================================================
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://dletwmgaolhzqhugdglv.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Us7EnqQ7S6ngNFWqlTW2IA_SBS0si00';

// Se lee antes de crear el cliente porque supabase-js limpia la URL
// (sirve para saber si el usuario llegó desde el correo de "recuperar contraseña").
export const TIPO_ENLACE = new URLSearchParams(location.hash.slice(1)).get('type');

export const db = createClient(SUPABASE_URL, SUPABASE_KEY);

export const BUCKET = 'pistas';
export const MAX_MB = 10;
