import { Vibration } from 'react-native';
import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

let reproductor: AudioPlayer | null = null;

// Se crea una sola vez. playsInSilentMode hace que en iOS suene aunque
// el interruptor de silencio esté activado (con la app abierta).
async function obtenerReproductor() {
  if (!reproductor) {
    await setAudioModeAsync({ playsInSilentMode: true });
    reproductor = createAudioPlayer(require('../../assets/alarma.wav'));
  }
  return reproductor;
}

// Alarma de microsueño: sonido en bucle y vibración continua (HU-15)
export async function sonarAlarma(volumen = 0.8) {
  const r = await obtenerReproductor();
  r.loop = true;
  r.volume = volumen;
  await r.seekTo(0);
  r.play();
  Vibration.vibrate([0, 600, 400], true);
}

// Al escalar la alarma sube el volumen y la vibración es más seguida (HU-16)
export async function intensificarAlarma() {
  const r = await obtenerReproductor();
  r.volume = 1;
  Vibration.cancel();
  Vibration.vibrate([0, 800, 200], true);
}

// Aviso corto, por ejemplo cuando no se ve el rostro (HU-14)
export async function sonarAviso() {
  const r = await obtenerReproductor();
  r.loop = false;
  r.volume = 0.5;
  await r.seekTo(0);
  r.play();
  Vibration.vibrate(400);
}

export function detenerSonido() {
  reproductor?.pause();
  Vibration.cancel();
}
