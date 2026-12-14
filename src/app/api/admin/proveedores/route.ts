import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { sesionAdminBiblioteca } from '@/lib/bibliotecaServidor';

export async function GET() {
  if (!sesionAdminBiblioteca()) return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
  const filas = await prisma.user.findMany({
    where: { rol: 'PROVEEDOR' },
    orderBy: { nombre: 'asc' },
    select: {
      id: true, nombre: true, apellido: true, correo: true, status: true,
      recursosDigitales: { select: { id: true } },
    },
  });
  return NextResponse.json({
    proveedores: filas.map(({ recursosDigitales, ...p }) => ({ ...p, totalRecursos: recursosDigitales.length })),
  });
}

/** El Administrador crea el perfil de Proveedor (no se registran solos). */
export async function POST(request: Request) {
  if (!sesionAdminBiblioteca()) return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
  const d = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const nombre = typeof d.nombre === 'string' ? d.nombre.trim().slice(0, 60) : '';
  const apellido = typeof d.apellido === 'string' ? d.apellido.trim().slice(0, 60) : '';
  const correo = typeof d.correo === 'string' ? d.correo.trim().toLowerCase().slice(0, 120) : '';
  const password = typeof d.password === 'string' ? d.password : '';
  if (!nombre || !apellido) return NextResponse.json({ error: 'Escribe el nombre y el apellido.' }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return NextResponse.json({ error: 'Escribe un correo válido.' }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: 'La contraseña debe tener al menos 8 caracteres.' }, { status: 400 });
  if (await prisma.user.findUnique({ where: { correo }, select: { id: true } })) {
    return NextResponse.json({ error: 'Ya existe una cuenta con ese correo.' }, { status: 409 });
  }
  const creado = await prisma.user.create({
    data: {
      nombre,
      apellido,
      correo,
      passwordHash: await bcrypt.hash(password, 10),
      rol: 'PROVEEDOR',
      status: 'ACTIVA',
      correoConfirmado: true,
    },
    select: { id: true },
  });
  return NextResponse.json({ ok: true, id: creado.id });
}
