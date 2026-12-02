import { esErrorApi } from './api/cliente';

export function correoValido(correo: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim());
}

// Convierte el error del backend en un texto para mostrar.
// Si es un 400 con errores por campo, los junta en una línea.
export function mensajeDeError(e: unknown, porDefecto = 'Ocurrió un error. Intenta de nuevo.') {
  if (!esErrorApi(e)) return porDefecto;
  const campos = e.datos?.errors;
  if (e.estado === 400 && Array.isArray(campos) && campos.length > 0) {
    return campos.map((c: { field: string; message: string }) => c.message).join('. ');
  }
  return e.mensaje || porDefecto;
}
