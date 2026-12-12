// Alarma por el canal de Android: cuándo se usa y cuándo queda el sonido normal.
// El módulo nativo y expo-audio son falsos; que suene de verdad se prueba en el celular.

let modulo: any;
let reproductores: any[];
let sonido: typeof import('../sonido');
let canal: typeof import('../canal');

const vibrar = jest.fn();
const avanzar = (ms: number) => jest.advanceTimersByTimeAsync(ms);
const sonandoNormal = () => reproductores.some((r) => r.playing);

// Cada prueba usa copias nuevas de los módulos, porque guardan su estado
function cargar(nativo: any) {
  modulo = nativo;
  jest.resetModules();
  jest.doMock('expo', () => ({ requireOptionalNativeModule: () => modulo }));
  jest.doMock('react-native', () => ({
    Vibration: { vibrate: vibrar, cancel: jest.fn() },
    Image: { resolveAssetSource: () => ({ uri: 'assets_alarma' }) },
  }));
  jest.doMock('expo-audio', () => ({
    setAudioModeAsync: async () => {},
    createAudioPlayer: () => {
      const r: any = { isLoaded: true, playing: false, remove: jest.fn() };
      r.play = () => (r.playing = true);
      r.pause = () => (r.playing = false);
      reproductores.push(r);
      return r;
    },
  }));
  canal = require('../canal');
  sonido = require('../sonido');
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  vibrar.mockClear();
  reproductores = [];
  cargar({ sonar: jest.fn(() => true), subirVolumen: jest.fn(), detener: jest.fn() });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('en el APK suena por el canal de alarma y no con expo-audio', async () => {
  sonido.sonarAlarma();
  expect(vibrar).toHaveBeenCalledWith([0, 600, 400], true);
  expect(modulo.sonar).toHaveBeenCalledWith('assets_alarma');
  expect(modulo.subirVolumen).toHaveBeenCalledWith(0.7);
  await avanzar(5000);
  expect(sonandoNormal()).toBe(false);
});

test('si no responde, sube el volumen de alarma al máximo', async () => {
  sonido.sonarAlarma();
  sonido.intensificarAlarma();
  await avanzar(1000);
  expect(modulo.subirVolumen).toHaveBeenLastCalledWith(1);
  expect(sonandoNormal()).toBe(false);
});

test('"Estoy bien" detiene el canal y la siguiente alarma vuelve a sonar', () => {
  sonido.sonarAlarma();
  sonido.detenerSonido();
  expect(modulo.detener).toHaveBeenCalledTimes(1);
  sonido.sonarAlarma();
  expect(modulo.sonar).toHaveBeenCalledTimes(2);
});

test('la alarma calla un aviso de rostro que estuviera sonando', async () => {
  sonido.sonarAviso();
  await avanzar(100);
  expect(sonandoNormal()).toBe(true);
  sonido.sonarAlarma();
  await avanzar(2000);
  expect(sonandoNormal()).toBe(false);
  expect(modulo.detener).not.toHaveBeenCalled(); // el fin del aviso no apaga la alarma
});

test.each([
  ['no puede sonar', () => false],
  ['da error', () => { throw new Error('falló'); }],
])('si el canal %s, usa el sonido normal', async (_nombre, sonar) => {
  modulo.sonar.mockImplementation(sonar);
  sonido.sonarAlarma();
  await avanzar(500);
  expect(sonandoNormal()).toBe(true);
});

test('en iPhone y Expo Go no hay canal y suena igual que antes', async () => {
  cargar(null);
  expect(canal.hayCanal()).toBe(false);
  sonido.sonarAlarma();
  await avanzar(500);
  expect(sonandoNormal()).toBe(true);
  sonido.detenerSonido();
  expect(sonandoNormal()).toBe(false);
});
