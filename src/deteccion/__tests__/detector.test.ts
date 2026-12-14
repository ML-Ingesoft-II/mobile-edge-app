import { crearDetector, Evento } from '../detector';

// Los mismos casos de ml-vision-models (tests/test_detector.py)
const ABIERTO = 0.3;
const CERRADO = 0.1;

// tramos: [EAR o null si no hay rostro, segundos]
function correr(tramos: [number | null, number][], fps = 30, procesar = crearDetector()) {
  const eventos: Evento[] = [];
  let cuadro = 0;
  for (const [ear, segundos] of tramos) {
    for (let i = 0; i < Math.round(segundos * fps); i++) {
      eventos.push(...procesar(cuadro / fps, ear));
      cuadro++;
    }
  }
  return eventos;
}
const tipos = (eventos: Evento[]) => eventos.map((e) => e.tipo);

test('un cierre largo avisa un solo microsueño', () => {
  const eventos = correr([[ABIERTO, 1], [CERRADO, 3], [ABIERTO, 1]]);
  expect(tipos(eventos)).toEqual(['MICROSUENO']);
  expect(eventos[0].duracion).toBeCloseTo(1.5, 1);
});

test('los parpadeos normales no avisan', () => {
  const parpadeos = Array.from({ length: 10 }, () => [[ABIERTO, 2], [CERRADO, 0.3]]).flat();
  expect(correr(parpadeos as [number, number][])).toEqual([]);
});

test('cerrar los ojos 1,4 s no avisa', () => {
  expect(correr([[ABIERTO, 1], [CERRADO, 1.4], [ABIERTO, 1]])).toEqual([]);
});

test('dos cierres largos avisan dos veces', () => {
  expect(tipos(correr([[CERRADO, 2], [ABIERTO, 1], [CERRADO, 2]]))).toEqual(['MICROSUENO', 'MICROSUENO']);
});

test.each([5, 10, 15, 30, 60])('da lo mismo a %i cuadros por segundo', (fps) => {
  expect(tipos(correr([[ABIERTO, 1], [CERRADO, 2], [ABIERTO, 1]], fps))).toEqual(['MICROSUENO']);
});

test('más de 5 s sin rostro avisa una vez', () => {
  const eventos = correr([[ABIERTO, 1], [null, 7]]);
  expect(tipos(eventos)).toEqual(['ROSTRO_NO_VISIBLE']);
  expect(eventos[0].duracion).toBeGreaterThan(5);
});

test('menos de 5 s sin rostro no avisa', () => {
  expect(correr([[ABIERTO, 1], [null, 4], [ABIERTO, 1]])).toEqual([]);
});

test('el rostro vuelve y el monitoreo sigue', () => {
  expect(tipos(correr([[ABIERTO, 1], [null, 6], [ABIERTO, 1], [CERRADO, 2]]))).toEqual([
    'ROSTRO_NO_VISIBLE',
    'ROSTRO_VISIBLE',
    'MICROSUENO',
  ]);
});

test('perder el rostro reinicia el conteo de ojos cerrados', () => {
  expect(correr([[CERRADO, 1], [null, 0.5], [CERRADO, 1]])).toEqual([]);
});

test('el umbral se puede cambiar', () => {
  expect(correr([[0.18, 3]], 30, crearDetector(0.15))).toEqual([]);
});

test('una pausa de la cámara no cuenta como ojos cerrados', () => {
  const procesar = crearDetector();
  procesar(0, CERRADO);
  expect(procesar(20, CERRADO)).toEqual([]);
  expect(procesar(20.5, CERRADO)).toEqual([]);
});

test('después de una pausa puede volver a avisar', () => {
  const procesar = crearDetector();
  correr([[CERRADO, 2]], 30, procesar);
  const eventos = [20, 20.5, 21, 21.5].flatMap((t) => procesar(t, CERRADO));
  expect(tipos(eventos)).toEqual(['MICROSUENO']);
});
