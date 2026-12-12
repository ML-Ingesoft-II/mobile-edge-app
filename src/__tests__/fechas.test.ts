import { duracionTexto, fechaCorta, fechaParaBackend, horaCorta, leerFecha } from '../fechas';

// El backend manda fechas sin zona horaria y con microsegundos ("2026-12-02T09:53:41.521057")
describe('leerFecha', () => {
  test('lee la hora local e ignora los microsegundos', () => {
    const f = leerFecha('2026-12-02T09:53:41.521057');
    expect(f).toEqual(new Date(2026, 11, 2, 9, 53, 41));
    expect(f.getMilliseconds()).toBe(0);
  });

  test('sin segundos los toma como 0', () => {
    expect(leerFecha('2026-12-02T09:53')).toEqual(new Date(2026, 11, 2, 9, 53, 0));
  });

  test('sin hora es la medianoche', () => {
    expect(leerFecha('2026-12-02')).toEqual(new Date(2026, 11, 2, 0, 0, 0));
  });
});

describe('fechaParaBackend', () => {
  test('rellena con ceros y no lleva zona horaria', () => {
    expect(fechaParaBackend(new Date(2026, 0, 5, 7, 3, 9))).toBe('2026-01-05T07:03:09');
  });

  test('ida y vuelta con leerFecha da la misma fecha', () => {
    const d = new Date(2026, 11, 12, 23, 59, 58);
    expect(leerFecha(fechaParaBackend(d))).toEqual(d);
  });
});

describe('horaCorta', () => {
  test('mañana y tarde', () => {
    expect(horaCorta('2026-12-02T09:05:00')).toBe('9:05 a. m.');
    expect(horaCorta('2026-12-02T21:41:52.5')).toBe('9:41 p. m.');
  });

  test('medianoche y mediodía son las 12', () => {
    expect(horaCorta('2026-12-02T00:15:00')).toBe('12:15 a. m.');
    expect(horaCorta('2026-12-02T12:00:00')).toBe('12:00 p. m.');
  });
});

describe('duracionTexto', () => {
  test('86 minutos son 1 h 26 min', () => {
    expect(duracionTexto(86)).toBe('1 h 26 min');
  });

  test('menos de una hora solo muestra minutos', () => {
    expect(duracionTexto(45)).toBe('45 min');
    expect(duracionTexto(0)).toBe('0 min');
  });

  test('horas exactas', () => {
    expect(duracionTexto(120)).toBe('2 h 0 min');
  });
});

describe('fechaCorta', () => {
  const hoy = new Date(2026, 11, 11, 20, 0, 0);

  test('hoy y ayer', () => {
    expect(fechaCorta('2026-12-11T06:30:00', hoy)).toBe('Hoy');
    expect(fechaCorta('2026-12-10T23:59:00', hoy)).toBe('Ayer');
  });

  test('otro día con el mes abreviado', () => {
    expect(fechaCorta('2026-11-06T21:03:14', hoy)).toBe('6 nov 2026');
  });

  test('"Ayer" también funciona al cambiar de año', () => {
    expect(fechaCorta('2026-12-31T22:00:00', new Date(2027, 0, 1, 8, 0, 0))).toBe('Ayer');
  });
});
