import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';
import Alarma from '../Alarma';
import { detenerSonido, intensificarAlarma, sonarAlarma } from '../../alarma/sonido';
import { confirmarAlerta, registrarEvento } from '../../api/viajes';
import { ubicacionRapida } from '../../permisos';

jest.mock('../../alarma/sonido', () => ({
  sonarAlarma: jest.fn(),
  intensificarAlarma: jest.fn(),
  detenerSonido: jest.fn(),
}));
jest.mock('../../api/viajes', () => ({ registrarEvento: jest.fn(), confirmarAlerta: jest.fn() }));
jest.mock('../../permisos', () => ({ ubicacionRapida: jest.fn() }));

const viajeEscalado: any = { id: 'v1', nivelAlerta: 'CRITICO' };
const viajeConfirmado: any = { id: 'v1', nivelAlerta: 'PRECAUCION' };

const onViajeActualizado = jest.fn();
const onError = jest.fn();
const onCerrar = jest.fn();

// avanza el reloj falso y deja terminar las promesas pendientes
async function avanzar(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

async function mostrarAlarma(esFlota = true) {
  const deteccion = { tipo: 'MICROSUENO' as const, fecha: new Date(), duracionSegundos: 1.8 };
  return render(
    <PaperProvider settings={{ icon: () => null }}>
      <Alarma
        viajeId="v1"
        esFlota={esFlota}
        deteccion={deteccion}
        onViajeActualizado={onViajeActualizado}
        onError={onError}
        onCerrar={onCerrar}
      />
    </PaperProvider>
  );
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 11, 12, 22, 41, 52));
  jest.clearAllMocks();
  jest.mocked(ubicacionRapida).mockResolvedValue({ latitud: 5.1462, longitud: -73.6851 });
  jest.mocked(registrarEvento).mockResolvedValue(viajeEscalado);
  jest.mocked(confirmarAlerta).mockResolvedValue(viajeConfirmado);
});

afterEach(() => {
  jest.useRealTimers();
});

test('al abrirse suena la alarma', async () => {
  await mostrarAlarma();
  expect(sonarAlarma).toHaveBeenCalledTimes(1);
});

test('"Estoy bien" antes de 5 s registra el evento con respondio: true', async () => {
  jest.mocked(registrarEvento).mockResolvedValue(viajeConfirmado);
  await mostrarAlarma();
  await avanzar(2000);

  await fireEvent.press(screen.getByText('Estoy bien'));
  await avanzar(0);

  expect(detenerSonido).toHaveBeenCalled();
  expect(onCerrar).toHaveBeenCalledTimes(1);
  expect(registrarEvento).toHaveBeenCalledTimes(1);
  expect(registrarEvento).toHaveBeenCalledWith('v1', {
    tipoEvento: 'MICROSUENO',
    fechaHoraDeteccion: '2026-12-12T22:41:52',
    duracionSegundos: 1.8,
    latitud: 5.1462,
    longitud: -73.6851,
    respondio: true,
    tiempoRespuestaSegundos: 2,
  });
  expect(onViajeActualizado).toHaveBeenCalledWith(viajeConfirmado);
  expect(intensificarAlarma).not.toHaveBeenCalled();
  expect(confirmarAlerta).not.toHaveBeenCalled();
});

test('a los 5 s sin respuesta escala: respondio: false y alarma más fuerte', async () => {
  await mostrarAlarma();
  await avanzar(5000);

  expect(intensificarAlarma).toHaveBeenCalledTimes(1);
  expect(registrarEvento).toHaveBeenCalledTimes(1);
  expect(jest.mocked(registrarEvento).mock.calls[0][1]).toMatchObject({ respondio: false });
  expect(onViajeActualizado).toHaveBeenCalledWith(viajeEscalado);
  expect(screen.getByText('Avisamos a tu despachador.')).toBeTruthy();
});

test('"Estoy bien" después de escalar llama a confirmarAlerta', async () => {
  await mostrarAlarma();
  await avanzar(6000);

  await fireEvent.press(screen.getByText('Estoy bien'));
  await avanzar(0);

  expect(confirmarAlerta).toHaveBeenCalledWith('v1', 6);
  // el evento sin respuesta se envió una sola vez
  expect(registrarEvento).toHaveBeenCalledTimes(1);
  expect(onViajeActualizado).toHaveBeenLastCalledWith(viajeConfirmado);
});

test('el conductor de flota ve la cuenta regresiva', async () => {
  await mostrarAlarma(true);
  expect(screen.getByText('Avisaremos a tu despachador en 5 s')).toBeTruthy();
  await avanzar(2000);
  expect(screen.getByText('Avisaremos a tu despachador en 3 s')).toBeTruthy();
});

test('al conductor particular no se le habla de un despachador', async () => {
  await mostrarAlarma(false);
  expect(screen.getByText('Toca "Estoy bien" para detener la alarma.')).toBeTruthy();
  await avanzar(5000);
  expect(screen.queryByText('Avisamos a tu despachador.')).toBeNull();
});

test('si el servidor falla al escalar se avisa el error', async () => {
  jest.mocked(registrarEvento).mockRejectedValue({ estado: 0, mensaje: 'No hay conexión con el servidor' });
  await mostrarAlarma();
  await avanzar(5000);
  expect(onError).toHaveBeenCalledWith('No se pudo enviar la alerta al servidor.');
});

test('al cerrarse la pantalla se detiene el sonido', async () => {
  const { unmount } = await mostrarAlarma();
  await unmount();
  expect(detenerSonido).toHaveBeenCalled();
});
