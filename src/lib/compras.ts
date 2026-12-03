import { prisma } from '@/lib/prisma';
import { MONEDA_CURSOS } from '@/lib/preciosCursos';

/**
 * Para usar desde el webhook/confirmación de la pasarela de pagos (cuando se
 * conecte): registra la compra como PAGADA y con eso el alumno obtiene acceso.
 * Es idempotente: llamarla dos veces con la misma compra no duplica nada.
 */
export async function registrarCompraPagada(usuarioId: string, cursoId: string, referenciaPago: string) {
  const curso = await prisma.curso.findUnique({ where: { id: cursoId }, select: { precio: true } });
  if (!curso || curso.precio === null) throw new Error('Curso sin precio');
  return prisma.compraCurso.upsert({
    where: { usuarioId_cursoId: { usuarioId, cursoId } },
    create: { usuarioId, cursoId, monto: curso.precio, moneda: MONEDA_CURSOS, estado: 'PAGADO', referenciaPago, pagadaEn: new Date() },
    update: { estado: 'PAGADO', referenciaPago, pagadaEn: new Date() },
  });
}
