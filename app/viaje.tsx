import { useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Dialog, HelperText, Portal, Snackbar, Text } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import BotonGrande from '../src/componentes/BotonGrande';
import Cronometro from '../src/componentes/Cronometro';
import EstadoPantalla from '../src/componentes/EstadoPantalla';
import SinCamara from '../src/componentes/SinCamara';
import VistaCamara from '../src/componentes/VistaCamara';
import VistaDetector, { hayDetector } from '../src/componentes/VistaDetector';
import TarjetaEstado from '../src/componentes/TarjetaEstado';
import Alarma from '../src/componentes/Alarma';
import AvisoRostro from '../src/componentes/AvisoRostro';
import EstadoTelemetria from '../src/componentes/EstadoTelemetria';
import Clima from '../src/componentes/Clima';
import { Viaje, finalizarViaje, obtenerViaje, registrarEvento } from '../src/api/viajes';
import { Deteccion, dispararAlarma, escucharDetecciones } from '../src/alarma/deteccion';
import { prepararSonido } from '../src/alarma/sonido';
import { useSesion } from '../src/contexto/SesionContexto';
import { useTelemetria } from '../src/telemetria/useTelemetria';
import { combinarTelemetria } from '../src/telemetria/combinar';
import { esErrorApi } from '../src/api/cliente';
import { mensajeDeError } from '../src/validaciones';
import { revisarPermisos } from '../src/permisos';
import { fechaParaBackend } from '../src/fechas';
import { colores } from '../src/tema';

const REINTENTO_CARGA_MS = 10_000;

