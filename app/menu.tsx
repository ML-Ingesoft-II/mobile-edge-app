import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { router } from 'expo-router';
import PantallaFormulario from '../src/componentes/PantallaFormulario';
import { useSesion } from '../src/contexto/SesionContexto';
import { colores } from '../src/tema';

// Pantalla 8: menú. El modo claro (HU-11) quedó fuera del MVP.
export default function Menu() {
  const { usuario, salir } = useSesion();

  return (
    <PantallaFormulario titulo="Menú" conVolver>
      <View style={estilos.tarjeta}>
        <Text style={estilos.nombre}>{usuario?.nombre}</Text>
        <Text style={estilos.flota}>{usuario?.nombreFlota ?? 'Conductor particular'}</Text>
      </View>
      <Button
        mode="contained-tonal"
        icon="history"
        onPress={() => router.push('/mis-viajes')}
        style={{ marginTop: 8 }}
      >
        Mis viajes
      </Button>
      <Button mode="outlined" icon="logout" onPress={salir}>
        Cerrar sesión
      </Button>
    </PantallaFormulario>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { backgroundColor: colores.superficie, borderRadius: 16, padding: 16, gap: 4 },
  nombre: { color: colores.texto, fontSize: 18, fontWeight: '700' },
  flota: { color: colores.textoSecundario, fontSize: 16 },
});
