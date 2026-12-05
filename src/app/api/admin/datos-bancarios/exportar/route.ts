import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { leerDatosBancarios } from '@/lib/datosBancariosServidor';
import {
  GANANCIAS_VACIAS,
  construirCsvPagosGanancias,
  nombreArchivoPagosGanancias,
  resumirGanancias,
  type FilaExportacion,
} from '@/lib/exportarPagosGanancias';

export const dynamic = 'force-dynamic';

/**
 * CSV con los datos de pago (descifrados) y las ganancias de TODOS los usuarios,
 * para preparar pagos. Solo Administrador. Los espacios reservados (sin persona
 * real) no aparecen.
 */
export async function GET() {
  const token = cookies().get('session')?.value;
  const s = token ? verifySession(token) : null;
  if (!s || s.rol !== 'ADMINISTRADOR') return NextResponse.json({ error: 'No autorizado' }, { status: 403 });

  const [usuarios, conDatos, grupos] = await Promise.all([
    prisma.user.findMany({
      where: { reservado: false },
      select: { id: true, nombre: true, apellido: true, correo: true, rol: true, suscripcion: true, status: true },
      orderBy: [{ nombre: 'asc' }, { apellido: 'asc' }],
    }),
    prisma.datosBancarios.findMany({ select: { usuarioId: true } }),
    prisma.regaliaRedAlterna.groupBy({
      by: ['beneficiarioId', 'nivel', 'simulada'],
      _sum: { monto: true },
      _count: { _all: true },
    }),
  ]);

  const ganancias = resumirGanancias(
    grupos.map((g) => ({
      beneficiarioId: g.beneficiarioId,
      nivel: g.nivel,
      simulada: g.simulada,
      monto: Number(g._sum.monto ?? 0),
      cantidad: g._count._all,
    }))
  );
  const idsConDatos = new Set(conDatos.map((c) => c.usuarioId));

  let fallidos = 0;
  const filas: FilaExportacion[] = [];
  for (const u of usuarios) {
    let datosPago: FilaExportacion['datosPago'] = null;
    if (idsConDatos.has(u.id)) {
      try {
        datosPago = await leerDatosBancarios(u.id);
      } catch {
        datosPago = 'ERROR';
        fallidos++;
      }
    }
    filas.push({
      nombre: `${u.nombre} ${u.apellido}`.replace(/\s+/g, ' ').trim(),
      correo: u.correo,
      rol: u.rol,
      suscripcion: u.suscripcion,
      estado: u.status,
      datosPago,
      ganancias: ganancias.get(u.id) ?? GANANCIAS_VACIAS,
    });
  }

  console.info(`[pagos-ganancias] admin ${s.userId} exportó ${filas.length} usuarios (${idsConDatos.size} con datos de pago, ${fallidos} con error)`);
  return new NextResponse(construirCsvPagosGanancias(filas), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${nombreArchivoPagosGanancias()}"`,
      'Cache-Control': 'no-store',
    },
  });
}
