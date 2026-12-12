import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { colores } from '../tema';

type Props = {
  tipo: 'cargando' | 'vacio' | 'error';
  texto?: string;
  onReintentar?: () => void;
};

// Estados comunes de las pantallas que leen del backend
export default function EstadoPantalla({ tipo, texto, onReintentar }: Props) {
  return (
    <View style={estilos.caja}>
      {tipo === 'cargando' && (
        <ActivityIndicator color={colores.primarioTexto} size="large" accessibilityLabel="Cargando" />
      )}
      {texto && <Text style={[estilos.texto, tipo === 'error' && estilos.error]}>{texto}</Text>}
      {tipo === 'error' && onReintentar && (
        <Button mode="outlined" icon="refresh" onPress={onReintentar}>
          Reintentar
        </Button>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: {
    backgroundColor: colores.superficie,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    alignItems: 'center',
  },
  texto: { color: colores.textoSecundario, fontSize: 16, lineHeight: 24, textAlign: 'center' },
  error: { color: colores.texto },
});
