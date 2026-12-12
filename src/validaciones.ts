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
  // el 403 de contraseña inicial no llega aquí como aviso: la app va a la pantalla 5
  if (e.estado === 403 && !String(e.datos?.type).endsWith('password-change-required')) {
    return 'No tienes permiso para esto';
  }
  return e.mensaje || porDefecto;
}
