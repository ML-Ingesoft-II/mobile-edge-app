import { MD3DarkTheme } from 'react-native-paper';

// Colores del sistema de diseño Tire (mockup de la app)
export const colores = {
  fondo: '#0F1729',
  superficie: '#1D283A',
  borde: '#334155',
  texto: '#F1F5F9',
  textoSecundario: '#94A3B8',
  primario: '#2563EB',
  primarioTexto: '#60A5FA',
  normal: '#22C55E',
  precaucion: '#F59E0B',
  sinSenal: '#94A3B8',
  // el rojo solo se usa para el estado crítico
  critico: '#DC2626',
  criticoTexto: '#F87171',
};

// Tamaño mínimo de los botones importantes (RNF-05)
export const botonMinimo = 64;

export const tema = {
  ...MD3DarkTheme,
  roundness: 3,
  colors: {
    ...MD3DarkTheme.colors,
    primary: colores.primario,
    onPrimary: '#FFFFFF',
    background: colores.fondo,
    surface: colores.superficie,
    surfaceVariant: colores.superficie,
    onSurface: colores.texto,
    onSurfaceVariant: colores.textoSecundario,
    outline: colores.borde,
    error: colores.criticoTexto,
  },
};
