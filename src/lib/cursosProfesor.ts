import { leerPrecio } from '@/lib/preciosCursos';
import {
  LIMITES,
  revisarDuracionLeccion,
  topePreguntas,
  type AccionAlAgotar,
  type ModoPreguntas,
  type PoliticaRespuesta,
} from '@/lib/estructuraCurso';
/**
 * Datos y validación de los cursos que crea un Profesor/Facilitador.
 * Se usa tanto en el navegador (editor) como en el servidor (API), para que
 * las reglas sean exactamente las mismas en los dos lados.
 *
 * Estructura acordada (diciembre 2026): ver lib/estructuraCurso.ts
 *  - Curso/Taller: 2 a 12 Clases, 2 a 4 Lecciones por Clase, 5 a 15 min cada una
 *  - Rápido: 2 a 6 Lecciones sueltas, 10 a 40 min en total
 *  - Videos MP4 de máximo 200 MB; calificación de 0 a 100, mínima 70 por defecto
 */
export const MAX_VIDEO_BYTES = 200 * 1024 * 1024;
export const CALIFICACION_MINIMA_DEFECTO = 70;
export const CALIFICACION_MAXIMA_DEFECTO = 100;

export const CATEGORIAS = [
  { valor: 'NEGOCIOS', etiqueta: 'Negocios' },
  { valor: 'FINANZAS', etiqueta: 'Finanzas' },
  { valor: 'MARKETING', etiqueta: 'Marketing' },
  { valor: 'SALUD', etiqueta: 'Salud' },
  { valor: 'IDIOMAS', etiqueta: 'Idiomas' },
  { valor: 'HABILIDADES_DIGITALES', etiqueta: 'Habilidades digitales' },
] as const;

export interface PreguntaPayload {
  texto: string;
  opciones: string[];
  correctas: number[];
  /** Peso de la pregunta en la calificación (promedio ponderado). */
  puntos: number;
}

/** Una Lección: un video de 5 a 15 min (en un Curso Rápido, las sueltas). */
export interface LeccionPayload {
  id?: string;
  titulo: string;
  videoUrl: string;
  /** Duración exacta leída del video al subirlo. */
  duracionSegundos: number;
  /** Preguntas al terminar la lección (modo "Entre Lecciones"). */
  preguntas: PreguntaPayload[];
}

export interface ClasePayload {
  id?: string;
  titulo: string;
  lecciones: LeccionPayload[];
  /** Preguntas acumuladas de la Clase (modo "Por Clase"). */
  preguntas: PreguntaPayload[];
}

export interface ArchivoPayload {
  nombre: string;
  url: string;
  tamano: number;
}

export type ModalidadPayload = 'PLATAFORMA' | 'ESPECIAL';
export type EstadoCursoPayload = 'ACTIVO' | 'PROXIMAMENTE';
/** Curso = más teórico · Taller = más práctico (teoría-práctica). */
export type TipoContenidoPayload = 'CURSO' | 'TALLER';
export type NivelPayload = 'BASICO' | 'INTERMEDIO' | 'AVANZADO';
export const NIVELES_PAYLOAD: { valor: NivelPayload; texto: string }[] = [
  { valor: 'BASICO', texto: 'Básico' },
  { valor: 'INTERMEDIO', texto: 'Intermedio' },
  { valor: 'AVANZADO', texto: 'Avanzado' },
];

/** La portada debe ser PNG de exactamente 1920 × 1080 px y pesar máximo 5 MB. */
export const PORTADA_ANCHO = 1920;
export const PORTADA_ALTO = 1080;
export const MAX_PORTADA_BYTES = 5 * 1024 * 1024;

export interface CursoPayload {
  modalidad: ModalidadPayload;
  /** Curso o Taller (solo aplica a contenido de plataforma). */
  tipo: TipoContenidoPayload;
  nivel: NivelPayload;
  estadoCurso: EstadoCursoPayload;
  /** Precio (plataforma) o precio sugerido (especial). null = sin precio. */
  precio: number | null;
  trailerUrl: string;
  titulo: string;
  categoria: string;
  tema: string;
  temario: string;
  horas: number;
  portadaUrl: string;
  calificacionMinima: number;
  calificacionMaxima: number;
  permiteArchivos: boolean;
  /** Curso/Taller Rápido: sin Clases, de 2 a 6 Lecciones. */
  rapido: boolean;
  modoPreguntas: ModoPreguntas;
  politicaRespuesta: PoliticaRespuesta;
  maxIntentos: number;
  accionAlAgotar: AccionAlAgotar;
  /** Clases (cursos completos). Vacío en los Rápidos. */
  clases: ClasePayload[];
  /** Lecciones sueltas (solo Cursos/Talleres Rápidos). */
  lecciones: LeccionPayload[];
  /** Preguntas al final del curso (modo "Al final"). */
  preguntasFinales: PreguntaPayload[];
  archivos: ArchivoPayload[];
}

