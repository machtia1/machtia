import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sesionConTipoCuenta } from '@/lib/tipoCuentaServidor';

/**
 * Inicio de compra de un Curso Especial. La pasarela de pagos todavía no está
 * conectada, así que por ahora responde "no disponible". Cuando se conecte,
 * aquí se crea la compra PENDIENTE y se redirige al pago; al confirmarse el
 * pago, registrarCompraPagada() (src/lib/compras.ts) la marca PAGADO y se
 * abre el acceso al contenido.
 */
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const { session } = await sesionConTipoCuenta();
  if (!session) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const curso = await prisma.curso.findUnique({
    where: { id: params.id },
    select: { id: true, activo: true, modalidad: true, estadoCurso: true },
  });
  if (!curso || !curso.activo || curso.modalidad !== 'ESPECIAL') {
    return NextResponse.json({ error: 'Curso no encontrado' }, { status: 404 });
  }
  if (curso.estadoCurso === 'PROXIMAMENTE') {
    return NextResponse.json({ error: 'Este curso estará listo próximamente.' }, { status: 409 });
  }
  return NextResponse.json({ error: 'Pago disponible próximamente.', motivo: 'PASARELA_PENDIENTE' }, { status: 503 });
}
