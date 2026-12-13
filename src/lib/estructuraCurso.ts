/**
 * Reglas y lógica PURA (sin base de datos) de la estructura de los cursos:
 * Clases → Lecciones → preguntas, el recorrido del alumno, la calificación de
 * las preguntas y qué pasa al agotar los intentos. Se usa en el navegador y
 * en el servidor para que las reglas sean exactamente las mismas.
 *
 * Acordado con el cliente (diciembre 2026):
 *  - Curso/Taller: de 2 a 12 Clases; cada Clase de 2 a 4 Lecciones; cada
 *    Lección dura de 5 a 15 min.
 *  - Curso/Taller Rápido (solo Cursos y Talleres, no Cursos Especiales): de 2 a
 *    6 Lecciones sueltas (sin Clases), de 10 a 40 min en total.
 *  - Preguntas, a elección del Profesor: hasta 2 entre Lecciones, hasta 8
 *    acumuladas por Clase, todas al final del curso (hasta 30) o ninguna.
 *  - Cada pregunta: de 2 a 6 opciones, hasta 2 correctas; acierta con una de
 *    las correctas o con las dos.
 *  - Si hay preguntas son obligatorias para avanzar. Política: mostrar las
 *    respuestas correctas, o hasta 3 intentos; al agotarlos el Profesor decide:
 *    dejar avanzar, repetir la Lección o repetir la Clase.
 */

export const LIMITES = {
  CLASES_MIN: 2,
  CLASES_MAX: 12,
  LECCIONES_POR_CLASE_MIN: 2,
  LECCIONES_POR_CLASE_MAX: 4,
  LECCION_MIN_SEG: 5 * 60,
  LECCION_MAX_SEG: 15 * 60,
  RAPIDO_LECCIONES_MIN: 2,
  RAPIDO_LECCIONES_MAX: 6,
  RAPIDO_MIN_SEG: 10 * 60,
  RAPIDO_MAX_SEG: 40 * 60,
  /** Margen para el redondeo de la duración que informa el navegador. */
  TOLERANCIA_SEG: 3,
  PREGUNTAS_ENTRE_LECCIONES: 2,
  PREGUNTAS_POR_CLASE: 8,
  PREGUNTAS_AL_FINAL: 30,
  OPCIONES_MIN: 2,
  OPCIONES_MAX: 6,
  CORRECTAS_MAX: 2,
  PUNTOS_MIN: 1,
  PUNTOS_MAX: 10,
  INTENTOS_MIN: 1,
  INTENTOS_MAX: 3,
  /** Una lección cuenta como vista al llegar al final (últimos 2 s por precisión del reproductor). */
  MARGEN_FINAL_SEG: 2,
} as const;

export type ModoPreguntas = 'ENTRE_LECCIONES' | 'POR_CLASE' | 'AL_FINAL' | 'SIN_PREGUNTAS';
export type PoliticaRespuesta = 'MOSTRAR_RESPUESTAS' | 'REINTENTOS';
export type AccionAlAgotar = 'AVANZAR' | 'REPETIR_LECCION' | 'REPETIR_CLASE';
export type ModoVisualizacion = 'ESTUDIANTE' | 'MONITOR';

export const MODOS_PREGUNTAS: { valor: ModoPreguntas; texto: string; ayuda: string }[] = [
  { valor: 'ENTRE_LECCIONES', texto: 'Entre Lecciones', ayuda: 'Hasta 2 preguntas al terminar cada Lección.' },
  { valor: 'POR_CLASE', texto: 'Por Clase', ayuda: 'Hasta 8 preguntas acumuladas al terminar cada Clase.' },
  { valor: 'AL_FINAL', texto: 'Al final del curso', ayuda: 'Todas las preguntas juntas al terminar el curso (hasta 30).' },
  { valor: 'SIN_PREGUNTAS', texto: 'Sin preguntas', ayuda: 'El curso no tiene evaluaciones.' },
];

export function topePreguntas(modo: ModoPreguntas): number {
  if (modo === 'ENTRE_LECCIONES') return LIMITES.PREGUNTAS_ENTRE_LECCIONES;
  if (modo === 'POR_CLASE') return LIMITES.PREGUNTAS_POR_CLASE;
  if (modo === 'AL_FINAL') return LIMITES.PREGUNTAS_AL_FINAL;
  return 0;
}

