import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { calcularAcceso, mensajeSinAcceso } from '@/lib/accesoCursos';
import { contextoAlumno, evaluarCierreCurso } from '@/lib/progresoCurso';
import {
  alcanceDeReinicio,
  calificarBloque,
  resolverIntento,
  tipoDeBloque,
  type Respuestas,
} from '@/lib/estructuraCurso';

function sesion() {
  const token = cookies().get('session')?.value;
  return token ? verifySession(token) : null;
}

async function cargar(cursoId: string, bloqueCrudo: string, s: { userId: string; rol: string }) {
  const bloque = decodeURIComponent(bloqueCrudo);
  const acc = await calcularAcceso(cursoId, s);
  if (!acc.existe) return { error: 'Curso no encontrado', status: 404 as const };
  if (!acc.acceso) return { error: mensajeSinAcceso(acc.motivo), status: 403 as const };
  const ctx = await contextoAlumno(cursoId, s.userId);
  if (!ctx || !ctx.insc) return { error: 'Primero debes inscribirte al curso', status: 403 as const };
  if (ctx.modo !== 'ESTUDIANTE') return { error: 'Las preguntas solo están en Modo Estudiante.', status: 400 as const };

  const idx = ctx.ruta.findIndex((p) => p.tipo === 'EVALUACION' && p.bloque === bloque);
  if (idx === -1) return { error: 'Evaluación no encontrada', status: 404 as const };
  // Debe haber visto todo lo anterior.
  const pendienteAntes = ctx.estado.hechos.slice(0, idx).some((h) => !h);
  if (pendienteAntes) return { error: 'Primero termina las lecciones anteriores.', status: 409 as const };

  const tipo = tipoDeBloque(bloque);
  const id = bloque.slice(2);
  const preguntas = await prisma.preguntaModulo.findMany({
    where: tipo === 'L' ? { leccionId: id } : tipo === 'C' ? { claseId: id } : { cursoId: id },
    orderBy: { orden: 'asc' },
    select: { id: true, orden: true, texto: true, opciones: true, correctas: true, puntos: true },
  });
  if (preguntas.length === 0) return { error: 'Esta evaluación no tiene preguntas', status: 404 as const };
  const previo = ctx.insc.resultadosBloque.find((r) => r.bloque === bloque) ?? null;
  return { ctx, bloque, tipo, preguntas, previo };
}

/** Preguntas del bloque SIN respuestas correctas + tu resultado previo y la política del curso. */
export async function GET(_req: Request, { params }: { params: { id: string; bloque: string } }) {
  const s = sesion();
  if (!s) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  const r = await cargar(params.id, params.bloque, s);
  if ('error' in r) return NextResponse.json({ error: r.error }, { status: r.status });
  const c = r.ctx.curso;
  return NextResponse.json({
    bloque: r.bloque,
    preguntas: r.preguntas.map((p) => ({ id: p.id, texto: p.texto, opciones: p.opciones, multiple: p.correctas.length > 1, puntos: p.puntos })),
    calificacionMinima: c.calificacionMinima,
    calificacionMaxima: c.calificacionMaxima,
    politica: c.politicaRespuesta,
    maxIntentos: c.maxIntentos,
    resultado: r.previo
      ? { mejorNota: r.previo.mejorNota, ultimaNota: r.previo.ultimaNota, intentos: r.previo.intentos, resuelto: r.previo.resuelto, aprobado: r.previo.aprobado }
      : null,
  });
}

