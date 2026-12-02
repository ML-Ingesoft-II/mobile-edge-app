import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { API_URL } from '../src/config';
import { colores } from '../src/tema';

// Pantalla temporal para revisar que el proyecto corre y lee el .env
export default function Inicio() {
  return (
    <View style={estilos.contenedor}>
      <Text variant="displaySmall" style={estilos.titulo}>Tire</Text>
      <Text style={estilos.texto}>Backend: {API_URL || 'sin configurar (.env)'}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  titulo: { color: colores.texto, fontWeight: '700' },
  texto: { color: colores.textoSecundario, marginTop: 8 },
});
