import { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconButton, Text } from 'react-native-paper';
import { router } from 'expo-router';
import { colores } from '../tema';

type Props = {
  titulo: string;
  subtitulo?: ReactNode;
  conVolver?: boolean;
  children: ReactNode;
};

// Marco común de las pantallas con formulario (pantallas 2 a 5)
export default function PantallaFormulario({ titulo, subtitulo, conVolver, children }: Props) {
  return (
    <SafeAreaView style={estilos.fondo}>
      <KeyboardAvoidingView
        style={estilos.fondo}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
          {conVolver && (
            <IconButton
              icon="arrow-left"
              iconColor={colores.texto}
              onPress={() => router.back()}
              style={estilos.volver}
              accessibilityLabel="Volver"
            />
          )}
          <Text style={estilos.titulo}>{titulo}</Text>
          {subtitulo && <Text style={estilos.subtitulo}>{subtitulo}</Text>}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: 24, gap: 12, flexGrow: 1 },
  volver: { marginLeft: -12, marginBottom: 0 },
  titulo: { color: colores.texto, fontSize: 24, lineHeight: 32, fontWeight: '700' },
  subtitulo: { color: colores.textoSecundario, fontSize: 16, lineHeight: 24, marginBottom: 8 },
});
