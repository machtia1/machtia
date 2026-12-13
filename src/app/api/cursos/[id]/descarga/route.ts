import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { calcularAcceso, mensajeSinAcceso } from '@/lib/accesoCursos';

function sesion() {
  const token = cookies().get('session')?.value;
  return token ? verifySession(token) : null;
}

/** Guarda el curso en "Mis descargas" (la descarga sin internet llegará con la App). */
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const s = sesion();
  if (!s) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  const acc = await calcularAcceso(params.id, s);
  if (!acc.existe) return NextResponse.json({ error: 'Curso no encontrado' }, { status: 404 });
  if (!acc.acceso) return NextResponse.json({ error: mensajeSinAcceso(acc.motivo), motivo: acc.motivo }, { status: 403 });
  await prisma.descargaCurso.upsert({
    where: { usuarioId_cursoId: { usuarioId: s.userId, cursoId: params.id } },
    create: { usuarioId: s.userId, cursoId: params.id },
    update: {},
  });
  return NextResponse.json({ ok: true, descargado: true });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const s = sesion();
  if (!s) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  await prisma.descargaCurso.deleteMany({ where: { usuarioId: s.userId, cursoId: params.id } });
  return NextResponse.json({ ok: true, descargado: false });
}
