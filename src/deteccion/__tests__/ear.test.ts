import { ear, earOjo } from '../ear';

// ojo de 30 px de ancho con la apertura indicada, en el orden p1..p6
function ojo(apertura: number, x = 100) {
  const arriba = 100 - apertura / 2;
  const abajo = 100 + apertura / 2;
  return [x - 15, 100, x - 5, arriba, x + 5, arriba, x + 15, 100, x + 5, abajo, x - 5, abajo];
}

test('mide la apertura de los dos ojos', () => {
  expect(ear([...ojo(9), ...ojo(9, 200)])).toBeCloseTo(0.3);
  expect(ear([...ojo(0), ...ojo(0, 200)])).toBe(0);
});

test('promedia los ojos', () => {
  expect(ear([...ojo(9), ...ojo(3, 200)])).toBeCloseTo(0.2);
});

test('un ojo sin ancho no divide por cero', () => {
  expect(earOjo(new Array(12).fill(0))).toBe(0);
});
