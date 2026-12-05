import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
  Sesion,
  cargarSesion,
  guardarSesion,
  borrarSesion,
  cuandoSePierdaLaSesion,
  renovarSesion,
} from '../api/sesion';

type ValorSesion = {
  usuario: Sesion | null;
  cargando: boolean;
  // contraseña con la que entró, solo en memoria, para el cambio obligatorio (pantalla 5)
  passwordInicial: string | null;
  entrar: (sesion: Sesion, password: string) => Promise<void>;
  salir: () => Promise<void>;
  passwordCambiada: () => Promise<void>;
};

const SesionContexto = createContext<ValorSesion | null>(null);

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Sesion | null>(null);
  const [cargando, setCargando] = useState(true);
  const [passwordInicial, setPasswordInicial] = useState<string | null>(null);

  // al abrir la app se recupera la sesión guardada
  useEffect(() => {
    cargarSesion()
      .then(setUsuario)
      .finally(() => setCargando(false));
  }, []);

  // si el backend rechaza el token o pide cambiar la contraseña
  useEffect(() => {
    cuandoSePierdaLaSesion((motivo) => {
      if (motivo === 'vencida') setUsuario(null);
      else setUsuario((u) => (u ? { ...u, debeCambiarPassword: true } : u));
    });
  }, []);

  async function entrar(sesion: Sesion, password: string) {
    await guardarSesion(sesion);
    setPasswordInicial(sesion.debeCambiarPassword ? password : null);
    setUsuario(sesion);
  }

  async function salir() {
    await borrarSesion();
    setPasswordInicial(null);
    setUsuario(null);
  }

  // después del cambio se pide un token nuevo, porque el anterior sigue bloqueado
  async function passwordCambiada() {
    const renovo = await renovarSesion();
    setPasswordInicial(null);
    if (renovo) setUsuario(await cargarSesion());
    else await salir();
  }

  return (
    <SesionContexto.Provider
      value={{ usuario, cargando, passwordInicial, entrar, salir, passwordCambiada }}
    >
      {children}
    </SesionContexto.Provider>
  );
}

export function useSesion() {
  const valor = useContext(SesionContexto);
  if (!valor) throw new Error('useSesion debe usarse dentro de ProveedorSesion');
  return valor;
}
