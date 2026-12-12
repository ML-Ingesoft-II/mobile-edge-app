import { StyleSheet, View } from 'react-native';
import { Icon, Text } from 'react-native-paper';
import { DescripcionClima, Viaje } from '../api/viajes';
import { textoClima } from '../telemetria/calculos';
import { colores } from '../tema';

const ICONOS: Record<DescripcionClima, string> = {
  DESPEJADO: 'weather-sunny',
  PARCIALMENTE_NUBLADO: 'weather-partly-cloudy',
  NIEBLA: 'weather-fog',
  LLOVIZNA: 'weather-rainy',
  LLUVIA: 'weather-pouring',
  NIEVE: 'weather-snowy',
  CHUBASCOS: 'weather-pouring',
  TORMENTA: 'weather-lightning',
  DESCONOCIDO: 'thermometer',
};

// HU-26: clima de la última telemetría (descripción y °C), o "Clima no disponible"
export default function Clima({ viaje }: { viaje: Viaje | null }) {
  const clima = viaje?.ultimoClima ?? null;
  return (
    <View style={estilos.tarjeta}>
      <Text style={estilos.etiqueta}>Clima</Text>
      <View style={estilos.dato}>
        {clima && (
          <Icon source={ICONOS[clima.descripcion] ?? 'thermometer'} size={24} color={colores.texto} />
        )}
        <Text style={[estilos.valor, !clima && estilos.sinDato]}>{textoClima(clima)}</Text>
      </View>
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
  dato: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  valor: { color: colores.texto, fontSize: 18, lineHeight: 26, fontWeight: '600', flexShrink: 1 },
  sinDato: { color: colores.textoSecundario, fontWeight: '400' },
});
