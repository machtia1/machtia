import { cookies } from 'next/headers';
import { verifySession } from '@/lib/auth';

/** Cualquier persona con sesión iniciada. */
export function sesionBiblioteca() {
  const token = cookies().get('session')?.value;
  return token ? verifySession(token) : null;
}

/** Proveedor o Administrador: quienes pueden subir recursos. */
export function sesionSubeRecursos() {
  const s = sesionBiblioteca();
  return s && (s.rol === 'PROVEEDOR' || s.rol === 'ADMINISTRADOR') ? s : null;
}

export function sesionAdminBiblioteca() {
  const s = sesionBiblioteca();
  return s && s.rol === 'ADMINISTRADOR' ? s : null;
}

/** Campos que ve cualquier persona del recurso (sin el enlace de descarga). */
export const SELECCION_PUBLICA = {
  id: true,
  tipo: true,
  formato: true,
  titulo: true,
  descripcion: true,
  portadaUrl: true,
  trailerUrl: true,
  sistemaOperativo: true,
  dispositivo: true,
  licencia: true,
  requerimientos: true,
  desarrollador: true,
  soporteTexto: true,
  soporteCorreo: true,
  soporteChatUrl: true,
  gratis: true,
  precio: true,
  vigenciaTexto: true,
  archivoNombre: true,
  archivoTamano: true,
  destacado: true,
  creadoEn: true,
} as const;

/** Un recurso visible en la tienda: publicado, activo y no oculto por el administrador. */
export const DONDE_VISIBLE = { activo: true, borrador: false, ocultoPorAdmin: false } as const;

export function aPublico<T extends { precio: unknown }>(r: T) {
  return { ...r, precio: r.precio == null ? null : Number(r.precio) };
}
