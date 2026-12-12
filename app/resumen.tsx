import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import BotonGrande from '../src/componentes/BotonGrande';
import EstadoPantalla from '../src/componentes/EstadoPantalla';
import { Evento, Viaje, obtenerViaje } from '../src/api/viajes';
import { duracionTexto, fechaCorta, horaCorta } from '../src/fechas';
import { mensajeDeError } from '../src/validaciones';
import { colores } from '../src/tema';

// Pantalla 13: resumen del viaje (HU-10)
export default function Resumen() {
  // desde = 'mis-viajes' cuando se abre como detalle de la lista (HU-25)
  const { id, desde } = useLocalSearchParams<{ id: string; desde?: string }>();
  const esDetalle = desde === 'mis-viajes';
  const [viaje, setViaje] = useState<Viaje | null>(null);
  const [error, setError] = useState('');

  useEffect(cargar, [id]);

  function cargar() {
    setError('');
    obtenerViaje(id)
      .then(setViaje)
      .catch((e) => setError(mensajeDeError(e, 'No se pudo cargar el resumen.')));
  }

  return (
    <SafeAreaView style={estilos.fondo}>
      <ScrollView contentContainerStyle={estilos.contenido}>
        <Text style={estilos.titulo}>Viaje finalizado</Text>
        {!viaje && !error && <EstadoPantalla tipo="cargando" />}
        {!!error && <EstadoPantalla tipo="error" texto={error} onReintentar={cargar} />}

        {viaje && (
          <>
            <Text style={estilos.subtitulo}>
              {fechaCorta(viaje.fechaInicio)}, {horaCorta(viaje.fechaInicio)}
              {viaje.fechaFin ? ' a ' + horaCorta(viaje.fechaFin) : ''}
            </Text>
            <View style={estilos.fila}>
              <Dato titulo="Duración" valor={duracionTexto(viaje.resumen.duracionMinutos)} />
            </View>
            <View style={estilos.fila}>
              <Dato titulo="Microsueños" valor={String(viaje.resumen.microsuenos)} />
              <Dato titulo="Sin rostro" valor={String(viaje.resumen.rostroNoVisible)} />
            </View>

            <Text style={estilos.seccion}>Eventos del viaje</Text>
            {(viaje.eventos ?? []).length === 0 && (
              <EstadoPantalla tipo="vacio" texto="No hubo eventos en este viaje." />
            )}
            {(viaje.eventos ?? []).map((e) => (
              <FilaEvento key={e.id} evento={e} />
            ))}
          </>
        )}
      </ScrollView>
      <BotonGrande
        texto={esDetalle ? 'Volver a mis viajes' : 'Volver al inicio'}
        onPress={() => (esDetalle ? router.back() : router.replace('/inicio'))}
      />
    </SafeAreaView>
  );
}

function Dato({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <View style={estilos.dato}>
      <Text style={estilos.datoTitulo}>{titulo}</Text>
      <Text style={estilos.datoValor}>{valor}</Text>
    </View>
  );
}

function FilaEvento({ evento }: { evento: Evento }) {
  const esMicrosueno = evento.tipoEvento === 'MICROSUENO';
  let detalle = 'Durante ' + Math.round(evento.duracionSegundos) + ' s';
  if (esMicrosueno) {
    const s = evento.respuesta?.segundos;
    detalle = evento.confirmado && s != null ? 'Respondiste en ' + Math.round(s) + ' s' : 'Sin respuesta';
  }
  return (
    <View style={estilos.evento}>
      <Text style={estilos.eventoHora}>{horaCorta(evento.fechaHora)}</Text>
      <View style={{ flex: 1 }}>
        <Text style={estilos.eventoTipo}>{esMicrosueno ? 'Microsueño' : 'Rostro no visible'}</Text>
        <Text style={estilos.eventoDetalle}>{detalle}</Text>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondo, padding: 24 },
  contenido: { gap: 12, paddingBottom: 16 },
  titulo: { color: colores.texto, fontSize: 24, lineHeight: 32, fontWeight: '700' },
  subtitulo: { color: colores.textoSecundario, fontSize: 16 },
  fila: { flexDirection: 'row', gap: 12 },
  dato: { flex: 1, backgroundColor: colores.superficie, borderRadius: 16, padding: 16 },
  datoTitulo: { color: colores.textoSecundario, fontSize: 16 },
  datoValor: { color: colores.texto, fontSize: 24, lineHeight: 32, fontWeight: '700' },
  seccion: { color: colores.texto, fontSize: 18, fontWeight: '700', marginTop: 8 },
  evento: { flexDirection: 'row', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderColor: colores.borde },
  eventoHora: { color: colores.textoSecundario, fontSize: 16, width: 90 },
  eventoTipo: { color: colores.texto, fontSize: 16, fontWeight: '700' },
  eventoDetalle: { color: colores.textoSecundario, fontSize: 16 },
});
