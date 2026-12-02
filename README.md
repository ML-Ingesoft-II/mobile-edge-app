# mobile-edge-app

App del conductor de Tire (React Native + Expo + TypeScript). Detecta microsueños con la cámara del
teléfono, suena una alarma en cabina y envía la ubicación y los eventos al backend.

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

### Simulación de la detección

Mientras no está el modelo de visión, en la pantalla del viaje hay botones para simular un
microsueño y un rostro no visible. Ambos llaman a `dispararAlarma()` en `src/alarma/deteccion.ts`,
que es el mismo punto por donde entrará el modelo.

## Estructura

- `app/`: pantallas (expo-router, cada archivo es una ruta).
- `src/api/`: cliente HTTP. Las pantallas nunca llaman `fetch` directamente.
- `src/tema.ts`: colores del sistema de diseño Tire (tema oscuro).
