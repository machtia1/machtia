/**
 * Biblioteca Digital (Etapa 2). Reglas puras, sin base de datos, para usarlas
 * igual en el servidor y en las pantallas.
 */

/** Interruptor de "Compartir": la función está construida pero apagada por ahora. */
export const COMPARTIR_ACTIVO = false;

/** Las compras directas todavía no están disponibles (pago simulado). */
export const COMPRAS_DIRECTAS_ACTIVAS = false;
export const AVISO_COMPRAS = 'Compras directas aún no disponibles';

/** Peso máximo de un recurso: 1 GB. */
export const MAX_RECURSO_BYTES = 1024 * 1024 * 1024;
export const MAX_PORTADA_RECURSO_BYTES = 8 * 1024 * 1024;

export const AVISO_DESCARGA = 'La descarga se realiza bajo tu responsabilidad.';

export type TipoRecursoId = 'EBOOK' | 'AUDIOLIBRO' | 'PLANTILLA' | 'INFOGRAFIA' | 'SOFTWARE' | 'APLICACION';

export const TIPOS_RECURSO: { id: TipoRecursoId; etiqueta: string; pestana: string }[] = [
  { id: 'EBOOK', etiqueta: 'Ebook', pestana: 'Ebooks' },
  { id: 'AUDIOLIBRO', etiqueta: 'Audiolibro', pestana: 'Audiolibros' },
  { id: 'PLANTILLA', etiqueta: 'Plantilla', pestana: 'Plantillas' },
  { id: 'INFOGRAFIA', etiqueta: 'Infografía', pestana: 'Plantillas' },
  { id: 'SOFTWARE', etiqueta: 'Software', pestana: 'Software' },
  { id: 'APLICACION', etiqueta: 'Aplicación', pestana: 'Software' },
];

/** Pestañas de la tienda y los tipos que cubre cada una. */
export const PESTANAS: { id: string; etiqueta: string; tipos: TipoRecursoId[] | null }[] = [
  { id: 'todos', etiqueta: 'Todos', tipos: null },
  { id: 'ebooks', etiqueta: 'Ebooks', tipos: ['EBOOK'] },
  { id: 'audiolibros', etiqueta: 'Audiolibros', tipos: ['AUDIOLIBRO'] },
  { id: 'plantillas', etiqueta: 'Plantillas', tipos: ['PLANTILLA', 'INFOGRAFIA'] },
  { id: 'software', etiqueta: 'Software', tipos: ['SOFTWARE', 'APLICACION'] },
];

export function tiposDePestana(id: string): TipoRecursoId[] | null {
  return PESTANAS.find((p) => p.id === id)?.tipos ?? null;
}

export function etiquetaTipo(tipo: string): string {
  return TIPOS_RECURSO.find((t) => t.id === tipo)?.etiqueta ?? tipo;
}

export function formatearPrecioRecurso(precio: number | string | null | undefined): string {
  const n = Number(precio ?? 0);
  const texto = Number.isInteger(n) ? String(n) : n.toFixed(2);
  return `$${texto.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} MXN`;
}