// Pantalla 9: monitoreo activo
export default function PantallaViaje() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { usuario } = useSesion();
  const esFlota = !!usuario?.flotaId;
  const [viaje, setViaje] = useState<Viaje | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [finalizando, setFinalizando] = useState(false);
  const [error, setError] = useState('');
  const [errorCarga, setErrorCarga] = useState('');
  const [intento, setIntento] = useState(0);
  const [hayCamara, setHayCamara] = useState(true);
  // detección real con la cámara; si no existe o falla quedan los botones de simulación
  const [conDetector, setConDetector] = useState(hayDetector());
  const [aviso, setAviso] = useState('');
  const [alarma, setAlarma] = useState<Deteccion | null>(null);
  // momento desde el que no se ve el rostro (null si se ve bien)
  const [sinRostroDesde, setSinRostroDesde] = useState<Date | null>(null);
  const sinRostroRef = useRef<Date | null>(null);
  const alarmaActiva = useRef(false);
  // hora de la última respuesta de un evento, para reconocer telemetría atrasada
  const ultimoEvento = useRef(0);

  // Sin el viaje cargado no se envía telemetría. Si falla por la red o el servidor se
  // reintenta solo, para que el conductor no tenga que tocar el teléfono manejando.
  useEffect(() => {
    let cancelado = false;
    let espera: ReturnType<typeof setTimeout>;
    obtenerViaje(id)
      .then((v) => {
        if (cancelado) return;
        // si una alarma ya trajo el viaje, esa respuesta es más nueva
        setViaje((actual) => actual ?? v);
        setErrorCarga('');
      })
      .catch((e) => {
        if (cancelado) return;
        setErrorCarga(mensajeDeError(e, 'No se pudo cargar el viaje.'));
        if (esErrorApi(e) && (e.estado === 0 || e.estado >= 500)) {
          espera = setTimeout(() => setIntento((n) => n + 1), REINTENTO_CARGA_MS);
        }
      });
    return () => {
      cancelado = true;
      clearTimeout(espera);
    };
  }, [id, intento]);

  // el permiso se revisa al abrir y al volver a la app (por ejemplo, desde los ajustes)
  useEffect(() => {
    const revisar = () => revisarPermisos().then((p) => setHayCamara(p.camara));
    revisar();
    const escucha = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') revisar();
    });
    return () => escucha.remove();
  }, []);

  function reintentarCarga() {
    setErrorCarga('');
    setIntento((n) => n + 1);
  }

  // M4: la pantalla no se apaga y se envía la ubicación cada 10 s mientras el viaje
  // esté en curso.
  useKeepAwake();
  const telemetria = useTelemetria(id, viaje?.estado === 'EN_CURSO' && !finalizando);

  // la respuesta de /telemetria trae el nivel de alerta y el clima al día
  useEffect(() => {
    const nuevo = telemetria.viaje;
    if (!nuevo) return;
    setViaje((v) => combinarTelemetria(v, nuevo, telemetria.inicioEnvio, ultimoEvento.current));
  }, [telemetria.viaje]);

  function actualizarPorEvento(v: Viaje) {
    ultimoEvento.current = Date.now();
    setViaje(v);
  }

  // el sonido se carga desde ya para que la alarma arranque de inmediato
  useEffect(() => {
    prepararSonido();
  }, []);

  // Todas las detecciones (simuladas o del modelo) llegan por aquí
  useEffect(() => {
    return escucharDetecciones((d) => {
      if (d.tipo === 'MICROSUENO' && !alarmaActiva.current) {
        alarmaActiva.current = true;
        setAlarma(d);
      } else if (d.tipo === 'ROSTRO_NO_VISIBLE' && !sinRostroRef.current) {
        // el detector avisa cuando ya pasaron unos segundos sin rostro
        const inicio = new Date(d.fecha.getTime() - d.duracionSegundos * 1000);
        sinRostroRef.current = inicio;
        setSinRostroDesde(inicio);
      } else if (d.tipo === 'ROSTRO_VISIBLE' && sinRostroRef.current) {
        rostroDeVuelta(sinRostroRef.current);
      }
    });
  }, [id]);

  // HU-14: cuando el rostro vuelve se registra el evento con su duración
  async function rostroDeVuelta(inicio: Date) {
    sinRostroRef.current = null;
    setSinRostroDesde(null);
    const segundos = Math.round((Date.now() - inicio.getTime()) / 100) / 10;
    try {
      const v = await registrarEvento(id, {
        tipoEvento: 'ROSTRO_NO_VISIBLE',
        fechaHoraDeteccion: fechaParaBackend(inicio),
        duracionSegundos: Math.max(5, segundos),
      });
      actualizarPorEvento(v);
    } catch {
      setAviso('No se pudo registrar el evento en el servidor.');
    }
  }

  // HU-10: si el servidor no responde, el viaje sigue activo
  async function finalizar() {
    setConfirmando(false);
    setFinalizando(true);
    setError('');
    try {
      await finalizarViaje(id);
      router.replace({ pathname: '/resumen', params: { id } });
    } catch (e) {
      if (esErrorApi(e) && e.estado === 403) setError(mensajeDeError(e));
      else setError('No se pudo finalizar el viaje. Intenta de nuevo');
    } finally {
      setFinalizando(false);
    }
  }

  return (
    <SafeAreaView style={estilos.fondo}>
      {/* lo de arriba se desplaza; "Finalizar viaje" queda fijo abajo */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={estilos.contenido}>
        <View style={estilos.encabezado}>
          <Text style={estilos.titulo}>Viaje en curso</Text>
          {viaje && <Cronometro inicio={viaje.fechaInicio} />}
        </View>
        {!hayCamara && <SinCamara onPermitida={() => setHayCamara(true)} />}
        {hayCamara && conDetector && (
          <VistaDetector alto={220} onFalla={() => setConDetector(false)} />
        )}
        {hayCamara && !conDetector && <VistaCamara alto={220} />}
        {hayCamara && sinRostroDesde && <AvisoRostro simulado={!conDetector} />}
        {!viaje && !errorCarga && <EstadoPantalla tipo="cargando" />}
        {!viaje && !!errorCarga && (
          <EstadoPantalla tipo="error" texto={errorCarga} onReintentar={reintentarCarga} />
        )}
        {viaje && (
          <>
            {hayCamara && !sinRostroDesde && <TarjetaEstado nivel={viaje.nivelAlerta} esFlota={esFlota} />}
            <EstadoTelemetria ultimoEnvio={telemetria.ultimoEnvio} error={telemetria.error} />
            <Clima viaje={viaje} />
          </>
        )}

        {/* Simulación para iPhone, Expo Go o si falla el detector */}
        {hayCamara && !conDetector && (
          <View style={estilos.simulacion}>
            <Button compact mode="text" onPress={() => dispararAlarma('MICROSUENO', 1.8)}>
              Simular microsueño
            </Button>
            <Button compact mode="text" onPress={() => dispararAlarma('ROSTRO_NO_VISIBLE', 5)}>
              Simular rostro no visible
            </Button>
          </View>
        )}
      </ScrollView>

      <HelperText type="error" visible={!!error}>
        {error}
      </HelperText>
      <BotonGrande
        texto="Finalizar viaje"
        secundario
        cargando={finalizando}
        onPress={() => setConfirmando(true)}
      />

      {alarma && (
        <Alarma
          viajeId={id}
          esFlota={esFlota}
          deteccion={alarma}
          onViajeActualizado={actualizarPorEvento}
          onError={setAviso}
          onCerrar={() => {
            alarmaActiva.current = false;
            setAlarma(null);
          }}
        />
      )}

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
      <Snackbar visible={!!aviso} onDismiss={() => setAviso('')} duration={4000}>
        {aviso}
      </Snackbar>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondo, padding: 24, gap: 12 },
  contenido: { gap: 12, paddingBottom: 12 },
  encabezado: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titulo: { color: colores.texto, fontSize: 24, lineHeight: 32, fontWeight: '700' },
  simulacion: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' },
});
