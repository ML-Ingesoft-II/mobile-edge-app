// El backend manda fechas sin zona horaria ("2026-12-02T09:53:41.521057"),
// en hora de Colombia. Se leen a mano para no depender de cómo cada
// motor de JavaScript interpreta ese formato.
export function leerFecha(texto: string): Date {
  const [fecha, hora = '00:00:00'] = texto.split('T');
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const [h, m, s] = hora.slice(0, 8).split(':').map(Number);
  return new Date(anio, mes - 1, dia, h, m, s || 0);
}

// Al revés: hora local del teléfono en el formato que espera el backend
export function fechaParaBackend(fecha: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  return (
    fecha.getFullYear() + '-' + dos(fecha.getMonth() + 1) + '-' + dos(fecha.getDate()) +
    'T' + dos(fecha.getHours()) + ':' + dos(fecha.getMinutes()) + ':' + dos(fecha.getSeconds())
  );
}

export function horaCorta(texto: string) {
  const f = leerFecha(texto);
  let h = f.getHours();
  const ampm = h >= 12 ? 'p. m.' : 'a. m.';
  h = h % 12 || 12;
  return h + ':' + String(f.getMinutes()).padStart(2, '0') + ' ' + ampm;
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// "Hoy", "Ayer" o "11 dic 2026"
export function fechaCorta(texto: string, hoy = new Date()) {
  const f = leerFecha(texto);
  const ayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1);
  if (f.toDateString() === hoy.toDateString()) return 'Hoy';
  if (f.toDateString() === ayer.toDateString()) return 'Ayer';
  return f.getDate() + ' ' + MESES[f.getMonth()] + ' ' + f.getFullYear();
}

// 86 → "1 h 26 min"
export function duracionTexto(minutos: number) {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return h > 0 ? h + ' h ' + m + ' min' : m + ' min';
}
