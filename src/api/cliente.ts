import { API_URL } from '../config';

// Error que devuelve api() cuando el backend responde con un código de error
export type ErrorApi = {
  estado: number; // 0 si no hubo conexión
  mensaje: string;
  datos?: any; // el cuerpo completo (problem+json), por ejemplo el viajeId de un 409
};

type Opciones = {
  metodo?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  cuerpo?: unknown;
  token?: string | null;
};

// Llama al backend y devuelve el JSON de la respuesta.
// Si algo falla lanza un ErrorApi.
export async function api<T = any>(ruta: string, opciones: Opciones = {}): Promise<T> {
  const encabezados: Record<string, string> = { Accept: 'application/json' };
  if (opciones.cuerpo !== undefined) encabezados['Content-Type'] = 'application/json';
  if (opciones.token) encabezados['Authorization'] = 'Bearer ' + opciones.token;

  let respuesta: Response;
  try {
    respuesta = await fetch(API_URL + ruta, {
      method: opciones.metodo ?? 'GET',
      headers: encabezados,
      body: opciones.cuerpo !== undefined ? JSON.stringify(opciones.cuerpo) : undefined,
    });
  } catch {
    const error: ErrorApi = { estado: 0, mensaje: 'No hay conexión con el servidor' };
    throw error;
  }

  const datos = await leerJson(respuesta);
  if (!respuesta.ok) {
    const error: ErrorApi = {
      estado: respuesta.status,
      mensaje: datos?.detail ?? datos?.title ?? 'Error ' + respuesta.status,
      datos,
    };
    throw error;
  }
  return datos as T;
}

// Algunas respuestas (204) no traen cuerpo
async function leerJson(respuesta: Response) {
  const texto = await respuesta.text();
  if (!texto) return null;
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

export function esErrorApi(e: unknown): e is ErrorApi {
  return typeof e === 'object' && e !== null && 'estado' in e && 'mensaje' in e;
}