export interface PerfilPayload {
  nombrePublico: string;
  especialidad: string;
  estudios: string;
  fotoUrl: string;
}

export function cursoVacio(): CursoPayload {
  return {
    modalidad: 'PLATAFORMA',
    tipo: 'CURSO',
    nivel: 'BASICO',
    estadoCurso: 'ACTIVO',
    precio: null,
    trailerUrl: '',
    titulo: '',
    categoria: 'NEGOCIOS',
    tema: '',
    temario: '',
    horas: 1,
    portadaUrl: '',
    calificacionMinima: CALIFICACION_MINIMA_DEFECTO,
    calificacionMaxima: CALIFICACION_MAXIMA_DEFECTO,
    permiteArchivos: false,
    rapido: false,
    modoPreguntas: 'ENTRE_LECCIONES',
    politicaRespuesta: 'REINTENTOS',
    maxIntentos: 3,
    accionAlAgotar: 'AVANZAR',
    clases: [claseVacia(), claseVacia()],
    lecciones: [],
    preguntasFinales: [],
    archivos: [],
  };
}

export function leccionVacia(): LeccionPayload {
  return { titulo: '', videoUrl: '', duracionSegundos: 0, preguntas: [] };
}

export function claseVacia(): ClasePayload {
  return { titulo: '', lecciones: [leccionVacia(), leccionVacia()], preguntas: [] };
}

export function preguntaVacia(): PreguntaPayload {
  return { texto: '', opciones: ['', ''], correctas: [], puntos: 1 };
}

/** Todas las lecciones del curso en orden de recorrido. */
export function todasLasLecciones(c: Pick<CursoPayload, 'rapido' | 'clases' | 'lecciones'>): LeccionPayload[] {
  return c.rapido ? c.lecciones : c.clases.flatMap((cl) => cl.lecciones);
}

/** Minutos totales del curso (suma de los videos), redondeado hacia arriba. */
export function minutosTotales(c: Pick<CursoPayload, 'rapido' | 'clases' | 'lecciones'>): number {
  const seg = todasLasLecciones(c).reduce((a, l) => a + (l.duracionSegundos || 0), 0);
  return Math.ceil(seg / 60);
}

const esUrlHttps = (u: unknown): u is string => typeof u === 'string' && /^https:\/\/[^\s]+$/.test(u);
const texto = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const entero = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : NaN);

export interface ResultadoValidacion {
  errores: string[];
  /** true si el curso ya se puede mostrar al público (tiene portada y todos sus módulos tienen video). */
  publicable: boolean;
  /** Datos ya limpios, solo válidos si no hay errores. */
  limpio: CursoPayload | null;
}

