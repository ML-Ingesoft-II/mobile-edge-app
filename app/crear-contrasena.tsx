import { useState } from 'react';
import { HelperText, TextInput, Button } from 'react-native-paper';
import PantallaFormulario from '../src/componentes/PantallaFormulario';
import BotonGrande from '../src/componentes/BotonGrande';
import { cambiarPassword } from '../src/api/auth';
import { useSesion } from '../src/contexto/SesionContexto';
import { mensajeDeError } from '../src/validaciones';

// Pantalla 5: cambio obligatorio de la contraseña inicial (HU-03)
export default function CrearContrasena() {
  const { passwordInicial, passwordCambiada, salir } = useSesion();
  // si la app se cerró después del login ya no tenemos la contraseña inicial: se pide
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const inicial = passwordInicial ?? actual;

  function validar() {
    if (!inicial) return 'Escribe la contraseña que te dio tu empresa.';
    if (nueva.length < 8) return 'La contraseña debe tener mínimo 8 caracteres.';
    if (nueva === inicial) return 'Debe ser distinta de la contraseña inicial.';
    if (nueva !== confirmacion) return 'Las contraseñas no coinciden.';
    return '';
  }

  async function guardar() {
    const problema = validar();
    setError(problema);
    if (problema) return;

    setCargando(true);
    try {
      await cambiarPassword(inicial, nueva);
      await passwordCambiada();
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setCargando(false);
    }
  }

  return (
    <PantallaFormulario
      titulo="Crea tu contraseña"
      subtitulo="Es tu primer inicio de sesión. Cambia la contraseña inicial que te dio tu empresa."
    >
      {!passwordInicial && (
        <TextInput
          mode="outlined"
          label="Contraseña inicial"
          value={actual}
          onChangeText={setActual}
          secureTextEntry
        />
      )}
      <TextInput
        mode="outlined"
        label="Nueva contraseña"
        value={nueva}
        onChangeText={setNueva}
        secureTextEntry
      />
      <HelperText type="info">Mínimo 8 caracteres. Distinta de la contraseña inicial.</HelperText>
      <TextInput
        mode="outlined"
        label="Confirmar contraseña"
        value={confirmacion}
        onChangeText={setConfirmacion}
        secureTextEntry
      />
      <HelperText type="error" visible={!!error}>
        {error}
      </HelperText>
      <BotonGrande texto="Guardar contraseña" onPress={guardar} cargando={cargando} />
      <Button onPress={salir}>Cerrar sesión</Button>
    </PantallaFormulario>
  );
}