/** "5:07" a partir de segundos. */
export function formatearSegundos(seg: number): string {
  const s = Math.max(0, Math.round(seg));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Revisa que la duración de UNA lección (en segundos) esté entre 5 y 15 min. */
export function revisarDuracionLeccion(seg: number): string | null {
  const t = LIMITES.TOLERANCIA_SEG;
  if (!Number.isFinite(seg) || seg <= 0) return 'No pudimos leer la duración del video. Sube un MP4 estándar.';
  if (seg < LIMITES.LECCION_MIN_SEG - t || seg > LIMITES.LECCION_MAX_SEG + t) {
    return `El video dura ${formatearSegundos(seg)}; cada Lección debe durar entre 5 y 15 minutos.`;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Recorrido del alumno                                                */
/* ------------------------------------------------------------------ */

export interface LeccionEstructura {
  id: string;
  claseId: string | null;
  orden: number;
  /** Preguntas que cuelgan de esta lección (modo ENTRE_LECCIONES). */
  numPreguntas: number;
}

export interface ClaseEstructura {
  id: string;
  orden: number;
  /** Preguntas que cuelgan de la Clase (modo POR_CLASE). */
  numPreguntas: number;
}

export type Paso =
  | { tipo: 'LECCION'; leccionId: string; claseId: string | null }
  | { tipo: 'EVALUACION'; bloque: string; leccionId: string | null; claseId: string | null; numPreguntas: number };

export const bloqueLeccion = (id: string) => `L:${id}`;
export const bloqueClase = (id: string) => `C:${id}`;
export const bloqueFinal = (cursoId: string) => `F:${cursoId}`;

/**
 * Orden en que se recorre el curso: lecciones en su orden y, según el modo de
 * preguntas del curso, los bloques de evaluación (al terminar una lección, al
 * terminar una Clase, o al final). Solo cuentan las preguntas del modo activo.
 */
export function construirRuta(
  cursoId: string,
  modo: ModoPreguntas,
  clases: ClaseEstructura[],
  lecciones: LeccionEstructura[],
  numPreguntasFinales: number
): Paso[] {
  const ls = [...lecciones].sort((a, b) => a.orden - b.orden);
  const claseDe = new Map(clases.map((c) => [c.id, c]));
  const pasos: Paso[] = [];
  ls.forEach((l, i) => {
    pasos.push({ tipo: 'LECCION', leccionId: l.id, claseId: l.claseId });
    if (modo === 'ENTRE_LECCIONES' && l.numPreguntas > 0) {
      pasos.push({ tipo: 'EVALUACION', bloque: bloqueLeccion(l.id), leccionId: l.id, claseId: l.claseId, numPreguntas: l.numPreguntas });
    }
    const siguiente = ls[i + 1];
    const terminaClase = l.claseId !== null && (!siguiente || siguiente.claseId !== l.claseId);
    if (modo === 'POR_CLASE' && terminaClase) {
      const c = claseDe.get(l.claseId as string);
      if (c && c.numPreguntas > 0) {
        pasos.push({ tipo: 'EVALUACION', bloque: bloqueClase(c.id), leccionId: null, claseId: c.id, numPreguntas: c.numPreguntas });
      }
    }
  });
  if (modo === 'AL_FINAL' && numPreguntasFinales > 0) {
    pasos.push({ tipo: 'EVALUACION', bloque: bloqueFinal(cursoId), leccionId: null, claseId: null, numPreguntas: numPreguntasFinales });
  }
  return pasos;
}

export interface EstadoRuta {
  /** Por paso: true si ya está hecho. */
  hechos: boolean[];
  /** Índice del primer paso pendiente (o -1 si terminó todo). */
  siguiente: number;
  /** En Modo Estudiante: índice del primer bloque de preguntas sin resolver (o -1). Lo que está después está bloqueado. */
  bloqueoDesde: number;
  completo: boolean;
}

/** Modo Monitor no tiene preguntas: los bloques de evaluación no cuentan. */
export function estadoRuta(
  ruta: Paso[],
  modo: ModoVisualizacion,
  leccionesVistas: Set<string>,
  bloquesResueltos: Set<string>
): EstadoRuta {
  const hechos = ruta.map((p) => {
    if (p.tipo === 'LECCION') return leccionesVistas.has(p.leccionId);
    return modo === 'MONITOR' ? true : bloquesResueltos.has(p.bloque);
  });
  const siguiente = hechos.findIndex((h) => !h);
  const bloqueoDesde =
    modo === 'MONITOR' ? -1 : ruta.findIndex((p, i) => p.tipo === 'EVALUACION' && !hechos[i]);
  return { hechos, siguiente, bloqueoDesde, completo: siguiente === -1 };
}

/** ¿Se puede abrir/completar la lección en esa posición? (no si hay un bloque obligatorio sin resolver antes). */
export function leccionDesbloqueada(ruta: Paso[], estado: EstadoRuta, leccionId: string): boolean {
  const idx = ruta.findIndex((p) => p.tipo === 'LECCION' && p.leccionId === leccionId);
  if (idx === -1) return false;
  return estado.bloqueoDesde === -1 || idx < estado.bloqueoDesde;
}

/* ------------------------------------------------------------------ */
/* Calificación y política de intentos                                 */
/* ------------------------------------------------------------------ */

export interface PreguntaCalificable {
  id: string;
  correctas: number[];
  puntos: number;
}

export type Respuestas = Record<string, number[]>;

/**
 * Una pregunta es correcta si la persona marcó al menos una opción y TODAS
 * las que marcó son correctas (con una de las dos correctas basta; con las
 * dos también). Si marca alguna incorrecta, falla.
 */
export function esRespuestaCorrecta(correctas: number[], dadas: number[]): boolean {
  const unicas = Array.from(new Set(dadas));
  return unicas.length > 0 && unicas.every((d) => correctas.includes(d));
}

/** Nota de 0 a "max" como promedio ponderado por los puntos de cada pregunta. */
export function calificarBloque(preguntas: PreguntaCalificable[], respuestas: Respuestas, max: number) {
  const detalle: Record<string, boolean> = {};
  let ganados = 0;
  let totales = 0;
  let aciertos = 0;
  for (const p of preguntas) {
    const ok = esRespuestaCorrecta(p.correctas, respuestas[p.id] ?? []);
    detalle[p.id] = ok;
    totales += p.puntos;
    if (ok) {
      ganados += p.puntos;
      aciertos += 1;
    }
  }
  const nota = totales > 0 ? Math.round((ganados / totales) * max) : 0;
  return { nota, aciertos, total: preguntas.length, puntosGanados: ganados, puntosTotales: totales, detalle };
}

export type TipoBloque = 'L' | 'C' | 'F';

export const tipoDeBloque = (bloque: string): TipoBloque => (bloque.startsWith('C:') ? 'C' : bloque.startsWith('F:') ? 'F' : 'L');

export interface ResultadoIntento {
  intentos: number;
  aprobado: boolean;
  /** true = ya puede avanzar. */
  resuelto: boolean;
  /** Intentos que le quedan (solo con política de reintentos y si aún no resuelve). */
  quedan: number | null;
  /** Se muestran las respuestas correctas (política MOSTRAR_RESPUESTAS). */
  mostrarRespuestas: boolean;
  /** Al agotar los intentos: qué hay que repetir. */
  reinicio: 'LECCION' | 'CLASE' | null;
}

/** Decide qué pasa después de calificar un intento, según lo que configuró el Profesor. */
export function resolverIntento(p: {
  politica: PoliticaRespuesta;
  maxIntentos: number;
  accion: AccionAlAgotar;
  calificacionMinima: number;
  nota: number;
  intentosPrevios: number;
  bloque: TipoBloque;
}): ResultadoIntento {
  const intentos = p.intentosPrevios + 1;
  const aprobado = p.nota >= p.calificacionMinima;
  if (p.politica === 'MOSTRAR_RESPUESTAS') {
    return { intentos, aprobado, resuelto: true, quedan: null, mostrarRespuestas: true, reinicio: null };
  }
  if (aprobado) return { intentos, aprobado, resuelto: true, quedan: null, mostrarRespuestas: false, reinicio: null };
  const max = Math.min(LIMITES.INTENTOS_MAX, Math.max(LIMITES.INTENTOS_MIN, p.maxIntentos));
  if (intentos < max) {
    return { intentos, aprobado, resuelto: false, quedan: max - intentos, mostrarRespuestas: false, reinicio: null };
  }
  // Intentos agotados: decide el Profesor. En el examen final no hay qué repetir.
  if (p.bloque === 'F' || p.accion === 'AVANZAR') {
    return { intentos, aprobado, resuelto: true, quedan: 0, mostrarRespuestas: false, reinicio: null };
  }
  const reinicio = p.bloque === 'C' || p.accion === 'REPETIR_CLASE' ? 'CLASE' : 'LECCION';
  return { intentos, aprobado, resuelto: false, quedan: 0, mostrarRespuestas: false, reinicio };
}

/**
 * Qué se borra del avance para "repetir": las lecciones y los bloques de
 * preguntas del alcance (Lección, o Clase completa). En un Curso Rápido (sin
 * Clases), repetir la Clase equivale a repetir todas sus lecciones.
 */
export function alcanceDeReinicio(
  bloque: string,
  reinicio: 'LECCION' | 'CLASE',
  clases: ClaseEstructura[],
  lecciones: LeccionEstructura[]
): { leccionIds: string[]; bloques: string[] } {
  const tipo = tipoDeBloque(bloque);
  const id = bloque.slice(2);
  let leccionIds: string[] = [];
  let claseId: string | null = null;

  if (tipo === 'C') {
    claseId = id;
    leccionIds = lecciones.filter((l) => l.claseId === id).map((l) => l.id);
  } else if (reinicio === 'LECCION') {
    leccionIds = [id];
  } else {
    const l = lecciones.find((x) => x.id === id);
    claseId = l?.claseId ?? null;
    leccionIds = claseId ? lecciones.filter((x) => x.claseId === claseId).map((x) => x.id) : lecciones.map((x) => x.id);
  }
  const bloques = new Set<string>([bloque, ...leccionIds.map(bloqueLeccion)]);
  if (claseId && clases.some((c) => c.id === claseId)) bloques.add(bloqueClase(claseId));
  return { leccionIds, bloques: Array.from(bloques) };
}

/** Promedio simple de las mejores notas de los bloques (informativo para el Modo Estudiante). */
export function promedioNotas(notas: number[]): number {
  return notas.length === 0 ? 0 : Math.round(notas.reduce((a, b) => a + b, 0) / notas.length);
}
