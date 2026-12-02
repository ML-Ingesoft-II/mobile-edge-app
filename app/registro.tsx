import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Checkbox, HelperText, Text, TextInput } from 'react-native-paper';
import { router } from 'expo-router';
import PantallaFormulario from '../src/componentes/PantallaFormulario';
import BotonGrande from '../src/componentes/BotonGrande';
import { crearCuenta } from '../src/api/auth';
import { esErrorApi } from '../src/api/cliente';
import { correoValido, mensajeDeError } from '../src/validaciones';
import { colores } from '../src/tema';

// Pantalla 2: crear cuenta de conductor particular (HU-01)
export default function Registro() {
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [acepta, setAcepta] = useState(false);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  function validar() {
    if (!nombre.trim()) return 'Escribe tu nombre completo.';
    if (!correoValido(correo)) return 'El correo no es válido.';
    if (password.length < 8) return 'La contraseña debe tener mínimo 8 caracteres.';
    if (password !== confirmacion) return 'Las contraseñas no coinciden.';
    if (!acepta) return 'Debes aceptar el tratamiento de tus datos.';
    return '';
  }

  async function enviar() {
    const problema = validar();
    setError(problema);
    if (problema) return;

    setCargando(true);
    try {
      await crearCuenta(nombre.trim(), correo.trim(), password);
      // la cuenta queda creada y se va al inicio de sesión
      router.replace('/login');
    } catch (e) {
      if (esErrorApi(e) && e.estado === 409) setError('Este correo ya tiene una cuenta');
      else setError(mensajeDeError(e));
    } finally {
      setCargando(false);
    }
  }

  return (
    <PantallaFormulario
      titulo="Crear cuenta"
      conVolver
      subtitulo={
        <>
          ¿Perteneces a una organización? No crees una cuenta:{' '}
          <Text style={estilos.enlace} onPress={() => router.replace('/login')}>
            inicia sesión
          </Text>{' '}
          con la que te dio tu empresa.
        </>
      }
    >
      <TextInput mode="outlined" label="Nombre completo" value={nombre} onChangeText={setNombre} />
      <TextInput
        mode="outlined"
        label="Correo electrónico"
        value={correo}
        onChangeText={setCorreo}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <TextInput
        mode="outlined"
        label="Contraseña"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      <HelperText type="info">Mínimo 8 caracteres.</HelperText>
      <TextInput
        mode="outlined"
        label="Confirmar contraseña"
        value={confirmacion}
        onChangeText={setConfirmacion}
        secureTextEntry
      />
      <View style={estilos.fila}>
        <Checkbox.Android status={acepta ? 'checked' : 'unchecked'} onPress={() => setAcepta(!acepta)} />
        <Text style={estilos.textoCheck} onPress={() => setAcepta(!acepta)}>
          Acepto el tratamiento de mis datos. Tire analiza mi rostro en el teléfono y no envía imágenes.
        </Text>
      </View>
      <HelperText type="error" visible={!!error}>
        {error}
      </HelperText>
      <BotonGrande texto="Crear cuenta" onPress={enviar} cargando={cargando} />
    </PantallaFormulario>
  );
}

const estilos = StyleSheet.create({
  enlace: { color: colores.primarioTexto, fontWeight: '700' },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  textoCheck: { flex: 1, color: colores.texto, fontSize: 16, lineHeight: 24 },
});
