# mobile-edge-app

[![CI](https://github.com/ML-Ingesoft-II/mobile-edge-app/actions/workflows/ci.yml/badge.svg)](https://github.com/ML-Ingesoft-II/mobile-edge-app/actions/workflows/ci.yml)

App del conductor de Tire (React Native + Expo + TypeScript). Suena una alarma en cabina ante un
microsueño y envía la ubicación y los eventos al backend. En Android detecta los ojos cerrados con la
cámara; en iPhone la detección es simulada (ver "Detección de microsueños").

## Cómo correrla

1. Instalar dependencias: `npm install`
2. Copiar `.env.example` como `.env` y poner la URL del backend en `EXPO_PUBLIC_API_URL`.
   Si el backend corre en el PC, usar la IP del PC en la red local (no `localhost`).
3. `npx expo start` y escanear el código QR con Expo Go (Android o iOS).

### Probar en el celular (Android o iPhone)

- Instalar **Expo Go** desde la Play Store o la App Store (la versión 58 soporta este proyecto, SDK 58)
  e iniciar sesión con una cuenta de Expo.
- El celular y el PC deben estar en la **misma red wifi**. En `.env` va la IP del PC
  (`ipconfig` en Windows → "Dirección IPv4"), por ejemplo `http://192.168.1.10:8080`.
- En Windows hay que permitir el puerto 8080 (backend) y el 8081 (Expo) en el firewall.
- En iPhone, la primera vez Expo Go pide permiso de **red local**: hay que aceptarlo
  (si se negó: Ajustes → Expo Go → Red local).
- Si la red aísla los equipos (por ejemplo la wifi de la universidad), usar el hotspot del celular
  o `npx expo start --tunnel`. Con el túnel la app carga, pero el backend debe seguir siendo
  alcanzable desde el celular (misma red o una URL pública).

### Detección de microsueños

En el APK de Android la detección es real y ocurre en el teléfono; las imágenes no se guardan ni se envían:

1. `modules/detector-ojos` muestra la cámara frontal y ubica los ojos con MediaPipe Face Landmarker.
2. `src/deteccion/ear.ts` mide qué tan abiertos están (EAR): cerca de 0,3 abiertos y de 0,1 cerrados.
3. `src/deteccion/detector.ts` avisa un microsueño si pasan 1,5 s por debajo de 0,21, y que no se ve el
   rostro si falta más de 5 s.
4. El aviso entra por `dispararAlarma()`, en `src/alarma/deteccion.ts`.

La fórmula, los límites y los casos de prueba vienen del repositorio
[ml-vision-models](https://github.com/ML-Ingesoft-II/ml-vision-models).

En iPhone, en Expo Go o si el detector no carga, la pantalla del viaje muestra botones para simular un
microsueño y un rostro no visible. Usan el mismo `dispararAlarma()`.

### Sonido de la alarma

- **APK de Android:** suena por el canal de alarma, como un despertador (`modules/canal-alarma`). Si el
  volumen de alarma está bajo, lo sube mientras suena y después lo deja como estaba.
- **iPhone y Expo Go:** usa el volumen multimedia. En el iPhone suena aunque esté en silencio, pero con ese
  volumen en cero solo vibra, así que hay que subirlo antes de iniciar el viaje.

## Capturas

| Iniciar viaje | Viaje en curso | Alarma de microsueño | Aviso al despachador |
|---|---|---|---|
| ![Iniciar viaje](docs/capturas/inicio.png) | ![Viaje en curso](docs/capturas/viaje.png) | ![Alarma de microsueño](docs/capturas/alarma.png) | ![Aviso al despachador](docs/capturas/alerta-enviada.png) |

| Rostro no visible | Resumen del viaje | Mis viajes |
|---|---|---|
| ![Rostro no visible](docs/capturas/rostro-no-visible.png) | ![Resumen del viaje](docs/capturas/resumen.png) | ![Mis viajes](docs/capturas/mis-viajes.png) |

## Pruebas

```bash
npm run tipos   # revisa los tipos
npm test        # pruebas unitarias con Jest
```

GitHub corre las dos en cada pull request y guarda el reporte de cobertura.

## APK para Android

Al crear una etiqueta `v*`, el workflow `apk.yml` genera el APK y lo adjunta a la release. La URL del
backend queda fija al compilar: sale de la variable `API_URL` del repositorio
(Settings → Secrets and variables → Actions → Variables). Si no existe, usa `http://10.0.2.2:8080`,
que sirve en el emulador de Android.

El APK va firmado con la llave de pruebas: es para demostración, no para publicar en la Play Store.

## Estructura

- `app/`: pantallas (expo-router, cada archivo es una ruta).
- `src/alarma/`: entrada de la detección y sonido de la alarma.
- `src/deteccion/`: cálculo de los ojos cerrados y del rostro ausente.
- `modules/`: código propio de Android (canal de alarma y detector de ojos).
- `src/telemetria/`: envío de la ubicación cada 10 segundos durante el viaje.
- `src/componentes/`: piezas que comparten las pantallas.
- `src/api/`: cliente HTTP. Las pantallas nunca llaman `fetch` directamente.
- `src/tema.ts`: colores del sistema de diseño Tire (tema oscuro).
