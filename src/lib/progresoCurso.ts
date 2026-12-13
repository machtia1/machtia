import { prisma } from './prisma';
import { generarFolio } from './evaluacionModulos';
import {
  construirRuta,
  estadoRuta,
  promedioNotas,
  type ClaseEstructura,
  type LeccionEstructura,
  type ModoPreguntas,
  type ModoVisualizacion,
  type Paso,
} from './estructuraCurso';

/** Estructura mínima del curso para armar el recorrido (servidor). */
export async function cargarEstructura(cursoId: string) {
  const [clases, lecciones, numFinales] = await Promise.all([
    prisma.clase.findMany({
      where: { cursoId },
      orderBy: { orden: 'asc' },
      select: { id: true, orden: true, titulo: true, _count: { select: { preguntas: true } } },
    }),
    prisma.leccion.findMany({
      where: { cursoId },
      orderBy: { orden: 'asc' },
      select: { id: true, claseId: true, orden: true, titulo: true, _count: { select: { preguntas: true } } },
    }),
    prisma.preguntaModulo.count({ where: { cursoId } }),
  ]);
  const clasesE: ClaseEstructura[] = clases.map((c) => ({ id: c.id, orden: c.orden, numPreguntas: c._count.preguntas }));
  const leccionesE: LeccionEstructura[] = lecciones.map((l) => ({
    id: l.id,
    claseId: l.claseId,
    orden: l.orden,
    numPreguntas: l._count.preguntas,
  }));
  return { clases, lecciones, clasesE, leccionesE, numFinales };
}

export function rutaDelCurso(
  cursoId: string,
  modo: ModoPreguntas,
  e: { clasesE: ClaseEstructura[]; leccionesE: LeccionEstructura[]; numFinales: number }
): Paso[] {
  return construirRuta(cursoId, modo, e.clasesE, e.leccionesE, e.numFinales);
}

/**
 * Revisa el avance de una inscripción: actualiza el % y, al terminar todo el
 * recorrido, la marca como completada y emite la Constancia (una sola vez).
 * En Modo Estudiante hay que resolver todas las preguntas; en Modo Monitor
 * basta ver todos los videos. La Constancia es la misma y no lleva calificación.
 * Es idempotente: se puede llamar tras cualquier acción del alumno.
 */
export async function evaluarCierreCurso(inscripcionId: string) {
  const insc = await prisma.inscripcionCurso.findUnique({
    where: { id: inscripcionId },
    include: {
      usuario: { select: { id: true, nombre: true, apellido: true } },
      curso: {
        select: {
          id: true,
          titulo: true,
          horas: true,
          duracionMinutos: true,
          modoPreguntas: true,
          calificacionMaxima: true,
          instructor: { select: { nombre: true } },
          autor: { select: { nombre: true, apellido: true } },
        },
      },
      leccionesCompletadas: { select: { leccionId: true } },
      resultadosBloque: { select: { bloque: true, mejorNota: true, resuelto: true } },
      certificado: { select: { folio: true } },
    },
  });
  if (!insc) return null;

  const resultado = {
    modo: insc.modo as ModoVisualizacion | null,
    terminado: false,
    progreso: insc.progreso,
    promedio: null as number | null,
    folio: insc.certificado?.folio ?? null,
  };
  if (!insc.modo) return resultado;

  const curso = insc.curso;
  const est = await cargarEstructura(curso.id);
  const ruta = rutaDelCurso(curso.id, curso.modoPreguntas, est);
  const vistas = new Set(insc.leccionesCompletadas.map((l) => l.leccionId));
  const resueltos = new Set(insc.resultadosBloque.filter((r) => r.resuelto).map((r) => r.bloque));
  const estado = estadoRuta(ruta, insc.modo, vistas, resueltos);

  const hechos = estado.hechos.filter(Boolean).length;
  const progreso = ruta.length > 0 ? Math.round((hechos / ruta.length) * 100) : 0;
  resultado.progreso = progreso;
  resultado.terminado = estado.completo && ruta.length > 0;

  const notas =
    insc.modo === 'ESTUDIANTE'
      ? insc.resultadosBloque.filter((r) => ruta.some((p) => p.tipo === 'EVALUACION' && p.bloque === r.bloque)).map((r) => r.mejorNota)
      : [];
  const promedio = notas.length > 0 ? promedioNotas(notas) : null;
  resultado.promedio = promedio;

  await prisma.inscripcionCurso.update({
    where: { id: insc.id },
    data: { progreso, completado: resultado.terminado, calificacionEvaluacion: resultado.terminado ? promedio : null },
  });

  if (resultado.terminado && !insc.certificado) {
    const instructor =
      curso.instructor?.nombre ?? (curso.autor ? `${curso.autor.nombre} ${curso.autor.apellido}`.trim() : null);
    const horas = curso.horas ?? (curso.duracionMinutos > 0 ? Math.round((curso.duracionMinutos / 60) * 10) / 10 : null);
    for (let intento = 0; intento < 5; intento++) {
      try {
        const cert = await prisma.certificado.create({
          data: {
            folio: generarFolio(),
            inscripcionId: insc.id,
            usuarioId: insc.usuario.id,
            cursoId: curso.id,
            nombreAlumno: `${insc.usuario.nombre} ${insc.usuario.apellido}`.trim(),
            tituloCurso: curso.titulo,
            instructor,
            horas,
            // La Constancia no imprime calificación (igual en Modo Estudiante y Monitor).
            calificacion: null,
            calificacionMaxima: curso.calificacionMaxima,
          },
        });
        resultado.folio = cert.folio;
        break;
      } catch (e: unknown) {
        const code = (e as { code?: string }).code;
        if (code !== 'P2002') throw e;
        const ya = await prisma.certificado.findUnique({ where: { inscripcionId: insc.id }, select: { folio: true } });
        if (ya) {
          resultado.folio = ya.folio;
          break;
        }
      }
    }
  }
  return resultado;
}

/** Contexto del alumno en un curso: inscripción, modo, recorrido y qué lleva hecho. */
export async function contextoAlumno(cursoId: string, usuarioId: string) {
  const insc = await prisma.inscripcionCurso.findUnique({
    where: { usuarioId_cursoId: { usuarioId, cursoId } },
    include: {
      leccionesCompletadas: { select: { leccionId: true } },
      resultadosBloque: true,
    },
  });
  const curso = await prisma.curso.findUnique({
    where: { id: cursoId },
    select: {
      id: true,
      activo: true,
      modoPreguntas: true,
      politicaRespuesta: true,
      maxIntentos: true,
      accionAlAgotar: true,
      calificacionMinima: true,
      calificacionMaxima: true,
    },
  });
  if (!curso) return null;
  const est = await cargarEstructura(cursoId);
  const ruta = rutaDelCurso(cursoId, curso.modoPreguntas, est);
  const vistas = new Set(insc?.leccionesCompletadas.map((l) => l.leccionId) ?? []);
  const resueltos = new Set(insc?.resultadosBloque.filter((r) => r.resuelto).map((r) => r.bloque) ?? []);
  const modo = (insc?.modo ?? null) as ModoVisualizacion | null;
  const estado = estadoRuta(ruta, modo ?? 'ESTUDIANTE', vistas, resueltos);
  return { curso, insc, est, ruta, vistas, resueltos, modo, estado };
}
