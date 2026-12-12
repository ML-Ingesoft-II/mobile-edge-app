import { apiConSesion } from '../sesion';
import { enviarTelemetria } from '../viajes';

jest.mock('../sesion', () => ({ apiConSesion: jest.fn() }));

// R3: la petición que llega al backend
describe('enviarTelemetria', () => {
  test('hace POST /viajes/{id}/telemetria con latitud, longitud y velocidad', async () => {
    const viaje = { id: 'v1', nivelAlerta: 'NORMAL' };
    jest.mocked(apiConSesion).mockResolvedValue(viaje);

    const respuesta = await enviarTelemetria('v1', { latitud: 4.6, longitud: -74.1, velocidadKmh: 36 });

    expect(apiConSesion).toHaveBeenCalledWith('/viajes/v1/telemetria', {
      metodo: 'POST',
      cuerpo: { latitud: 4.6, longitud: -74.1, velocidadKmh: 36 },
    });
    expect(respuesta).toBe(viaje);
  });

  test('envía velocidadKmh: null tal cual (el backend la acepta)', async () => {
    jest.mocked(apiConSesion).mockResolvedValue({});
    await enviarTelemetria('v2', { latitud: 0, longitud: 0, velocidadKmh: null });
    expect(jest.mocked(apiConSesion).mock.calls.at(-1)?.[1]).toEqual({
      metodo: 'POST',
      cuerpo: { latitud: 0, longitud: 0, velocidadKmh: null },
    });
  });
});
