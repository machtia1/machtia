/** Moneda de los precios de cursos (una sola constante para cambiarla fácil). */
export const MONEDA_CURSOS = 'USD';
export const PRECIO_MAXIMO = 100000;

export function formatearPrecio(valor: number | string | null | undefined, moneda: string = MONEDA_CURSOS): string {
  const n = typeof valor === 'string' ? Number(valor) : valor;
  if (n === null || n === undefined || !Number.isFinite(n)) return '';
  return `${n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${moneda}`;
}

/** Normaliza un precio recibido (número o texto); null si viene vacío; NaN si es inválido. */
export function leerPrecio(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || n > PRECIO_MAXIMO) return NaN;
  return Math.round(n * 100) / 100;
}
