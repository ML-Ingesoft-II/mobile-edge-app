import { useState } from 'react';
import { HelperText, Text, TextInput } from 'react-native-paper';
import { router } from 'expo-router';
import PantallaFormulario from '../src/componentes/PantallaFormulario';
import BotonGrande from '../src/componentes/BotonGrande';
import { pedirEnlaceRecuperacion } from '../src/api/auth';
import { correoValido, mensajeDeError } from '../src/validaciones';
import { colores } from '../src/tema';

// Pantalla 4: olvidé mi contraseña (HU-04).
// El enlace del correo se abre fuera de la app, así que aquí solo se pide.
export default function Recuperar() {
  const [correo, setCorreo] = useState('');
  const [error, setError] = useState('');
  const [enviado, setEnviado] = useState('');
  const [cargando, setCargando] = useState(false);

  async function enviar() {
    if (!correoValido(correo)) {
      setError('El correo no es válido.');
      return;
    }
    setError('');
    setCargando(true);
    try {
      const respuesta = await pedirEnlaceRecuperacion(correo.trim());
      setEnviado(
        respuesta?.mensaje ??
          'Si el correo está registrado, te enviamos un enlace para crear una nueva contraseña.'
      );
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setCargando(false);
    }
  }

  return (
    <PantallaFormulario
      titulo="Olvidé mi contraseña"
      subtitulo="Escribe tu correo y te enviaremos un enlace para crear una nueva contraseña."
      conVolver
    >
      <TextInput
        mode="outlined"
        label="Correo electrónico"
        value={correo}
        onChangeText={setCorreo}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <HelperText type="error" visible={!!error}>
        {error}
      </HelperText>
      {enviado ? (
        <>
          <Text style={{ color: colores.normal, fontSize: 16, lineHeight: 24 }}>{enviado}</Text>
          <BotonGrande texto="Volver a iniciar sesión" onPress={() => router.replace('/login')} />
        </>
      ) : (
        <BotonGrande texto="Enviar enlace" onPress={enviar} cargando={cargando} />
      )}
    </PantallaFormulario>
  );
}
