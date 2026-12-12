import { CondicionClimatica, DescripcionClima } from '../api/viajes';

// Funciones puras de la telemetría (M4). No dependen del GPS ni de la red,
// por eso se prueban con Jest sin celular.

// coords.speed llega en m/s. iOS manda -1 cuando no sabe la velocidad y Android puede
// mandar null. El backend rechaza velocidades negativas (400), así que esos casos van como null.
export function velocidadKmh(speed: number | null | undefined): number | null {
  if (speed == null || !Number.isFinite(speed) || speed < 0) return null;
  return Math.round(speed * 3.6 * 10) / 10;
}

// Segundos completos entre dos momentos; null si todavía no hay envío
export function segundosDesde(fecha: Date | null, ahora: Date): number | null {
  if (!fecha) return null;
  return Math.max(0, Math.floor((ahora.getTime() - fecha.getTime()) / 1000));
}

export function textoUltimoEnvio(segundos: number | null): string {
  if (segundos === null) return 'Enviando ubicación…';
  if (segundos < 60) return 'Ubicación enviada hace ' + segundos + ' s';
  return 'Ubicación enviada hace ' + Math.floor(segundos / 60) + ' min';
}

const NOMBRES_CLIMA: Record<DescripcionClima, string | null> = {
  DESPEJADO: 'Despejado',
  PARCIALMENTE_NUBLADO: 'Parcialmente nublado',
  NIEBLA: 'Niebla',
  LLOVIZNA: 'Llovizna',
  LLUVIA: 'Lluvia',
  NIEVE: 'Nieve',
  CHUBASCOS: 'Chubascos',
  TORMENTA: 'Tormenta',
  DESCONOCIDO: null, // solo se muestra la temperatura
};

// HU-26. "Lluvia · 18 °C", o "Clima no disponible" si el backend no lo tiene
export function textoClima(clima: CondicionClimatica | null): string {
  if (!clima) return 'Clima no disponible';
  // espacio que no se parte (\u00A0), para que "21 °C" quede en una sola línea
  const temperatura = Math.round(clima.temperaturaCelsius) + '\u00A0°C';
  const nombre = NOMBRES_CLIMA[clima.descripcion];
  return nombre ? nombre + ' · ' + temperatura : temperatura;
}
