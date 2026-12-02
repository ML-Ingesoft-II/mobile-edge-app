import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Text } from 'react-native-paper';
import { useSesion } from '../src/contexto/SesionContexto';
import { colores } from '../src/tema';

// Inicio del conductor. Por ahora solo saluda; en M3 aquí va "Iniciar viaje" (pantalla 7).
export default function Inicio() {
  const { usuario, salir } = useSesion();

  return (
    <SafeAreaView style={estilos.fondo}>
      <View style={estilos.centro}>
        <Text style={estilos.titulo}>Hola, {usuario?.nombre}</Text>
        <Text style={estilos.texto}>{usuario?.nombreFlota ?? 'Conductor particular'}</Text>
      </View>
      <Button onPress={salir}>Cerrar sesión</Button>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondo, padding: 24 },
  centro: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 8 },
  titulo: { color: colores.texto, fontSize: 24, fontWeight: '700' },
  texto: { color: colores.textoSecundario, fontSize: 18 },
});
