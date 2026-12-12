import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import BotonGrande from '../src/componentes/BotonGrande';
import { useSesion } from '../src/contexto/SesionContexto';
import { colores } from '../src/tema';

// Pantalla 1: bienvenida
export default function Bienvenida() {
  const { sesionVencida } = useSesion();

  return (
    <SafeAreaView style={estilos.fondo}>
      <View style={estilos.centro}>
        <Text style={estilos.logo}>Tire</Text>
        <Text style={estilos.lema}>
          Te avisamos a tiempo cuando el cansancio aparece al volante.
        </Text>
      </View>
      <View style={estilos.abajo}>
        {sesionVencida && (
          <Text style={estilos.vencida}>Tu sesión venció, inicia sesión de nuevo</Text>
        )}
        <BotonGrande texto="Iniciar sesión" onPress={() => router.push('/login')} />
        <Text style={estilos.pregunta}>¿Eres conductor particular?</Text>
        <BotonGrande texto="Crear cuenta" secundario onPress={() => router.push('/registro')} />
      </View>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondo, padding: 24 },
  centro: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  logo: { color: colores.texto, fontSize: 48, lineHeight: 56, fontWeight: '700' },
  lema: { color: colores.textoSecundario, fontSize: 18, lineHeight: 26, textAlign: 'center' },
  abajo: { gap: 12 },
  vencida: { color: colores.precaucion, fontSize: 16, lineHeight: 24, textAlign: 'center' },
  pregunta: { color: colores.textoSecundario, fontSize: 16, textAlign: 'center', marginTop: 8 },
});
