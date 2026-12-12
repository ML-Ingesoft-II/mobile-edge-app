import { combinarTelemetria } from '../combinar';

const enPantalla: any = { id: 'v1', nivelAlerta: 'CRITICO', ultimoClima: null };
const respuesta: any = {
  id: 'v1',
  nivelAlerta: 'NORMAL',
  ultimoClima: { descripcion: 'LLUVIA', temperaturaCelsius: 18 },
};

test('una respuesta atrasada no pisa el nivel de la alarma, pero sí trae el clima', () => {
  const viaje = combinarTelemetria(enPantalla, respuesta, 1000, 2000);
  expect(viaje.nivelAlerta).toBe('CRITICO');
  expect(viaje.ultimoClima).toEqual(respuesta.ultimoClima);
});

test('si la petición salió después del evento se usa la respuesta completa', () => {
  expect(combinarTelemetria(enPantalla, respuesta, 3000, 2000)).toBe(respuesta);
});

test('si el viaje no había cargado se usa la respuesta completa', () => {
  expect(combinarTelemetria(null, respuesta, 1000, 2000)).toBe(respuesta);
});
