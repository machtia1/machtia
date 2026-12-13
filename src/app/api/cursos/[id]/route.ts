import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { calcularAcceso } from '@/lib/accesoCursos';
import { MONEDA_CURSOS } from '@/lib/preciosCursos';
import { VE_PRECIO_PLATAFORMA, derivarTipoCuenta } from '@/lib/tipoCuenta';

/** Detalle de un curso/taller: Clases, lecciones + tu inscripción, modo y avance si ya iniciaste sesión. */
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const token = cookies().get('session')?.value;
  const session = token ? verifySession(token) : null;

  const curso = await prisma.curso.findUnique({
    where: { id: params.id },
    include: {
      instructor: true,
      rutaAprendizaje: { select: { id: true, titulo: true } },
      clases: { orderBy: { orden: 'asc' }, include: { _count: { select: { preguntas: true } } } },
      lecciones: {
        orderBy: { orden: 'asc' },
        include: { _count: { select: { preguntas: true } } },
      },
      archivos: { orderBy: { creadoEn: 'asc' } },
      _count: { select: { preguntasFinales: true } },
    },
  });

  if (!curso || !curso.activo) {
    return NextResponse.json({ error: 'Curso no encontrado' }, { status: 404 });
  }

  let inscripcion = null;
  let descargado = false;
  if (session) {
    const insc = await prisma.inscripcionCurso.findUnique({
      where: { usuarioId_cursoId: { usuarioId: session.userId, cursoId: curso.id } },
      include: {
        leccionesCompletadas: { select: { leccionId: true } },
        resultadosBloque: { select: { bloque: true, mejorNota: true, intentos: true, resuelto: true, aprobado: true } },
        certificado: { select: { folio: true } },
      },
    });
    if (insc) {
      inscripcion = {
        modo: insc.modo,
        progreso: insc.progreso,
        completado: insc.completado,
        leccionesCompletadasIds: insc.leccionesCompletadas.map((l) => l.leccionId),
        resultados: Object.fromEntries(
          insc.resultadosBloque.map((r) => [r.bloque, { mejorNota: r.mejorNota, intentos: r.intentos, resuelto: r.resuelto, aprobado: r.aprobado }])
        ),
        certificadoFolio: insc.certificado?.folio ?? null,
      };
    }
    descargado = !!(await prisma.descargaCurso.findUnique({
      where: { usuarioId_cursoId: { usuarioId: session.userId, cursoId: curso.id } },
      select: { id: true },
    }));
  }

  // Examen por módulo: solo si algún módulo tiene preguntas (cursos de
  // profesores). Los cursos anteriores siguen con la evaluación general.
  const acc = await calcularAcceso(curso.id, session);
  // Precio: en cursos especiales siempre; en los de plataforma solo para la cuenta "Usuario"
  // (y para el dueño/administrador, que lo administran).
  let tipoCuenta: ReturnType<typeof derivarTipoCuenta> | null = null;
  if (session) {
    const u = await prisma.user.findUnique({ where: { id: session.userId }, select: { rol: true, suscripcion: true } });
    tipoCuenta = derivarTipoCuenta(u?.rol ?? session.rol, u?.suscripcion ?? null);
  }
  const precioNumero = curso.precio === null ? null : Number(curso.precio);
  const precioVisible =
    precioNumero !== null && (curso.modalidad === 'ESPECIAL' || acc.esDuenoOAdmin || (tipoCuenta !== null && VE_PRECIO_PLATAFORMA.includes(tipoCuenta)))
      ? precioNumero
      : null;

  const { archivos, precio: _precio, clases, _count: conteoCurso, ...resto } = curso;

  return NextResponse.json({
    curso: {
      ...resto,
      // Sin acceso (Próximamente o especial sin comprar) no se entrega la URL de los videos.
      lecciones: curso.lecciones.map(({ _count, ...l }) => ({
        ...l,
        contenidoUrl: acc.acceso ? l.contenidoUrl : null,
        duracionSegundos: l.duracionSegundos ?? l.duracionMinutos * 60,
        numPreguntas: _count.preguntas,
      })),
      clases: clases.map(({ _count, ...c }) => ({ ...c, numPreguntas: _count.preguntas })),
      numPreguntasFinales: conteoCurso.preguntasFinales,
      precio: precioVisible,
      moneda: MONEDA_CURSOS,
    },
    acceso: { permitido: acc.acceso, motivo: acc.motivo, comprado: acc.comprado },
    inscripcion,
    descargado,
    // Archivos adicionales: solo para alumnos inscritos.
    archivos: acc.acceso && inscripcion && curso.permiteArchivos ? archivos.map((a) => ({ id: a.id, nombre: a.nombre, url: a.url, tamano: a.tamano })) : [],
  });
}
