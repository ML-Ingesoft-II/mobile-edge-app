import * as SecureStore from 'expo-secure-store';
import { api } from '../cliente';
import { Sesion, apiConSesion, cuandoSePierdaLaSesion, guardarSesion } from '../sesion';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));
// api() es falsa; esErrorApi sigue siendo la real
jest.mock('../cliente', () => ({ ...jest.requireActual('../cliente'), api: jest.fn() }));

const apiFalsa = jest.mocked(api);

const sesion: Sesion = {
  accessToken: 'token-viejo',
  refreshToken: 'refresco-1',
  rol: 'CONDUCTOR',
  usuarioId: 'u1',
  nombre: 'Fabián Ortiz',
  flotaId: 'f1',
  nombreFlota: 'Transportes Andinos',
  debeCambiarPassword: false,
};
const renovada: Sesion = { ...sesion, accessToken: 'token-nuevo', refreshToken: 'refresco-2' };

const vencida = { estado: 401, mensaje: 'Token vencido' };
let alPerder: jest.Mock;

beforeEach(async () => {
  jest.clearAllMocks();
  await guardarSesion(sesion);
  alPerder = jest.fn();
  cuandoSePierdaLaSesion(alPerder);
});

// El backend falso: con el token viejo responde 401; /auth/renovar responde lo que se le pase
function backend(renovar: () => Promise<any>) {
  apiFalsa.mockImplementation(async (ruta: string, opciones: any = {}) => {
    if (ruta === '/auth/renovar') return renovar();
    if (opciones.token === 'token-viejo') throw vencida;
    return { ruta, token: opciones.token };
  });
}

test('manda el token de la sesión', async () => {
  apiFalsa.mockResolvedValue({ id: 'v1' });
  await apiConSesion('/viajes/activo');
  expect(apiFalsa).toHaveBeenCalledWith('/viajes/activo', { token: 'token-viejo' });
});

test('con un 401 renueva una vez y repite la petición con el token nuevo', async () => {
  backend(async () => renovada);

  const r = await apiConSesion('/viajes/activo');

  expect(r).toEqual({ ruta: '/viajes/activo', token: 'token-nuevo' });
  expect(apiFalsa).toHaveBeenCalledWith('/auth/renovar', {
    metodo: 'POST',
    cuerpo: { refreshToken: 'refresco-1' },
  });
  expect(SecureStore.setItemAsync).toHaveBeenLastCalledWith('tire.sesion', JSON.stringify(renovada));
  expect(alPerder).not.toHaveBeenCalled();
});

test('dos 401 a la vez renuevan una sola vez', async () => {
  backend(async () => renovada);

  const [a, b] = await Promise.all([apiConSesion('/viajes/activo'), apiConSesion('/viajes/v1')]);

  expect(a).toEqual({ ruta: '/viajes/activo', token: 'token-nuevo' });
  expect(b).toEqual({ ruta: '/viajes/v1', token: 'token-nuevo' });
  const renovaciones = apiFalsa.mock.calls.filter(([ruta]) => ruta === '/auth/renovar');
  expect(renovaciones).toHaveLength(1);
});

test('si la renovación falla, borra la sesión y avisa "vencida"', async () => {
  backend(async () => {
    throw { estado: 401, mensaje: 'Refresh token inválido' };
  });

  const error = await apiConSesion('/viajes/activo').catch((e) => e);

  expect(error).toBe(vencida);
  expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('tire.sesion');
  expect(alPerder).toHaveBeenCalledWith('vencida');
});

test('si no hay conexión al renovar, no borra la sesión (se puede reintentar)', async () => {
  backend(async () => {
    throw { estado: 0, mensaje: 'No hay conexión con el servidor' };
  });

  const error = await apiConSesion('/viajes/activo').catch((e) => e);

  expect(error).toEqual({ estado: 0, mensaje: 'No hay conexión con el servidor' });
  expect(SecureStore.deleteItemAsync).not.toHaveBeenCalled();
  expect(alPerder).not.toHaveBeenCalled();
});

test('un 403 password-change-required avisa "cambiar-password" sin renovar', async () => {
  const e = {
    estado: 403,
    mensaje: 'Debes cambiar tu contraseña',
    datos: { type: 'https://tire.unal.com/problems/password-change-required' },
  };
  apiFalsa.mockRejectedValue(e);

  expect(await apiConSesion('/viajes').catch((x) => x)).toBe(e);
  expect(alPerder).toHaveBeenCalledWith('cambiar-password');
  expect(apiFalsa).toHaveBeenCalledTimes(1);
});

test('otros errores (403 normal, 500) pasan tal cual, sin renovar ni avisar', async () => {
  const prohibido = { estado: 403, mensaje: 'Sin permiso', datos: { type: 'forbidden' } };
  apiFalsa.mockRejectedValueOnce(prohibido);
  expect(await apiConSesion('/viajes').catch((x) => x)).toBe(prohibido);

  const servidor = { estado: 500, mensaje: 'Error 500' };
  apiFalsa.mockRejectedValueOnce(servidor);
  expect(await apiConSesion('/viajes').catch((x) => x)).toBe(servidor);

  expect(apiFalsa).toHaveBeenCalledTimes(2);
  expect(alPerder).not.toHaveBeenCalled();
});
