import { Linking } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';
import SinCamara from '../SinCamara';
import { pedirCamara } from '../../permisos';

jest.mock('../../permisos', () => ({ pedirCamara: jest.fn() }));

const ajustes = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
const permitida = jest.fn();

async function tocarDarAcceso(concedido: boolean, puedePreguntar: boolean) {
  jest.mocked(pedirCamara).mockResolvedValue({ concedido, puedePreguntar });
  await render(
    <PaperProvider settings={{ icon: () => null }}>
      <SinCamara onPermitida={permitida} />
    </PaperProvider>
  );
  await fireEvent.press(screen.getByText('Dar acceso a la cámara'));
}

beforeEach(() => {
  permitida.mockClear();
  ajustes.mockClear();
});

test('si se concede el permiso vuelve el monitoreo', async () => {
  await tocarDarAcceso(true, true);
  expect(permitida).toHaveBeenCalledTimes(1);
  expect(ajustes).not.toHaveBeenCalled();
});

test('si el sistema ya no deja preguntar abre los ajustes', async () => {
  await tocarDarAcceso(false, false);
  expect(permitida).not.toHaveBeenCalled();
  expect(ajustes).toHaveBeenCalledTimes(1);
});
