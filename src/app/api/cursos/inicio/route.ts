import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { aplicarVisibilidadPrecio, sesionConTipoCuenta } from '@/lib/tipoCuentaServidor';

const TARJETA_SELECT = {
  id: true,
  titulo: true,
  descripcionBreve: true,
  portadaUrl: true,
  categoria: true,
  nivel: true,
  duracionMinutos: true,
  calificacionPromedio: true,
  numCalificaciones: true,
  instructor: { select: { nombre: true, fotoUrl: true } },
  estadoCurso: true,
  modalidad: true,
  precio: true,
  rapido: true,
  _count: { select: { lecciones: true, clases: true } },
} as const;

/**
 * Todo lo que necesita la pantalla principal de Cursos/Talleres en
 * una sola llamada — pedido por el cliente el 26 sept 2026: carrusel
 * principal (mínimo 10), "sigue aprendiendo", rutas de aprendizaje,
 * nuevos, cortos, especiales, instructores y próximos eventos.
 */
export async function GET(request: Request) {
  const { session, tipoCuenta } = await sesionConTipoCuenta();

  const { searchParams } = new URL(request.url);
  const tipo = searchParams.get('tipo') === 'TALLER' ? 'TALLER' : 'CURSO';

  const [destacados, nuevos, cortos, especiales, rutas, instructores, eventos, enProgreso] =
    await Promise.all([
      prisma.curso.findMany({
        where: { tipo, activo: true, modalidad: 'PLATAFORMA' },
        orderBy: { calificacionPromedio: 'desc' },
        take: 12,
        select: TARJETA_SELECT,
      }),
      prisma.curso.findMany({
        where: { tipo, activo: true, modalidad: 'PLATAFORMA', esNuevo: true },
        orderBy: { creadoEn: 'desc' },
        take: 10,
        select: TARJETA_SELECT,
      }),
      prisma.curso.findMany({
        where: { tipo, activo: true, modalidad: 'PLATAFORMA', esCorto: true },
        orderBy: { creadoEn: 'desc' },
        take: 10,
        select: TARJETA_SELECT,
      }),
      prisma.curso.findMany({
        where: { tipo, activo: true, modalidad: 'PLATAFORMA', esEspecial: true },
        orderBy: { creadoEn: 'desc' },
        take: 10,
        select: TARJETA_SELECT,
      }),
      prisma.rutaAprendizaje.findMany({
        orderBy: { creadoEn: 'asc' },
        include: {
          cursos: {
            where: { activo: true, modalidad: 'PLATAFORMA' },
            orderBy: { ordenEnRuta: 'asc' },
            select: TARJETA_SELECT,
          },
        },
      }),
      prisma.instructor.findMany({
        orderBy: { nombre: 'asc' },
        include: { _count: { select: { cursos: { where: { activo: true } } } } },
      }),
      prisma.eventoCurso.findMany({
        where: { fechaHora: { gte: new Date() } },
        orderBy: { fechaHora: 'asc' },
        take: 6,
        select: {
          id: true,
          titulo: true,
          instructorNombre: true,
          fechaHora: true,
          linkAcceso: true,
        },
      }),
      session
        ? prisma.inscripcionCurso.findMany({
            where: { usuarioId: session.userId, completado: false, curso: { tipo } },
            orderBy: { ultimaActividad: 'desc' },
            take: 3,
            select: {
              progreso: true,
              curso: { select: TARJETA_SELECT },
              _count: { select: { leccionesCompletadas: true } },
            },
          })
        : Promise.resolve([]),
    ]);

  const usuarioId = session?.userId ?? null;
  const DIA = 24 * 60 * 60 * 1000;
  const ahora = Date.now();

  // Alumnos por instructor (para "+12 estudiantes" en la tarjeta del instructor).
  const inscripcionesPorCurso = await prisma.inscripcionCurso.groupBy({ by: ['cursoId'], _count: { _all: true } });
  const cursosDeInstructores = await prisma.curso.findMany({
    where: { activo: true, instructorId: { not: null } },
    select: { id: true, instructorId: true },
  });
  const alumnosPorCurso = new Map(inscripcionesPorCurso.map((x) => [x.cursoId, x._count._all]));
  const estudiantesPorInstructor = new Map<string, number>();
  for (const c of cursosDeInstructores) {
    if (!c.instructorId) continue;
    estudiantesPorInstructor.set(c.instructorId, (estudiantesPorInstructor.get(c.instructorId) ?? 0) + (alumnosPorCurso.get(c.id) ?? 0));
  }

  // Avance de la persona en las rutas (promedio del progreso de sus cursos).
  const progresoPorCurso = new Map<string, number>();
  let avance: { semanas: number[]; horasMes: number; variacion: number | null } | null = null;
  let proximoLogro: { nombre: string; descripcion: string; actual: number; meta: number } | null = null;
  let todosLosLogros = false;

  if (usuarioId) {
    const mias = await prisma.inscripcionCurso.findMany({
      where: { usuarioId },
      select: { cursoId: true, progreso: true },
    });
    mias.forEach((m) => progresoPorCurso.set(m.cursoId, m.progreso));

    // Horas aprendidas: duración de las clases completadas, por semana (últimas 4 vs 4 anteriores).
    const hechas = await prisma.leccionCompletada.findMany({
      where: { inscripcion: { usuarioId }, completadaEn: { gte: new Date(ahora - 56 * DIA) } },
      select: { completadaEn: true, leccion: { select: { duracionMinutos: true } } },
    });
    const semanas = [0, 0, 0, 0];
    let previas = 0;
    for (const h of hechas) {
      const edad = ahora - h.completadaEn.getTime();
      const horas = h.leccion.duracionMinutos / 60;
      if (edad < 28 * DIA) {
        const idx = 3 - Math.min(3, Math.floor(edad / (7 * DIA)));
        semanas[idx] += horas;
      } else {
        previas += horas;
      }
    }
    const redondear = (n: number) => Math.round(n * 10) / 10;
    const horasMes = redondear(semanas.reduce((a, b) => a + b, 0));
    avance = {
      semanas: semanas.map(redondear),
      horasMes,
      variacion: previas > 0 ? Math.round(((horasMes - previas) / previas) * 100) : null,
    };

    // Próximo logro académico (mismos nombres que "Mis logros").
    const completados = await prisma.inscripcionCurso.count({ where: { usuarioId, completado: true, curso: { tipo } } });
    const ESCALERA =
      tipo === 'CURSO'
        ? [
            { meta: 1, nombre: 'Primer Paso', descripcion: 'Completa 1 curso' },
            { meta: 2, nombre: 'Aprendiz Constante', descripcion: 'Completa 2 cursos' },
            { meta: 10, nombre: 'Maestro del Aprendizaje', descripcion: 'Completa 10 cursos' },
          ]
        : [
            { meta: 1, nombre: 'Manos a la Obra', descripcion: 'Completa 1 taller' },
            { meta: 2, nombre: 'Creador en Acción', descripcion: 'Completa 2 talleres' },
          ];
    const siguiente = ESCALERA.find((e) => e.meta > completados);
    if (siguiente) proximoLogro = { nombre: siguiente.nombre, descripcion: siguiente.descripcion, actual: completados, meta: siguiente.meta };
    else todosLosLogros = true;
  }

  const fotoPorNombre = new Map(instructores.map((i) => [i.nombre.trim().toLowerCase(), i.fotoUrl]));

  return NextResponse.json({
    enProgreso: enProgreso.map((i) => ({
      ...aplicarVisibilidadPrecio([i.curso], tipoCuenta)[0],
      progreso: i.progreso,
      leccionesCompletadas: i._count.leccionesCompletadas,
    })),
    destacados: aplicarVisibilidadPrecio(destacados, tipoCuenta),
    nuevos: aplicarVisibilidadPrecio(nuevos, tipoCuenta),
    cortos: aplicarVisibilidadPrecio(cortos, tipoCuenta),
    especiales: aplicarVisibilidadPrecio(especiales, tipoCuenta),
    rutas: rutas.map((r) => ({
      id: r.id,
      titulo: r.titulo,
      descripcion: r.descripcion,
      nivel: r.nivel,
      color: r.color,
      numCursos: r.cursos.length,
      horasTotales: Math.round(r.cursos.reduce((s, c) => s + c.duracionMinutos, 0) / 60),
      progreso:
        usuarioId && r.cursos.length > 0
          ? Math.round(r.cursos.reduce((sum, c) => sum + (progresoPorCurso.get(c.id) ?? 0), 0) / r.cursos.length)
          : 0,
      cursos: aplicarVisibilidadPrecio(r.cursos, tipoCuenta),
    })),
    instructores: instructores.map((i) => ({
      id: i.id,
      nombre: i.nombre,
      especialidad: i.especialidad,
      fotoUrl: i.fotoUrl,
      numCursos: i._count.cursos,
      numEstudiantes: estudiantesPorInstructor.get(i.id) ?? 0,
    })),
    eventos: eventos.map((e) => ({ ...e, instructorFotoUrl: fotoPorNombre.get(e.instructorNombre.trim().toLowerCase()) ?? null })),
    avance,
    proximoLogro,
    todosLosLogros,
  });
}
