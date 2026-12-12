import { Linking, StyleSheet, View } from 'react-native';
import { Icon, Text } from 'react-native-paper';
import BotonGrande from './BotonGrande';
import { pedirCamara } from '../permisos';
import { colores } from '../tema';

// Pantalla 11: el viaje sigue, pero sin permiso de cámara no hay monitoreo
export default function SinCamara({ onPermitida }: { onPermitida: () => void }) {
  async function darAcceso() {
    const r = await pedirCamara();
    if (r.concedido) onPermitida();
    // si el sistema ya no deja preguntar, solo se puede cambiar en los ajustes
    else if (!r.puedePreguntar) Linking.openSettings();
  }

  return (
    <View style={estilos.caja} accessibilityRole="alert">
      <Icon source="camera-off" size={48} color={colores.precaucion} />
      <Text style={estilos.titulo}>Sin acceso a la cámara</Text>
      <Text style={estilos.detenido}>El monitoreo está detenido</Text>
      <Text style={estilos.texto}>Sin la cámara no podemos avisarte si te da sueño.</Text>
      <View style={{ alignSelf: 'stretch' }}>
        <BotonGrande texto="Dar acceso a la cámara" onPress={darAcceso} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: {
    backgroundColor: colores.superficie,
    borderColor: colores.precaucion,
    borderWidth: 2,
    borderRadius: 16,
    padding: 16,
    gap: 8,
    alignItems: 'center',
  },
  titulo: { color: colores.precaucion, fontSize: 24, lineHeight: 32, fontWeight: '700' },
  detenido: { color: colores.texto, fontSize: 18, lineHeight: 26, fontWeight: '700' },
  texto: { color: colores.texto, fontSize: 18, lineHeight: 26, textAlign: 'center' },
});
