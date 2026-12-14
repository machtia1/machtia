/**
 * Tipo de cuenta "de negocio" que se muestra en el menú y decide qué se ve.
 * Mientras no exista el campo definitivo (Entrega D: Usuario / Estudiante /
 * Plus / Profesional), se deriva del rol y la suscripción actuales:
 *   Básica y Plus → Plus · Negocios → Profesional · sin suscripción → Usuario.
 */
export type TipoCuenta =
  | 'administrador'
  | 'profesor'
  | 'proveedor'
  | 'asistente'
  | 'asociado'
  | 'plus'
  | 'profesional'
  | 'usuario';

export function derivarTipoCuenta(rol: string | null | undefined, suscripcion: string | null | undefined): TipoCuenta {
  if (rol === 'ADMINISTRADOR') return 'administrador';
  if (rol === 'PROFESOR_FACILITADOR') return 'profesor';
  if (rol === 'PROVEEDOR') return 'proveedor';
  if (rol === 'ASISTENTE_ADMINISTRATIVO') return 'asistente';
  if (rol === 'SOCIO') return 'asociado';
  switch (suscripcion) {
    case 'ASOCIADO':
    case 'SOCIO_FUNDADOR':
      return 'asociado';
    case 'NEGOCIOS':
      return 'profesional';
    case 'BASICA':
    case 'PLUS':
    case 'NINOS':
    case 'CREADOR_DE_CURSOS':
      return 'plus';
    default:
      return 'usuario';
  }
}

/** Cuentas que tienen "Mi Oficina". */
export const CON_MI_OFICINA: TipoCuenta[] = ['plus', 'profesional', 'asociado', 'asistente', 'profesor', 'administrador'];
/** Cuentas que pueden subir contenido en Emprendimientos. */
export const PUEDEN_PUBLICAR_EMPRENDIMIENTOS: TipoCuenta[] = ['plus', 'profesional', 'administrador'];
/** Cuentas que ven el Panel de Ventas. */
export const CON_PANEL_VENTAS: TipoCuenta[] = ['plus', 'profesional', 'administrador'];
/** Precio de cursos de plataforma: solo lo ve la cuenta Usuario. */
export const VE_PRECIO_PLATAFORMA: TipoCuenta[] = ['usuario'];
