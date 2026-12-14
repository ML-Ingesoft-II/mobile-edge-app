import { TipoDeteccion } from '../alarma/deteccion';

// Detector de microsueño (HU-12) y de rostro ausente (HU-13), pasado de
// ml-vision-models (detector.py). Cuenta tiempo y no cuadros, así da lo mismo
// si el teléfono procesa 10 o 30 por segundo.
export const UMBRAL_EAR = 0.21; // por debajo, el ojo está cerrado
const MICROSUENO_S = 1.5;
const SIN_ROSTRO_S = 5;
const PAUSA_S = 1; // sin cuadros por más tiempo (app en segundo plano), el conteo empieza de nuevo

export type Evento = { tipo: TipoDeteccion; duracion: number };

export function crearDetector(umbral = UMBRAL_EAR) {
  let cerradoDesde: number | null = null;
  let microsuenoAvisado = false;
  let sinRostroDesde: number | null = null;
  let ausenciaAvisada = false;
  let anterior: number | null = null;

  function sinRostro(t: number): Evento[] {
    // sin rostro no se sabe si los ojos siguen cerrados
    cerradoDesde = null;
    microsuenoAvisado = false;
    sinRostroDesde ??= anterior ?? t;
    const duracion = t - sinRostroDesde;
    if (duracion <= SIN_ROSTRO_S || ausenciaAvisada) return [];
    ausenciaAvisada = true;
    return [{ tipo: 'ROSTRO_NO_VISIBLE', duracion }];
  }

  function conRostro(t: number, ear: number): Evento[] {
    const eventos: Evento[] = [];
    if (ausenciaAvisada && sinRostroDesde !== null) {
      eventos.push({ tipo: 'ROSTRO_VISIBLE', duracion: t - sinRostroDesde });
    }
    sinRostroDesde = null;
    ausenciaAvisada = false;

    if (ear >= umbral) {
      cerradoDesde = null;
      microsuenoAvisado = false;
      return eventos;
    }
    cerradoDesde ??= t;
    const duracion = t - cerradoDesde;
    // un solo aviso por cada vez que se cierran los ojos
    if (duracion >= MICROSUENO_S && !microsuenoAvisado) {
      microsuenoAvisado = true;
      eventos.push({ tipo: 'MICROSUENO', duracion });
    }
    return eventos;
  }

  // Procesa un cuadro. `ear` es null si no se ve el rostro.
  return function procesar(t: number, ear: number | null): Evento[] {
    if (anterior !== null && t - anterior > PAUSA_S) {
      cerradoDesde = null;
      microsuenoAvisado = false;
      if (!ausenciaAvisada) sinRostroDesde = null;
      anterior = null;
    }
    const eventos = ear === null ? sinRostro(t) : conRostro(t, ear);
    anterior = t;
    return eventos;
  };
}
