import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { NivelAlerta } from '../api/viajes';
import { colores } from '../tema';

// Color y texto de cada nivel. El rojo solo aparece en crítico.
const NIVELES: Record<NivelAlerta, { nombre: string; texto: string; color: string }> = {
  NORMAL: {
    nombre: 'Normal',
    texto: 'Sigue así. Te avisaremos si detectamos cansancio.',
    color: colores.normal,
  },
  PRECAUCION: {
    nombre: 'Precaución',
    texto: 'Detectamos cansancio. Toma una pausa en cuanto puedas.',
    color: colores.precaucion,
  },
  CRITICO: {
    nombre: 'Crítico',
    texto: 'Tu despachador fue avisado. Detente en un lugar seguro.',
    color: colores.critico,
  },
};

export default function TarjetaEstado({ nivel }: { nivel: NivelAlerta }) {
  const n = NIVELES[nivel];
  return (
    <View style={[estilos.tarjeta, { borderColor: n.color }]}>
      <Text style={estilos.etiqueta}>Tu estado</Text>
      <Text style={[estilos.nivel, { color: n.color }]}>{n.nombre}</Text>
      <Text style={estilos.texto}>{n.texto}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: 16,
    borderWidth: 2,
    padding: 16,
    gap: 4,
  },
  etiqueta: { color: colores.textoSecundario, fontSize: 16 },
  nivel: { fontSize: 32, lineHeight: 40, fontWeight: '700' },
  texto: { color: colores.texto, fontSize: 18, lineHeight: 26 },
});
