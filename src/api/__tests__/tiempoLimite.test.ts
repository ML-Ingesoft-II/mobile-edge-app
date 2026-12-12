import { TIEMPO_LIMITE_MS, api } from '../cliente';

const fetchOriginal = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = fetchOriginal;
  jest.useRealTimers();
});

test('si el servidor no contesta a tiempo se cancela y cuenta como sin conexión', async () => {
  jest.useFakeTimers();
  // un servidor que nunca responde: solo termina si se cancela la petición
  globalThis.fetch = jest.fn(
    (_url: any, opciones: any) =>
      new Promise((_resolver, rechazar) => {
        opciones.signal.addEventListener('abort', () => rechazar(new Error('cancelada')));
      })
  ) as any;

  const resultado = api('/viajes/activo').catch((e) => e);
  await jest.advanceTimersByTimeAsync(TIEMPO_LIMITE_MS);

  expect(await resultado).toEqual({ estado: 0, mensaje: 'No hay conexión con el servidor' });
});
