// Apertura de los ojos (EAR) a partir de los puntos que entrega la cámara.
// Es la misma fórmula del repositorio ml-vision-models (features.py).

// Seis puntos (x, y) por ojo, en píxeles. p1 y p4 son las esquinas;
// (p2, p6) y (p3, p5) son los pares de arriba y abajo.
const VALORES_POR_OJO = 12;

function distancia(p: number[], a: number, b: number) {
  return Math.hypot(p[a * 2] - p[b * 2], p[a * 2 + 1] - p[b * 2 + 1]);
}

export function earOjo(p: number[]) {
  const ancho = distancia(p, 0, 3);
  if (ancho === 0) return 0;
  return (distancia(p, 1, 5) + distancia(p, 2, 4)) / (2 * ancho);
}

// Promedio de los dos ojos: cerca de 0,3 abiertos y de 0,1 cerrados
export function ear(puntos: number[]) {
  return (earOjo(puntos.slice(0, VALORES_POR_OJO)) + earOjo(puntos.slice(VALORES_POR_OJO))) / 2;
}
