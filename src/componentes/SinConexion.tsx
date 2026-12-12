import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, Text } from 'react-native-paper';
import { useNetInfo } from '@react-native-community/netinfo';
import { colores } from '../tema';

// Banner que aparece arriba de cualquier pantalla cuando el teléfono no tiene red
export default function SinConexion() {
  const { isConnected } = useNetInfo();
  // null significa que todavía no se sabe
  if (isConnected !== false) return null;

  return (
    <SafeAreaView edges={['top']} style={estilos.banner} accessibilityRole="alert">
      <Icon source="wifi-off" size={20} color={colores.fondo} />
      <Text style={estilos.texto}>Sin conexión a internet</Text>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  banner: {
    backgroundColor: colores.precaucion,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  texto: { color: colores.fondo, fontSize: 16, lineHeight: 22, fontWeight: '700' },
});
