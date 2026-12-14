// Único punto de entrada de la detección de fatiga.
// Lo llaman el detector de la cámara (src/deteccion) y los botones de simulación.

export type TipoDeteccion = 'MICROSUENO' | 'ROSTRO_NO_VISIBLE' | 'ROSTRO_VISIBLE';

export type Deteccion = {
  tipo: TipoDeteccion;
  fecha: Date; // momento en que se detectó
  duracionSegundos: number; // ojos cerrados (microsueño) o tiempo sin rostro
};

type Oyente = (d: Deteccion) => void;
let oyentes: Oyente[] = [];

// La pantalla de monitoreo se suscribe aquí. Devuelve la función para dejar de escuchar.
export function escucharDetecciones(oyente: Oyente) {
  oyentes.push(oyente);
  return () => {
    oyentes = oyentes.filter((o) => o !== oyente);
  };
}

// MICROSUENO: ojos cerrados más de 1,5 s (HU-12).
// ROSTRO_NO_VISIBLE: la cámara no ve el rostro hace más de 5 s (HU-14).
// ROSTRO_VISIBLE: el rostro volvió; cierra el aviso anterior.
export function dispararAlarma(tipo: TipoDeteccion, duracionSegundos = 0) {
  const deteccion = { tipo, fecha: new Date(), duracionSegundos };
  oyentes.forEach((o) => o(deteccion));
}
