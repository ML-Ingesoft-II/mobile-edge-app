import { Image } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

// Alarma por el canal de alarma de Android (HU-15): suena en silencio y con el volumen
// multimedia en cero. El módulo está en modules/canal-alarma y solo existe en el APK;
// en iPhone y en Expo Go es null y se usa expo-audio (sonido.ts).
type CanalAlarma = {
  sonar: (recurso: string) => boolean;
  subirVolumen: (minimo: number) => void;
  detener: () => void;
};

const modulo = requireOptionalNativeModule<CanalAlarma>('CanalAlarma');
const VOLUMEN_MINIMO = 0.7;

export function hayCanal() {
  return modulo !== null;
}

// Devuelve true si la alarma quedó sonando por el canal
export function sonarPorCanal(archivo: number) {
  if (!modulo) return false;
  try {
    // en el APK, la dirección del archivo es el nombre del recurso de Android
    if (!modulo.sonar(Image.resolveAssetSource(archivo)?.uri ?? '')) return false;
  } catch (e) {
    console.warn('Alarma: falló el canal de alarma', e);
    return false;
  }
  subirVolumenCanal(VOLUMEN_MINIMO);
  return true;
}

export function subirVolumenCanal(minimo: number) {
  try {
    modulo?.subirVolumen(minimo);
  } catch (e) {
    console.warn('Alarma: no se pudo subir el volumen', e);
  }
}

export function detenerCanal() {
  try {
    modulo?.detener();
  } catch (e) {
    console.warn('Alarma: no se pudo detener el canal de alarma', e);
  }
}