/** Revisa y limpia un curso. Los errores impiden guardar; "publicable" decide si ya se muestra. */
export function validarCurso(entrada: unknown): ResultadoValidacion {
  const errores: string[] = [];
  const p = (entrada && typeof entrada === 'object' ? entrada : {}) as Record<string, unknown>;

  const titulo = texto(p.titulo, 120);
  const tema = texto(p.tema, 200);
  const temario = texto(p.temario, 4000);
  const categoria = typeof p.categoria === 'string' ? p.categoria : '';
  const horas = typeof p.horas === 'number' ? p.horas : Number(p.horas);
  const portadaUrl = esUrlHttps(p.portadaUrl) ? p.portadaUrl : '';
  const calMin = entero(p.calificacionMinima);
  const calMax = entero(p.calificacionMaxima);

  const modalidad: ModalidadPayload = p.modalidad === 'ESPECIAL' ? 'ESPECIAL' : 'PLATAFORMA';
  const tipo: TipoContenidoPayload = p.tipo === 'TALLER' ? 'TALLER' : 'CURSO';
  const nivel: NivelPayload = p.nivel === 'INTERMEDIO' || p.nivel === 'AVANZADO' ? p.nivel : 'BASICO';
  const estadoCurso: EstadoCursoPayload = p.estadoCurso === 'PROXIMAMENTE' ? 'PROXIMAMENTE' : 'ACTIVO';
  const precio = leerPrecio(p.precio);
  const trailerUrl = esUrlHttps(p.trailerUrl) ? p.trailerUrl : '';
  if (Number.isNaN(precio)) errores.push('El precio debe ser un número válido (0 o mayor).');
  if (modalidad === 'ESPECIAL' && (precio === null || Number.isNaN(precio) || precio <= 0)) {
    if (!Number.isNaN(precio)) errores.push('Un curso especial necesita un precio sugerido mayor a 0.');
  }

  if (!titulo) errores.push('Escribe el título del curso.');
  if (!CATEGORIAS.some((c) => c.valor === categoria)) errores.push('Elige la categoría del curso.');
  if (!tema) errores.push('Escribe el tema del curso.');
  if (!Number.isFinite(horas) || horas <= 0 || horas > 500) errores.push('Las horas del curso deben ser un número mayor a 0 (máximo 500).');
  if (!Number.isFinite(calMin) || !Number.isFinite(calMax) || calMin < 0 || calMax > 1000 || calMin > calMax || calMax < 1) {
    errores.push('La calificación mínima debe ser menor o igual a la máxima (por ejemplo, mínima 70 y máxima 100).');
  }

  const rapido = modalidad === 'PLATAFORMA' && p.rapido === true;
  const modoRaw = p.modoPreguntas;
  let modoPreguntas: ModoPreguntas =
    modoRaw === 'POR_CLASE' || modoRaw === 'AL_FINAL' || modoRaw === 'SIN_PREGUNTAS' ? modoRaw : 'ENTRE_LECCIONES';
  if (rapido && modoPreguntas === 'POR_CLASE') {
    errores.push('Un Curso Rápido no tiene Clases: las preguntas pueden ir entre Lecciones, al final o ninguna.');
    modoPreguntas = 'ENTRE_LECCIONES';
  }
  const politicaRespuesta: PoliticaRespuesta = p.politicaRespuesta === 'MOSTRAR_RESPUESTAS' ? 'MOSTRAR_RESPUESTAS' : 'REINTENTOS';
  const maxI = entero(p.maxIntentos);
  const maxIntentos = Number.isFinite(maxI) ? Math.min(LIMITES.INTENTOS_MAX, Math.max(LIMITES.INTENTOS_MIN, maxI)) : LIMITES.INTENTOS_MAX;
  const accionAlAgotar: AccionAlAgotar =
    p.accionAlAgotar === 'REPETIR_LECCION' || p.accionAlAgotar === 'REPETIR_CLASE' ? p.accionAlAgotar : 'AVANZAR';
  const tope = topePreguntas(modoPreguntas);

  const limpiarPreguntas = (entradaRaw: unknown, etiqueta: string, max: number): PreguntaPayload[] => {
    const entrada = Array.isArray(entradaRaw) ? entradaRaw : [];
    if (entrada.length > max) errores.push(`${etiqueta}: máximo ${max} pregunta${max === 1 ? '' : 's'}.`);
    const out: PreguntaPayload[] = [];
    entrada.slice(0, max).forEach((qRaw, j) => {
      const q = (qRaw && typeof qRaw === 'object' ? qRaw : {}) as Record<string, unknown>;
      const nq = `${etiqueta}, pregunta ${j + 1}`;
      const textoQ = texto(q.texto, 500);
      const opciones = Array.isArray(q.opciones) ? q.opciones.map((o) => texto(o, 300)) : [];
      const correctas = Array.isArray(q.correctas)
        ? Array.from(new Set(q.correctas.map(entero))).filter((x) => Number.isInteger(x)).sort((a, b) => a - b)
        : [];
      const pts = entero(q.puntos);
      if (!textoQ) errores.push(`${nq}: escribe la pregunta.`);
      if (opciones.length < LIMITES.OPCIONES_MIN || opciones.length > LIMITES.OPCIONES_MAX) {
        errores.push(`${nq}: debe tener de ${LIMITES.OPCIONES_MIN} a ${LIMITES.OPCIONES_MAX} opciones.`);
      } else if (opciones.some((o) => !o)) {
        errores.push(`${nq}: completa todas las opciones.`);
      }
      if (correctas.length < 1 || correctas.some((c) => c < 0 || c >= opciones.length)) {
        errores.push(`${nq}: marca al menos una respuesta correcta.`);
      } else if (correctas.length > LIMITES.CORRECTAS_MAX) {
        errores.push(`${nq}: máximo ${LIMITES.CORRECTAS_MAX} respuestas correctas.`);
      }
      out.push({
        texto: textoQ,
        opciones,
        correctas,
        puntos: Number.isFinite(pts) ? Math.min(LIMITES.PUNTOS_MAX, Math.max(LIMITES.PUNTOS_MIN, pts)) : 1,
      });
    });
    return out;
  };

  const limpiarLeccion = (raw: unknown, etiqueta: string): LeccionPayload => {
    const l = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const tituloL = texto(l.titulo, 120);
    if (!tituloL) errores.push(`${etiqueta}: escribe el título.`);
    const videoUrl = esUrlHttps(l.videoUrl) ? l.videoUrl : '';
    const seg = entero(l.duracionSegundos);
    const duracionSegundos = Number.isFinite(seg) && seg > 0 ? Math.min(seg, 6 * 3600) : 0;
    if (videoUrl) {
      const e = revisarDuracionLeccion(duracionSegundos);
      if (e) errores.push(`${etiqueta}: ${e}`);
    }
    // Las preguntas entre lecciones solo cuentan en ese modo; en los demás se descartan.
    const preguntas =
      modoPreguntas === 'ENTRE_LECCIONES' ? limpiarPreguntas(l.preguntas, etiqueta, LIMITES.PREGUNTAS_ENTRE_LECCIONES) : [];
    return { id: typeof l.id === 'string' && l.id ? l.id : undefined, titulo: tituloL, videoUrl, duracionSegundos, preguntas };
  };

  const clasesEntrada = !rapido && Array.isArray(p.clases) ? p.clases : [];
  const leccionesEntrada = rapido && Array.isArray(p.lecciones) ? p.lecciones : [];
  const clases: ClasePayload[] = [];
  const lecciones: LeccionPayload[] = [];

  if (rapido) {
    if (leccionesEntrada.length > LIMITES.RAPIDO_LECCIONES_MAX) {
      errores.push(`Un Curso Rápido puede tener máximo ${LIMITES.RAPIDO_LECCIONES_MAX} Lecciones.`);
    }
    if (estadoCurso === 'ACTIVO' && leccionesEntrada.length < LIMITES.RAPIDO_LECCIONES_MIN) {
      errores.push(`Un Curso Rápido necesita de ${LIMITES.RAPIDO_LECCIONES_MIN} a ${LIMITES.RAPIDO_LECCIONES_MAX} Lecciones.`);
    }
    leccionesEntrada.slice(0, LIMITES.RAPIDO_LECCIONES_MAX).forEach((l, i) => lecciones.push(limpiarLeccion(l, `Lección ${i + 1}`)));
    const totalSeg = lecciones.reduce((a, l) => a + l.duracionSegundos, 0);
    const todasConVideo = lecciones.length > 0 && lecciones.every((l) => !!l.videoUrl);
    const t = LIMITES.TOLERANCIA_SEG;
    if (totalSeg > LIMITES.RAPIDO_MAX_SEG + t) errores.push('Un Curso Rápido dura máximo 40 minutos en total.');
    else if (todasConVideo && totalSeg < LIMITES.RAPIDO_MIN_SEG - t) errores.push('Un Curso Rápido dura mínimo 10 minutos en total.');
  } else {
    if (clasesEntrada.length > LIMITES.CLASES_MAX) errores.push(`El curso puede tener máximo ${LIMITES.CLASES_MAX} Clases.`);
    if (estadoCurso === 'ACTIVO' && clasesEntrada.length < LIMITES.CLASES_MIN) {
      errores.push(`El curso necesita de ${LIMITES.CLASES_MIN} a ${LIMITES.CLASES_MAX} Clases.`);
    }
    clasesEntrada.slice(0, LIMITES.CLASES_MAX).forEach((cRaw, i) => {
      const c = (cRaw && typeof cRaw === 'object' ? cRaw : {}) as Record<string, unknown>;
      const nc = `Clase ${i + 1}`;
      const tituloC = texto(c.titulo, 120);
      if (!tituloC) errores.push(`${nc}: escribe el título.`);
      const lsEntrada = Array.isArray(c.lecciones) ? c.lecciones : [];
      if (lsEntrada.length > LIMITES.LECCIONES_POR_CLASE_MAX) errores.push(`${nc}: máximo ${LIMITES.LECCIONES_POR_CLASE_MAX} Lecciones.`);
      if ((estadoCurso === 'ACTIVO' || lsEntrada.length > 0) && lsEntrada.length < LIMITES.LECCIONES_POR_CLASE_MIN) {
        errores.push(`${nc}: necesita de ${LIMITES.LECCIONES_POR_CLASE_MIN} a ${LIMITES.LECCIONES_POR_CLASE_MAX} Lecciones.`);
      }
      const ls = lsEntrada.slice(0, LIMITES.LECCIONES_POR_CLASE_MAX).map((l, k) => limpiarLeccion(l, `${nc}, Lección ${k + 1}`));
      const preguntas = modoPreguntas === 'POR_CLASE' ? limpiarPreguntas(c.preguntas, nc, LIMITES.PREGUNTAS_POR_CLASE) : [];
      clases.push({ id: typeof c.id === 'string' && c.id ? c.id : undefined, titulo: tituloC, lecciones: ls, preguntas });
    });
  }

  const preguntasFinales = modoPreguntas === 'AL_FINAL' ? limpiarPreguntas(p.preguntasFinales, 'Preguntas finales', LIMITES.PREGUNTAS_AL_FINAL) : [];
  void tope;

  const permiteArchivos = p.permiteArchivos === true;
  const archivos: ArchivoPayload[] = [];
  if (permiteArchivos && Array.isArray(p.archivos)) {
    p.archivos.slice(0, 30).forEach((aRaw) => {
      const a = (aRaw && typeof aRaw === 'object' ? aRaw : {}) as Record<string, unknown>;
      if (esUrlHttps(a.url)) {
        const tam = entero(a.tamano);
        archivos.push({ nombre: texto(a.nombre, 200) || 'Archivo', url: a.url, tamano: Number.isFinite(tam) && tam > 0 ? tam : 0 });
      }
    });
  }

  // Se publica con portada + título + duración (ya validados). Si está ACTIVO
  // además necesita el video de cada módulo; si es PRÓXIMAMENTE no hace falta material.
  const publicable =
    errores.length === 0 &&
    !!portadaUrl &&
    (estadoCurso === 'PROXIMAMENTE' ||
      (() => {
        const ls = rapido ? lecciones : clases.flatMap((c) => c.lecciones);
        return ls.length > 0 && ls.every((l) => !!l.videoUrl);
      })());

  return {
    errores,
    publicable,
    limpio:
      errores.length === 0
        ? { modalidad, tipo, nivel, estadoCurso, precio: Number.isNaN(precio) ? null : precio, trailerUrl, titulo, categoria, tema, temario, horas, portadaUrl, calificacionMinima: calMin, calificacionMaxima: calMax, permiteArchivos, rapido, modoPreguntas, politicaRespuesta, maxIntentos, accionAlAgotar, clases, lecciones, preguntasFinales, archivos }
        : null,
  };
}

