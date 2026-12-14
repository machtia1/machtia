import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { COMPARTIR_ACTIVO, MAX_RECURSO_BYTES } from '@/lib/biblioteca';
import { sesionBiblioteca } from '@/lib/bibliotecaServidor';

const NO_DISPONIBLE = 'Compartir archivos aún no está habilitado.';

export async function GET() {
  const sesion = sesionBiblioteca();
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!COMPARTIR_ACTIVO) return NextResponse.json({ activo: false, archivos: [] });
  const archivos = await prisma.archivoCompartido.findMany({
    orderBy: { creadoEn: 'desc' },
    take: 100,
    select: { id: true, titulo: true, descripcion: true, archivoUrl: true, archivoNombre: true, archivoTamano: true, creadoEn: true },
  });
  return NextResponse.json({ activo: true, archivos });
}

export async function POST(request: Request) {
  const sesion = sesionBiblioteca();
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!COMPARTIR_ACTIVO) return NextResponse.json({ error: NO_DISPONIBLE }, { status: 403 });
  const d = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const titulo = typeof d.titulo === 'string' ? d.titulo.trim().slice(0, 120) : '';
  const archivoUrl = typeof d.archivoUrl === 'string' && /^https?:\/\//.test(d.archivoUrl) ? d.archivoUrl : '';
  const tamano = Math.floor(Number(d.archivoTamano) || 0);
  if (titulo.length < 3 || !archivoUrl) return NextResponse.json({ error: 'Escribe un título y sube el archivo.' }, { status: 400 });
  if (tamano < 0 || tamano > MAX_RECURSO_BYTES) return NextResponse.json({ error: 'El archivo no puede pesar más de 1 GB.' }, { status: 400 });
  const creado = await prisma.archivoCompartido.create({
    data: {
      usuarioId: sesion.userId,
      titulo,
      descripcion: typeof d.descripcion === 'string' ? d.descripcion.trim().slice(0, 1000) : '',
      archivoUrl,
      archivoNombre: typeof d.archivoNombre === 'string' ? d.archivoNombre.slice(0, 200) : 'archivo',
      archivoTamano: tamano,
    },
    select: { id: true },
  });
  return NextResponse.json({ ok: true, id: creado.id });
}
