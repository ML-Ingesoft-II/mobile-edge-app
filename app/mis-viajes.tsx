import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Icon, Text, TouchableRipple } from 'react-native-paper';
import { router } from 'expo-router';
import EstadoPantalla from '../src/componentes/EstadoPantalla';
import PantallaFormulario from '../src/componentes/PantallaFormulario';
import { Viaje, listarViajes } from '../src/api/viajes';
import { duracionTexto, fechaCorta, horaCorta } from '../src/fechas';
import { mensajeDeError } from '../src/validaciones';
import { colores } from '../src/tema';

// Mis viajes (HU-25). No tiene pantalla en el mockup; usa el mismo estilo del menú.
export default function MisViajes() {
  const [viajes, setViajes] = useState<Viaje[]>([]);
  // próxima página por pedir; null cuando ya no hay más
  const [siguiente, setSiguiente] = useState<number | null>(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    cargar(0);
  }, []);

  async function cargar(pagina: number) {
    setCargando(true);
    setError('');
    try {
      const r = await listarViajes(pagina);
      setViajes((anteriores) => (pagina === 0 ? r.contenido : [...anteriores, ...r.contenido]));
      setSiguiente(pagina + 1 < r.totalPaginas ? pagina + 1 : null);
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudieron cargar tus viajes.'));
    } finally {
      setCargando(false);
    }
  }

  const vacio = !cargando && !error && viajes.length === 0;

  return (
    <PantallaFormulario titulo="Mis viajes" conVolver>
      {viajes.map((v) => (
        <FilaViaje key={v.id} viaje={v} />
      ))}
      {cargando && <EstadoPantalla tipo="cargando" />}
      {!!error && (
        <EstadoPantalla tipo="error" texto={error} onReintentar={() => cargar(siguiente ?? 0)} />
      )}
      {vacio && (
        <>
          <EstadoPantalla tipo="vacio" texto="Todavía no has hecho viajes. ¡Inicia el primero!" />
          <Button mode="contained" onPress={() => router.dismissTo('/inicio')}>
            Ir a iniciar viaje
          </Button>
        </>
      )}
      {!cargando && !error && siguiente !== null && (
        <Button mode="outlined" onPress={() => cargar(siguiente)}>
          Ver más viajes
        </Button>
      )}
    </PantallaFormulario>
  );
}

function FilaViaje({ viaje }: { viaje: Viaje }) {
  const alertas = viaje.resumen.microsuenos + viaje.resumen.rostroNoVisible;
  return (
    <TouchableRipple
      borderless
      style={estilos.fila}
      accessibilityRole="button"
      onPress={() =>
        router.push({ pathname: '/resumen', params: { id: viaje.id, desde: 'mis-viajes' } })
      }
    >
      <View style={estilos.contenido}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={estilos.fecha}>
            {fechaCorta(viaje.fechaInicio)}, {horaCorta(viaje.fechaInicio)}
          </Text>
          <Text style={estilos.detalle}>
            {duracionTexto(viaje.resumen.duracionMinutos)} · {textoAlertas(alertas)}
          </Text>
        </View>
        <Icon source="chevron-right" size={24} color={colores.textoSecundario} />
      </View>
    </TouchableRipple>
  );
}

function textoAlertas(n: number) {
  if (n === 0) return 'Sin alertas';
  return n === 1 ? '1 alerta' : n + ' alertas';
}

const estilos = StyleSheet.create({
  fila: { backgroundColor: colores.superficie, borderRadius: 16 },
  contenido: { flexDirection: 'row', alignItems: 'center', padding: 16, minHeight: 64 },
  fecha: { color: colores.texto, fontSize: 18, lineHeight: 24, fontWeight: '700' },
  detalle: { color: colores.textoSecundario, fontSize: 16, lineHeight: 22 },
});
