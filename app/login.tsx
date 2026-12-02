import { useState } from 'react';
import { HelperText, TextInput, Button } from 'react-native-paper';
import { router } from 'expo-router';
import PantallaFormulario from '../src/componentes/PantallaFormulario';
import BotonGrande from '../src/componentes/BotonGrande';
import { iniciarSesion } from '../src/api/auth';
import { esErrorApi } from '../src/api/cliente';
import { useSesion } from '../src/contexto/SesionContexto';
import { correoValido, mensajeDeError } from '../src/validaciones';

// Pantalla 3: inicio de sesión (HU-02)
export default function Login() {
  const { entrar } = useSesion();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [verPassword, setVerPassword] = useState(false);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function ingresar() {
    if (!correoValido(correo) || !password) {
      setError('Escribe tu correo y tu contraseña.');
      return;
    }
    setError('');
    setCargando(true);
    try {
      const sesion = await iniciarSesion(correo.trim(), password);
      if (sesion.rol !== 'CONDUCTOR') {
        setError('Esta app es para conductores. Los despachadores usan el panel web.');
        return;
      }
      await entrar(sesion, password);
      // el layout se encarga de llevarlo a la pantalla que sigue
    } catch (e) {
      if (esErrorApi(e) && e.estado === 401) setError('Correo o contraseña incorrectos');
      else setError(mensajeDeError(e));
    } finally {
      setCargando(false);
    }
  }

  return (
    <PantallaFormulario titulo="Iniciar sesión" conVolver>
      <TextInput
        mode="outlined"
        label="Correo electrónico"
        value={correo}
        onChangeText={setCorreo}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <TextInput
        mode="outlined"
        label="Contraseña"
        value={password}
        onChangeText={setPassword}
        secureTextEntry={!verPassword}
        right={
          <TextInput.Icon
            icon={verPassword ? 'eye-off' : 'eye'}
            onPress={() => setVerPassword(!verPassword)}
          />
        }
      />
      <Button style={{ alignSelf: 'flex-start' }} onPress={() => router.push('/recuperar')}>
        ¿Olvidaste tu contraseña?
      </Button>
      <HelperText type="error" visible={!!error}>
        {error}
      </HelperText>
      <BotonGrande texto="Ingresar" onPress={ingresar} cargando={cargando} />
    </PantallaFormulario>
  );
}
