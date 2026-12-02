# mobile-edge-app

App del conductor de Tire (React Native + Expo + TypeScript). Detecta microsueños con la cámara del
teléfono, suena una alarma en cabina y envía la ubicación y los eventos al backend.

## Cómo correrla

1. Instalar dependencias: `npm install`
2. Copiar `.env.example` como `.env` y poner la URL del backend en `EXPO_PUBLIC_API_URL`.
   Si el backend corre en el PC, usar la IP del PC en la red local (no `localhost`).
3. `npx expo start` y escanear el código QR con Expo Go (Android o iOS).

## Estructura

- `app/`: pantallas (expo-router, cada archivo es una ruta).
- `src/api/`: cliente HTTP. Las pantallas nunca llaman `fetch` directamente.
- `src/tema.ts`: colores del sistema de diseño Tire (tema oscuro).
