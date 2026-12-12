import { dispararAlarma, escucharDetecciones } from '../deteccion';

describe('punto único de detección', () => {
  test('quien escucha recibe el tipo, la duración y la fecha', () => {
    const oyente = jest.fn();
    const dejar = escucharDetecciones(oyente);

    dispararAlarma('MICROSUENO', 1.8);

    expect(oyente).toHaveBeenCalledTimes(1);
    const d = oyente.mock.calls[0][0];
    expect(d.tipo).toBe('MICROSUENO');
    expect(d.duracionSegundos).toBe(1.8);
    expect(d.fecha).toBeInstanceOf(Date);
    dejar();
  });

  test('sin duración la toma como 0', () => {
    const oyente = jest.fn();
    const dejar = escucharDetecciones(oyente);
    dispararAlarma('ROSTRO_VISIBLE');
    expect(oyente.mock.calls[0][0].duracionSegundos).toBe(0);
    dejar();
  });

  test('al dejar de escuchar ya no recibe nada', () => {
    const oyente = jest.fn();
    const dejar = escucharDetecciones(oyente);
    dejar();
    dispararAlarma('MICROSUENO', 2);
    expect(oyente).not.toHaveBeenCalled();
  });

  test('desuscribir a uno no afecta a los demás', () => {
    const uno = jest.fn();
    const otro = jest.fn();
    const dejarUno = escucharDetecciones(uno);
    const dejarOtro = escucharDetecciones(otro);

    dejarUno();
    dispararAlarma('ROSTRO_NO_VISIBLE', 5);

    expect(uno).not.toHaveBeenCalled();
    expect(otro).toHaveBeenCalledTimes(1);
    dejarOtro();
  });
});
