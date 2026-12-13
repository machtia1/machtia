import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { MONEDA_CURSOS } from '@/lib/preciosCursos';
import { sesionConTipoCuenta } from '@/lib/tipoCuentaServidor';

/**
 * Tienda de Cursos Especiales: cursos de profesores con precio propio.
 * El precio siempre es visible. Cada tarjeta indica si ya fue comprado.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q')?.trim();
  const estado = searchParams.get('estado'); // 'ACTIVO' | 'PROXIMAMENTE'
  const categoria = searchParams.get('categoria');
  const { session } = await sesionConTipoCuenta();

  const where: Record<string, unknown> = { modalidad: 'ESPECIAL', activo: true };
  if (estado === 'ACTIVO' || estado === 'PROXIMAMENTE') where.estadoCurso = estado;
  if (categoria && ['NEGOCIOS', 'FINANZAS', 'MARKETING', 'SALUD', 'IDIOMAS', 'HABILIDADES_DIGITALES'].includes(categoria)) {
    where.categoria = categoria;
  }
  if (q) {
    where.OR = [
      { titulo: { contains: q, mode: 'insensitive' } },
      { descripcionBreve: { contains: q, mode: 'insensitive' } },
    ];
  }

  const cursos = await prisma.curso.findMany({
    where,
    orderBy: { creadoEn: 'desc' },
    take: 100,
    select: {
      id: true,
      titulo: true,
      descripcionBreve: true,
      portadaUrl: true,
      categoria: true,
      nivel: true,
      calificacionPromedio: true,
      numCalificaciones: true,
      horas: true,
      duracionMinutos: true,
      estadoCurso: true,
      precio: true,
      instructor: { select: { nombre: true, fotoUrl: true } },
      rapido: true,
  _count: { select: { lecciones: true, clases: true } },
    },
  });

  const compradosIds = new Set<string>();
  if (session && cursos.length) {
    const compras = await prisma.compraCurso.findMany({
      where: { usuarioId: session.userId, estado: 'PAGADO', cursoId: { in: cursos.map((c) => c.id) } },
      select: { cursoId: true },
    });
    compras.forEach((c) => compradosIds.add(c.cursoId));
  }

  return NextResponse.json({
    moneda: MONEDA_CURSOS,
    cursos: cursos.map((c) => ({
      ...c,
      precio: c.precio === null ? null : Number(c.precio),
      comprado: compradosIds.has(c.id),
    })),
  });
}
