import { Camera } from 'expo-camera';
import * as Location from 'expo-location';

export type Permisos = { camara: boolean; ubicacion: boolean };

export async function revisarPermisos(): Promise<Permisos> {
  const camara = await Camera.getCameraPermissionsAsync();
  const ubicacion = await Location.getForegroundPermissionsAsync();
  return { camara: camara.granted, ubicacion: ubicacion.granted };
}

// Devuelve true si quedó concedido. canAskAgain=false significa que hay que ir a ajustes.
export async function pedirCamara() {
  const r = await Camera.requestCameraPermissionsAsync();
  return { concedido: r.granted, puedePreguntar: r.canAskAgain };
}

export async function pedirUbicacion() {
  const r = await Location.requestForegroundPermissionsAsync();
  return { concedido: r.granted, puedePreguntar: r.canAskAgain };
}

// Última ubicación conocida, sin esperar al GPS (para los eventos de la alarma)
export async function ubicacionRapida() {
  try {
    const p = await Location.getLastKnownPositionAsync();
    return p ? { latitud: p.coords.latitude, longitud: p.coords.longitude } : null;
  } catch {
    return null;
  }
}

// Ubicación actual. Si tarda o falla se usa la última conocida; si no hay, null.
export async function ubicacionActual(): Promise<{ latitud: number; longitud: number } | null> {
  try {
    const posicion = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<null>((resolver) => setTimeout(() => resolver(null), 8000)),
    ]);
    const final = posicion ?? (await Location.getLastKnownPositionAsync());
    if (!final) return null;
    return { latitud: final.coords.latitude, longitud: final.coords.longitude };
  } catch {
    return null;
  }
}
