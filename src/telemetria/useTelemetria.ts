import { useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import { esErrorApi } from '../api/cliente';
import { Viaje, enviarTelemetria } from '../api/viajes';
import { velocidadKmh } from './calculos';

export const INTERVALO_TELEMETRIA_MS = 10_000;
const ESPERA_GPS_MS = 8_000;

// Posición actual con velocidad. Si el GPS tarda más de 8 s, la última conocida; si no hay, null.
async function leerPosicion(): Promise<Location.LocationObject | null> {
  try {
    const actual = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<null>((resolver) => setTimeout(() => resolver(null), ESPERA_GPS_MS)),
    ]);
    return actual ?? (await Location.getLastKnownPositionAsync());
  } catch {
    try {
      return await Location.getLastKnownPositionAsync();
    } catch {
      return null;
    }
  }
}

// HU-18: mientras `activo` sea true envía ubicación y velocidad, la primera vez de una
// vez y luego cada 10 s. Devuelve la hora (del teléfono) del último envío exitoso y el
// viaje que respondió el backend, que trae el nivel de alerta y el clima.
export function useTelemetria(viajeId: string, activo: boolean) {
  const [ultimoEnvio, setUltimoEnvio] = useState<Date | null>(null);
  const [viaje, setViaje] = useState<Viaje | null>(null);
  // cuándo salió la petición que trajo `viaje`, para saber si la respuesta llegó atrasada
  const [inicioEnvio, setInicioEnvio] = useState(0);
  const [error, setError] = useState<string | null>(null);
  // evita encimar envíos si el GPS o la red tardan más de 10 s
  const enviando = useRef(false);

  useEffect(() => {
    if (!activo || !viajeId) return;
    let cancelado = false;
    const reloj = setInterval(enviar, INTERVALO_TELEMETRIA_MS);
    enviar();

    async function enviar() {
      if (enviando.current) return;
      enviando.current = true;
      try {
        const posicion = await leerPosicion();
        if (cancelado) return;
        if (!posicion) {
          setError('No se pudo leer la ubicación');
          return;
        }
        const inicio = Date.now();
        const respuesta = await enviarTelemetria(viajeId, {
          latitud: posicion.coords.latitude,
          longitud: posicion.coords.longitude,
          velocidadKmh: velocidadKmh(posicion.coords.speed),
        });
        if (cancelado) return;
        setViaje(respuesta);
        setInicioEnvio(inicio);
        setUltimoEnvio(new Date());
        setError(null);
      } catch (e) {
        if (cancelado) return;
        // 409: el viaje ya no está en curso (se finalizó en otro lado); no tiene sentido seguir
        if (esErrorApi(e) && e.estado === 409) {
          clearInterval(reloj);
          return;
        }
        setError(esErrorApi(e) ? e.mensaje : 'No se pudo enviar la ubicación');
      } finally {
        enviando.current = false;
      }
    }

    return () => {
      cancelado = true;
      clearInterval(reloj);
    };
  }, [viajeId, activo]);

  return { ultimoEnvio, viaje, inicioEnvio, error };
}
