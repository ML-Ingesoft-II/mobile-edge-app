import * as SecureStore from 'expo-secure-store';
import { api, esErrorApi } from './cliente';

// Lo que devuelve /auth/sesion y /auth/renovar
export type Sesion = {
  accessToken: string;
  refreshToken: string;
  rol: 'CONDUCTOR' | 'DESPACHADOR';
  usuarioId: string;
  nombre: string;
  flotaId: string | null;
  nombreFlota: string | null;
  debeCambiarPassword: boolean;
};

const CLAVE = 'tire.sesion';

// Copia en memoria para no leer el almacenamiento en cada petición
let sesionActual: Sesion | null = null;

// La pantalla principal registra aquí qué hacer si la sesión se pierde
let alPerderSesion: (motivo: 'vencida' | 'cambiar-password') => void = () => {};

export function cuandoSePierdaLaSesion(funcion: typeof alPerderSesion) {
  alPerderSesion = funcion;
}

export async function cargarSesion(): Promise<Sesion | null> {
  const texto = await SecureStore.getItemAsync(CLAVE);
  sesionActual = texto ? JSON.parse(texto) : null;
  return sesionActual;
}

export async function guardarSesion(sesion: Sesion) {
  sesionActual = sesion;
  await SecureStore.setItemAsync(CLAVE, JSON.stringify(sesion));
}

export async function borrarSesion() {
  sesionActual = null;
  await SecureStore.deleteItemAsync(CLAVE);
}

// Si varias peticiones reciben 401 a la vez, se renueva una sola vez
let renovando: Promise<boolean> | null = null;

// También se usa después de cambiar la contraseña: el token viejo aún dice debeCambiarPassword
export async function renovarSesion(): Promise<boolean> {
  if (!sesionActual) return false;
  try {
    const nueva = await api<Sesion>('/auth/renovar', {
      metodo: 'POST',
      cuerpo: { refreshToken: sesionActual.refreshToken },
    });
    await guardarSesion(nueva);
    return true;
  } catch (e) {
    // sin conexión no se borra la sesión: se puede reintentar luego
    if (esErrorApi(e) && e.estado === 0) throw e;
    return false;
  }
}

// Igual que api() pero con el token. Si vence, lo renueva y repite la petición.
export async function apiConSesion<T = any>(
  ruta: string,
  opciones: { metodo?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; cuerpo?: unknown } = {}
): Promise<T> {
  try {
    return await api<T>(ruta, { ...opciones, token: sesionActual?.accessToken });
  } catch (e) {
    if (!esErrorApi(e)) throw e;

    if (e.estado === 403 && String(e.datos?.type).endsWith('password-change-required')) {
      alPerderSesion('cambiar-password');
      throw e;
    }
    if (e.estado !== 401) throw e;

    if (!renovando) renovando = renovarSesion().finally(() => (renovando = null));
    const renovo = await renovando;
    if (!renovo) {
      await borrarSesion();
      alPerderSesion('vencida');
      throw e;
    }
    return api<T>(ruta, { ...opciones, token: sesionActual?.accessToken });
  }
}
