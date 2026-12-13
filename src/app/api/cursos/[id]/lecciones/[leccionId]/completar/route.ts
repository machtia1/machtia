import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { calcularAcceso, mensajeSinAcceso } from '@/lib/accesoCursos';
import { contextoAlumno, evaluarCierreCurso } from '@/lib/progresoCurso';
import { leccionDesbloqueada } from '@/lib/estructuraCurso';

/**
 * Marca una Lección como vista (el reproductor la envía al llegar al final del
 * video, sin saltos hacia adelante). No se puede si hay preguntas obligatorias
 * pendientes antes de esa Lección (Modo Estudiante).
 */
export async function POST(_request: Request, { params }: { params: { id: string; leccionId: string } }) {
  const token = cookies().get('session')?.value;
  const session = token ? verifySession(token) : null;
  if (!session) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const leccion = await prisma.leccion.findUnique({ where: { id: params.leccionId }, select: { id: true, cursoId: true } });
  if (!leccion || leccion.cursoId !== params.id) return NextResponse.json({ error: 'Lección no encontrada' }, { status: 404 });

  const acc = await calcularAcceso(params.id, session);
  if (!acc.acceso) return NextResponse.json({ error: mensajeSinAcceso(acc.motivo), motivo: acc.motivo }, { status: 403 });

  const inscripcion = await prisma.inscripcionCurso.upsert({
    where: { usuarioId_cursoId: { usuarioId: session.userId, cursoId: params.id } },
    create: { usuarioId: session.userId, cursoId: params.id },
    update: {},
  });
  if (!inscripcion.modo) {
    return NextResponse.json({ error: 'Elige primero cómo quieres cursarlo: Modo Estudiante o Modo Monitor.', codigo: 'SIN_MODO' }, { status: 400 });
  }

  const ctx = await contextoAlumno(params.id, session.userId);
  if (!ctx || !ctx.modo) return NextResponse.json({ error: 'Curso no encontrado' }, { status: 404 });
  if (!leccionDesbloqueada(ctx.ruta, ctx.estado, leccion.id)) {
    return NextResponse.json({ error: 'Primero responde las preguntas pendientes.', codigo: 'PREGUNTAS_PENDIENTES' }, { status: 409 });
  }

  await prisma.leccionCompletada.upsert({
    where: { inscripcionId_leccionId: { inscripcionId: inscripcion.id, leccionId: leccion.id } },
    create: { inscripcionId: inscripcion.id, leccionId: leccion.id },
    update: {},
  });

  const curso = await evaluarCierreCurso(inscripcion.id);
  return NextResponse.json({ curso });
}
