import { correoValido, mensajeDeError } from '../validaciones';

describe('correoValido', () => {
  test('acepta correos normales, también con espacios alrededor', () => {
    expect(correoValido('laura.gomez@tandinos.co')).toBe(true);
    expect(correoValido('  fortiz@tandinos.co ')).toBe(true);
  });

  test('rechaza lo que no es un correo', () => {
    expect(correoValido('')).toBe(false);
    expect(correoValido('sin-arroba.co')).toBe(false);
    expect(correoValido('falta@dominio')).toBe(false);
    expect(correoValido('con espacio@tandinos.co')).toBe(false);
  });
});

describe('mensajeDeError', () => {
  test('un error que no viene del backend usa el texto por defecto', () => {
    expect(mensajeDeError(new Error('x'))).toBe('Ocurrió un error. Intenta de nuevo.');
    expect(mensajeDeError(undefined, 'No se pudo cargar.')).toBe('No se pudo cargar.');
  });

  test('sin conexión usa el mensaje del cliente', () => {
    expect(mensajeDeError({ estado: 0, mensaje: 'No hay conexión con el servidor' })).toBe(
      'No hay conexión con el servidor'
    );
  });

  test('un 400 con errores por campo los junta en una línea', () => {
    const e = {
      estado: 400,
      mensaje: 'Datos inválidos',
      datos: {
        errors: [
          { field: 'latitud', message: 'La latitud es obligatoria' },
          { field: 'longitud', message: 'La longitud es obligatoria' },
        ],
      },
    };
    expect(mensajeDeError(e)).toBe('La latitud es obligatoria. La longitud es obligatoria');
  });

  test('un 400 sin errores por campo usa el detalle', () => {
    expect(mensajeDeError({ estado: 400, mensaje: 'Solicitud inválida', datos: {} })).toBe(
      'Solicitud inválida'
    );
  });

  test('un 403 cualquiera dice que no tiene permiso', () => {
    const e = { estado: 403, mensaje: 'Forbidden', datos: { type: 'https://tire.unal.com/problems/forbidden' } };
    expect(mensajeDeError(e)).toBe('No tienes permiso para esto');
  });

  test('el 403 de cambiar la contraseña no se convierte en "sin permiso"', () => {
    const e = {
      estado: 403,
      mensaje: 'Debes cambiar tu contraseña',
      datos: { type: 'https://tire.unal.com/problems/password-change-required' },
    };
    expect(mensajeDeError(e)).toBe('Debes cambiar tu contraseña');
  });

  test('si el backend no manda mensaje se usa el texto por defecto', () => {
    expect(mensajeDeError({ estado: 500, mensaje: '' }, 'Intenta más tarde.')).toBe('Intenta más tarde.');
  });
});
