import { Vibration } from 'react-native';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn(), setAudioModeAsync: jest.fn() }));

const vibrar = jest.spyOn(Vibration, 'vibrate').mockImplementation(() => {});
jest.spyOn(Vibration, 'cancel').mockImplementation(() => {});
const aviso = jest.spyOn(console, 'warn').mockImplementation(() => {});

let sonido: typeof import('../sonido');
let reproductor: any; // el último que se creó
let creados: any[];
let alCrear: (r: any) => void; // para cambiar cómo se porta cada reproductor

const avanzar = (ms: number) => jest.advanceTimersByTimeAsync(ms);

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  creados = [];
  alCrear = () => {};
  jest.mocked(setAudioModeAsync).mockResolvedValue(undefined);
  jest.mocked(createAudioPlayer).mockImplementation(() => {
    const r: any = { isLoaded: true, playing: false, loop: false, volume: 1 };
    r.play = jest.fn(() => (r.playing = r.isLoaded));
    r.pause = jest.fn(() => (r.playing = false));
    r.remove = jest.fn();
    r.seekTo = jest.fn();
    alCrear(r);
    creados.push(r);
    reproductor = r;
    return r;
  });
  // el módulo guarda el reproductor, así que cada prueba usa una copia nueva
  jest.isolateModules(() => {
    jest.doMock('expo-audio', () => ({ createAudioPlayer, setAudioModeAsync }));
    jest.doMock('react-native', () => ({ Vibration }));
    // aquí solo se prueba el sonido normal; el canal de Android está en canal.test.ts
    jest.doMock('../canal', () => ({ sonarPorCanal: () => false, detenerCanal: () => {} }));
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
  alCrear = (r) => (r.isLoaded = false);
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
  alCrear = (r) => (r.isLoaded = false);
  sonido.sonarAlarma();
  await avanzar(500);
  sonido.detenerSonido();
  creados.forEach((r) => (r.isLoaded = true));
  await avanzar(10_000);
  creados.forEach((r) => expect(r.play).not.toHaveBeenCalled());
});

test('si play() no arranca, reintenta una sola vez con otro reproductor', async () => {
  alCrear = (r) => (r.play = jest.fn());
  sonido.sonarAlarma();
  await avanzar(10_000);
  expect(creados).toHaveLength(2);
  creados.forEach((r) => expect(r.play).toHaveBeenCalledTimes(1));
});

test('si la carga se queda pegada, prueba con otro reproductor', async () => {
  alCrear = (r) => (r.isLoaded = creados.length > 0); // solo el primero no carga
  sonido.sonarAlarma();
  await avanzar(4000);
  expect(creados).toHaveLength(2);
  expect(reproductor.playing).toBe(true);
});

test('la segunda alarma suena con un reproductor nuevo, sin seekTo', async () => {
  sonido.sonarAlarma();
  await avanzar(1000);
  sonido.detenerSonido();
  expect(creados[0].playing).toBe(false);
  expect(creados[0].remove).toHaveBeenCalledTimes(1);

  sonido.sonarAlarma();
  await avanzar(1000);
  expect(creados).toHaveLength(2);
  expect(creados[1].playing).toBe(true);
  creados.forEach((r) => expect(r.seekTo).not.toHaveBeenCalled());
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

test('el aviso se detiene solo antes de 1 s', async () => {
  sonido.sonarAviso();
  await avanzar(700);
  expect(creados[0].playing).toBe(true);
  await avanzar(400);
  expect(creados[0].playing).toBe(false);
});

test('el final del aviso no corta una alarma que empezó mientras sonaba', async () => {
  sonido.sonarAviso();
  await avanzar(500);
  sonido.sonarAlarma();
  await avanzar(5000);
  expect(reproductor.playing).toBe(true);
  expect(reproductor.loop).toBe(true);
});

test('una alarma que empieza mientras el aviso carga tampoco se corta', async () => {
  alCrear = (r) => (r.isLoaded = false);
  sonido.sonarAviso();
  await avanzar(200);
  sonido.sonarAlarma();
  creados.forEach((r) => (r.isLoaded = true));
  await avanzar(5000);
  expect(reproductor.playing).toBe(true);
  expect(reproductor.loop).toBe(true);
});

test('al escalar sube el volumen sin volver a empezar', async () => {
  sonido.sonarAlarma();
  await avanzar(100);
  sonido.intensificarAlarma();
  expect(reproductor.volume).toBe(1);
  expect(reproductor.play).toHaveBeenCalledTimes(1);
});
