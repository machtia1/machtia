import { NextResponse } from 'next/server';
import { AVISO_COMPRAS, revisarPagoSimulado } from '@/lib/biblioteca';
import { sesionBiblioteca } from '@/lib/bibliotecaServidor';

/**
 * Pago simulado (vista de demostración para capacitar). Revisa que los datos
 * estén llenos, pero NO cobra, NO guarda los datos de la tarjeta y NO registra
 * ninguna compra: siempre responde "compras directas aún no disponibles".
 */
export async function POST(request: Request) {
  const sesion = sesionBiblioteca();
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  let cuerpo: unknown = null;
  try {
    cuerpo = await request.json();
  } catch {
    /* sin datos */
  }
  const problema = revisarPagoSimulado(cuerpo);
  if (problema) return NextResponse.json({ error: problema }, { status: 400 });
  return NextResponse.json({ ok: false, error: AVISO_COMPRAS, noDisponible: true }, { status: 503 });
}
