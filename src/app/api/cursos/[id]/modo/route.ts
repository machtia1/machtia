import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { calcularAcceso, mensajeSinAcceso } from '@/lib/accesoCursos';

/**
 * Elige cómo cursar: Modo Estudiante (con preguntas) o Modo Monitor (solo videos).
 * Cambiar de modo reinicia el avance (la Constancia ya obtenida se conserva).
 */
export async function POST(request: Request, { params }: { params: { id: string } }) {
  const token = cookies().get('session')?.value;
  const session = token ? verifySession(token) : null;
  if (!session) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { modo?: unknown; confirmarReinicio?: unknown } | null;
  const modo = body?.modo === 'MONITOR' ? 'MONITOR' : body?.modo === 'ESTUDIANTE' ? 'ESTUDIANTE' : null;
  if (!modo) return NextResponse.json({ error: 'Elige Modo Estudiante o Modo Monitor.' }, { status: 400 });

  const acc = await calcularAcceso(params.id, session);
  if (!acc.existe) return NextResponse.json({ error: 'Curso no encontrado' }, { status: 404 });
  if (!acc.acceso) return NextResponse.json({ error: mensajeSinAcceso(acc.motivo), motivo: acc.motivo }, { status: 403 });

  const insc = await prisma.inscripcionCurso.upsert({
    where: { usuarioId_cursoId: { usuarioId: session.userId, cursoId: params.id } },
    create: { usuarioId: session.userId, cursoId: params.id },
    update: {},
  });
  if (insc.modo === modo) return NextResponse.json({ ok: true, modo, reiniciado: false });

  // Si ya tenía otro modo elegido, cambiar implica volver a empezar: se pide confirmación.
  const habiaModo = insc.modo !== null;
  if (habiaModo && body?.confirmarReinicio !== true) {
    return NextResponse.json({ error: 'Cambiar de modo reinicia tu avance en este curso.', codigo: 'CONFIRMAR_REINICIO' }, { status: 409 });
  }

  await prisma.$transaction(async (tx) => {
    if (habiaModo) {
      await tx.leccionCompletada.deleteMany({ where: { inscripcionId: insc.id } });
      await tx.resultadoBloque.deleteMany({ where: { inscripcionId: insc.id } });
    }
    await tx.inscripcionCurso.update({
      where: { id: insc.id },
      data: habiaModo ? { modo, progreso: 0, completado: false, calificacionEvaluacion: null } : { modo },
    });
  });
  return NextResponse.json({ ok: true, modo, reiniciado: habiaModo });
}
