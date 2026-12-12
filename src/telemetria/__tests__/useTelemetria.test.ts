import { act, renderHook } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { enviarTelemetria } from '../../api/viajes';
import { INTERVALO_TELEMETRIA_MS, useTelemetria } from '../useTelemetria';

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getCurrentPositionAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
}));
jest.mock('../../api/viajes', () => ({ enviarTelemetria: jest.fn() }));

const enviar = jest.mocked(enviarTelemetria);
const gpsActual = jest.mocked(Location.getCurrentPositionAsync);
const gpsUltima = jest.mocked(Location.getLastKnownPositionAsync);

function posicion(latitude: number, longitude: number, speed: number | null): any {
  return { coords: { latitude, longitude, speed }, timestamp: 0 };
}

const viajeRespuesta: any = { id: 'v1', estado: 'EN_CURSO', nivelAlerta: 'PRECAUCION', ultimoClima: null };

// avanza el reloj falso y deja que terminen las promesas pendientes
async function avanzar(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  gpsActual.mockResolvedValue(posicion(4.6, -74.1, 10));
  gpsUltima.mockResolvedValue(null);
  enviar.mockResolvedValue(viajeRespuesta);
});

afterEach(() => {
  jest.useRealTimers();
});

test('R1: envía de una vez al abrir la pantalla', async () => {
  const { unmount } = await renderHook(() => useTelemetria('v1', true));
  await avanzar(0);
  expect(enviar).toHaveBeenCalledTimes(1);
  await unmount();
});

test('R2 y R4: luego cada 10 s, con la velocidad en km/h', async () => {
  const { unmount } = await renderHook(() => useTelemetria('v1', true));
  await avanzar(0);
  await avanzar(INTERVALO_TELEMETRIA_MS);
  await avanzar(INTERVALO_TELEMETRIA_MS);
  expect(enviar).toHaveBeenCalledTimes(3);
  expect(enviar).toHaveBeenLastCalledWith('v1', { latitud: 4.6, longitud: -74.1, velocidadKmh: 36 });
  await unmount();
});

test('R4: speed = -1 se envía como null', async () => {
  gpsActual.mockResolvedValue(posicion(4.6, -74.1, -1));
  const { unmount } = await renderHook(() => useTelemetria('v1', true));
  await avanzar(0);
  expect(enviar).toHaveBeenCalledWith('v1', { latitud: 4.6, longitud: -74.1, velocidadKmh: null });
  await unmount();
});

test('R6: devuelve el viaje que responde el backend y la hora del envío', async () => {
  let responder: (v: any) => void = () => {};
  enviar.mockReturnValue(new Promise((r) => (responder = r)));
  const { result, unmount } = await renderHook(() => useTelemetria('v1', true));
  await avanzar(0);
  // mientras el backend no responde, todavía no hay envío
  expect(result.current.ultimoEnvio).toBeNull();
  expect(result.current.viaje).toBeNull();
  responder(viajeRespuesta);
  await avanzar(0);
  expect(result.current.viaje).toBe(viajeRespuesta);
  expect(result.current.ultimoEnvio).toBeInstanceOf(Date);
  expect(result.current.error).toBeNull();
  await unmount();
});

test('R5: no encima envíos si el anterior no ha terminado', async () => {
  enviar.mockReturnValue(new Promise(() => {})); // el backend nunca responde
  const { unmount } = await renderHook(() => useTelemetria('v1', true));
  await avanzar(0);
  await avanzar(INTERVALO_TELEMETRIA_MS * 3);
  expect(enviar).toHaveBeenCalledTimes(1);
  await unmount();
});

test('R5: si el GPS tarda más de 8 s usa la última ubicación conocida', async () => {
  gpsActual.mockReturnValue(new Promise(() => {}));
  gpsUltima.mockResolvedValue(posicion(5.5, -73.3, null));
  const { unmount } = await renderHook(() => useTelemetria('v1', true));
  await avanzar(8_000);
  expect(enviar).toHaveBeenCalledWith('v1', { latitud: 5.5, longitud: -73.3, velocidadKmh: null });
  await unmount();
});

test('R5: sin ninguna ubicación no envía y avisa', async () => {
  gpsActual.mockRejectedValue(new Error('GPS apagado'));
  gpsUltima.mockResolvedValue(null);
  const { result, unmount } = await renderHook(() => useTelemetria('v1', true));
  await avanzar(0);
  expect(enviar).not.toHaveBeenCalled();
  expect(result.current.error).toBe('No se pudo leer la ubicación');
  await unmount();
});

test('R9: con activo = false no envía nada', async () => {
  const { unmount } = await renderHook(() => useTelemetria('v1', false));
  await avanzar(INTERVALO_TELEMETRIA_MS * 2);
  expect(enviar).not.toHaveBeenCalled();
  await unmount();
});

test('R9: deja de enviar al pasar a inactivo (Finalizar viaje)', async () => {
  const { rerender, unmount } = await renderHook(({ activo }: { activo: boolean }) => useTelemetria('v1', activo), {
    initialProps: { activo: true },
  });
  await avanzar(0);
  await rerender({ activo: false });
  await avanzar(INTERVALO_TELEMETRIA_MS * 3);
  expect(enviar).toHaveBeenCalledTimes(1);
  await unmount();
});

test('R9: deja de enviar al salir de la pantalla', async () => {
  const { unmount } = await renderHook(() => useTelemetria('v1', true));
  await avanzar(0);
  await unmount();
  await avanzar(INTERVALO_TELEMETRIA_MS * 3);
  expect(enviar).toHaveBeenCalledTimes(1);
});

test('R9: deja de enviar si el backend responde 409 (viaje terminado)', async () => {
  enviar.mockRejectedValue({ estado: 409, mensaje: 'El viaje no está en curso.' });
  const { result, unmount } = await renderHook(() => useTelemetria('v1', true));
  await avanzar(0);
  await avanzar(INTERVALO_TELEMETRIA_MS * 3);
  expect(enviar).toHaveBeenCalledTimes(1);
  expect(result.current.error).toBeNull();
  await unmount();
});

test('R10: un error de red se muestra y se limpia con el siguiente envío', async () => {
  enviar.mockRejectedValueOnce({ estado: 0, mensaje: 'No hay conexión con el servidor' });
  const { result, unmount } = await renderHook(() => useTelemetria('v1', true));
  await avanzar(0);
  expect(result.current.error).toBe('No hay conexión con el servidor');
  await avanzar(INTERVALO_TELEMETRIA_MS);
  expect(enviar).toHaveBeenCalledTimes(2);
  expect(result.current.error).toBeNull();
  await unmount();
});
