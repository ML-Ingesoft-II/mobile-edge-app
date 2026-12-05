import { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { Deteccion } from '../alarma/deteccion';
import { detenerSonido, intensificarAlarma, sonarAlarma } from '../alarma/sonido';
import { Viaje, confirmarAlerta, registrarEvento } from '../api/viajes';
import { fechaParaBackend } from '../fechas';
import { ubicacionRapida } from '../permisos';
import { colores } from '../tema';

const SEGUNDOS_PARA_RESPONDER = 5;

type Props = {
  viajeId: string;
  esFlota: boolean;
  deteccion: Deteccion;
  onViajeActualizado: (viaje: Viaje) => void;
  onError: (mensaje: string) => void;
  onCerrar: () => void;
};

// Pantalla 12: alarma de microsueño (HU-15 y HU-16)
export default function Alarma({ viajeId, esFlota, deteccion, onViajeActualizado, onError, onCerrar }: Props) {
  const [restantes, setRestantes] = useState(SEGUNDOS_PARA_RESPONDER);
  const [escalada, setEscalada] = useState(false);
  // petición del evento sin respuesta; "Estoy bien" espera a que termine
  const envioEscalada = useRef<Promise<unknown> | null>(null);
  const respondio = useRef(false);

  useEffect(() => {
    sonarAlarma();
    const reloj = setInterval(() => {
      const pasados = (Date.now() - deteccion.fecha.getTime()) / 1000;
      const quedan = Math.max(0, Math.ceil(SEGUNDOS_PARA_RESPONDER - pasados));
      setRestantes(quedan);
      if (quedan === 0 && !envioEscalada.current && !respondio.current) escalar();
    }, 250);
    return () => {
      clearInterval(reloj);
      detenerSonido();
    };
  }, []);

  async function datosBase() {
    const posicion = await ubicacionRapida();
    return {
      tipoEvento: 'MICROSUENO' as const,
      fechaHoraDeteccion: fechaParaBackend(deteccion.fecha),
      duracionSegundos: Math.max(1.5, deteccion.duracionSegundos),
      latitud: posicion?.latitud,
      longitud: posicion?.longitud,
    };
  }

  // Pasaron 5 s sin respuesta: se avisa al backend (el viaje pasa a CRITICO)
  function escalar() {
    setEscalada(true);
    intensificarAlarma();
    envioEscalada.current = datosBase()
      .then((datos) => registrarEvento(viajeId, { ...datos, respondio: false }))
      .then(onViajeActualizado)
      .catch(() => onError('No se pudo enviar la alerta al servidor.'));
  }

  async function estoyBien() {
    respondio.current = true;
    detenerSonido();
    onCerrar();
    const segundos = Math.round(((Date.now() - deteccion.fecha.getTime()) / 1000) * 10) / 10;
    try {
      if (envioEscalada.current) {
        await envioEscalada.current;
        onViajeActualizado(await confirmarAlerta(viajeId, segundos));
      } else {
        const datos = await datosBase();
        const viaje = await registrarEvento(viajeId, {
          ...datos,
          respondio: true,
          tiempoRespuestaSegundos: Math.min(segundos, SEGUNDOS_PARA_RESPONDER),
        });
        onViajeActualizado(viaje);
      }
    } catch {
      onError('No se pudo registrar tu respuesta en el servidor.');
    }
  }

  let aviso = 'Toca "Estoy bien" para detener la alarma.';
  if (esFlota) {
    aviso = escalada
      ? 'Avisamos a tu despachador.'
      : 'Avisaremos a tu despachador en ' + restantes + ' s';
  }

  return (
    <Modal visible animationType="none" statusBarTranslucent>
      <View style={estilos.fondo}>
        <Text style={estilos.titulo}>¡Despierta!</Text>
        <Text style={estilos.texto}>Detectamos señales de microsueño.</Text>
        <Text style={estilos.contador}>{aviso}</Text>
        <Button
          mode="contained"
          onPress={estoyBien}
          buttonColor="#FFFFFF"
          textColor={colores.critico}
          contentStyle={estilos.botonContenido}
          labelStyle={estilos.botonTexto}
          style={estilos.boton}
          accessibilityLabel="Estoy bien"
        >
          Estoy bien
        </Button>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fondo: {
    flex: 1,
    backgroundColor: colores.critico,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 16,
  },
  titulo: { color: '#FFFFFF', fontSize: 40, lineHeight: 44, fontWeight: '700' },
  texto: { color: '#FFFFFF', fontSize: 20, lineHeight: 28, textAlign: 'center' },
  contador: { color: '#FFFFFF', fontSize: 20, lineHeight: 28, fontWeight: '700', textAlign: 'center' },
  boton: { alignSelf: 'stretch', borderRadius: 16, marginTop: 24 },
  botonContenido: { height: 96 },
  botonTexto: { fontSize: 24, lineHeight: 32, fontWeight: '700' },
});
