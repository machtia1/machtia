import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { COMPARTIR_ACTIVO, tiposDePestana } from '@/lib/biblioteca';
import { DONDE_VISIBLE, SELECCION_PUBLICA, aPublico, sesionBiblioteca } from '@/lib/bibliotecaServidor';

/**
 * Lista de la tienda. vista: "todos" (por defecto), "guardados" o "compras".
 * Parámetros: pestana (todos/ebooks/...), q (búsqueda), gratis=1, orden.
 */
export async function GET(request: Request) {
  const sesion = sesionBiblioteca();
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const vista = searchParams.get('vista') ?? 'todos';
  const q = searchParams.get('q')?.trim().slice(0, 80) ?? '';
  const tipos = tiposDePestana(searchParams.get('pestana') ?? 'todos');
  const soloGratis = searchParams.get('gratis') === '1';
  const orden = searchParams.get('orden') ?? 'nuevos';

  const donde: Record<string, unknown> = { ...DONDE_VISIBLE };
  if (tipos) donde.tipo = { in: tipos };
  if (soloGratis) donde.gratis = true;
  if (q) {
    donde.OR = [
      { titulo: { contains: q, mode: 'insensitive' } },
      { descripcion: { contains: q, mode: 'insensitive' } },
      { formato: { contains: q, mode: 'insensitive' } },
    ];
  }
  if (vista === 'guardados') donde.guardados = { some: { usuarioId: sesion.userId } };
  if (vista === 'compras') {
    // "Mis compras" sigue mostrando lo que ya se obtuvo aunque el proveedor lo despublique.
    delete donde.activo;
    delete donde.borrador;
    donde.obtenidos = { some: { usuarioId: sesion.userId } };
  }

  const ordenPrisma =
    orden === 'precio-asc' ? [{ precio: 'asc' as const }] : orden === 'precio-desc' ? [{ precio: 'desc' as const }] : [{ creadoEn: 'desc' as const }];

  const [filas, guardados, obtenidos] = await Promise.all([
    prisma.recursoDigital.findMany({
      where: donde,
      select: SELECCION_PUBLICA,
      orderBy: ordenPrisma,
      take: 200,
    }),
    prisma.recursoGuardado.findMany({ where: { usuarioId: sesion.userId }, select: { recursoId: true } }),
    prisma.recursoObtenido.findMany({ where: { usuarioId: sesion.userId }, select: { recursoId: true } }),
  ]);

  const idsGuardados = new Set(guardados.map((g) => g.recursoId));
  const idsObtenidos = new Set(obtenidos.map((o) => o.recursoId));

  const recursos = filas.map((r) => ({
    ...aPublico(r),
    guardado: idsGuardados.has(r.id),
    obtenido: idsObtenidos.has(r.id),
  }));

  return NextResponse.json({
    recursos,
    totalCompras: idsObtenidos.size,
    totalGuardados: idsGuardados.size,
    compartirActivo: COMPARTIR_ACTIVO,
  });
}
