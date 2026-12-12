import { segundosDesde, textoClima, textoUltimoEnvio, velocidadKmh } from '../calculos';

// R4: coords.speed (m/s) → km/h para el backend
describe('velocidadKmh', () => {
  test('10 m/s da 36 km/h', () => {
    expect(velocidadKmh(10)).toBe(36);
  });

  test('-1 da null (iOS manda -1 cuando no sabe la velocidad)', () => {
    expect(velocidadKmh(-1)).toBeNull();
  });

  test('null da null', () => {
    expect(velocidadKmh(null)).toBeNull();
  });

  test('undefined y NaN dan null', () => {
    expect(velocidadKmh(undefined)).toBeNull();
    expect(velocidadKmh(NaN)).toBeNull();
  });

  test('0 m/s da 0: detenido no es lo mismo que sin dato', () => {
    expect(velocidadKmh(0)).toBe(0);
  });

  test('redondea a una decimal', () => {
    expect(velocidadKmh(20.15)).toBe(72.5);
  });
});

// R7: "Ubicación enviada hace X s"
describe('segundosDesde y textoUltimoEnvio', () => {
  const base = new Date(2026, 11, 12, 10, 0, 0);

  test('antes del primer envío', () => {
    expect(segundosDesde(null, base)).toBeNull();
    expect(textoUltimoEnvio(null)).toBe('Enviando ubicación…');
  });

  test('cuenta segundos completos', () => {
    const ahora = new Date(base.getTime() + 7_400);
    expect(textoUltimoEnvio(segundosDesde(base, ahora))).toBe('Ubicación enviada hace 7 s');
  });

  test('nunca es negativo si el reloj se mueve hacia atrás', () => {
    const antes = new Date(base.getTime() - 3_000);
    expect(segundosDesde(base, antes)).toBe(0);
  });

  test('desde 60 s pasa a minutos', () => {
    expect(textoUltimoEnvio(59)).toBe('Ubicación enviada hace 59 s');
    expect(textoUltimoEnvio(125)).toBe('Ubicación enviada hace 2 min');
  });
});

// R8: clima
describe('textoClima', () => {
  test('sin clima → Clima no disponible', () => {
    expect(textoClima(null)).toBe('Clima no disponible');
  });

  test('traduce el código y redondea la temperatura', () => {
    expect(textoClima({ descripcion: 'LLUVIA', temperaturaCelsius: 18.4 })).toBe('Lluvia · 18\u00A0°C');
    expect(textoClima({ descripcion: 'PARCIALMENTE_NUBLADO', temperaturaCelsius: 16.6 })).toBe(
      'Parcialmente nublado · 17\u00A0°C'
    );
  });

  test('un código desconocido no rompe la pantalla', () => {
    expect(textoClima({ descripcion: 'DESCONOCIDO', temperaturaCelsius: 20 })).toBe('20\u00A0°C');
  });
});