/** Lo que le falta a un curso para publicarse (se muestra al profesor). */
export function faltantesParaPublicar(c: CursoPayload): string[] {
  const f: string[] = [];
  if (!c.portadaUrl) f.push('la portada (PNG de 1920×1080)');
  if (c.estadoCurso === 'ACTIVO') {
    if (c.rapido) {
      c.lecciones.forEach((l, i) => {
        if (!l.videoUrl) f.push(`el video de la Lección ${i + 1}`);
      });
    } else {
      c.clases.forEach((cl, i) =>
        cl.lecciones.forEach((l, k) => {
          if (!l.videoUrl) f.push(`el video de la Clase ${i + 1}, Lección ${k + 1}`);
        })
      );
    }
  }
  return f;
}

export function validarPerfil(entrada: unknown): { errores: string[]; limpio: PerfilPayload | null } {
  const p = (entrada && typeof entrada === 'object' ? entrada : {}) as Record<string, unknown>;
  const nombrePublico = texto(p.nombrePublico, 80);
  const especialidad = texto(p.especialidad, 100);
  const estudios = texto(p.estudios, 3000);
  const fotoUrl = esUrlHttps(p.fotoUrl) ? p.fotoUrl : '';
  const errores: string[] = [];
  if (!nombrePublico) errores.push('Escribe tu nombre público.');
  if (!especialidad) errores.push('Escribe tu especialidad o título principal.');
  return { errores, limpio: errores.length ? null : { nombrePublico, especialidad, estudios, fotoUrl } };
}
