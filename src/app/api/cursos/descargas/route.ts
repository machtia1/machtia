import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/** Cursos guardados en "Mis descargas" de la persona. */
export async function GET() {
  const token = cookies().get('session')?.value;
  const s = token ? verifySession(token) : null;
  if (!s) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  const filas = await prisma.descargaCurso.findMany({
    where: { usuarioId: s.userId, curso: { activo: true } },
    orderBy: { creadoEn: 'desc' },
    select: {
      creadoEn: true,
      curso: {
        select: {
          id: true, titulo: true, portadaUrl: true, tipo: true, modalidad: true, rapido: true, duracionMinutos: true,
          _count: { select: { clases: true, lecciones: true } },
        },
      },
    },
  });
  return NextResponse.json({
    descargas: filas.map((f) => ({
      id: f.curso.id,
      titulo: f.curso.titulo,
      portadaUrl: f.curso.portadaUrl,
      tipo: f.curso.tipo,
      modalidad: f.curso.modalidad,
      rapido: f.curso.rapido,
      clases: f.curso._count.clases,
      lecciones: f.curso._count.lecciones,
      minutos: f.curso.duracionMinutos,
      guardadoEn: f.creadoEn,
    })),
  });
}
