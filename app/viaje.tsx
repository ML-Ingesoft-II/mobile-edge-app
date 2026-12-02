import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Dialog, HelperText, Portal, Text } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import BotonGrande from '../src/componentes/BotonGrande';
import VistaCamara from '../src/componentes/VistaCamara';
import TarjetaEstado from '../src/componentes/TarjetaEstado';
import { Viaje, finalizarViaje, obtenerViaje } from '../src/api/viajes';
import { colores } from '../src/tema';

// Pantalla 9: monitoreo activo
export default function PantallaViaje() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [viaje, setViaje] = useState<Viaje | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [finalizando, setFinalizando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    obtenerViaje(id).then(setViaje).catch(() => setError('No se pudo cargar el viaje.'));
  }, [id]);

  // HU-10: si el servidor no responde, el viaje sigue activo
  async function finalizar() {
    setConfirmando(false);
    setFinalizando(true);
    setError('');
    try {
      await finalizarViaje(id);
      router.replace({ pathname: '/resumen', params: { id } });
    } catch {
      setError('No se pudo finalizar el viaje. Intenta de nuevo');
    } finally {
      setFinalizando(false);
    }
  }

  if (!viaje && !error) {
    return (
      <View style={[estilos.fondo, { justifyContent: 'center' }]}>
        <ActivityIndicator color={colores.primarioTexto} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={estilos.fondo}>
      <Text style={estilos.titulo}>Viaje en curso</Text>
      <VistaCamara alto={260} />
      {viaje && <TarjetaEstado nivel={viaje.nivelAlerta} />}
      {/* M4 (telemetría): aquí van "Ubicación enviada hace X s" y el clima */}

      <View style={{ flex: 1 }} />
      <HelperText type="error" visible={!!error}>
        {error}
      </HelperText>
      <BotonGrande
        texto="Finalizar viaje"
        secundario
        cargando={finalizando}
        onPress={() => setConfirmando(true)}
      />

      <Portal>
        <Dialog visible={confirmando} onDismiss={() => setConfirmando(false)}>
          <Dialog.Title>¿Finalizar el viaje?</Dialog.Title>
          <Dialog.Content>
            <Text>El monitoreo se detendrá y verás el resumen del viaje.</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setConfirmando(false)}>Seguir manejando</Button>
            <Button onPress={finalizar}>Finalizar viaje</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondo, padding: 24, gap: 12 },
  titulo: { color: colores.texto, fontSize: 24, lineHeight: 32, fontWeight: '700' },
});
