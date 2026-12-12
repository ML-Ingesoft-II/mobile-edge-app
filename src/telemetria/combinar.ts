import { Viaje } from '../api/viajes';

// Junta la respuesta de /telemetria con el viaje que está en pantalla.
// Si la petición salió antes del último evento (alarma o rostro), su nivel de alerta
// ya está viejo: se deja el que puso el evento y se toma lo demás (clima, señal).
export function combinarTelemetria(
  actual: Viaje | null,
  nuevo: Viaje,
  inicioEnvio: number,
  ultimoEvento: number
): Viaje {
  if (!actual || inicioEnvio > ultimoEvento) return nuevo;
  return { ...nuevo, nivelAlerta: actual.nivelAlerta };
}
