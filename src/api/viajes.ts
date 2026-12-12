import { esErrorApi } from './cliente';
import { apiConSesion } from './sesion';

export type NivelAlerta = 'NORMAL' | 'PRECAUCION' | 'CRITICO';

export type Evento = {
  id: string;
  tipoEvento: 'MICROSUENO' | 'ROSTRO_NO_VISIBLE';
  fechaHora: string;
  duracionSegundos: number;
  respuesta?: { tipo: 'RESPONDIO' | 'NO_RESPONDIO' | 'VOLVIO_A_CAMARA'; segundos: number | null };
  confirmado: boolean;
};

// Lo que devuelve Open-Meteo traducido por el backend (CondicionClimatica en openapi.yaml)
export type DescripcionClima =
  | 'DESPEJADO'
  | 'PARCIALMENTE_NUBLADO'
  | 'NIEBLA'
  | 'LLOVIZNA'
  | 'LLUVIA'
  | 'NIEVE'
  | 'CHUBASCOS'
  | 'TORMENTA'
  | 'DESCONOCIDO';

export type CondicionClimatica = { temperaturaCelsius: number; descripcion: DescripcionClima };

export type Viaje = {
  id: string;
  estado: 'EN_CURSO' | 'FINALIZADO';
  nivelAlerta: NivelAlerta;
  fechaInicio: string;
  fechaFin: string | null;
  ultimaSenalEn: string | null;
  ultimoClima: CondicionClimatica | null;
  resumen: {
    duracionMinutos: number;
    microsuenos: number;
    rostroNoVisible: number;
    alertasCriticas: number;
  };
  eventos?: Evento[];
};

// Viaje en curso del conductor, o null si no tiene (el backend responde 404)
export async function obtenerViajeActivo(): Promise<Viaje | null> {
  try {
    return await apiConSesion<Viaje>('/viajes/activo');
  } catch (e) {
    if (esErrorApi(e) && e.estado === 404) return null;
    throw e;
  }
}

export function obtenerViaje(id: string) {
  return apiConSesion<Viaje>('/viajes/' + id);
}

export type PaginaViajes = {
  contenido: Viaje[];
  pagina: number;
  totalPaginas: number;
  totalElementos: number;
};

// HU-25. Viajes terminados del conductor, del más reciente al más antiguo (sin eventos)
export function listarViajes(pagina: number) {
  return apiConSesion<PaginaViajes>('/viajes?estado=FINALIZADO&page=' + pagina + '&size=10');
}

// HU-09. Si ya hay un viaje en curso, el backend responde 409 con el viajeId.
export function iniciarViaje(latitud: number | null, longitud: number | null) {
  return apiConSesion<Viaje>('/viajes', {
    metodo: 'POST',
    cuerpo: { latitudInicial: latitud, longitudInicial: longitud },
  });
}

// HU-10
export function finalizarViaje(id: string) {
  return apiConSesion<Viaje>('/viajes/' + id + '/finalizar', { metodo: 'PATCH' });
}

export type DatosTelemetria = {
  latitud: number;
  longitud: number;
  velocidadKmh: number | null; // null si el GPS no sabe la velocidad
};

// HU-18. La app la envía cada 10 s con el viaje abierto. El backend responde el viaje
// con nivelAlerta y ultimoClima al día. Si el viaje ya terminó responde 409.
export function enviarTelemetria(id: string, datos: DatosTelemetria) {
  return apiConSesion<Viaje>('/viajes/' + id + '/telemetria', { metodo: 'POST', cuerpo: datos });
}

export type DatosEvento = {
  tipoEvento: 'MICROSUENO' | 'ROSTRO_NO_VISIBLE';
  fechaHoraDeteccion: string;
  duracionSegundos: number;
  respondio?: boolean;
  tiempoRespuestaSegundos?: number;
  latitud?: number;
  longitud?: number;
};

// HU-16. Con respondio=false el backend pasa el viaje a CRITICO.
export function registrarEvento(id: string, datos: DatosEvento) {
  return apiConSesion<Viaje>('/viajes/' + id + '/eventos', { metodo: 'POST', cuerpo: datos });
}

// "Estoy bien" después de que ya se escaló (CRITICO → PRECAUCION)
export function confirmarAlerta(id: string, tiempoRespuestaSegundos: number) {
  return apiConSesion<Viaje>('/viajes/' + id + '/confirmar-alerta', {
    metodo: 'PATCH',
    cuerpo: { tiempoRespuestaSegundos },
  });
}
