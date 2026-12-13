'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Circle,
  ClipboardList,
  Clock,
  Download,
  FileText,
  GraduationCap,
  Lock,
  MonitorPlay,
  PlayCircle,
  Star,
  X,
} from 'lucide-react';
import LoadingLogo from '@/components/LoadingLogo';
import { CATEGORIA_LABEL, NIVEL_LABEL } from './TarjetaCurso';
import { formatearPrecio } from '@/lib/preciosCursos';
import VistaSinAcceso from './VistaSinAcceso';
import EvaluacionBloque, { type RespuestaEvaluacion } from './EvaluacionBloque';
import ReproductorLeccion from './ReproductorLeccion';
import {
  bloqueClase,
  bloqueFinal,
  bloqueLeccion,
  construirRuta,
  estadoRuta,
  leccionDesbloqueada,
  type ModoPreguntas,
  type ModoVisualizacion,
  type Paso,
} from '@/lib/estructuraCurso';

interface Leccion {
  id: string;
  titulo: string;
  orden: number;
  claseId: string | null;
  tipoContenido: 'VIDEO' | 'LECTURA';
  contenidoUrl: string | null;
  contenidoTexto: string | null;
  duracionMinutos: number;
  duracionSegundos: number;
  numPreguntas: number;
}

interface Clase {
  id: string;
  titulo: string;
  orden: number;
  numPreguntas: number;
}

interface CursoDetalle {
  id: string;
  tipo: 'CURSO' | 'TALLER';
  titulo: string;
  descripcionBreve: string;
  descripcionLarga: string | null;
  portadaUrl: string | null;
  categoria: string;
  nivel: string;
  duracionMinutos: number;
  calificacionPromedio: number;
  numCalificaciones: number;
  instructor: { nombre: string; especialidad: string; fotoUrl: string | null } | null;
  rutaAprendizaje: { id: string; titulo: string } | null;
  rapido: boolean;
  modoPreguntas: ModoPreguntas;
  clases: Clase[];
  lecciones: Leccion[];
  numPreguntasFinales: number;
  modalidad?: 'PLATAFORMA' | 'ESPECIAL';
  estadoCurso?: 'ACTIVO' | 'PROXIMAMENTE';
  temario?: string | null;
  trailerUrl?: string | null;
  horas?: number | null;
  precio?: number | null;
  moneda?: string;
}

interface InfoAcceso {
  permitido: boolean;
  motivo: 'PROXIMAMENTE' | 'REQUIERE_COMPRA' | null;
  comprado: boolean;
}

interface Inscripcion {
  modo: ModoVisualizacion | null;
  progreso: number;
  completado: boolean;
  leccionesCompletadasIds: string[];
  resultados: Record<string, { mejorNota: number; intentos: number; resuelto: boolean; aprobado: boolean }>;
  certificadoFolio: string | null;
}

interface ArchivoAdicional {
  id: string;
  nombre: string;
  url: string;
  tamano: number;
}

type PasoActivo = { tipo: 'LECCION'; leccionId: string } | { tipo: 'EVALUACION'; bloque: string } | null;

