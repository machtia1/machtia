import { prisma } from '@/lib/prisma';

export type MotivoSinAcceso = 'PROXIMAMENTE' | 'REQUIERE_COMPRA' | null;

export interface ResultadoAcceso {
  existe: boolean;
  acceso: boolean;
  motivo: MotivoSinAcceso;
  esDuenoOAdmin: boolean;
  comprado: boolean;
}

/**
 * Decide si una persona puede ver/cursar el contenido de un curso:
 *  - PRÓXIMAMENTE: nadie ve el contenido (solo el profesor dueño y el admin).
 *  - ESPECIAL: hay que tener la compra PAGADA (o ser el profesor dueño / admin).
 *  - PLATAFORMA activo: como siempre.
 */
export async function calcularAcceso(
  cursoId: string,
  sesion: { userId: string; rol: string } | null
): Promise<ResultadoAcceso> {
  const curso = await prisma.curso.findUnique({
    where: { id: cursoId },
    select: { id: true, activo: true, modalidad: true, estadoCurso: true, autorId: true },
  });
  if (!curso || !curso.activo) {
    return { existe: false, acceso: false, motivo: null, esDuenoOAdmin: false, comprado: false };
  }
  const esDuenoOAdmin = !!sesion && (sesion.rol === 'ADMINISTRADOR' || curso.autorId === sesion.userId);
  if (esDuenoOAdmin) return { existe: true, acceso: true, motivo: null, esDuenoOAdmin, comprado: false };

  if (curso.estadoCurso === 'PROXIMAMENTE') {
    return { existe: true, acceso: false, motivo: 'PROXIMAMENTE', esDuenoOAdmin, comprado: false };
  }
  if (curso.modalidad === 'ESPECIAL') {
    const compra = sesion
      ? await prisma.compraCurso.findUnique({
          where: { usuarioId_cursoId: { usuarioId: sesion.userId, cursoId: curso.id } },
          select: { estado: true },
        })
      : null;
    const comprado = compra?.estado === 'PAGADO';
    return { existe: true, acceso: comprado, motivo: comprado ? null : 'REQUIERE_COMPRA', esDuenoOAdmin, comprado };
  }
  return { existe: true, acceso: true, motivo: null, esDuenoOAdmin, comprado: false };
}

export function mensajeSinAcceso(motivo: MotivoSinAcceso): string {
  return motivo === 'PROXIMAMENTE'
    ? 'Este curso estará listo próximamente. Aún no se puede cursar.'
    : 'Este es un curso especial. Necesitas comprarlo para acceder al contenido.';
}