export function formatearTamano(bytes: number): string {
  if (!bytes) return '—';
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 ** 2).toFixed(bytes >= 10 * 1024 * 1024 ? 0 : 1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export interface EntradaRecurso {
  tipo: TipoRecursoId;
  formato: string;
  titulo: string;
  descripcion: string;
  portadaUrl: string | null;
  trailerUrl: string | null;
  sistemaOperativo: string | null;
  dispositivo: string | null;
  licencia: string | null;
  requerimientos: string | null;
  desarrollador: string | null;
  soporteTexto: string | null;
  soporteCorreo: string | null;
  soporteChatUrl: string | null;
  gratis: boolean;
  precio: number | null;
  vigenciaTexto: string | null;
  archivoUrl: string | null;
  archivoNombre: string | null;
  archivoTamano: number;
  destacado: boolean;
  publicar: boolean;
}

const texto = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const textoONull = (v: unknown, max: number): string | null => texto(v, max) || null;
const urlONull = (v: unknown): string | null => {
  const t = texto(v, 1000);
  return /^https?:\/\//i.test(t) ? t : null;
};

/** Revisa y limpia lo que manda el formulario. Devuelve los datos o un mensaje de error. */
export function validarRecurso(entrada: unknown): { ok: true; datos: EntradaRecurso } | { ok: false; error: string } {
  const e = (entrada ?? {}) as Record<string, unknown>;
  const tipo = texto(e.tipo, 20);
  if (!TIPOS_RECURSO.some((t) => t.id === tipo)) return { ok: false, error: 'Elige el tipo de recurso.' };
  const titulo = texto(e.titulo, 120);
  if (titulo.length < 3) return { ok: false, error: 'Escribe el título del recurso.' };
  const formato = texto(e.formato, 40);
  if (!formato) return { ok: false, error: 'Indica el formato (por ejemplo PDF, Excel, Windows 11, 4 h).' };

  const gratis = e.gratis === true || e.gratis === 'true';
  let precio: number | null = null;
  if (!gratis) {
    precio = Number(e.precio);
    if (!Number.isFinite(precio) || precio <= 0 || precio > 1000000) {
      return { ok: false, error: 'Escribe un precio válido en pesos o marca el recurso como Gratis.' };
    }
    precio = Math.round(precio * 100) / 100;
  }

  const tamano = Math.floor(Number(e.archivoTamano) || 0);
  if (tamano < 0 || tamano > MAX_RECURSO_BYTES) return { ok: false, error: 'El archivo no puede pesar más de 1 GB.' };

  const correo = textoONull(e.soporteCorreo, 120);
  if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return { ok: false, error: 'El correo de soporte no es válido.' };

  const archivoUrl = urlONull(e.archivoUrl);
  const publicar = e.publicar === true || e.publicar === 'true';
  if (publicar && !archivoUrl) return { ok: false, error: 'Sube el archivo del recurso para publicarlo.' };
  if (publicar && !urlONull(e.portadaUrl)) return { ok: false, error: 'Sube la portada del recurso para publicarlo.' };

  return {
    ok: true,
    datos: {
      tipo: tipo as TipoRecursoId,
      formato,
      titulo,
      descripcion: texto(e.descripcion, 4000),
      portadaUrl: urlONull(e.portadaUrl),
      trailerUrl: urlONull(e.trailerUrl),
      sistemaOperativo: textoONull(e.sistemaOperativo, 80),
      dispositivo: textoONull(e.dispositivo, 80),
      licencia: textoONull(e.licencia, 80),
      requerimientos: textoONull(e.requerimientos, 2000),
      desarrollador: textoONull(e.desarrollador, 120),
      soporteTexto: textoONull(e.soporteTexto, 120),
      soporteCorreo: correo,
      soporteChatUrl: urlONull(e.soporteChatUrl),
      gratis,
      precio,
      vigenciaTexto: gratis ? null : textoONull(e.vigenciaTexto, 60),
      archivoUrl,
      archivoNombre: textoONull(e.archivoNombre, 200),
      archivoTamano: tamano,
      destacado: e.destacado === true || e.destacado === 'true',
      publicar,
    },
  };
}

/** Datos de la pantalla de pago simulada: lo único que se revisa es que se llenaron. */
export function revisarPagoSimulado(e: unknown): string | null {
  const d = (e ?? {}) as Record<string, unknown>;
  const correo = texto(d.correo, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return 'Escribe un correo electrónico válido.';
  const num = texto(d.tarjeta, 30).replace(/\s/g, '');
  if (!/^\d{12,19}$/.test(num)) return 'Escribe el número de tu tarjeta.';
  if (!/^(0[1-9]|1[0-2])\s?\/\s?\d{2}$/.test(texto(d.vence, 10))) return 'Escribe la fecha como MM/AA.';
  if (!/^\d{3,4}$/.test(texto(d.cvc, 4))) return 'Escribe el CVC de tu tarjeta.';
  if (texto(d.titular, 80).length < 3) return 'Escribe el nombre del titular.';
  return null;
}
