import { cookies } from 'next/headers';
import { verifySession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { MAX_PORTADA_BYTES, PORTADA_ALTO, PORTADA_ANCHO, cursoVacio, minutosTotales, type CursoPayload, type PreguntaPayload } from '@/lib/cursosProfesor';
import { bloqueClase, bloqueFinal, bloqueLeccion } from '@/lib/estructuraCurso';

const FIRMA_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Lee ancho/alto de un PNG a partir de sus primeros bytes (cabecera IHDR). */
export function leerDimensionesPng(b: Uint8Array): { ancho: number; alto: number } | 'no-png' | null {
  if (b.length < 8) return null;
  for (let i = 0; i < 8; i++) if (b[i] !== FIRMA_PNG[i]) return 'no-png';
  if (b.length < 24) return null;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return { ancho: v.getUint32(16), alto: v.getUint32(20) };
}

/**
 * Revisa en el servidor que la portada sea PNG de 1920×1080 (y ≤ 5 MB cuando
 * se puede saber). Si el archivo no se puede leer en este momento no se
 * bloquea el guardado: el navegador ya lo validó antes de subirlo.
 * Devuelve un mensaje de error o null.
 */
export async function revisarPortada(url: string): Promise<string | null> {
  if (!url) return null;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 5000);
    const res = await fetch(url, { headers: { Range: 'bytes=0-31' }, signal: ctl.signal });
    clearTimeout(t);
    if (!res.ok && res.status !== 206) return null;
    const total = Number((res.headers.get('content-range') ?? '').split('/')[1]);
    if (Number.isFinite(total) && total > MAX_PORTADA_BYTES) return 'La portada pesa más de 5 MB.';
    const bytes = new Uint8Array(await res.arrayBuffer());
    const dim = leerDimensionesPng(bytes);
    if (dim === null) return null;
    if (dim === 'no-png') return 'La portada debe ser una imagen PNG.';
    if (dim.ancho !== PORTADA_ANCHO || dim.alto !== PORTADA_ALTO) {
      return `La portada debe medir exactamente ${PORTADA_ANCHO}×${PORTADA_ALTO} px (la tuya mide ${dim.ancho}×${dim.alto}).`;
    }
    return null;
  } catch {
    return null;
  }
}

/** Sesión del Profesor/Facilitador actual (o null si no lo es). */
export function sesionProfesor() {
  const token = cookies().get('session')?.value;
  const session = token ? verifySession(token) : null;
  return session && session.rol === 'PROFESOR_FACILITADOR' ? session : null;
}

/**
 * Crea o actualiza un curso del profesor con todo su contenido (módulos,
 * preguntas, archivos). Si ya tiene portada y todos los módulos tienen video,
 * se publica solo (aparece en Cursos); si no, queda como borrador.
 * Devuelve null si el curso no es de este profesor.
 */
