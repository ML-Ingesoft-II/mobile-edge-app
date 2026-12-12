import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { leerFecha } from '../fechas';
import { colores } from '../tema';

// 2535 → "00:42:15"
export function tiempoTexto(segundos: number) {
  const s = Math.max(0, Math.floor(segundos));
  const dos = (n: number) => String(n).padStart(2, '0');
  return dos(Math.floor(s / 3600)) + ':' + dos(Math.floor(s / 60) % 60) + ':' + dos(s % 60);
}

// Tiempo en viaje. Tiene su propio reloj para no redibujar toda la pantalla cada segundo.
export default function Cronometro({ inicio }: { inicio: string }) {
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    const reloj = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(reloj);
  }, []);

  return (
    <Text style={estilos.tiempo}>{tiempoTexto((ahora - leerFecha(inicio).getTime()) / 1000)}</Text>
  );
}

const estilos = StyleSheet.create({
  tiempo: {
    color: colores.textoSecundario,
    fontSize: 20,
    lineHeight: 28,
    fontVariant: ['tabular-nums'],
  },
});
