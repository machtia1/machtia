import { cookies } from 'next/headers';
import { verifySession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { derivarTipoCuenta, VE_PRECIO_PLATAFORMA, type TipoCuenta } from '@/lib/tipoCuenta';

/** Sesión actual + tipo de cuenta derivado (null si no hay sesión). */
export async function sesionConTipoCuenta() {
  const token = cookies().get('session')?.value;
  const session = token ? verifySession(token) : null;
  let tipoCuenta: TipoCuenta | null = null;
  if (session) {
    const u = await prisma.user.findUnique({ where: { id: session.userId }, select: { rol: true, suscripcion: true } });
    tipoCuenta = derivarTipoCuenta(u?.rol ?? session.rol, u?.suscripcion ?? null);
  }
  return { session, tipoCuenta };
}

type ConPrecio = { precio?: unknown; modalidad?: string | null };

/**
 * Deja el precio solo donde corresponde: cursos especiales siempre; cursos de
 * plataforma solo para la cuenta "Usuario". Convierte Decimal a número.
 */
export function aplicarVisibilidadPrecio<T extends ConPrecio>(cursos: T[], tipoCuenta: TipoCuenta | null) {
  return cursos.map((c) => {
    const n = c.precio === null || c.precio === undefined ? null : Number(c.precio);
    const visible = n !== null && (c.modalidad === 'ESPECIAL' || tipoCuenta !== null && VE_PRECIO_PLATAFORMA.includes(tipoCuenta));
    return { ...c, precio: visible ? n : null };
  });
}
