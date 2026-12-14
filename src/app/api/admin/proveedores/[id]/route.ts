import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sesionAdminBiblioteca } from '@/lib/bibliotecaServidor';

/** Activa o desactiva la cuenta de un Proveedor (desactivado no puede iniciar sesión). */
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  if (!sesionAdminBiblioteca()) return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
  const d = (await request.json().catch(() => ({}))) as { activo?: boolean };
  const r = await prisma.user.updateMany({
    where: { id: params.id, rol: 'PROVEEDOR' },
    data: { status: d.activo ? 'ACTIVA' : 'INACTIVA' },
  });
  if (!r.count) return NextResponse.json({ error: 'No encontrado' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