/** Califica en el servidor, aplica la política del Profesor (respuestas / intentos / acción al agotar). */
export async function POST(request: Request, { params }: { params: { id: string; bloque: string } }) {
  const s = sesion();
  if (!s) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  const r = await cargar(params.id, params.bloque, s);
  if ('error' in r) return NextResponse.json({ error: r.error }, { status: r.status });
  const { ctx, bloque, tipo, preguntas, previo } = r;
  const insc = ctx.insc!;
  const c = ctx.curso;

  if (previo?.resuelto) {
    return NextResponse.json({ error: 'Esta evaluación ya está resuelta.', codigo: 'YA_RESUELTA' }, { status: 409 });
  }

  const body = (await request.json().catch(() => null)) as { respuestas?: unknown } | null;
  const crudas = body?.respuestas;
  if (!crudas || typeof crudas !== 'object' || Array.isArray(crudas)) {
    return NextResponse.json({ error: 'Faltan las respuestas' }, { status: 400 });
  }
  const respuestas: Respuestas = {};
  for (const p of preguntas) {
    const dadas = (crudas as Record<string, unknown>)[p.id];
    if (!Array.isArray(dadas) || dadas.length === 0) {
      return NextResponse.json({ error: 'Responde todas las preguntas antes de enviar' }, { status: 400 });
    }
    const limpias = Array.from(new Set(dadas.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < p.opciones.length)));
    if (limpias.length !== new Set(dadas).size) return NextResponse.json({ error: 'Respuesta inválida' }, { status: 400 });
    respuestas[p.id] = limpias;
  }

  const cal = calificarBloque(preguntas, respuestas, c.calificacionMaxima);
  const dec = resolverIntento({
    politica: c.politicaRespuesta,
    maxIntentos: c.maxIntentos,
    accion: c.accionAlAgotar,
    calificacionMinima: c.calificacionMinima,
    nota: cal.nota,
    intentosPrevios: previo?.intentos ?? 0,
    bloque: tipo,
  });

  let reinicioInfo: { leccionIdInicio: string | null; alcance: 'LECCION' | 'CLASE' } | null = null;
  if (dec.reinicio) {
    // Se agotaron los intentos y el Profesor decidió repetir: se borra el avance del alcance.
    const alcance = alcanceDeReinicio(bloque, dec.reinicio, ctx.est.clasesE, ctx.est.leccionesE);
    await prisma.$transaction([
      prisma.leccionCompletada.deleteMany({ where: { inscripcionId: insc.id, leccionId: { in: alcance.leccionIds } } }),
      prisma.resultadoBloque.deleteMany({ where: { inscripcionId: insc.id, bloque: { in: alcance.bloques } } }),
    ]);
    const primera = ctx.est.leccionesE.filter((l) => alcance.leccionIds.includes(l.id)).sort((a, b) => a.orden - b.orden)[0];
    reinicioInfo = { leccionIdInicio: primera?.id ?? null, alcance: dec.reinicio };
  } else {
    const mejor = Math.max(previo?.mejorNota ?? 0, cal.nota);
    await prisma.resultadoBloque.upsert({
      where: { inscripcionId_bloque: { inscripcionId: insc.id, bloque } },
      create: { inscripcionId: insc.id, bloque, mejorNota: cal.nota, ultimaNota: cal.nota, intentos: dec.intentos, resuelto: dec.resuelto, aprobado: dec.aprobado },
      update: { mejorNota: mejor, ultimaNota: cal.nota, intentos: dec.intentos, resuelto: dec.resuelto, aprobado: dec.aprobado || !!previo?.aprobado },
    });
  }

  const cierre = await evaluarCierreCurso(insc.id);

  return NextResponse.json({
    nota: cal.nota,
    aciertos: cal.aciertos,
    total: cal.total,
    aprobado: dec.aprobado,
    resuelto: dec.resuelto,
    intentos: dec.intentos,
    quedan: dec.quedan,
    reinicio: reinicioInfo,
    // Las respuestas correctas solo salen si el Profesor eligió mostrarlas.
    detalle: dec.mostrarRespuestas ? cal.detalle : undefined,
    correctas: dec.mostrarRespuestas ? Object.fromEntries(preguntas.map((p) => [p.id, p.correctas])) : undefined,
    curso: cierre,
  });
}
