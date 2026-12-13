import { randomInt } from 'crypto';

/**
 * Constancias de los cursos. La calificación y las reglas de las preguntas
 * viven en lib/estructuraCurso.ts; el cierre del curso en lib/progresoCurso.ts.
 * Las respuestas correctas NUNCA salen del servidor antes de contestar.
 */

// Sin 0/O/1/I para que el folio se pueda dictar o copiar sin errores.
const ALFABETO_FOLIO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generarFolio(fecha: Date = new Date()): string {
  let aleatorio = '';
  for (let i = 0; i < 8; i++) aleatorio += ALFABETO_FOLIO[randomInt(ALFABETO_FOLIO.length)];
  return `MACH-${fecha.getFullYear()}-${aleatorio.slice(0, 4)}-${aleatorio.slice(4)}`;
}

export function folioValido(folio: string): boolean {
  return /^MACH-\d{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(folio);
}

