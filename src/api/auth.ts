import { api } from './cliente';
import { apiConSesion, Sesion } from './sesion';

// Llamadas de autenticación (HU-01 a HU-04)

export function iniciarSesion(email: string, password: string) {
  return api<Sesion>('/auth/sesion', { metodo: 'POST', cuerpo: { email, password } });
}

export function crearCuenta(nombre: string, email: string, password: string) {
  return api('/auth/registro', {
    metodo: 'POST',
    cuerpo: { nombre, email, password, aceptaTratamientoDatos: true },
  });
}

export function pedirEnlaceRecuperacion(email: string) {
  return api<{ mensaje: string }>('/auth/recuperacion', { metodo: 'POST', cuerpo: { email } });
}

export function cambiarPassword(passwordActual: string, passwordNueva: string) {
  return apiConSesion('/auth/contrasena', {
    metodo: 'PUT',
    cuerpo: { passwordActual, passwordNueva },
  });
}
