import { StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';
import { botonMinimo } from '../tema';

type Props = {
  texto: string;
  onPress: () => void;
  cargando?: boolean;
  deshabilitado?: boolean;
  secundario?: boolean;
};

// Botón de 64 dp de alto y texto de 18 (RNF-05)
export default function BotonGrande({ texto, onPress, cargando, deshabilitado, secundario }: Props) {
  return (
    <Button
      mode={secundario ? 'outlined' : 'contained'}
      onPress={onPress}
      loading={cargando}
      disabled={deshabilitado || cargando}
      contentStyle={estilos.contenido}
      labelStyle={estilos.texto}
      style={estilos.boton}
    >
      {texto}
    </Button>
  );
}

const estilos = StyleSheet.create({
  boton: { borderRadius: 12 },
  contenido: { height: botonMinimo },
  texto: { fontSize: 18, lineHeight: 24, fontWeight: '700' },
});
