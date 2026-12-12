import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { Viaje } from '../api/viajes';
import { textoClima } from '../telemetria/calculos';
import { colores } from '../tema';

// HU-26: clima de la última telemetría (descripción y °C), o "Clima no disponible"
export default function Clima({ viaje }: { viaje: Viaje | null }) {
  const clima = viaje?.ultimoClima ?? null;
  return (
    <View style={estilos.tarjeta}>
      <Text style={estilos.etiqueta}>Clima</Text>
      <Text style={[estilos.valor, !clima && estilos.sinDato]}>{textoClima(clima)}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  etiqueta: { color: colores.textoSecundario, fontSize: 16 },
  valor: { color: colores.texto, fontSize: 18, lineHeight: 26, fontWeight: '600', flexShrink: 1 },
  sinDato: { color: colores.textoSecundario, fontWeight: '400' },
});