export async function guardarCursoProfesor(
  autorId: string,
  cursoId: string | null,
  datos: CursoPayload,
  publicable: boolean
): Promise<{ id: string; publicado: boolean } | null> {
  const instructor = await prisma.instructor.findUnique({ where: { usuarioId: autorId } });

  let existente: { id: string; autorId: string | null; ocultoPorAdmin: boolean; borrador: boolean; modalidad: string } | null = null;
  if (cursoId) {
    existente = await prisma.curso.findUnique({
      where: { id: cursoId },
      select: { id: true, autorId: true, ocultoPorAdmin: true, borrador: true, modalidad: true },
    });
    if (!existente || existente.autorId !== autorId) return null;
  }

  const ocultoPorAdmin = existente?.ocultoPorAdmin ?? false;
  const publicado = publicable && !ocultoPorAdmin;
  const primeraPublicacion = publicable && (!existente || existente.borrador);

  const modalidadFinal = (existente ? existente.modalidad : datos.modalidad) as 'PLATAFORMA' | 'ESPECIAL';

  const camposCurso = {
    // Curso (teórico) o Taller (práctico). Los cursos especiales siempre son "Curso".
    tipo: (modalidadFinal === 'ESPECIAL' ? 'CURSO' : datos.tipo) as 'CURSO' | 'TALLER',
    nivel: datos.nivel as never,
    titulo: datos.titulo,
    descripcionBreve: datos.tema,
    descripcionLarga: datos.temario || null,
    temario: datos.temario || null,
    categoria: datos.categoria as never,
    horas: datos.horas,
    // Si ya hay videos, la duración real es la suma de las Lecciones.
    duracionMinutos: minutosTotales(datos) > 0 ? minutosTotales(datos) : Math.round(datos.horas * 60),
    portadaUrl: datos.portadaUrl || null,
    calificacionMinima: datos.calificacionMinima,
    calificacionMaxima: datos.calificacionMaxima,
    permiteArchivos: datos.permiteArchivos,
    // La modalidad se elige al crear el curso y ya no cambia.
    modalidad: modalidadFinal,
    estadoCurso: datos.estadoCurso,
    precio: datos.precio,
    trailerUrl: datos.trailerUrl || null,
    // Estructura por Clases
    rapido: modalidadFinal === 'ESPECIAL' ? false : datos.rapido,
    modoPreguntas: datos.modoPreguntas,
    politicaRespuesta: datos.politicaRespuesta,
    maxIntentos: datos.maxIntentos,
    accionAlAgotar: datos.accionAlAgotar,
    // Al guardar con la estructura nueva, el curso deja de ser "anterior".
    estructuraAnterior: false,
    borrador: !publicable,
    activo: publicado,
    instructorId: instructor?.id ?? null,
    ...(primeraPublicacion ? { esNuevo: true } : {}),
  };

  return prisma.$transaction(async (tx) => {
    const curso = existente
      ? await tx.curso.update({ where: { id: existente.id }, data: camposCurso })
      : await tx.curso.create({ data: { ...camposCurso, autorId } });

    // ----- Clases y Lecciones -----
    const actuales = await tx.leccion.findMany({ where: { cursoId: curso.id }, select: { id: true } });
    const idsActuales = new Set(actuales.map((l) => l.id));
    const clasesActuales = await tx.clase.findMany({ where: { cursoId: curso.id }, select: { id: true } });
    const idsClasesActuales = new Set(clasesActuales.map((c) => c.id));

    const clasesDatos = datos.rapido ? [] : datos.clases;
    const leccionesPlano: { l: (typeof datos.lecciones)[number]; claseIdx: number | null }[] = datos.rapido
      ? datos.lecciones.map((l) => ({ l, claseIdx: null }))
      : clasesDatos.flatMap((c, ci) => c.lecciones.map((l) => ({ l, claseIdx: ci })));

    const idsQueQuedan = new Set(leccionesPlano.map((x) => x.l.id).filter((x): x is string => !!x && idsActuales.has(x)));
    const idsClasesQueQuedan = new Set(clasesDatos.map((c) => c.id).filter((x): x is string => !!x && idsClasesActuales.has(x)));

    // Se quitan las lecciones eliminadas y se libera el orden para reacomodar sin choques.
    for (const l of actuales) {
      if (!idsQueQuedan.has(l.id)) await tx.leccion.delete({ where: { id: l.id } });
    }
    await tx.leccion.updateMany({ where: { cursoId: curso.id }, data: { orden: { increment: 1000 } } });
    await tx.clase.updateMany({ where: { cursoId: curso.id }, data: { orden: { increment: 1000 } } });

    const claseIds: string[] = [];
    for (let i = 0; i < clasesDatos.length; i++) {
      const c = clasesDatos[i];
      const campos = { titulo: c.titulo, orden: i + 1 };
      const fila =
        c.id && idsClasesQueQuedan.has(c.id)
          ? await tx.clase.update({ where: { id: c.id }, data: campos })
          : await tx.clase.create({ data: { ...campos, cursoId: curso.id } });
      claseIds.push(fila.id);
    }

    const leccionIds: string[] = [];
    for (let i = 0; i < leccionesPlano.length; i++) {
      const { l, claseIdx } = leccionesPlano[i];
      const seg = l.duracionSegundos;
      const campos = {
        titulo: l.titulo,
        orden: i + 1,
        tipoContenido: 'VIDEO' as const,
        contenidoUrl: l.videoUrl || null,
        duracionSegundos: seg > 0 ? seg : null,
        duracionMinutos: seg > 0 ? Math.max(1, Math.ceil(seg / 60)) : 5,
        claseId: claseIdx === null ? null : claseIds[claseIdx],
      };
      const fila =
        l.id && idsQueQuedan.has(l.id)
          ? await tx.leccion.update({ where: { id: l.id }, data: campos })
          : await tx.leccion.create({ data: { ...campos, cursoId: curso.id } });
      leccionIds.push(fila.id);
    }

    // Clases que ya no existen (sus lecciones ya se reasignaron o eliminaron).
    for (const c of clasesActuales) {
      if (!idsClasesQueQuedan.has(c.id)) await tx.clase.delete({ where: { id: c.id } });
    }

    // ----- Preguntas (se reescriben según el modo elegido) -----
    await tx.preguntaModulo.deleteMany({
      where: { OR: [{ cursoId: curso.id }, { claseId: { in: claseIds } }, { leccionId: { in: leccionIds } }] },
    });
    const filas = (qs: PreguntaPayload[]) => qs.map((q, j) => ({ orden: j + 1, texto: q.texto, opciones: q.opciones, correctas: q.correctas, puntos: q.puntos }));
    const crear: {
      orden: number; texto: string; opciones: string[]; correctas: number[]; puntos: number;
      leccionId?: string; claseId?: string; cursoId?: string;
    }[] = [];
    if (datos.modoPreguntas === 'ENTRE_LECCIONES') {
      leccionesPlano.forEach(({ l }, i) => crear.push(...filas(l.preguntas).map((f) => ({ ...f, leccionId: leccionIds[i] }))));
    } else if (datos.modoPreguntas === 'POR_CLASE') {
      clasesDatos.forEach((c, ci) => crear.push(...filas(c.preguntas).map((f) => ({ ...f, claseId: claseIds[ci] }))));
    } else if (datos.modoPreguntas === 'AL_FINAL') {
      crear.push(...filas(datos.preguntasFinales).map((f) => ({ ...f, cursoId: curso.id })));
    }
    if (crear.length) await tx.preguntaModulo.createMany({ data: crear });

    // Resultados guardados de bloques que ya no existen (otro modo, bloque eliminado).
    const bloquesValidos = new Set<string>([
      ...(datos.modoPreguntas === 'ENTRE_LECCIONES' ? leccionIds.map(bloqueLeccion) : []),
      ...(datos.modoPreguntas === 'POR_CLASE' ? claseIds.map(bloqueClase) : []),
      ...(datos.modoPreguntas === 'AL_FINAL' ? [bloqueFinal(curso.id)] : []),
    ]);
    const resultados = await tx.resultadoBloque.findMany({
      where: { inscripcion: { cursoId: curso.id } },
      select: { id: true, bloque: true },
    });
    const huerfanos = resultados.filter((r) => !bloquesValidos.has(r.bloque)).map((r) => r.id);
    if (huerfanos.length) await tx.resultadoBloque.deleteMany({ where: { id: { in: huerfanos } } });

    // ----- Archivos adicionales -----
    await tx.archivoCurso.deleteMany({ where: { cursoId: curso.id } });
    if (datos.permiteArchivos && datos.archivos.length) {
      await tx.archivoCurso.createMany({
        data: datos.archivos.map((a) => ({ cursoId: curso.id, nombre: a.nombre, url: a.url, tamano: a.tamano })),
      });
    }

    return { id: curso.id, publicado };
  });
}

