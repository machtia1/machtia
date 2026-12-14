import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sesionAdminBiblioteca } from '@/lib/bibliotecaServidor';

/** Todos los recursos de la Biblioteca, para que el Administrador pueda ocultar cualquiera. */
export async function GET() {
  if (!sesionAdminBiblioteca()) return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
  const filas = await prisma.recursoDigital.findMany({
    orderBy: { creadoEn: 'desc' },
    take: 300,
    select: {
      id: true, titulo: true, tipo: true, gratis: true, precio: true, activo: true, borrador: true, ocultoPorAdmin: true,
      proveedor: { select: { nombre: true, apellido: true } },
    },
  });
  return NextResponse.json({ recursos: filas.map((r) => ({ ...r, precio: r.precio == null ? null : Number(r.precio) })) });
}
