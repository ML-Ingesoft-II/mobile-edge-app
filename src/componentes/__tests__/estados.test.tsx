import { fireEvent, render, screen } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';
import { useNetInfo } from '@react-native-community/netinfo';
import EstadoPantalla from '../EstadoPantalla';
import SinConexion from '../SinConexion';

jest.mock('@react-native-community/netinfo', () => ({ useNetInfo: jest.fn() }));

const red = (isConnected: boolean | null) =>
  jest.mocked(useNetInfo).mockReturnValue({ isConnected } as any);

test('el error muestra el texto y el botón Reintentar funciona', async () => {
  const reintentar = jest.fn();
  await render(
    <PaperProvider>
      <EstadoPantalla tipo="error" texto="No se pudo cargar" onReintentar={reintentar} />
    </PaperProvider>
  );
  expect(screen.getByText('No se pudo cargar')).toBeTruthy();
  await fireEvent.press(screen.getByText('Reintentar'));
  expect(reintentar).toHaveBeenCalledTimes(1);
});

test('el estado vacío no ofrece reintentar', async () => {
  await render(
    <PaperProvider>
      <EstadoPantalla tipo="vacio" texto="Sin eventos" onReintentar={jest.fn()} />
    </PaperProvider>
  );
  expect(screen.getByText('Sin eventos')).toBeTruthy();
  expect(screen.queryByText('Reintentar')).toBeNull();
});

test('el banner solo sale cuando se sabe que no hay red', async () => {
  red(false);
  const { rerender } = await render(<SinConexion />);
  expect(screen.getByText('Sin conexión a internet')).toBeTruthy();
  red(null);
  await rerender(<SinConexion />);
  expect(screen.queryByText('Sin conexión a internet')).toBeNull();
  red(true);
  await rerender(<SinConexion />);
  expect(screen.queryByText('Sin conexión a internet')).toBeNull();
});
