import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { segundosDesde, textoUltimoEnvio } from '../telemetria/calculos';
import { colores } from '../tema';

type Props = { ultimoEnvio: Date | null; error: string | null };

// HU-18: "Ubicación enviada hace X s". Tiene su propio reloj de 1 s para que solo se
// redibuje este texto y no toda la pantalla del viaje (con la cámara).
export default function EstadoTelemetria({ ultimoEnvio, error }: Props) {
  const [ahora, setAhora] = useState(() => new Date());

  useEffect(() => {
    const reloj = setInterval(() => setAhora(new Date()), 1000);
    return () => clearInterval(reloj);
  }, []);

  const color = error ? colores.precaucion : ultimoEnvio ? colores.normal : colores.sinSenal;

  return (
    <View style={estilos.fila}>
      <View style={[estilos.punto, { backgroundColor: color }]} />
      <Text style={estilos.texto}>
        {textoUltimoEnvio(segundosDesde(ultimoEnvio, ahora))}
        {error ? ' · ' + error : ''}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  punto: { width: 10, height: 10, borderRadius: 5 },
  texto: { color: colores.textoSecundario, fontSize: 16, lineHeight: 22, flexShrink: 1 },
});
