import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack, router, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PaperProvider } from 'react-native-paper';
import { tema, colores } from '../src/tema';
import SinConexion from '../src/componentes/SinConexion';
import { ProveedorSesion, useSesion } from '../src/contexto/SesionContexto';

// Pantallas que se pueden ver sin sesión
const PUBLICAS = ['bienvenida', 'login', 'registro', 'recuperar'];

export default function Layout() {
  return (
    <PaperProvider theme={tema}>
      <ProveedorSesion>
        <StatusBar style="light" />
        <View style={{ flex: 1, backgroundColor: colores.fondo }}>
          <SinConexion />
          <Navegacion />
        </View>
      </ProveedorSesion>
    </PaperProvider>
  );
}

// Decide a qué pantalla ir según el estado de la sesión
function Navegacion() {
  const { usuario, cargando } = useSesion();
  const segmentos = useSegments();
  const actual = segmentos[0] ?? 'index';

  useEffect(() => {
    if (cargando) return;
    if (!usuario) {
      if (!PUBLICAS.includes(actual)) router.replace('/bienvenida');
    } else if (usuario.debeCambiarPassword) {
      if (actual !== 'crear-contrasena') router.replace('/crear-contrasena');
    } else if (PUBLICAS.includes(actual) || actual === 'crear-contrasena' || actual === 'index') {
      router.replace('/inicio');
    }
  }, [usuario, cargando, actual]);

  if (cargando) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colores.fondo }}>
        <ActivityIndicator color={colores.primarioTexto} size="large" />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colores.fondo },
      }}
    />
  );
}
