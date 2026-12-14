import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sesionAdminBiblioteca } from '@/lib/bibliotecaServidor';

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  if (!sesionAdminBiblioteca()) return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
  const d = (await request.json().catch(() => ({}))) as { oculto?: boolean; destacado?: boolean };
  const data: Record<string, boolean> = {};
  if (typeof d.oculto === 'boolean') data.ocultoPorAdmin = d.oculto;
  if (typeof d.destacado === 'boolean') data.destacado = d.destacado;
  if (!Object.keys(data).length) return NextResponse.json({ error: 'Nada que cambiar' }, { status: 400 });
  const r = await prisma.recursoDigital.updateMany({ where: { id: params.id }, data });
  if (!r.count) return NextResponse.json({ error: 'No encontrado' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