function duracionTexto(seg: number): string {
  const min = Math.max(1, Math.round(seg / 60));
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${min} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/**
 * Pantalla de un Curso/Taller: tráiler, "Ver temario", "Descargar", Clases con sus
 * Lecciones y el reproductor con las preguntas integradas. Se cursa en Modo
 * Estudiante (con preguntas) o Modo Monitor (solo videos); ambos reciben la misma
 * Constancia al terminar.
 */
export default function DetalleCurso({ id, tipoRuta }: { id: string; tipoRuta: 'cursos' | 'talleres' }) {
  const [curso, setCurso] = useState<CursoDetalle | null>(null);
  const [inscripcion, setInscripcion] = useState<Inscripcion | null>(null);
  const [acceso, setAcceso] = useState<InfoAcceso>({ permitido: true, motivo: null, comprado: false });
  const [archivos, setArchivos] = useState<ArchivoAdicional[]>([]);
  const [descargado, setDescargado] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [paso, setPaso] = useState<PasoActivo>(null);
  const [inscribiendo, setInscribiendo] = useState(false);
  const [eligiendoModo, setEligiendoModo] = useState(false);
  const [confirmarModo, setConfirmarModo] = useState<ModoVisualizacion | null>(null);
  const [temarioAbierto, setTemarioAbierto] = useState(false);
  const [abiertas, setAbiertas] = useState<Record<string, boolean>>({});
  const [reproductorKey, setReproductorKey] = useState(0);

  const aplicar = useCallback((data: { curso: CursoDetalle; inscripcion: Inscripcion | null; acceso?: InfoAcceso; archivos?: ArchivoAdicional[]; descargado?: boolean }) => {
    setCurso(data.curso);
    setInscripcion(data.inscripcion);
    setAcceso(data.acceso ?? { permitido: true, motivo: null, comprado: false });
    setArchivos(data.archivos ?? []);
    setDescargado(!!data.descargado);
  }, []);

  const refrescar = useCallback(async () => {
    const res = await fetch(`/api/cursos/${id}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'No se pudo cargar');
    aplicar(data);
    return data as { curso: CursoDetalle; inscripcion: Inscripcion | null };
  }, [id, aplicar]);

  useEffect(() => {
    refrescar().catch(() => setError('No se pudo cargar este contenido. Intenta de nuevo más tarde.'));
  }, [refrescar]);

  /* ------------------------------ Ruta y estado ------------------------------ */
  const modo = inscripcion?.modo ?? null;
  const ruta: Paso[] = useMemo(
    () =>
      curso
        ? construirRuta(
            curso.id,
            curso.modoPreguntas,
            curso.clases.map((c) => ({ id: c.id, orden: c.orden, numPreguntas: c.numPreguntas })),
            curso.lecciones.map((l) => ({ id: l.id, claseId: l.claseId, orden: l.orden, numPreguntas: l.numPreguntas })),
            curso.numPreguntasFinales
          )
        : [],
    [curso]
  );
  const vistas = useMemo(() => new Set(inscripcion?.leccionesCompletadasIds ?? []), [inscripcion]);
  const resueltos = useMemo(
    () => new Set(Object.entries(inscripcion?.resultados ?? {}).filter(([, r]) => r.resuelto).map(([b]) => b)),
    [inscripcion]
  );
  const estado = useMemo(() => estadoRuta(ruta, modo ?? 'ESTUDIANTE', vistas, resueltos), [ruta, modo, vistas, resueltos]);

  if (error) {
    return (
      <div className="p-6 sm:p-8">
        <p className="text-red-600 text-[13px]">{error}</p>
      </div>
    );
  }
  if (!curso) return <LoadingLogo fullScreen label="Cargando..." />;

  if (!acceso.permitido && acceso.motivo) {
    const especial = curso.modalidad === 'ESPECIAL';
    return (
      <VistaSinAcceso
        curso={{
          ...curso,
          modalidad: curso.modalidad ?? 'PLATAFORMA',
          estadoCurso: curso.estadoCurso ?? 'ACTIVO',
          precio: curso.precio ?? null,
          moneda: curso.moneda ?? 'USD',
        }}
        motivo={acceso.motivo}
        volverHref={especial ? '/home/cursos-especiales' : `/home/${tipoRuta}`}
        volverTexto={especial ? 'Volver a Cursos Especiales' : `Volver a ${tipoRuta === 'cursos' ? 'Cursos' : 'Talleres'}`}
      />
    );
  }

  /* ------------------------------ Datos derivados ------------------------------ */
  const conClases = curso.clases.length > 0 && !curso.rapido;
  const totalSeg = curso.lecciones.reduce((a, l) => a + (l.duracionSegundos || l.duracionMinutos * 60), 0);
  const etiquetaTipo = `${curso.tipo === 'TALLER' ? 'Taller' : 'Curso'}${curso.rapido ? ' rápido' : ''}`;
  const resumen = [
    conClases ? plural(curso.clases.length, 'clase', 'clases') : null,
    plural(curso.lecciones.length, 'lección', 'lecciones'),
    duracionTexto(totalSeg),
  ]
    .filter(Boolean)
    .join(' | ');
  const mostrarPreguntas = modo !== 'MONITOR';
  const volverHref = curso.modalidad === 'ESPECIAL' ? '/home/cursos-especiales' : `/home/${tipoRuta}`;
  const volverTexto = curso.modalidad === 'ESPECIAL' ? 'Cursos Especiales' : tipoRuta === 'cursos' ? 'Cursos' : 'Talleres';

  const leccionPorId = (lid: string) => curso.lecciones.find((l) => l.id === lid) ?? null;
  const indicePaso = (p: PasoActivo) =>
    p === null ? -1 : ruta.findIndex((r) => (p.tipo === 'LECCION' ? r.tipo === 'LECCION' && r.leccionId === p.leccionId : r.tipo === 'EVALUACION' && r.bloque === p.bloque));

  /** Puede abrirse: con modo elegido y sin preguntas obligatorias pendientes antes. */
  const pasoAbrible = (p: Paso): boolean => {
    if (!modo) return false;
    if (p.tipo === 'LECCION') return leccionDesbloqueada(ruta, estado, p.leccionId);
    if (modo === 'MONITOR') return false;
    const idx = ruta.indexOf(p);
    return !estado.hechos.slice(0, idx).some((h) => !h);
  };

  /* -------------------------------- Acciones -------------------------------- */
  const inscribirse = async (): Promise<boolean> => {
    if (inscripcion) return true;
    setInscribiendo(true);
    try {
      const res = await fetch(`/api/cursos/${id}/inscribirse`, { method: 'POST' });
      if (!res.ok) return false;
      await refrescar();
      return true;
    } finally {
      setInscribiendo(false);
    }
  };

  const elegirModo = async (m: ModoVisualizacion, confirmar = false) => {
    setAviso('');
    const res = await fetch(`/api/cursos/${id}/modo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modo: m, confirmarReinicio: confirmar }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.status === 409 && d.codigo === 'CONFIRMAR_REINICIO') {
      setConfirmarModo(m);
      return;
    }
    if (!res.ok) {
      setAviso(d.error || 'No se pudo cambiar el modo.');
      return;
    }
    const eraPrimeraVez = modo === null;
    setConfirmarModo(null);
    setEligiendoModo(false);
    setPaso(null);
    await refrescar();
    // Primera vez: se abre directo la primera Lección pendiente.
    if (eraPrimeraVez) {
      const primera = curso.lecciones.find((l) => !vistas.has(l.id)) ?? curso.lecciones[0];
      if (primera) setPaso({ tipo: 'LECCION', leccionId: primera.id });
    }
  };

  /** Inicia (o continúa) desde un punto: pide inscripción y modo si hacen falta. */
  const empezar = async (leccionId?: string) => {
    if (!(await inscribirse())) return;
    const data = await refrescar();
    if (!data.inscripcion?.modo) {
      setEligiendoModo(true);
      setPaso(null);
      return;
    }
    const objetivo = leccionId ?? null;
    const vistasAhora = new Set(data.inscripcion.leccionesCompletadasIds);
    const siguiente = ruta.find((p) => p.tipo === 'LECCION' && !vistasAhora.has(p.leccionId));
    const id0 = objetivo ?? (siguiente && siguiente.tipo === 'LECCION' ? siguiente.leccionId : curso.lecciones[0]?.id);
    if (id0) setPaso({ tipo: 'LECCION', leccionId: id0 });
    setTimeout(() => document.getElementById('escenario-curso')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const iniciarClase = (claseId: string) => {
    const ls = curso.lecciones.filter((l) => l.claseId === claseId);
    const primeraPendiente = ls.find((l) => !vistas.has(l.id)) ?? ls[0];
    if (primeraPendiente) void empezar(primeraPendiente.id);
  };

  const abrirPaso = (p: Paso) => {
    if (!modo) {
      void empezar(p.tipo === 'LECCION' ? p.leccionId : undefined);
      return;
    }
    if (!pasoAbrible(p)) {
      setAviso(p.tipo === 'EVALUACION' ? 'Primero termina las lecciones anteriores.' : 'Primero responde las preguntas pendientes.');
      return;
    }
    setAviso('');
    setPaso(p.tipo === 'LECCION' ? { tipo: 'LECCION', leccionId: p.leccionId } : { tipo: 'EVALUACION', bloque: p.bloque });
    setTimeout(() => document.getElementById('escenario-curso')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const completarLeccion = async (leccionId: string) => {
    const res = await fetch(`/api/cursos/${id}/lecciones/${leccionId}/completar`, { method: 'POST' });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setAviso(d.error || 'No se pudo guardar tu avance.');
      return;
    }
    await refrescar();
  };

  const irAlSiguiente = async () => {
    const data = await refrescar();
    const vistasAhora = new Set(data.inscripcion?.leccionesCompletadasIds ?? []);
    const resAhora = new Set(Object.entries(data.inscripcion?.resultados ?? {}).filter(([, r]) => r.resuelto).map(([b]) => b));
    const est = estadoRuta(ruta, data.inscripcion?.modo ?? 'ESTUDIANTE', vistasAhora, resAhora);
    if (est.siguiente === -1) {
      setPaso(null);
      document.getElementById('escenario-curso')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const p = ruta[est.siguiente];
    setPaso(p.tipo === 'LECCION' ? { tipo: 'LECCION', leccionId: p.leccionId } : { tipo: 'EVALUACION', bloque: p.bloque });
  };

  const alResolverEvaluacion = async (_r: RespuestaEvaluacion) => {
    await irAlSiguiente();
  };

  const alReiniciarEvaluacion = async (r: RespuestaEvaluacion) => {
    await refrescar();
    setReproductorKey((k) => k + 1);
    if (r.reinicio?.leccionIdInicio) setPaso({ tipo: 'LECCION', leccionId: r.reinicio.leccionIdInicio });
  };

  const alternarDescarga = async () => {
    const res = await fetch(`/api/cursos/${id}/descarga`, { method: descargado ? 'DELETE' : 'POST' });
    if (res.ok) {
      const d = await res.json();
      setDescargado(!!d.descargado);
      setAviso(d.descargado ? 'Guardado en Mis descargas. La descarga sin internet llegará con la App.' : 'Quitado de Mis descargas.');
    } else {
      const d = await res.json().catch(() => ({}));
      setAviso(d.error || 'No se pudo guardar la descarga.');
    }
  };

  /* -------------------------------- Escenario -------------------------------- */
  const pasoIdx = indicePaso(paso);
  const leccionActiva = paso?.tipo === 'LECCION' ? leccionPorId(paso.leccionId) : null;
  const folio = inscripcion?.certificadoFolio ?? null;

  const tituloEvaluacion = (bloque: string) => {
    if (bloque.startsWith('C:')) {
      const c = curso.clases.find((x) => x.id === bloque.slice(2));
      return c ? `Preguntas de la Clase ${c.orden}` : 'Preguntas de la Clase';
    }
    if (bloque.startsWith('F:')) return 'Preguntas finales del curso';
    const l = leccionPorId(bloque.slice(2));
    return l ? `Preguntas: ${l.titulo}` : 'Preguntas de la Lección';
  };

  const hayMasPasos = pasoIdx !== -1 && pasoIdx < ruta.length - 1;
  const listaPlana = !conClases;

  /** Fila de pregunta (banda) del temario. */
  const Banda = ({ p }: { p: Extract<Paso, { tipo: 'EVALUACION' }> }) => {
    const idx = ruta.indexOf(p);
    const hecha = estado.hechos[idx] && modo === 'ESTUDIANTE';
    const abierta = paso?.tipo === 'EVALUACION' && paso.bloque === p.bloque;
    const res = inscripcion?.resultados[p.bloque];
    const bloqueada = !!modo && !pasoAbrible(p);
    return (
      <button
        type="button"
        onClick={() => abrirPaso(p)}
        data-testid={`banda-${p.bloque}`}
        className={`w-full flex items-center gap-2.5 text-left px-3 py-2 rounded-lg border border-dashed ${
          abierta ? 'border-cm-primary bg-cm-primary/5' : 'border-[#D8DCE6] bg-[#FAFBFD] hover:bg-[#F4F6FB]'
        }`}
      >
        {hecha ? <CheckCircle2 size={14} className="text-[#16A34A] shrink-0" /> : bloqueada ? <Lock size={13} className="text-[#9CA3AF] shrink-0" /> : <ClipboardList size={14} className="text-cm-accent shrink-0" />}
        <span className="text-[12px] font-semibold text-[#4B5563] flex-1">{plural(p.numPreguntas, 'pregunta', 'preguntas')}</span>
        {res && <span className="text-[11px] font-semibold text-cm-primary">{res.mejorNota}</span>}
      </button>
    );
  };

  const FilaLeccion = ({ l, n }: { l: Leccion; n: number }) => {
    const hecha = vistas.has(l.id);
    const activa = paso?.tipo === 'LECCION' && paso.leccionId === l.id;
    const bloqueada = !!modo && !leccionDesbloqueada(ruta, estado, l.id);
    return (
      <button
        type="button"
        onClick={() => abrirPaso({ tipo: 'LECCION', leccionId: l.id, claseId: l.claseId })}
        data-testid={`fila-leccion-${l.id}`}
        className={`w-full flex items-center gap-2.5 text-left px-3 py-2.5 rounded-xl transition-colors ${activa ? 'bg-cm-primary/10 text-cm-primary' : 'hover:bg-[#F4F6FB]'}`}
      >
        {hecha ? <CheckCircle2 size={16} className="text-[#16A34A] shrink-0" /> : bloqueada ? <Lock size={14} className="text-[#C7CBD6] shrink-0" /> : <Circle size={16} className="text-[#C7CBD6] shrink-0" />}
        {l.tipoContenido === 'VIDEO' ? <PlayCircle size={13} className="shrink-0 text-[#9297A6]" /> : <FileText size={13} className="shrink-0 text-[#9297A6]" />}
        <span className="text-[13px] font-medium min-w-0 flex-1 truncate">
          {n}. {l.titulo}
        </span>
        <span className="text-[11px] text-[#9297A6] shrink-0">{duracionTexto(l.duracionSegundos || l.duracionMinutos * 60)}</span>
      </button>
    );
  };

  /** Bandas que van justo después de la Lección dada. */
  const bandasDespues = (l: Leccion): Extract<Paso, { tipo: 'EVALUACION' }>[] => {
    if (!mostrarPreguntas) return [];
    const i = ruta.findIndex((p) => p.tipo === 'LECCION' && p.leccionId === l.id);
    const out: Extract<Paso, { tipo: 'EVALUACION' }>[] = [];
    for (let k = i + 1; k < ruta.length && ruta[k].tipo === 'EVALUACION'; k++) {
      const p = ruta[k] as Extract<Paso, { tipo: 'EVALUACION' }>;
      if (p.bloque !== bloqueFinal(curso.id)) out.push(p);
    }
    return out;
  };
  const bandaFinal = mostrarPreguntas ? (ruta.find((p) => p.tipo === 'EVALUACION' && p.bloque === bloqueFinal(curso.id)) as Extract<Paso, { tipo: 'EVALUACION' }> | undefined) : undefined;

  void bloqueClase;
  void bloqueLeccion;

  return (
    <div className="p-4 sm:p-8 max-w-[960px] mx-auto">
      <Link href={volverHref} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-cm-primary mb-4">
        <ArrowLeft size={14} /> Volver a {volverTexto}
      </Link>

      {/* Encabezado */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-cm-primaryDark via-cm-primary to-cm-accent p-5 sm:p-8 mb-5">
        <div className="absolute -right-10 -top-10 w-52 h-52 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-col sm:flex-row gap-5 items-start justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span data-testid="chip-tipo" className="text-[10px] font-bold uppercase tracking-wide bg-white/25 text-white px-2.5 py-0.5 rounded-full">
                {etiquetaTipo}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wide bg-white/20 text-white px-2 py-0.5 rounded-full">
                {CATEGORIA_LABEL[curso.categoria] ?? curso.categoria}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wide bg-white/20 text-white px-2 py-0.5 rounded-full">{NIVEL_LABEL[curso.nivel] ?? curso.nivel}</span>
            </div>
            <h1 className="text-white text-[21px] sm:text-[25px] font-bold mb-2">{curso.titulo}</h1>
            <p className="text-white/80 text-[13px] max-w-[560px] leading-relaxed mb-3">{curso.descripcionLarga || curso.descripcionBreve}</p>
            <div className="flex items-center gap-4 text-[12.5px] text-white/90 flex-wrap">
              <span className="flex items-center gap-1.5" data-testid="resumen-estructura">
                <Clock size={13} /> {resumen}
              </span>
              {curso.calificacionPromedio > 0 && (
                <span className="flex items-center gap-1.5">
                  <Star size={13} className="fill-current text-[#FDE68A]" /> {curso.calificacionPromedio.toFixed(1)} ({curso.numCalificaciones})
                </span>
              )}
              {curso.instructor && <span>{curso.instructor.nombre}</span>}
              {typeof curso.precio === 'number' && (
                <span data-testid="precio-detalle" className="font-bold text-white">
                  {formatearPrecio(curso.precio, curso.moneda)}
                </span>
              )}
            </div>
          </div>

          <div className="shrink-0 w-full sm:w-[230px] bg-white/10 backdrop-blur-sm rounded-2xl p-4">
            {inscripcion ? (
              <>
                <div className="flex items-center justify-between text-[11.5px] text-white/85 mb-1.5">
                  <span>Tu avance</span>
                  <span className="font-semibold" data-testid="avance-porcentaje">{Math.round(inscripcion.progreso)}%</span>
                </div>
                <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                  <div className="h-full bg-white rounded-full" style={{ width: `${Math.min(100, inscripcion.progreso)}%` }} />
                </div>
                {modo && (
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span data-testid="chip-modo" className="text-[11px] font-semibold text-white bg-white/20 px-2 py-0.5 rounded-full">
                      {modo === 'ESTUDIANTE' ? 'Modo Estudiante' : 'Modo Monitor'}
                    </span>
                    <button type="button" onClick={() => setEligiendoModo(true)} data-testid="cambiar-modo" className="text-[11px] text-white/85 underline">
                      Cambiar modo
                    </button>
                  </div>
                )}
                {inscripcion.completado && (
                  <p className="text-[11.5px] text-white font-semibold mt-2 flex items-center gap-1.5">
                    <Award size={13} /> ¡Curso completado!
                  </p>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => void empezar()}
                disabled={inscribiendo || curso.lecciones.length === 0}
                data-testid="inscribirme"
                className="w-full h-10 rounded-xl bg-white text-cm-primary text-[13px] font-semibold hover:opacity-90 disabled:opacity-60"
              >
                {inscribiendo ? 'Inscribiendo...' : 'Inscribirme'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Escenario: tráiler, selector de modo o reproductor */}
      <div id="escenario-curso" className="bg-white border border-[#E4E7EE] rounded-2xl overflow-hidden mb-3 scroll-mt-4">
        {eligiendoModo ? (
          <div className="p-5 sm:p-6" data-testid="selector-modo">
            <div className="flex items-start justify-between gap-3 mb-1">
              <h2 className="text-[16px] font-semibold">¿Cómo quieres cursarlo?</h2>
              {modo && (
                <button type="button" aria-label="Cerrar" onClick={() => { setEligiendoModo(false); setConfirmarModo(null); }} className="text-[#6B7280]">
                  <X size={18} />
                </button>
              )}
            </div>
            <p className="text-[12.5px] text-[#6B7280] mb-4">
              Las dos opciones dan la misma Constancia al terminar. Puedes hacer las dos, pero al cambiar de modo vuelves a empezar desde el inicio.
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              {[
                { m: 'ESTUDIANTE' as const, t: 'Modo Estudiante', d: 'Videos con preguntas y evaluaciones dentro del curso.', Icono: GraduationCap },
                { m: 'MONITOR' as const, t: 'Modo Monitor', d: 'Solo los videos, sin preguntas ni evaluaciones.', Icono: MonitorPlay },
              ].map(({ m, t, d, Icono }) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => void elegirModo(m)}
                  data-testid={`modo-${m.toLowerCase()}`}
                  className={`text-left rounded-2xl border p-4 hover:border-cm-primary hover:bg-cm-primary/5 transition-colors ${modo === m ? 'border-cm-primary bg-cm-primary/5' : 'border-[#D8DCE6]'}`}
                >
                  <Icono size={22} className="text-cm-primary mb-2" />
                  <p className="text-[14.5px] font-semibold">{t}{modo === m ? ' (actual)' : ''}</p>
                  <p className="text-[12.5px] text-[#6B7280] mt-0.5">{d}</p>
                </button>
              ))}
            </div>
            {confirmarModo && (
              <div role="alertdialog" data-testid="confirmar-cambio-modo" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4">
                <p className="text-[13px] text-amber-900 mb-3">
                  Si cambias a {confirmarModo === 'ESTUDIANTE' ? 'Modo Estudiante' : 'Modo Monitor'}, el curso empieza desde el inicio con ese modo. Tu Constancia, si ya la tienes, se conserva.
                </p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => void elegirModo(confirmarModo, true)} data-testid="confirmar-reinicio" className="h-9 px-4 rounded-lg bg-cm-primary text-white text-[12.5px] font-semibold">
                    Sí, empezar de nuevo
                  </button>
                  <button type="button" onClick={() => setConfirmarModo(null)} className="h-9 px-4 rounded-lg border border-[#E4E7EE] text-[12.5px] font-semibold">
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : paso?.tipo === 'EVALUACION' ? (
          <EvaluacionBloque
            key={`${paso.bloque}-${reproductorKey}`}
            cursoId={curso.id}
            bloque={paso.bloque}
            titulo={tituloEvaluacion(paso.bloque)}
            alResolver={alResolverEvaluacion}
            alReiniciar={alReiniciarEvaluacion}
          />
        ) : leccionActiva ? (
          <>
            <ReproductorLeccion
              key={`${leccionActiva.id}-${reproductorKey}`}
              leccion={leccionActiva}
              completada={vistas.has(leccionActiva.id)}
              puedeCompletar={leccionDesbloqueada(ruta, estado, leccionActiva.id)}
              alCompletar={() => completarLeccion(leccionActiva.id)}
            />
            {vistas.has(leccionActiva.id) && hayMasPasos && (
              <div className="px-4 py-3 border-t border-[#E4E7EE] bg-[#F8F9FC] flex justify-end">
                <button type="button" onClick={() => void irAlSiguiente()} data-testid="continuar" className="h-10 px-5 rounded-xl bg-cm-primary text-white text-[13px] font-semibold">
                  Continuar
                </button>
              </div>
            )}
          </>
        ) : (
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#6B7280] px-4 pt-3" data-testid="titulo-trailer">Tráiler del curso</p>
            {curso.trailerUrl ? (
              <div className="aspect-video bg-black mt-2">
                <video controls playsInline controlsList="nodownload" poster={curso.portadaUrl ?? undefined} className="w-full h-full" src={curso.trailerUrl} data-testid="video-trailer" />
              </div>
            ) : curso.portadaUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={curso.portadaUrl} alt="" className="w-full aspect-video object-cover mt-2" />
            ) : (
              <div className="aspect-video bg-[#EEF1F8] mt-2 flex items-center justify-center">
                <BookOpen className="text-[#9CA3AF]" />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Acciones */}
      <div className="flex flex-wrap gap-2.5 mb-2">
        <button
          type="button"
          onClick={() => setTemarioAbierto(true)}
          data-testid="ver-temario"
          className="flex-1 sm:flex-none h-11 px-5 rounded-xl border border-cm-primary/40 text-cm-primary text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 bg-white"
        >
          <FileText size={15} /> Ver temario
        </button>
        <button
          type="button"
          onClick={() => void alternarDescarga()}
          data-testid="descargar"
          className={`flex-1 sm:flex-none h-11 px-5 rounded-xl text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 ${
            descargado ? 'bg-[#E7F8EF] text-[#16A34A] border border-[#BBE7CC]' : 'bg-cm-primary text-white'
          }`}
        >
          {descargado ? <CheckCircle2 size={15} /> : <Download size={15} />} {descargado ? 'En Mis descargas' : 'Descargar'}
        </button>
      </div>
      {aviso && (
        <p role="status" data-testid="aviso-curso" className="text-[12.5px] text-[#4B5563] bg-[#F4F6FB] border border-[#E4E7EE] rounded-lg px-3 py-2 mb-2">
          {aviso}
        </p>
      )}

      {/* Constancia */}
      {folio && (
        <div className="bg-white border border-[#E4E7EE] rounded-2xl p-5 my-4" data-testid="resumen-curso">
          <h2 className="text-[14.5px] font-semibold mb-1 flex items-center gap-2">
            <Award size={16} className="text-cm-accent" /> Constancia
          </h2>
          <p className="text-[13px] mb-1">¡Felicidades! Completaste el curso.</p>
          <p className="text-[12px] text-[#6B7280] mb-3">Folio: {folio}</p>
          <a href={`/certificado/${folio}`} target="_blank" rel="noreferrer" className="h-10 px-4 rounded-xl bg-cm-primary text-white text-[13px] font-semibold inline-flex items-center gap-2">
            <Award size={14} /> Ver / descargar constancia
          </a>
        </div>
      )}

      {/* Lecciones y Clases */}
      <div className="mt-4 flex flex-col gap-3" data-testid="lista-contenido">
        {curso.lecciones.length === 0 && (
          <div className="bg-white border border-[#E4E7EE] rounded-2xl p-6">
            <p className="text-[13px] text-[#6B7280]">Este contenido todavía no tiene lecciones.</p>
          </div>
        )}

        {listaPlana && curso.lecciones.length > 0 && (
          <div className="bg-white border border-[#E4E7EE] rounded-2xl p-3 flex flex-col gap-1" data-testid="lista-plana">
            {curso.lecciones.map((l, i) => (
              <div key={l.id} className="flex flex-col gap-1">
                <FilaLeccion l={l} n={i + 1} />
                {bandasDespues(l).map((b) => (
                  <Banda key={b.bloque} p={b} />
                ))}
              </div>
            ))}
            {bandaFinal && <Banda p={bandaFinal} />}
          </div>
        )}

        {conClases &&
          curso.clases.map((c) => {
            const ls = curso.lecciones.filter((l) => l.claseId === c.id);
            const seg = ls.reduce((a, l) => a + (l.duracionSegundos || l.duracionMinutos * 60), 0);
            const hechas = ls.filter((l) => vistas.has(l.id)).length;
            const abierta = abiertas[c.id] ?? ls.some((l) => paso?.tipo === 'LECCION' && paso.leccionId === l.id) ?? false;
            const continuar = hechas > 0 && hechas < ls.length;
            return (
              <section key={c.id} data-testid={`clase-${c.orden}`} className="bg-white border border-[#E4E7EE] rounded-2xl overflow-hidden">
                <div className="flex items-center gap-3 p-4">
                  <button
                    type="button"
                    onClick={() => setAbiertas((a) => ({ ...a, [c.id]: !abierta }))}
                    aria-expanded={abierta}
                    aria-label={`${abierta ? 'Cerrar' : 'Abrir'} Clase ${c.orden}`}
                    className="flex-1 min-w-0 flex items-center gap-3 text-left"
                  >
                    <ChevronDown size={18} className={`shrink-0 text-[#6B7280] transition-transform ${abierta ? 'rotate-180' : ''}`} />
                    <span className="min-w-0">
                      <span className="block text-[14.5px] font-semibold truncate">Clase {c.orden} · {c.titulo}</span>
                      <span className="block text-[12px] text-[#6B7280]">
                        {plural(ls.length, 'lección', 'lecciones')} · {duracionTexto(seg)}
                        {hechas > 0 ? ` · ${hechas}/${ls.length} vistas` : ''}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => iniciarClase(c.id)}
                    data-testid={`iniciar-clase-${c.orden}`}
                    className="shrink-0 h-9 px-3.5 rounded-xl bg-cm-primary text-white text-[12.5px] font-semibold"
                  >
                    {continuar ? 'Continuar clase' : hechas === ls.length && ls.length > 0 ? 'Repasar clase' : 'Iniciar clase'}
                  </button>
                </div>
                {abierta && (
                  <div className="px-3 pb-3 flex flex-col gap-1 border-t border-[#EEF0F5] pt-2">
                    {ls.map((l, i) => (
                      <div key={l.id} className="flex flex-col gap-1">
                        <FilaLeccion l={l} n={i + 1} />
                        {bandasDespues(l).map((b) => (
                          <Banda key={b.bloque} p={b} />
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}

        {conClases && bandaFinal && (
          <div className="bg-white border border-[#E4E7EE] rounded-2xl p-3">
            <Banda p={bandaFinal} />
          </div>
        )}
      </div>

      {archivos.length > 0 && (
        <div className="bg-white border border-[#E4E7EE] rounded-2xl p-5 mt-4" data-testid="archivos-curso">
          <h2 className="text-[14.5px] font-semibold mb-3 flex items-center gap-2">
            <Download size={16} className="text-cm-accent" /> Material adicional
          </h2>
          <div className="flex flex-col gap-2">
            {archivos.map((a) => (
              <a key={a.id} href={a.url} target="_blank" rel="noreferrer" download className="flex items-center justify-between gap-3 text-[12.5px] px-3 py-2.5 rounded-xl border border-[#E4E7EE] hover:bg-[#F4F6FB]">
                <span className="truncate font-medium">{a.nombre}</span>
                <span className="shrink-0 text-[#6B7280]">{a.tamano > 0 ? `${(a.tamano / 1024 / 1024).toFixed(1)} MB` : ''} ⬇</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Temario completo */}
      {temarioAbierto && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-6" role="dialog" aria-modal="true" aria-label="Temario" data-testid="modal-temario" onClick={() => setTemarioAbierto(false)}>
          <div className="bg-white w-full sm:max-w-[620px] max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 sm:p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <h2 className="text-[17px] font-semibold">Temario</h2>
                <p className="text-[12px] text-[#6B7280]">{curso.titulo} · {resumen}</p>
              </div>
              <button type="button" onClick={() => setTemarioAbierto(false)} aria-label="Cerrar temario" className="text-[#6B7280] p-1">
                <X size={20} />
              </button>
            </div>
            {curso.temario && <p className="text-[13px] leading-relaxed whitespace-pre-line mb-4 text-[#374151]">{curso.temario}</p>}
            <ol className="flex flex-col gap-3">
              {conClases
                ? curso.clases.map((c) => {
                    const ls = curso.lecciones.filter((l) => l.claseId === c.id);
                    return (
                      <li key={c.id}>
                        <p className="text-[13.5px] font-semibold">Clase {c.orden} · {c.titulo}</p>
                        <ul className="mt-1 ml-1 flex flex-col gap-0.5">
                          {ls.map((l, i) => (
                            <li key={l.id} className="text-[12.5px] text-[#4B5563] flex justify-between gap-3">
                              <span>{i + 1}. {l.titulo}</span>
                              <span className="text-[#9297A6] shrink-0">{duracionTexto(l.duracionSegundos || l.duracionMinutos * 60)}</span>
                            </li>
                          ))}
                        </ul>
                      </li>
                    );
                  })
                : curso.lecciones.map((l, i) => (
                    <li key={l.id} className="text-[13px] text-[#374151] flex justify-between gap-3">
                      <span>{i + 1}. {l.titulo}</span>
                      <span className="text-[#9297A6] shrink-0">{duracionTexto(l.duracionSegundos || l.duracionMinutos * 60)}</span>
                    </li>
                  ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
