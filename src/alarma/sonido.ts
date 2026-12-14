import { Vibration } from 'react-native';
import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { detenerCanal, sonarPorCanal, subirVolumenCanal } from './canal';

const SONIDO = require('../../assets/alarma.wav');
const ESPERA_CARGA_MS = 3000;
const ESPERA_ARRANQUE_MS = 500;
const DURACION_AVISO_MS = 800; // el archivo dura 30 s; el aviso son solo los tres primeros pitidos

let reproductor: AudioPlayer | null = null;
// true si ya sonó: cada sonido usa un reproductor nuevo
let usado = false;
let preparacion: Promise<void> | null = null;
let volumenActual = 0.8;
let alarmaActiva = false;
// true mientras la alarma suena por el canal de alarma de Android
let porCanal = false;
// Sube cada vez que algo empieza o se detiene. Si cambia mientras un sonido está
// cargando, ese sonido ya no debe arrancar.
let turno = 0;

// Deja el audio listo al entrar al viaje, para que la alarma no espere a que cargue.
// playsInSilentMode hace que en iOS suene aunque el interruptor de silencio esté
// activado (con la app abierta). downloadFirst guarda el archivo en el teléfono.
export function prepararSonido() {
  if (!preparacion) {
    preparacion = (async () => {
      try {
        await setAudioModeAsync({ playsInSilentMode: true });
      } catch (e) {
        console.warn('Alarma: no se pudo configurar el audio', e);
      }
      cambiarReproductor();
    })().catch((e) => {
      console.warn('Alarma: no se pudo crear el reproductor', e);
      preparacion = null; // se intenta otra vez en el próximo aviso
    });
  }
  return preparacion;
}

// En el iPhone la alarma no arrancaba al devolver el sonido al inicio con seekTo(0) y el
// bucle activo. Por eso no se reutiliza: se bota el que ya sonó y se carga otro (unos 100 ms).
function cambiarReproductor() {
  reproductor?.pause();
  reproductor?.remove();
  reproductor = null;
  reproductor = createAudioPlayer(SONIDO, { downloadFirst: true });
  usado = false;
}

function pausa(ms: number) {
  return new Promise<void>((resolver) => setTimeout(resolver, ms));
}

// Revisa la condición cada 50 ms. Devuelve false si no se cumplió a tiempo.
async function esperarA(condicion: () => boolean, limite: number) {
  for (let pasados = 0; pasados < limite; pasados += 50) {
    if (condicion()) return true;
    await pausa(50);
  }
  return condicion();
}

// Arranca el sonido y comprueba que de verdad esté sonando; si no, reintenta una vez
async function reproducir(enBucle: boolean) {
  const miTurno = ++turno;
  const cancelado = () => miTurno !== turno;
  try {
    await Promise.race([prepararSonido(), pausa(ESPERA_CARGA_MS)]);
    for (let intento = 1; intento <= 2; intento++) {
      if (cancelado()) return;
      if (usado || intento > 1) cambiarReproductor();
      const r = reproductor;
      if (!r) break;
      const cargo = await esperarA(() => cancelado() || r.isLoaded, ESPERA_CARGA_MS);
      if (cancelado()) return;
      if (cargo) {
        r.loop = enBucle;
        r.volume = volumenActual;
        usado = true;
        r.play();
        if (await esperarA(() => cancelado() || r.playing, ESPERA_ARRANQUE_MS)) return;
      }
      console.warn('Alarma: el sonido no arrancó (intento ' + intento + ', cargado: ' + cargo + ')');
    }
  } catch (e) {
    console.warn('Alarma: falló el sonido', e);
  }
}

// Alarma de microsueño: sonido en bucle y vibración continua (HU-15).
// La vibración va primero para que no dependa del audio.
export async function sonarAlarma(volumen = 0.8) {
  alarmaActiva = true;
  volumenActual = volumen;
  Vibration.vibrate([0, 600, 400], true);
  porCanal = sonarPorCanal(SONIDO);
  if (porCanal) {
    turno++; // corta un aviso que estuviera sonando: nunca los dos a la vez
    reproductor?.pause();
    return;
  }
  await reproducir(true);
}

// Al escalar la alarma sube el volumen y la vibración es más seguida (HU-16)
export async function intensificarAlarma() {
  volumenActual = 1;
  Vibration.cancel();
  Vibration.vibrate([0, 800, 200], true);
  if (porCanal) {
    subirVolumenCanal(1);
    return;
  }
  if (reproductor?.playing) reproductor.volume = 1;
  else await reproducir(true);
}

// Aviso corto, por ejemplo cuando no se ve el rostro (HU-14)
export async function sonarAviso() {
  if (alarmaActiva) return; // la alarma es más importante
  volumenActual = 0.5;
  Vibration.vibrate(400);
  await reproducir(false);
  const miTurno = turno;
  await pausa(DURACION_AVISO_MS);
  // si mientras tanto empezó una alarma, el turno cambió y no se toca
  if (miTurno === turno && !alarmaActiva) detenerSonido();
}

export function detenerSonido() {
  turno++;
  alarmaActiva = false;
  Vibration.cancel();
  detenerCanal(); // siempre, por si el canal quedó sonando tras un error
  porCanal = false;
  try {
    reproductor?.pause();
    if (usado) cambiarReproductor(); // queda listo para la próxima alarma
  } catch (e) {
    console.warn('Alarma: no se pudo detener el sonido', e);
  }
}
