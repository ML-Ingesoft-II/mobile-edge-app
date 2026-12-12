import { tiempoTexto } from '../Cronometro';

test('muestra horas, minutos y segundos', () => {
  expect(tiempoTexto(2535)).toBe('00:42:15');
  expect(tiempoTexto(3940.9)).toBe('01:05:40');
});

test('no muestra tiempos negativos si el reloj del teléfono va atrasado', () => {
  expect(tiempoTexto(-3)).toBe('00:00:00');
});
