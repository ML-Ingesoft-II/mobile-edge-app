import { ComponentType, useRef, useState } from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
import { Text } from 'react-native-paper';
import { requireNativeView, requireOptionalNativeModule } from 'expo';
import { dispararAlarma } from '../alarma/deteccion';
import { UMBRAL_EAR, crearDetector } from '../deteccion/detector';
import { ear } from '../deteccion/ear';
import { colores } from '../tema';

type Cuadro = { segundos: number; puntos: number[] | null };
type PropsNativas = ViewProps & {
  onPuntos: (e: { nativeEvent: Cuadro }) => void;
  onFalla: () => void;
};

// El módulo está en modules/detector-ojos y solo existe en el APK de Android.
// En iPhone y en Expo Go se usan la cámara normal y los botones de simulación.
const VistaOjos: ComponentType<PropsNativas> | null = requireOptionalNativeModule('DetectorOjos')
  ? requireNativeView<PropsNativas>('DetectorOjos')
  : null;

const TEXTO_CADA_S = 0.3;

export function hayDetector() {
  return VistaOjos !== null;
}

// Cámara del viaje con la detección real: los microsueños y la ausencia del rostro
// entran por dispararAlarma(), igual que las simulaciones.
export default function VistaDetector({ alto, onFalla }: { alto: number; onFalla: () => void }) {
  const [estado, setEstado] = useState('Preparando la detección...');
  const procesar = useRef(crearDetector()).current;
  const ultimoTexto = useRef(0);
  const rostroVisto = useRef(false);

  function recibir({ segundos, puntos }: Cuadro) {
    const apertura = puntos ? ear(puntos) : null;
    if (apertura !== null && !rostroVisto.current) {
      // si había un aviso de rostro de antes de abrir la cámara, se cierra
      rostroVisto.current = true;
      dispararAlarma('ROSTRO_VISIBLE');
    }
    procesar(segundos, apertura).forEach((e) => dispararAlarma(e.tipo, e.duracion));

    if (segundos - ultimoTexto.current < TEXTO_CADA_S) return;
    ultimoTexto.current = segundos;
    if (apertura === null) setEstado('Buscando tu rostro...');
    else setEstado(`Ojos ${apertura < UMBRAL_EAR ? 'cerrados' : 'abiertos'} (${apertura.toFixed(2)})`);
  }

  if (!VistaOjos) return null;
  return (
    <View style={[estilos.marco, { height: alto }]}>
      <VistaOjos
        style={StyleSheet.absoluteFill}
        onPuntos={(e) => recibir(e.nativeEvent)}
        onFalla={onFalla}
      />
      <View style={estilos.ovalo} pointerEvents="none" />
      <Text style={estilos.estado}>{estado}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  marco: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ovalo: {
    width: '55%',
    height: '75%',
    borderRadius: 999,
    borderWidth: 3,
    borderColor: colores.primarioTexto,
    borderStyle: 'dashed',
  },
  estado: {
    position: 'absolute',
    bottom: 8,
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(15, 23, 41, 0.75)',
    color: colores.texto,
    fontSize: 14,
  },
});
