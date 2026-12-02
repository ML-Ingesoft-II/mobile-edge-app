import { StyleSheet, View } from 'react-native';
import { CameraView } from 'expo-camera';
import { Text } from 'react-native-paper';
import { colores } from '../tema';

// Vista previa de la cámara frontal con el óvalo guía.
// La imagen solo se muestra en pantalla: no se guarda ni se envía (RNF-04).
export default function VistaCamara({ alto = 280, activa = true }: { alto?: number; activa?: boolean }) {
  return (
    <View style={[estilos.marco, { height: alto }]}>
      {activa ? (
        <CameraView style={StyleSheet.absoluteFill} facing="front" />
      ) : (
        <Text style={estilos.sinCamara}>Cámara apagada</Text>
      )}
      <View style={estilos.ovalo} pointerEvents="none" />
    </View>
  );
}

const estilos = StyleSheet.create({
  marco: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ovalo: {
    width: '55%',
    height: '75%',
    borderRadius: 999,
    borderWidth: 3,
    borderColor: colores.primarioTexto,
    borderStyle: 'dashed',
  },
  sinCamara: { position: 'absolute', color: colores.textoSecundario },
});