/** Un curso del profesor en el formato del editor (con respuestas correctas). */
export async function leerCursoProfesor(autorId: string, cursoId: string) {
  const curso = await prisma.curso.findUnique({
    where: { id: cursoId },
    include: {
      clases: { orderBy: { orden: 'asc' } },
      lecciones: { orderBy: { orden: 'asc' }, include: { preguntas: { orderBy: { orden: 'asc' } } } },
      preguntasFinales: { orderBy: { orden: 'asc' } },
      archivos: { orderBy: { creadoEn: 'asc' } },
    },
  });
  if (!curso || curso.autorId !== autorId) return null;

  const pregunta = (q: { texto: string; opciones: string[]; correctas: number[]; puntos: number }): PreguntaPayload => ({
    texto: q.texto,
    opciones: q.opciones,
    correctas: q.correctas,
    puntos: q.puntos,
  });
  const leccion = (l: (typeof curso.lecciones)[number]) => ({
    id: l.id,
    titulo: l.titulo,
    videoUrl: l.contenidoUrl ?? '',
    duracionSegundos: l.duracionSegundos ?? l.duracionMinutos * 60,
    preguntas: l.preguntas.map(pregunta),
  });

  // Un curso con la estructura anterior (sin Clases) se vuelve a subir con la nueva:
  // se abre con los datos generales y la estructura en blanco.
  const base = cursoVacio();
  const anterior = curso.estructuraAnterior || (!curso.rapido && curso.clases.length === 0 && curso.lecciones.length > 0);
  const estructura = anterior
    ? { rapido: false, modoPreguntas: base.modoPreguntas, clases: base.clases, lecciones: [], preguntasFinales: [] }
    : {
        rapido: curso.rapido,
        modoPreguntas: curso.modoPreguntas,
        clases: curso.rapido
          ? []
          : curso.clases.map((c) => ({
              id: c.id,
              titulo: c.titulo,
              lecciones: curso.lecciones.filter((l) => l.claseId === c.id).map(leccion),
              preguntas: [] as PreguntaPayload[],
            })),
        lecciones: curso.rapido ? curso.lecciones.map(leccion) : [],
        preguntasFinales: curso.preguntasFinales.map(pregunta),
      };
  // Preguntas por Clase: se leen desde la tabla (cuelgan de la Clase).
  if (!anterior && curso.modoPreguntas === 'POR_CLASE') {
    const qs = await prisma.preguntaModulo.findMany({
      where: { claseId: { in: curso.clases.map((c) => c.id) } },
      orderBy: { orden: 'asc' },
    });
    for (const c of estructura.clases) c.preguntas = qs.filter((q) => q.claseId === c.id).map(pregunta);
  }

  return {
    id: curso.id,
    publicado: curso.activo,
    borrador: curso.borrador,
    modalidadFija: true,
    ocultoPorAdmin: curso.ocultoPorAdmin,
    estructuraAnterior: anterior,
    datos: {
      modalidad: curso.modalidad,
      tipo: curso.tipo === 'TALLER' ? 'TALLER' : 'CURSO',
      nivel: curso.nivel,
      estadoCurso: curso.estadoCurso,
      precio: curso.precio === null ? null : Number(curso.precio),
      trailerUrl: curso.trailerUrl ?? '',
      titulo: curso.titulo,
      categoria: curso.categoria,
      tema: curso.descripcionBreve,
      temario: curso.temario ?? '',
      horas: curso.horas ?? Math.max(0.5, Math.round((curso.duracionMinutos / 60) * 10) / 10),
      portadaUrl: curso.portadaUrl ?? '',
      calificacionMinima: curso.calificacionMinima,
      calificacionMaxima: curso.calificacionMaxima,
      permiteArchivos: curso.permiteArchivos,
      politicaRespuesta: curso.politicaRespuesta,
      maxIntentos: curso.maxIntentos,
      accionAlAgotar: curso.accionAlAgotar,
      ...estructura,
      archivos: curso.archivos.map((a) => ({ nombre: a.nombre, url: a.url, tamano: a.tamano })),
    } satisfies CursoPayload,
  };
}
