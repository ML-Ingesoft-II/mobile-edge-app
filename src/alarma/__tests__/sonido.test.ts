import { Vibration } from 'react-native';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn(), setAudioModeAsync: jest.fn() }));

const vibrar = jest.spyOn(Vibration, 'vibrate').mockImplementation(() => {});
jest.spyOn(Vibration, 'cancel').mockImplementation(() => {});
const aviso = jest.spyOn(console, 'warn').mockImplementation(() => {});

let sonido: typeof import('../sonido');
let reproductor: any;

const avanzar = (ms: number) => jest.advanceTimersByTimeAsync(ms);

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  // reproductor falso: solo suena si ya cargó, como pasaba en el iPhone
  reproductor = {
    isLoaded: true,
    playing: false,
    currentTime: 0,
    loop: false,
    volume: 1,
    play: jest.fn(() => {
      reproductor.playing = reproductor.isLoaded;
    }),
    pause: jest.fn(() => {
      reproductor.playing = false;
    }),
    seekTo: jest.fn().mockResolvedValue(undefined),
    replace: jest.fn(),
  };
  jest.mocked(setAudioModeAsync).mockResolvedValue(undefined);
  jest.mocked(createAudioPlayer).mockReturnValue(reproductor);
  // el módulo guarda el reproductor, así que cada prueba usa una copia nueva
  jest.isolateModules(() => {
    jest.doMock('expo-audio', () => ({ createAudioPlayer, setAudioModeAsync }));
    jest.doMock('react-native', () => ({ Vibration }));
    sonido = require('../sonido');
  });
});

afterEach(() => {
  jest.useRealTimers();
});

test('vibra aunque falle el audio, y deja el error en el registro', async () => {
  jest.mocked(createAudioPlayer).mockImplementation(() => {
    throw new Error('sin audio');
  });
  const alarma = sonido.sonarAlarma();
  expect(vibrar).toHaveBeenCalledWith([0, 600, 400], true);
  await avanzar(10_000);
  await expect(alarma).resolves.toBeUndefined();
  expect(aviso).toHaveBeenCalled();
});

test('espera a que el sonido cargue antes de reproducirlo', async () => {
  reproductor.isLoaded = false;
  sonido.sonarAlarma();
  await avanzar(1000);
  expect(reproductor.play).not.toHaveBeenCalled();
  reproductor.isLoaded = true;
  await avanzar(100);
  expect(reproductor.play).toHaveBeenCalledTimes(1);
  expect(reproductor.playing).toBe(true);
  expect(reproductor.loop).toBe(true);
});

test('si se detiene antes de que cargue, no queda sonando', async () => {
  reproductor.isLoaded = false;
  sonido.sonarAlarma();
  await avanzar(500);
  sonido.detenerSonido();
  reproductor.isLoaded = true;
  await avanzar(10_000);
  expect(reproductor.play).not.toHaveBeenCalled();
});

test('si play() no arranca, reintenta una sola vez', async () => {
  reproductor.play.mockImplementation(() => {});
  sonido.sonarAlarma();
  await avanzar(10_000);
  expect(reproductor.play).toHaveBeenCalledTimes(2);
});

test('si la carga se queda pegada, vuelve a pedir el archivo', async () => {
  reproductor.isLoaded = false;
  reproductor.replace.mockImplementation(() => {
    reproductor.isLoaded = true;
  });
  sonido.sonarAlarma();
  await avanzar(4000);
  expect(reproductor.replace).toHaveBeenCalledTimes(1);
  expect(reproductor.playing).toBe(true);
});

test('un seekTo que nunca termina no impide que suene la segunda alarma', async () => {
  reproductor.currentTime = 0.6;
  reproductor.seekTo.mockReturnValue(new Promise(() => {}));
  sonido.sonarAlarma();
  await avanzar(1000);
  expect(reproductor.playing).toBe(true);
});

test('el aviso suena una vez, y no interrumpe una alarma', async () => {
  sonido.sonarAviso();
  await avanzar(100);
  expect(reproductor.playing).toBe(true);
  expect(reproductor.loop).toBe(false);

  sonido.sonarAlarma();
  await avanzar(100);
  sonido.sonarAviso();
  await avanzar(100);
  expect(reproductor.loop).toBe(true);
  expect(reproductor.volume).toBe(0.8);
});

test('al escalar sube el volumen sin volver a empezar', async () => {
  sonido.sonarAlarma();
  await avanzar(100);
  sonido.intensificarAlarma();
  expect(reproductor.volume).toBe(1);
  expect(reproductor.play).toHaveBeenCalledTimes(1);
});
