import { fireEvent, render, screen } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';
import { router } from 'expo-router';
import MisViajes from '../../app/mis-viajes';
import { listarViajes } from '../api/viajes';
import { fechaCorta } from '../fechas';

jest.mock('../api/viajes', () => ({ listarViajes: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn(), dismissTo: jest.fn() } }));

const listar = jest.mocked(listarViajes);

function pagina(numero: number, totalPaginas: number, contenido: any[]): any {
  return { contenido, pagina: numero, totalPaginas, totalElementos: contenido.length };
}

function viaje(id: string, fechaInicio: string, microsuenos: number) {
  return { id, fechaInicio, resumen: { duracionMinutos: 86, microsuenos, rostroNoVisible: 0, alertasCriticas: 0 } };
}

// sin íconos: en Jest no se puede cargar la fuente
const abrir = () =>
  render(
    <PaperProvider settings={{ icon: () => null }}>
      <MisViajes />
    </PaperProvider>
  );

beforeEach(() => jest.resetAllMocks());

test('muestra fecha, duración y alertas, y abre el detalle', async () => {
  listar.mockResolvedValue(pagina(0, 1, [viaje('v1', '2025-03-04T21:58:00', 1)]));
  await abrir();
  expect(await screen.findByText('4 mar 2025, 9:58 p. m.')).toBeTruthy();
  expect(screen.getByText('1 h 26 min · 1 alerta')).toBeTruthy();
  expect(screen.queryByText('Ver más viajes')).toBeNull();
  await fireEvent.press(screen.getByText('4 mar 2025, 9:58 p. m.'));
  expect(router.push).toHaveBeenCalledWith({ pathname: '/resumen', params: { id: 'v1', desde: 'mis-viajes' } });
});

test('"Ver más viajes" agrega la página siguiente sin borrar la anterior', async () => {
  listar.mockResolvedValueOnce(pagina(0, 2, [viaje('v1', '2025-03-04T10:00:00', 0)]));
  listar.mockResolvedValueOnce(pagina(1, 2, [viaje('v2', '2025-03-03T10:00:00', 2)]));
  await abrir();
  await fireEvent.press(await screen.findByText('Ver más viajes'));
  expect(await screen.findByText('3 mar 2025, 10:00 a. m.')).toBeTruthy();
  expect(screen.getByText('4 mar 2025, 10:00 a. m.')).toBeTruthy();
  expect(listar).toHaveBeenLastCalledWith(1);
});

test('sin viajes invita a iniciar el primero', async () => {
  listar.mockResolvedValue(pagina(0, 0, []));
  await abrir();
  expect(await screen.findByText('Todavía no has hecho viajes. ¡Inicia el primero!')).toBeTruthy();
});

test('si falla muestra el error y Reintentar vuelve a pedir la lista', async () => {
  listar.mockRejectedValueOnce({ estado: 0, mensaje: 'No hay conexión con el servidor' });
  listar.mockResolvedValueOnce(pagina(0, 1, [viaje('v1', '2025-03-04T10:00:00', 0)]));
  await abrir();
  expect(await screen.findByText('No hay conexión con el servidor')).toBeTruthy();
  await fireEvent.press(screen.getByText('Reintentar'));
  expect(await screen.findByText('1 h 26 min · Sin alertas')).toBeTruthy();
});

test('fechaCorta dice Hoy y Ayer', () => {
  const hoy = new Date(2026, 0, 1, 8, 0, 0);
  expect(fechaCorta('2026-01-01T07:00:00', hoy)).toBe('Hoy');
  expect(fechaCorta('2025-12-31T23:00:00', hoy)).toBe('Ayer');
  expect(fechaCorta('2025-12-30T23:00:00', hoy)).toBe('30 dic 2025');
});
