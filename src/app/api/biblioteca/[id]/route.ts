import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { DONDE_VISIBLE, SELECCION_PUBLICA, aPublico, sesionBiblioteca } from '@/lib/bibliotecaServidor';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const sesion = sesionBiblioteca();
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const obtenido = await prisma.recursoObtenido.findUnique({
    where: { usuarioId_recursoId: { usuarioId: sesion.userId, recursoId: params.id } },
    select: { id: true },
  });

  const recurso = await prisma.recursoDigital.findFirst({
    where: obtenido ? { id: params.id, ocultoPorAdmin: false } : { id: params.id, ...DONDE_VISIBLE },
    select: SELECCION_PUBLICA,
  });
  if (!recurso) return NextResponse.json({ error: 'Este recurso no está disponible.' }, { status: 404 });

  const guardado = await prisma.recursoGuardado.findUnique({
    where: { usuarioId_recursoId: { usuarioId: sesion.userId, recursoId: params.id } },
    select: { id: true },
  });

  return NextResponse.json({ recurso: { ...aPublico(recurso), guardado: !!guardado, obtenido: !!obtenido } });
}
