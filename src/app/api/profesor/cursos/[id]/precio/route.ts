import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { leerPrecio } from '@/lib/preciosCursos';
import { sesionProfesor } from '@/lib/cursosProfesorServidor';

/**
 * Cambia solo el precio de un curso propio, en cualquier momento, sin
 * tener que volver a guardar todo el curso. En un curso especial el precio
 * es obligatorio (mayor a 0).
 */
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const sesion = sesionProfesor();
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 403 });

  const cuerpo = (await request.json().catch(() => null)) as { precio?: unknown } | null;
  const precio = leerPrecio(cuerpo?.precio);
  if (Number.isNaN(precio)) {
    return NextResponse.json({ error: 'Escribe un precio válido (0 o mayor).' }, { status: 400 });
  }

  const curso = await prisma.curso.findUnique({
    where: { id: params.id },
    select: { id: true, autorId: true, modalidad: true },
  });
  if (!curso || curso.autorId !== sesion.userId) {
    return NextResponse.json({ error: 'Curso no encontrado' }, { status: 404 });
  }
  if (curso.modalidad === 'ESPECIAL' && (precio === null || precio <= 0)) {
    return NextResponse.json({ error: 'Un curso especial necesita un precio mayor a 0.' }, { status: 400 });
  }

  await prisma.curso.update({ where: { id: curso.id }, data: { precio } });
  return NextResponse.json({ ok: true, precio });
}
