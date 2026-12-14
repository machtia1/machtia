import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validarRecurso } from '@/lib/biblioteca';
import { sesionSubeRecursos } from '@/lib/bibliotecaServidor';

/** Mis recursos (del Proveedor o del Administrador). */
export async function GET() {
  const sesion = sesionSubeRecursos();
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
  const filas = await prisma.recursoDigital.findMany({
    where: { proveedorId: sesion.userId },
    orderBy: { creadoEn: 'desc' },
    select: {
      id: true, titulo: true, tipo: true, formato: true, gratis: true, precio: true, portadaUrl: true,
      activo: true, borrador: true, ocultoPorAdmin: true, archivoTamano: true,
      _count: { select: { obtenidos: true, guardados: true } },
    },
  });
  return NextResponse.json({ recursos: filas.map((r) => ({ ...r, precio: r.precio == null ? null : Number(r.precio) })) });
}

/** Crea un recurso nuevo. Con publicar=true aparece en la tienda; si no, queda como borrador. */
export async function POST(request: Request) {
  const sesion = sesionSubeRecursos();
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
  const v = validarRecurso(await request.json().catch(() => null));
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
  const { publicar, ...datos } = v.datos;
  // Solo el Administrador decide qué va en Destacados.
  if (sesion.rol !== 'ADMINISTRADOR') datos.destacado = false;
  const creado = await prisma.recursoDigital.create({
    data: { ...datos, proveedorId: sesion.userId, activo: publicar, borrador: !publicar },
    select: { id: true },
  });
  return NextResponse.json({ ok: true, id: creado.id });
}
