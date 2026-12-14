import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Dialog, HelperText, IconButton, Portal, Text } from 'react-native-paper';
import { router, useFocusEffect } from 'expo-router';
import BotonGrande from '../src/componentes/BotonGrande';
import EstadoPantalla from '../src/componentes/EstadoPantalla';
import VistaCamara from '../src/componentes/VistaCamara';
import { iniciarViaje, obtenerViajeActivo } from '../src/api/viajes';
import { esErrorApi } from '../src/api/cliente';
import { Permisos, revisarPermisos, ubicacionActual } from '../src/permisos';
import { hayCanal } from '../src/alarma/canal';
import { mensajeDeError } from '../src/validaciones';
import { colores } from '../src/tema';

// Pantalla 7: iniciar viaje (HU-09). Es la pantalla de inicio del conductor.
export default function Inicio() {
  const [permisos, setPermisos] = useState<Permisos | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [revisando, setRevisando] = useState(true);
  const [errorViaje, setErrorViaje] = useState('');
  const [viajeEnCurso, setViajeEnCurso] = useState<string | null>(null);

  // cada vez que se vuelve a esta pantalla: permisos y viaje activo
  useFocusEffect(
    useCallback(() => {
      revisarPermisos().then(setPermisos);
      buscarViajeActivo();
    }, [])
  );

  function buscarViajeActivo() {
    setRevisando(true);
    setErrorViaje('');
    obtenerViajeActivo()
      .then((viaje) => {
        // si la app se cerró en medio de un viaje, se retoma el monitoreo
        if (viaje) router.replace({ pathname: '/viaje', params: { id: viaje.id } });
      })
      .catch((e) => setErrorViaje(mensajeDeError(e, 'No se pudo revisar si tienes un viaje en curso.')))
      .finally(() => setRevisando(false));
  }

  async function iniciar() {
    if (!permisos?.camara) {
      router.push('/permisos');
      return;
    }
    setError('');
    setCargando(true);
    try {
      const posicion = permisos.ubicacion ? await ubicacionActual() : null;
      const viaje = await iniciarViaje(posicion?.latitud ?? null, posicion?.longitud ?? null);
      router.replace({ pathname: '/viaje', params: { id: viaje.id } });
    } catch (e) {
      if (esErrorApi(e) && e.estado === 409 && e.datos?.viajeId) setViajeEnCurso(e.datos.viajeId);
      else setError(mensajeDeError(e, 'No se pudo iniciar el viaje. Intenta de nuevo.'));
    } finally {
      setCargando(false);
    }
  }

  const listo = !!permisos?.camara;

  return (
    <SafeAreaView style={estilos.fondo}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={estilos.contenido}>
        <View style={estilos.encabezado}>
          <Text style={estilos.titulo}>Iniciar viaje</Text>
          <IconButton
            icon="menu"
            iconColor={colores.texto}
            onPress={() => router.push('/menu')}
            accessibilityLabel="Menú"
          />
        </View>
        <Text style={estilos.texto}>Acomoda el teléfono para que tu cara quede dentro del óvalo.</Text>

        <VistaCamara alto={340} activa={listo} />

        <View style={estilos.chips}>
          <Chip texto="Cámara" ok={!!permisos?.camara} />
          <Chip texto="Ubicación" ok={!!permisos?.ubicacion} />
        </View>
        {/* sin el canal de alarma, con el volumen multimedia en cero solo vibra */}
        {!hayCanal() && (
          <Text style={estilos.volumen}>
            Sube el volumen: la alarma usa el volumen multimedia.
          </Text>
        )}
        {permisos && (!permisos.camara || !permisos.ubicacion) && (
          <Button onPress={() => router.push('/permisos')}>Revisar permisos</Button>
        )}
        {!!errorViaje && (
          <EstadoPantalla tipo="error" texto={errorViaje} onReintentar={buscarViajeActivo} />
        )}
      </ScrollView>

      <HelperText type="error" visible={!!error}>
        {error}
      </HelperText>
      <BotonGrande texto="Iniciar viaje" onPress={iniciar} cargando={cargando || revisando} />

      <Portal>
        <Dialog visible={!!viajeEnCurso} onDismiss={() => setViajeEnCurso(null)}>
          <Dialog.Title>Ya tienes un viaje en curso</Dialog.Title>
          <Dialog.Content>
            <Text>No se creó un viaje nuevo. Puedes volver al que está en curso.</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setViajeEnCurso(null)}>Cancelar</Button>
            <Button
              onPress={() => router.replace({ pathname: '/viaje', params: { id: viajeEnCurso! } })}
            >
              Volver al viaje
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
}

function Chip({ texto, ok }: { texto: string; ok: boolean }) {
  return (
    <View style={[estilos.chip, { borderColor: ok ? colores.normal : colores.borde }]}>
      <Text style={{ color: ok ? colores.normal : colores.textoSecundario }}>
        {ok ? '✓ ' : ''}
        {texto}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondo, padding: 24, gap: 12 },
  contenido: { gap: 12, paddingBottom: 12 },
  encabezado: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titulo: { color: colores.texto, fontSize: 24, lineHeight: 32, fontWeight: '700' },
  texto: { color: colores.textoSecundario, fontSize: 16, lineHeight: 24 },
  volumen: { color: colores.textoSecundario, fontSize: 16, lineHeight: 24, textAlign: 'center' },
  chips: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
});
