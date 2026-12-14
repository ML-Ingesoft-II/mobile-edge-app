import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Text } from 'react-native-paper';
import { dispararAlarma } from '../alarma/deteccion';
import { sonarAviso } from '../alarma/sonido';
import { colores } from '../tema';

// Pantalla 10: aviso cuando la cámara no ve el rostro (HU-14).
// Se cierra solo cuando llega la detección ROSTRO_VISIBLE.
export default function AvisoRostro({ simulado = true }: { simulado?: boolean }) {
  useEffect(() => {
    sonarAviso();
  }, []);

  return (
    <View style={estilos.caja}>
      <Text style={estilos.titulo}>No puedo ver tu rostro</Text>
      <Text style={estilos.texto}>Acomoda el teléfono para que tu cara quede dentro del óvalo.</Text>
      <View style={estilos.fila}>
        <ActivityIndicator size="small" color={colores.precaucion} />
        <Text style={estilos.buscando}>Buscando tu rostro...</Text>
      </View>
      {/* Sin el detector, el regreso del rostro también se simula */}
      {simulado && (
        <Button mode="outlined" onPress={() => dispararAlarma('ROSTRO_VISIBLE')}>
          Simular: rostro de vuelta
        </Button>
      )}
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
  },
  titulo: { color: colores.precaucion, fontSize: 24, lineHeight: 32, fontWeight: '700' },
  texto: { color: colores.texto, fontSize: 18, lineHeight: 26 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buscando: { color: colores.textoSecundario, fontSize: 16 },
});
