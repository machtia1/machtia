import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { DONDE_VISIBLE, sesionBiblioteca } from '@/lib/bibliotecaServidor';

/** Corazón: POST lo marca, DELETE lo quita. */
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const sesion = sesionBiblioteca();
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const existe = await prisma.recursoDigital.findFirst({ where: { id: params.id, ...DONDE_VISIBLE }, select: { id: true } });
  if (!existe) return NextResponse.json({ error: 'Este recurso no está disponible.' }, { status: 404 });
  await prisma.recursoGuardado.upsert({
    where: { usuarioId_recursoId: { usuarioId: sesion.userId, recursoId: params.id } },
    create: { usuarioId: sesion.userId, recursoId: params.id },
    update: {},
  });
  return NextResponse.json({ ok: true, guardado: true });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const sesion = sesionBiblioteca();
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  await prisma.recursoGuardado.deleteMany({ where: { usuarioId: sesion.userId, recursoId: params.id } });
  return NextResponse.json({ ok: true, guardado: false });
}
