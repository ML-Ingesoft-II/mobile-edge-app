import { api, esErrorApi } from '../cliente';
import { API_URL } from '../../config';

const fetchOriginal = globalThis.fetch;

// Respuesta falsa de fetch con el cuerpo como texto (así la lee api())
function respuesta(status: number, cuerpo = '') {
  return Promise.resolve({ ok: status >= 200 && status < 300, status, text: async () => cuerpo });
}

let fetchFalso: jest.Mock;

beforeEach(() => {
  fetchFalso = jest.fn();
  globalThis.fetch = fetchFalso as any;
});

afterEach(() => {
  globalThis.fetch = fetchOriginal;
});

test('200: devuelve el JSON y hace un GET con Accept', async () => {
  fetchFalso.mockReturnValue(respuesta(200, '{"id":"v1","estado":"EN_CURSO"}'));

  const datos = await api('/viajes/activo');

  expect(datos).toEqual({ id: 'v1', estado: 'EN_CURSO' });
  const [url, opciones] = fetchFalso.mock.calls[0];
  expect(url).toBe(API_URL + '/viajes/activo');
  expect(opciones.method).toBe('GET');
  expect(opciones.headers).toEqual({ Accept: 'application/json' });
  expect(opciones.body).toBeUndefined();
});

test('con cuerpo y token manda JSON y el encabezado Authorization', async () => {
  fetchFalso.mockReturnValue(respuesta(201, '{}'));

  await api('/viajes', { metodo: 'POST', cuerpo: { latitudInicial: 4.6 }, token: 'abc' });

  const [, opciones] = fetchFalso.mock.calls[0];
  expect(opciones.method).toBe('POST');
  expect(opciones.headers['Content-Type']).toBe('application/json');
  expect(opciones.headers['Authorization']).toBe('Bearer abc');
  expect(opciones.body).toBe('{"latitudInicial":4.6}');
});

test('204 sin cuerpo devuelve null', async () => {
  fetchFalso.mockReturnValue(respuesta(204));
  expect(await api('/auth/logout', { metodo: 'POST' })).toBeNull();
});

test('un 200 que no es JSON (por ejemplo una página HTML) devuelve null', async () => {
  // Pasa si EXPO_PUBLIC_API_URL está vacía y la petición la contesta Expo en vez del backend
  fetchFalso.mockReturnValue(respuesta(200, '<!DOCTYPE html><html></html>'));
  expect(await api('/auth/sesion', { metodo: 'POST', cuerpo: {} })).toBeNull();
});

test('problem+json: lanza un ErrorApi con el estado, el detalle y el cuerpo', async () => {
  const problema = {
    type: 'https://tire.unal.com/problems/conflict',
    title: 'Conflicto de estado',
    status: 409,
    detail: 'Ya tienes un viaje en curso.',
    viajeId: 'v9',
  };
  fetchFalso.mockReturnValue(respuesta(409, JSON.stringify(problema)));

  const error = await api('/viajes', { metodo: 'POST', cuerpo: {} }).catch((e) => e);

  expect(esErrorApi(error)).toBe(true);
  expect(error).toEqual({ estado: 409, mensaje: 'Ya tienes un viaje en curso.', datos: problema });
});

test('sin detail usa el title, y sin cuerpo "Error <código>"', async () => {
  fetchFalso.mockReturnValueOnce(respuesta(404, '{"title":"No encontrado","status":404}'));
  expect(await api('/viajes/x').catch((e) => e.mensaje)).toBe('No encontrado');

  fetchFalso.mockReturnValueOnce(respuesta(500));
  expect(await api('/viajes/x').catch((e) => e.mensaje)).toBe('Error 500');
});

test('fallo de red: estado 0 y "No hay conexión con el servidor"', async () => {
  fetchFalso.mockRejectedValue(new TypeError('Network request failed'));

  const error = await api('/viajes/activo').catch((e) => e);

  expect(error).toEqual({ estado: 0, mensaje: 'No hay conexión con el servidor' });
});

test('esErrorApi distingue los errores del backend de otros errores', () => {
  expect(esErrorApi({ estado: 401, mensaje: 'x' })).toBe(true);
  expect(esErrorApi(new Error('x'))).toBe(false);
  expect(esErrorApi(null)).toBe(false);
});
