import { useEffect, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { router } from 'expo-router';
import PantallaFormulario from '../src/componentes/PantallaFormulario';
import BotonGrande from '../src/componentes/BotonGrande';
import { pedirCamara, pedirUbicacion, revisarPermisos } from '../src/permisos';
import { colores } from '../src/tema';

type Estado = 'pendiente' | 'permitido' | 'negado' | 'ajustes';

// Pantalla 6: permisos de cámara y ubicación (HU-07)
export default function PantallaPermisos() {
  const [camara, setCamara] = useState<Estado>('pendiente');
  const [ubicacion, setUbicacion] = useState<Estado>('pendiente');

  useEffect(() => {
    revisarPermisos().then((p) => {
      if (p.camara) setCamara('permitido');
      if (p.ubicacion) setUbicacion('permitido');
    });
  }, []);

  async function permitirCamara() {
    const r = await pedirCamara();
    setCamara(r.concedido ? 'permitido' : r.puedePreguntar ? 'negado' : 'ajustes');
  }

  async function permitirUbicacion() {
    const r = await pedirUbicacion();
    setUbicacion(r.concedido ? 'permitido' : r.puedePreguntar ? 'negado' : 'ajustes');
  }

  return (
    <PantallaFormulario
      titulo="Permisos necesarios"
      subtitulo="Tire los usa solo durante tus viajes."
      conVolver
    >
      <TarjetaPermiso
        titulo="Cámara"
        texto="Para detectar si cierras los ojos. Las imágenes no salen de tu teléfono."
        boton="Permitir cámara"
        estado={camara}
        onPermitir={permitirCamara}
      />
      <TarjetaPermiso
        titulo="Ubicación"
        texto="Para que tu empresa sepa dónde estás si se activa una alerta."
        boton="Permitir ubicación"
        estado={ubicacion}
        onPermitir={permitirUbicacion}
      />
      {camara !== 'permitido' && camara !== 'pendiente' && (
        <Text style={estilos.aviso}>
          Sin la cámara no hay monitoreo y no puedes iniciar un viaje.
        </Text>
      )}
      <View style={{ flex: 1 }} />
      <BotonGrande
        texto="Continuar"
        deshabilitado={camara !== 'permitido'}
        onPress={() => router.back()}
      />
    </PantallaFormulario>
  );
}

type PropsTarjeta = {
  titulo: string;
  texto: string;
  boton: string;
  estado: Estado;
  onPermitir: () => void;
};

function TarjetaPermiso({ titulo, texto, boton, estado, onPermitir }: PropsTarjeta) {
  return (
    <View style={estilos.tarjeta}>
      <View style={estilos.fila}>
        <Text style={estilos.tituloTarjeta}>{titulo}</Text>
        {estado === 'permitido' && <Text style={estilos.permitida}>Permitida</Text>}
      </View>
      <Text style={estilos.texto}>{texto}</Text>
      {estado === 'ajustes' && (
        <Button mode="outlined" onPress={() => Linking.openSettings()}>
          Abrir ajustes
        </Button>
      )}
      {(estado === 'pendiente' || estado === 'negado') && (
        <Button mode="contained-tonal" onPress={onPermitir}>
          {boton}
        </Button>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { backgroundColor: colores.superficie, borderRadius: 16, padding: 16, gap: 8 },
  fila: { flexDirection: 'row', justifyContent: 'space-between' },
  tituloTarjeta: { color: colores.texto, fontSize: 18, fontWeight: '700' },
  permitida: { color: colores.normal, fontSize: 16, fontWeight: '700' },
  texto: { color: colores.textoSecundario, fontSize: 16, lineHeight: 24 },
  aviso: { color: colores.precaucion, fontSize: 16, lineHeight: 24 },
});
