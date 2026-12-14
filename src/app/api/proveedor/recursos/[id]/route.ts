import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validarRecurso } from '@/lib/biblioteca';
import { sesionSubeRecursos } from '@/lib/bibliotecaServidor';

async function propio(id: string, userId: string) {
  return prisma.recursoDigital.findFirst({ where: { id, proveedorId: userId } });
}

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const sesion = sesionSubeRecursos();
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
  const r = await propio(params.id, sesion.userId);
  if (!r) return NextResponse.json({ error: 'No encontrado' }, { status: 404 });
  return NextResponse.json({ recurso: { ...r, precio: r.precio == null ? null : Number(r.precio) } });
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const sesion = sesionSubeRecursos();
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
  if (!(await propio(params.id, sesion.userId))) return NextResponse.json({ error: 'No encontrado' }, { status: 404 });
  const v = validarRecurso(await request.json().catch(() => null));
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
  const { publicar, destacado, ...datos } = v.datos;
  // Solo el Administrador decide qué va en Destacados.
  const extra = sesion.rol === 'ADMINISTRADOR' ? { destacado } : {};
  await prisma.recursoDigital.update({ where: { id: params.id }, data: { ...datos, ...extra, activo: publicar, borrador: !publicar } });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const sesion = sesionSubeRecursos();
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
  const borrados = await prisma.recursoDigital.deleteMany({ where: { id: params.id, proveedorId: sesion.userId } });
  if (!borrados.count) return NextResponse.json({ error: 'No encontrado' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
