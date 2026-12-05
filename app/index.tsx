import { View } from 'react-native';
import { colores } from '../src/tema';

// Ruta inicial vacía: el layout redirige a bienvenida o al inicio según la sesión
export default function Index() {
  return <View style={{ flex: 1, backgroundColor: colores.fondo }} />;
}
