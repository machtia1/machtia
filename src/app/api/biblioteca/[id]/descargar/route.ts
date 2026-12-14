import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { AVISO_COMPRAS, AVISO_DESCARGA } from '@/lib/biblioteca';
import { sesionBiblioteca } from '@/lib/bibliotecaServidor';

/**
 * Descarga. Solo con sesión iniciada. Los recursos gratis se registran en
 * "Mis compras" al descargarlos; los de pago solo se descargan si ya se
 * obtuvieron (las compras directas todavía no están disponibles).
 */
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const sesion = sesionBiblioteca();
  if (!sesion) return NextResponse.json({ error: 'Inicia sesión para descargar.' }, { status: 401 });

  const recurso = await prisma.recursoDigital.findFirst({
    where: { id: params.id, ocultoPorAdmin: false },
    select: { id: true, gratis: true, activo: true, borrador: true, archivoUrl: true, archivoNombre: true },
  });
  if (!recurso || !recurso.archivoUrl) {
    return NextResponse.json({ error: 'Este recurso no está disponible.' }, { status: 404 });
  }

  const previo = await prisma.recursoObtenido.findUnique({
    where: { usuarioId_recursoId: { usuarioId: sesion.userId, recursoId: recurso.id } },
    select: { id: true },
  });

  if (!previo) {
    if (!recurso.activo || recurso.borrador) {
      return NextResponse.json({ error: 'Este recurso no está disponible.' }, { status: 404 });
    }
    if (!recurso.gratis) return NextResponse.json({ error: AVISO_COMPRAS }, { status: 403 });
    await prisma.recursoObtenido.create({ data: { usuarioId: sesion.userId, recursoId: recurso.id } });
  }

  return NextResponse.json({ ok: true, url: recurso.archivoUrl, nombre: recurso.archivoNombre, aviso: AVISO_DESCARGA });
}
