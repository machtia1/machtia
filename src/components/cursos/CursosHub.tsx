'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  Sparkles,
  CalendarDays,
  Flame,
  Star,
  Zap,
  Video,
  ArrowRight,
  ChevronRight,
  X,
  BookOpen,
  Map as IconoRuta,
  Compass,
  PlayCircle,
  Users,
  Trophy,
  CheckCircle2,
  Circle,
  TrendingUp,
  TrendingDown,
  GraduationCap,
  MonitorPlay,
  Clock,
} from 'lucide-react';
import LoadingLogo from '@/components/LoadingLogo';
import TarjetaCurso, { CATEGORIA_LABEL, NIVEL_LABEL, TarjetaClaseCorta, TarjetaCursoData } from './TarjetaCurso';
import CuestionarioRuta, { RutaData } from './CuestionarioRuta';
import EstadoVacio from './EstadoVacio';
import MisDescargas from './MisDescargas';
import { IlustracionHero, IlustracionRuta } from './Ilustraciones';
import { CATEGORIA_ESTILO, ESTILO_CATEGORIA_DEFECTO, abreviarCantidad, formatearDuracion } from './categorias';

type RutaConCursos = RutaData & { cursos: TarjetaCursoData[]; progreso?: number };

interface DatosInicio {
  enProgreso: (TarjetaCursoData & { progreso: number; leccionesCompletadas?: number })[];
  destacados: TarjetaCursoData[];
  nuevos: TarjetaCursoData[];
  cortos: TarjetaCursoData[];
  especiales: TarjetaCursoData[];
  rutas: RutaConCursos[];
  instructores: {
    id: string;
    nombre: string;
    especialidad: string;
    fotoUrl: string | null;
    numCursos: number;
    numEstudiantes?: number;
  }[];
  eventos: {
    id: string;
    titulo: string;
    instructorNombre: string;
    instructorFotoUrl?: string | null;
    fechaHora: string;
    linkAcceso: string | null;
  }[];
  avance?: { semanas: number[]; horasMes: number; variacion: number | null } | null;
  proximoLogro?: { nombre: string; descripcion: string; actual: number; meta: number } | null;
  todosLosLogros?: boolean;
}

const FILTROS_ORDEN = [
  { valor: 'nuevos', etiqueta: 'Nuevos', icono: Sparkles },
  { valor: 'mejor-valorados', etiqueta: 'Mejor valorados', icono: Star },
  { valor: 'especiales', etiqueta: 'Especiales', icono: Zap },
] as const;

const PRESENTACION = {
  CURSO: {
    linea1: 'Aprende a tu ritmo.',
    linea2: 'Crece a tu manera.',
    boton: 'Explorar cursos',
    buscar: '¿Qué quieres aprender hoy?',
    plural: 'cursos',
    singular: 'curso',
  },
  TALLER: {
    linea1: 'Practica y crea.',
    linea2: 'Aprende haciendo.',
    boton: 'Explorar talleres',
    buscar: '¿Qué taller quieres tomar hoy?',
    plural: 'talleres',
    singular: 'taller',
  },
} as const;

/* ---------- piezas de presentación ---------- */

function TituloSeccion({
  icono,
  titulo,
  verTodos,
  expandida,
  onVerTodos,
}: {
  icono?: React.ReactNode;
  titulo: string;
  verTodos?: boolean;
  expandida?: boolean;
  onVerTodos?: () => void;
}) {
  return (
    <div className="flex items-center justify-between mb-3 gap-3">
      <h2 className="text-[16px] font-bold text-[#1C1E2B] flex items-center gap-2">
        {icono}
        {titulo}
      </h2>
      {verTodos && (
        <button
          type="button"
          onClick={onVerTodos}
          className="text-[12.5px] font-semibold text-cm-primary hover:underline flex items-center gap-0.5 shrink-0"
        >
          {expandida ? 'Ver menos' : 'Ver todos'} <ChevronRight size={14} className={expandida ? 'rotate-90' : ''} />
        </button>
      )}
    </div>
  );
}

/**
 * Fila de tarjetas: en celular se desliza horizontalmente; en pantalla grande
 * muestra 4 columnas. "Ver todos" despliega todo el contenido en cuadrícula.
 */
function FilaTarjetas({
  expandida,
  columnas = 4,
  children,
}: {
  expandida: boolean;
  columnas?: 3 | 4;
  children: React.ReactNode[] | React.ReactNode;
}) {
  const items = Array.isArray(children) ? children : [children];
  const gridCols = columnas === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4';
  const ocultar = columnas === 3 ? 'lg:[&>*:nth-child(n+4)]:hidden' : 'lg:[&>*:nth-child(n+5)]:hidden';
  return (
    <div
      className={
        expandida
          ? `grid grid-cols-2 sm:grid-cols-3 ${gridCols} gap-3.5`
          : `flex gap-3.5 overflow-x-auto snap-x snap-mandatory pb-1 -mx-1 px-1 lg:grid ${gridCols} lg:overflow-visible lg:mx-0 lg:px-0 ${ocultar} [scrollbar-width:none]`
      }
    >
      {items.map((hijo, i) => (
        <div key={i} className={expandida ? 'min-w-0' : 'shrink-0 w-[196px] sm:w-[220px] snap-start lg:w-auto lg:min-w-0'}>
          {hijo}
        </div>
      ))}
    </div>
  );
}

function BarraProgreso({ valor, color = '#2E7DF0' }: { valor: number; color?: string }) {
  return (
    <div className="h-2 rounded-full bg-[#E4E9F2] overflow-hidden" role="progressbar" aria-valuenow={Math.round(valor)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(0, Math.min(100, valor))}%`, background: color }} />
    </div>
  );
}

/** Color de fondo suave para las tarjetas de ruta (a partir del color de la ruta). */
function suave(hex: string, alfa = '14'): string {
  return /^#[0-9a-fA-F]{6}$/.test(hex) ? `${hex}${alfa}` : '#EEF0FB';
}

/* ---------- pantalla ---------- */

/**
 * Pantalla principal de Cursos / Talleres. Rediseño de diciembre 2026 con la
 * referencia visual del cliente: banner, "Continúa aprendiendo", categorías,
 * recomendados, rutas, nuevos, clases cortas, eventos en vivo, avance del mes,
 * próximo logro, instructores y CTA de ruta. Toda sección se muestra siempre;
 * si no tiene contenido aparece un mensaje decorativo.
 */
export default function CursosHub({ tipo }: { tipo: 'CURSO' | 'TALLER' }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const rutaIdFiltro = searchParams.get('ruta');

  const [datos, setDatos] = useState<DatosInicio | null>(null);
  const [error, setError] = useState('');

  const [q, setQ] = useState('');
  const [filtro, setFiltro] = useState<string>('');
  const [resultadosBusqueda, setResultadosBusqueda] = useState<TarjetaCursoData[] | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [mostrarCuestionario, setMostrarCuestionario] = useState(false);
  const [expandidas, setExpandidas] = useState<Record<string, boolean>>({});

  const rutaPrefix = (tipo === 'CURSO' ? 'cursos' : 'talleres') as 'cursos' | 'talleres';
  const texto = PRESENTACION[tipo];
  const alternar = (k: string) => setExpandidas((e) => ({ ...e, [k]: !e[k] }));

  useEffect(() => {
    let activo = true;
    fetch(`/api/cursos/inicio?tipo=${tipo}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'No se pudo cargar');
        if (activo) setDatos(data);
      })
      .catch(() => activo && setError('No se pudo cargar el contenido. Intenta de nuevo más tarde.'));
    return () => {
      activo = false;
    };
  }, [tipo]);

  const buscarActivo = q.trim().length > 0 || filtro.length > 0;

  useEffect(() => {
    if (!buscarActivo) {
      setResultadosBusqueda(null);
      return;
    }
    setBuscando(true);
    const t = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ tipo });
        if (q.trim()) params.set('q', q.trim());
        if (filtro) params.set('filtro', filtro);
        const res = await fetch(`/api/cursos/buscar?${params.toString()}`);
        const data = await res.json();
        setResultadosBusqueda(res.ok ? data.cursos : []);
      } catch {
        setResultadosBusqueda([]);
      } finally {
        setBuscando(false);
      }
    }, 350);
    return () => window.clearTimeout(t);
  }, [q, filtro, tipo, buscarActivo]);

  const rutaSeleccionada = rutaIdFiltro ? datos?.rutas.find((r) => r.id === rutaIdFiltro) ?? null : null;

  const proximosEventos = useMemo(() => {
    if (!datos) return [];
    return datos.eventos.map((e) => ({ ...e, fecha: new Date(e.fechaHora) }));
  }, [datos]);

  if (error) {
    return (
      <div className="p-6 sm:p-8">
        <p className="text-red-600 text-[13px]">{error}</p>
      </div>
    );
  }

  if (!datos) {
    return <LoadingLogo fullScreen label={`Cargando ${texto.plural}...`} />;
  }

  const irARecomendados = () => document.getElementById('recomendados')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const filtroEsCategoria = (v: string) => Object.prototype.hasOwnProperty.call(CATEGORIA_LABEL, v);
  const principal = datos.enProgreso[0];
  const masEnProgreso = datos.enProgreso.slice(1);

  return (
    <div className="p-4 sm:p-8 max-w-[1200px] mx-auto">
      {/* Buscador */}
      <div className="relative mb-5">
        <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9297A6]" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={texto.buscar}
          aria-label={`Buscar ${texto.singular}`}
          className="w-full h-12 pl-11 pr-11 rounded-2xl bg-white border border-[#D8DCE6] text-[14px] outline-none focus:border-cm-primary focus:ring-2 focus:ring-cm-primary/15 shadow-sm"
        />
        {q && (
          <button
            type="button"
            onClick={() => setQ('')}
            aria-label="Borrar búsqueda"
            className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full hover:bg-[#F4F6FB] flex items-center justify-center text-[#6B7280]"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Banner principal */}
      <section
        className="relative overflow-hidden rounded-3xl mb-7 bg-gradient-to-r from-[#E8F4FD] via-[#DCEEFB] to-[#C9E6F8] border border-[#CFE6F6]"
        data-testid="hero-seccion"
      >
        <div className="absolute -left-10 -bottom-16 w-56 h-56 rounded-full bg-white/50 blur-2xl" />
        <div className="relative flex flex-col sm:flex-row items-center gap-2 sm:gap-6 px-6 sm:px-10 py-7 sm:py-8">
          <div className="flex-1 min-w-0 text-center sm:text-left">
            <h1 className="text-[28px] sm:text-[38px] leading-[1.1] font-extrabold tracking-tight">
              <span className="text-[#1F2266] block">{texto.linea1}</span>
              <span className="text-cm-accent block">{texto.linea2}</span>
            </h1>
            <button
              type="button"
              onClick={irARecomendados}
              className="mt-5 inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#2E7DF0] hover:bg-[#2468CC] text-white text-[14px] font-semibold shadow-md shadow-blue-500/20 transition-colors"
            >
              {texto.boton} <ArrowRight size={16} />
            </button>
          </div>
          <IlustracionHero className="w-[260px] sm:w-[380px] shrink-0 -mb-2" />
        </div>
      </section>

      {/* Explora por categoría */}
      <section className="mb-7" aria-label="Categorías">
        <TituloSeccion titulo="Explora por categoría" />
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none]">
          {Object.entries(CATEGORIA_LABEL).map(([valor, etiqueta]) => {
            const est = CATEGORIA_ESTILO[valor] ?? ESTILO_CATEGORIA_DEFECTO;
            const Icono = est.icono;
            const activo = filtro === valor;
            return (
              <button
                key={valor}
                type="button"
                onClick={() => setFiltro(activo ? '' : valor)}
                aria-pressed={activo}
                className={`shrink-0 flex items-center gap-2 h-11 pl-2.5 pr-4 rounded-xl border text-[13px] font-semibold transition-all ${
                  activo ? 'border-cm-primary bg-[#ECECFF] shadow-sm' : 'border-[#E4E7EE] bg-white hover:border-cm-primary/30 hover:shadow-sm'
                }`}
              >
                <span className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: est.fondo, color: est.color }}>
                  <Icono size={15} />
                </span>
                {etiqueta}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 mt-3 overflow-x-auto [scrollbar-width:none]">
          <span className="text-[11.5px] font-semibold text-[#9297A6] shrink-0">Mostrar:</span>
          {FILTROS_ORDEN.map((f) => {
            const Icono = f.icono;
            const activo = filtro === f.valor;
            return (
              <button
                key={f.valor}
                type="button"
                onClick={() => setFiltro(activo ? '' : f.valor)}
                aria-pressed={activo}
                className={`shrink-0 flex items-center gap-1.5 text-[12px] font-semibold px-3 py-1.5 rounded-full border transition-colors ${
                  activo ? 'bg-cm-primary text-white border-cm-primary' : 'bg-white text-[#6B7280] border-[#E4E7EE] hover:border-cm-primary/30'
                }`}
              >
                <Icono size={12} /> {f.etiqueta}
              </button>
            );
          })}
          {buscarActivo && (
            <button
              type="button"
              onClick={() => {
                setQ('');
                setFiltro('');
              }}
              className="shrink-0 flex items-center gap-1 text-[12px] font-semibold px-3 py-1.5 rounded-full text-red-600 hover:bg-red-50"
            >
              <X size={12} /> Quitar filtros
            </button>
          )}
        </div>
      </section>

      {/* Vista de una ruta de aprendizaje elegida */}
      {rutaSeleccionada && !buscarActivo && (
        <section className="mb-8">
          <div
            className="rounded-2xl p-4 sm:p-5 text-white flex items-center justify-between gap-4 mb-4"
            style={{ background: `linear-gradient(135deg, ${rutaSeleccionada.color}, ${rutaSeleccionada.color}CC)` }}
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wide bg-white/20 px-2 py-0.5 rounded-full">Ruta de aprendizaje</span>
              <h2 className="text-[17px] font-bold mt-1.5">{rutaSeleccionada.titulo}</h2>
              <p className="text-[12.5px] text-white/85 mt-1 max-w-[480px]">{rutaSeleccionada.descripcion}</p>
            </div>
            <button
              onClick={() => router.push(`/home/${rutaPrefix}`)}
              className="shrink-0 flex items-center gap-1.5 text-[12px] font-semibold bg-white/15 hover:bg-white/25 px-3 py-2 rounded-lg transition-colors"
            >
              <X size={13} /> Quitar filtro
            </button>
          </div>
          {rutaSeleccionada.cursos.length === 0 ? (
            <EstadoVacio
              icono={<IconoRuta size={28} />}
              tono="violeta"
              titulo="Esta ruta se está preparando"
              texto="Todavía no tiene cursos publicados. Vuelve pronto para empezar tu recorrido."
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {rutaSeleccionada.cursos.map((c) => (
                <TarjetaCurso key={c.id} curso={c} tipo={rutaPrefix} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Resultados de búsqueda / filtro */}
      {!rutaSeleccionada && buscarActivo ? (
        <section className="mb-8" aria-live="polite">
          <TituloSeccion
            titulo={
              filtroEsCategoria(filtro)
                ? `${texto.plural.charAt(0).toUpperCase() + texto.plural.slice(1)} de ${CATEGORIA_LABEL[filtro]}`
                : 'Resultados'
            }
          />
          {buscando && <LoadingLogo size={26} label="Buscando..." />}
          {!buscando && resultadosBusqueda !== null && resultadosBusqueda.length === 0 && (
            <EstadoVacio
              icono={<Search size={28} />}
              tono="ambar"
              titulo="No encontramos nada con esos criterios"
              texto="Prueba con otra palabra, otra categoría o quita los filtros para ver todo el contenido."
            />
          )}
          {!buscando && resultadosBusqueda && resultadosBusqueda.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {resultadosBusqueda.map((c) => (
                <TarjetaCurso key={c.id} curso={c} tipo={rutaPrefix} conInstructor />
              ))}
            </div>
          )}
        </section>
      ) : !rutaSeleccionada ? (
        <>
          {/* Continúa aprendiendo */}
          <section className="mb-8" data-testid="seccion-continua">
            <TituloSeccion icono={<Flame size={16} className="text-cm-accent" />} titulo="Continúa aprendiendo" />
            {!principal ? (
              <EstadoVacio
                icono={<PlayCircle size={30} />}
                tono="azul"
                titulo={`Aún no has empezado ningún ${texto.singular}`}
                texto="Cuando comiences uno, aquí aparecerá para que retomes justo donde te quedaste."
                accion={
                  <button
                    type="button"
                    onClick={irARecomendados}
                    className="text-[12.5px] font-semibold text-white bg-cm-primary hover:opacity-90 px-4 py-2 rounded-lg inline-flex items-center gap-1.5"
                  >
                    {texto.boton} <ArrowRight size={13} />
                  </button>
                }
              />
            ) : (
              <div className="flex flex-col gap-3">
                {[principal, ...masEnProgreso].map((c) => {
                  const conClases = !c.rapido && (c._count.clases ?? 0) > 0;
                  const total = c._count.lecciones;
                  const nClases = c._count.clases ?? 0;
                  const hechas = c.leccionesCompletadas ?? Math.round((c.progreso / 100) * total);
                  const dur = formatearDuracion(c.duracionMinutos);
                  return (
                    <div key={c.id} className="bg-white border border-[#E4E7EE] rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-5">
                      <div className="flex items-center gap-3.5 flex-1 min-w-0">
                        <div className="w-[104px] sm:w-[136px] aspect-video shrink-0 rounded-xl overflow-hidden bg-gradient-to-br from-cm-primary to-cm-accent flex items-center justify-center">
                          {c.portadaUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={c.portadaUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <BookOpen size={24} className="text-white/40" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-[14px] font-bold leading-snug line-clamp-2">{c.titulo}</h3>
                          <p className="text-[12px] text-[#6B7280] mt-0.5">
                            {hechas} de {total} {total === 1 ? 'lección vista' : 'lecciones vistas'}
                          </p>
                          <div className="flex items-center gap-3 mt-2">
                            <div className="flex-1">
                              <BarraProgreso valor={c.progreso} />
                            </div>
                            <span className="text-[12px] font-bold text-cm-primary">{Math.round(c.progreso)}%</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-5 sm:pl-5 sm:border-l border-[#EEF0F5]">
                        <div className="flex sm:flex-col gap-3 sm:gap-1 text-[12px] text-[#6B7280]">
                          <span className="flex items-center gap-1.5">
                            <MonitorPlay size={13} className="text-[#9297A6]" /> {conClases ? nClases : total} {conClases ? (nClases === 1 ? 'clase' : 'clases') : total === 1 ? 'lección' : 'lecciones'}
                          </span>
                          {dur && (
                            <span className="flex items-center gap-1.5">
                              <Clock size={13} className="text-[#9297A6]" /> {dur}
                            </span>
                          )}
                        </div>
                        <Link
                          href={`/home/${rutaPrefix}/${c.id}`}
                          className="h-10 px-5 rounded-xl bg-[#2E7DF0] hover:bg-[#2468CC] text-white text-[13px] font-semibold flex items-center gap-1.5 shrink-0"
                        >
                          Continuar <ArrowRight size={14} />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recomendados */}
          <section id="recomendados" className="mb-8 scroll-mt-16">
            <TituloSeccion
              titulo={`${tipo === 'CURSO' ? 'Cursos' : 'Talleres'} recomendados para ti`}
              verTodos={datos.destacados.length > 4}
              expandida={!!expandidas.destacados}
              onVerTodos={() => alternar('destacados')}
            />
            {datos.destacados.length === 0 ? (
              <EstadoVacio
                icono={<GraduationCap size={30} />}
                tono="azul"
                titulo={`Muy pronto habrá ${texto.plural} para ti`}
                texto={`Nuestros instructores están preparando contenido. Cuando se publique, lo verás aquí primero.`}
              />
            ) : (
              <FilaTarjetas expandida={!!expandidas.destacados}>
                {datos.destacados.map((c) => (
                  <TarjetaCurso key={c.id} curso={c} tipo={rutaPrefix} />
                ))}
              </FilaTarjetas>
            )}
          </section>

          {/* Rutas de aprendizaje */}
          <section className="mb-8">
            <TituloSeccion
              titulo="Rutas de aprendizaje"
              verTodos={datos.rutas.length > 3}
              expandida={!!expandidas.rutas}
              onVerTodos={() => alternar('rutas')}
            />
            {datos.rutas.length === 0 ? (
              <EstadoVacio
                icono={<IconoRuta size={30} />}
                tono="violeta"
                titulo="Tus rutas de aprendizaje llegarán pronto"
                texto="Serán recorridos paso a paso, con varios cursos ordenados para llevarte de cero a tu meta."
              />
            ) : (
              <div className={expandidas.rutas ? 'grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5' : 'grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5 [&>*:nth-child(n+4)]:hidden'}>
                {datos.rutas.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => router.push(`/home/${rutaPrefix}?ruta=${r.id}`)}
                    className="text-left rounded-2xl p-4 border transition-all hover:shadow-md hover:-translate-y-0.5"
                    style={{ background: suave(r.color), borderColor: suave(r.color, '33') }}
                  >
                    <div className="flex items-start gap-3">
                      <span className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 text-white" style={{ background: r.color }}>
                        <Compass size={20} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-[14px] font-bold leading-snug text-[#1C1E2B]">{r.titulo}</h3>
                        <p className="text-[12px] text-[#6B7280] mt-0.5 line-clamp-2">{r.descripcion}</p>
                      </div>
                      <ArrowRight size={16} className="text-[#6B7280] mt-1 shrink-0" />
                    </div>
                    <div className="flex items-center gap-3 mt-3 text-[11.5px] text-[#6B7280] flex-wrap">
                      <span className="flex items-center gap-1"><BookOpen size={12} /> {r.numCursos} {r.numCursos === 1 ? 'curso' : 'cursos'}</span>
                      <span className="flex items-center gap-1"><Clock size={12} /> {r.horasTotales} h</span>
                      <span>{NIVEL_LABEL[r.nivel] ?? r.nivel}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-2.5">
                      <div className="flex-1"><BarraProgreso valor={r.progreso ?? 0} color={r.color} /></div>
                      <span className="text-[12px] font-bold" style={{ color: r.color }}>{r.progreso ?? 0}%</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Nuevos */}
          <section className="mb-8">
            <TituloSeccion
              icono={<Sparkles size={16} className="text-cm-accent" />}
              titulo="Nuevos en Machtia"
              verTodos={datos.nuevos.length > 4}
              expandida={!!expandidas.nuevos}
              onVerTodos={() => alternar('nuevos')}
            />
            {datos.nuevos.length === 0 ? (
              <EstadoVacio
                icono={<Sparkles size={30} />}
                tono="verde"
                titulo="Aquí verás las novedades"
                texto={`Cada ${texto.singular} nuevo que se publique aparecerá en esta sección.`}
              />
            ) : (
              <FilaTarjetas expandida={!!expandidas.nuevos}>
                {datos.nuevos.map((c) => (
                  <TarjetaCurso key={c.id} curso={c} tipo={rutaPrefix} conInstructor />
                ))}
              </FilaTarjetas>
            )}
          </section>

          {/* Clases cortas */}
          <section className="mb-8">
            <TituloSeccion
              titulo="Clases cortas para hoy"
              verTodos={datos.cortos.length > 4}
              expandida={!!expandidas.cortos}
              onVerTodos={() => alternar('cortos')}
            />
            {datos.cortos.length === 0 ? (
              <EstadoVacio
                icono={<PlayCircle size={30} />}
                tono="rosa"
                titulo="Pronto tendrás clases rápidas"
                texto="Lecciones breves para aprender algo nuevo en pocos minutos, cuando tengas un rato libre."
              />
            ) : (
              <FilaTarjetas expandida={!!expandidas.cortos}>
                {datos.cortos.map((c) => (
                  <TarjetaClaseCorta key={c.id} curso={c} tipo={rutaPrefix} />
                ))}
              </FilaTarjetas>
            )}
          </section>

          {/* Especiales (destacados por el equipo) */}
          {datos.especiales.length > 0 && (
            <section className="mb-8">
              <TituloSeccion
                icono={<Zap size={16} className="text-cm-accent" />}
                titulo="Especiales"
                verTodos={datos.especiales.length > 4}
                expandida={!!expandidas.especiales}
                onVerTodos={() => alternar('especiales')}
              />
              <FilaTarjetas expandida={!!expandidas.especiales}>
                {datos.especiales.map((c) => (
                  <TarjetaCurso key={c.id} curso={c} tipo={rutaPrefix} />
                ))}
              </FilaTarjetas>
            </section>
          )}

          {/* Próximos eventos en vivo */}
          <section className="mb-8">
            <TituloSeccion icono={<CalendarDays size={16} className="text-cm-accent" />} titulo="Próximos eventos en vivo" />
            {proximosEventos.length === 0 ? (
              <EstadoVacio
                icono={<Video size={30} />}
                tono="ambar"
                titulo="Aún no hay eventos en vivo programados"
                texto="Cuando se agenden talleres y clases en vivo con nuestros instructores, podrás reservar tu lugar desde aquí."
              />
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {proximosEventos.map((e) => {
                  const dia = e.fecha.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '').toUpperCase();
                  const hora = e.fecha.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit', hour12: true });
                  return (
                    <div key={e.id} className="bg-white border border-[#E4E7EE] rounded-2xl p-3.5 flex items-center gap-3">
                      <div className="shrink-0 w-[52px] h-[60px] rounded-xl bg-[#E8F1FE] flex flex-col items-center justify-center text-[#2E7DF0]">
                        <span className="text-[10px] font-bold leading-none">{dia}</span>
                        <span className="text-[22px] font-extrabold leading-tight">{e.fecha.getDate()}</span>
                        <span className="text-[9.5px] font-bold uppercase leading-none">
                          {e.fecha.toLocaleDateString('es-MX', { month: 'short' }).replace('.', '')}
                        </span>
                      </div>
                      {e.instructorFotoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={e.instructorFotoUrl} alt="" className="w-12 h-12 rounded-full object-cover shrink-0" />
                      ) : (
                        <span className="w-12 h-12 rounded-full bg-gradient-to-br from-cm-primary to-cm-accent text-white font-bold flex items-center justify-center shrink-0">
                          {e.instructorNombre.charAt(0).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-bold leading-snug line-clamp-2">{e.titulo}</p>
                        <p className="text-[11.5px] text-[#6B7280] truncate">Con {e.instructorNombre}</p>
                        <p className="text-[11.5px] text-[#6B7280] flex items-center gap-2 mt-0.5">
                          <span className="flex items-center gap-1"><Clock size={11} /> {hora}</span>
                          <span className="flex items-center gap-1"><Video size={11} /> En vivo</span>
                        </p>
                      </div>
                      {e.linkAcceso ? (
                        <a
                          href={e.linkAcceso}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 text-[12px] font-semibold text-white bg-[#2E7DF0] hover:bg-[#2468CC] px-3.5 py-2 rounded-lg whitespace-nowrap"
                        >
                          Reservar lugar
                        </a>
                      ) : (
                        <span className="shrink-0 text-[11.5px] font-semibold text-[#9A5B00] bg-[#FFF4DD] px-2.5 py-1.5 rounded-lg whitespace-nowrap">
                          Muy pronto
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Avance del mes + próximo logro */}
          <section className="mb-8 grid md:grid-cols-2 gap-4">
            <div className="bg-white border border-[#E4E7EE] rounded-2xl p-4 sm:p-5" data-testid="tarjeta-avance">
              <h2 className="text-[15px] font-bold mb-3">Tu avance este mes</h2>
              {(() => {
                const av = datos.avance ?? { semanas: [0, 0, 0, 0], horasMes: 0, variacion: null };
                const max = Math.max(1, ...av.semanas);
                const tope = Math.ceil(max);
                const sube = (av.variacion ?? 0) >= 0;
                return (
                  <div className="flex items-end gap-4">
                    <div className="shrink-0 pb-1">
                      <p className="text-[34px] leading-none font-extrabold text-cm-primary">
                        {av.horasMes.toLocaleString('es-MX', { maximumFractionDigits: 1 })}
                      </p>
                      <p className="text-[13px] font-semibold text-[#1C1E2B] mt-1">horas aprendidas</p>
                      {av.variacion !== null ? (
                        <p className={`text-[11.5px] font-semibold mt-1.5 flex items-center gap-1 ${sube ? 'text-emerald-600' : 'text-red-500'}`}>
                          {sube ? <TrendingUp size={13} /> : <TrendingDown size={13} />} {sube ? '+' : ''}
                          {av.variacion}% que el mes anterior
                        </p>
                      ) : (
                        <p className="text-[11.5px] text-[#9297A6] mt-1.5 max-w-[150px]">
                          {av.horasMes > 0 ? 'Vas muy bien, sigue así.' : 'Termina tu primera clase y verás tu avance aquí.'}
                        </p>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-end gap-2.5 h-[96px] border-b border-[#E4E9F2] relative">
                        <span className="absolute -top-1 left-0 text-[9px] text-[#9297A6]">{tope} h</span>
                        {av.semanas.map((h, i) => (
                          <div key={i} className="flex-1 flex flex-col items-center justify-end h-full">
                            {h > 0 && <span className="text-[9.5px] font-semibold text-[#6B7280] mb-0.5">{h}</span>}
                            <div
                              className="w-full max-w-[34px] rounded-t-md bg-gradient-to-t from-[#38B6EF] to-[#8FD3F7]"
                              style={{ height: `${Math.max(h > 0 ? 8 : 3, (h / tope) * 78)}%`, opacity: h > 0 ? 1 : 0.35 }}
                            />
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2.5 mt-1">
                        {av.semanas.map((_, i) => (
                          <span key={i} className="flex-1 text-center text-[10px] text-[#9297A6]">Sem {i + 1}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="bg-white border border-[#E4E7EE] rounded-2xl p-4 sm:p-5" data-testid="tarjeta-logro">
              <h2 className="text-[15px] font-bold mb-3">Próximo logro</h2>
              {datos.proximoLogro ? (
                (() => {
                  const { actual, meta, descripcion, nombre } = datos.proximoLogro;
                  const pct = Math.min(100, Math.round((actual / meta) * 100));
                  const R = 38;
                  const C = 2 * Math.PI * R;
                  const unidad = tipo === 'CURSO' ? 'curso' : 'taller';
                  const faltan = meta - actual;
                  return (
                    <div className="flex items-center gap-4 sm:gap-5">
                      <div className="relative w-[96px] h-[96px] shrink-0">
                        <svg viewBox="0 0 96 96" className="w-full h-full -rotate-90" aria-hidden="true">
                          <circle cx="48" cy="48" r={R} fill="none" stroke="#E4EEF8" strokeWidth="9" />
                          <circle cx="48" cy="48" r={R} fill="none" stroke="#29ABE2" strokeWidth="9" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} />
                        </svg>
                        <span className="absolute inset-0 flex items-center justify-center text-[20px] font-extrabold text-[#1F2266]">{pct}%</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-bold">{descripcion}</p>
                        <p className="text-[11.5px] text-[#6B7280] mt-0.5 leading-relaxed">
                          {pct >= 50 ? 'Estás muy cerca de alcanzar tu próximo logro. ¡Sigue así!' : `Cada clase te acerca a «${nombre}».`}
                        </p>
                        <p className="text-[12px] mt-2 flex items-center gap-1.5 text-[#1C1E2B]">
                          {actual > 0 ? <CheckCircle2 size={15} className="text-emerald-500" /> : <Circle size={15} className="text-[#C7CEDB]" />}
                          {actual} de {meta} {meta === 1 ? unidad : `${unidad}s`} {actual === 1 ? 'completado' : 'completados'}
                        </p>
                        <p className="text-[12px] mt-1 flex items-center gap-1.5 text-[#6B7280]">
                          <Circle size={15} className="text-[#C7CEDB]" /> Completa {faltan} {faltan === 1 ? unidad : `${unidad}s`} {faltan === 1 ? 'más' : 'más'}
                        </p>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="flex items-center gap-4">
                  <span className="w-[72px] h-[72px] rounded-full bg-[#FFF4DD] text-[#E49B0F] flex items-center justify-center shrink-0">
                    <Trophy size={32} />
                  </span>
                  <p className="text-[12.5px] text-[#6B7280] leading-relaxed">
                    {datos.todosLosLogros
                      ? '¡Felicidades! Ya conseguiste todos los logros académicos de esta sección.'
                      : 'Tus logros aparecerán aquí a medida que completes contenido.'}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Mis descargas */}
          <MisDescargas filtro={(d) => d.modalidad === 'PLATAFORMA' && d.tipo === tipo} />

          {/* Instructores */}
          <section className="mb-8">
            <TituloSeccion
              titulo="Conoce a nuestros instructores"
              verTodos={datos.instructores.length > 4}
              expandida={!!expandidas.instructores}
              onVerTodos={() => alternar('instructores')}
            />
            {datos.instructores.length === 0 ? (
              <EstadoVacio
                icono={<Users size={30} />}
                tono="violeta"
                titulo="Estamos reuniendo a los mejores instructores"
                texto="Muy pronto conocerás a quienes te acompañarán en tu aprendizaje."
              />
            ) : (
              <FilaTarjetas expandida={!!expandidas.instructores}>
                {datos.instructores.map((i) => (
                  <div key={i.id} className="bg-white border border-[#E4E7EE] rounded-2xl p-3.5 flex items-center gap-3 h-full">
                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-cm-primary to-cm-accent overflow-hidden flex items-center justify-center shrink-0">
                      {i.fotoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={i.fotoUrl} alt={i.nombre} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-white text-[18px] font-bold">{i.nombre.charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold leading-tight truncate">{i.nombre}</p>
                      <p className="text-[11px] text-[#6B7280] leading-tight mt-0.5 line-clamp-1">{i.especialidad}</p>
                      <p className="text-[11px] text-[#6B7280] mt-1.5 flex items-center gap-1">
                        <BookOpen size={11} className="text-[#9297A6]" /> {i.numCursos} {i.numCursos === 1 ? 'curso' : 'cursos'}
                      </p>
                      {(i.numEstudiantes ?? 0) > 0 && (
                        <p className="text-[11px] text-[#6B7280] flex items-center gap-1">
                          <Users size={11} className="text-[#9297A6]" /> +{abreviarCantidad(i.numEstudiantes ?? 0)} estudiantes
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </FilaTarjetas>
            )}
          </section>

          {/* CTA ruta */}
          <section className="mb-4">
            <div className="relative overflow-hidden rounded-3xl border border-[#D3E6F6] bg-gradient-to-r from-[#EAF3FE] to-[#DDF0FB] px-6 sm:px-9 py-6 sm:py-7 flex flex-col sm:flex-row items-center gap-5 justify-between">
              <div className="text-center sm:text-left">
                <h2 className="text-[20px] sm:text-[24px] font-extrabold text-[#1F2266]">¿No sabes qué aprender?</h2>
                <p className="text-[13.5px] text-[#4B5C7A] mt-1.5 max-w-[420px]">Responde unas preguntas y descubre una ruta para ti.</p>
                {datos.rutas.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setMostrarCuestionario(true)}
                    className="mt-4 inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#2E7DF0] hover:bg-[#2468CC] text-white text-[14px] font-semibold shadow-md shadow-blue-500/20"
                  >
                    Crear mi ruta <ArrowRight size={16} />
                  </button>
                ) : (
                  <span className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#9A5B00] bg-[#FFF4DD] px-3.5 py-2 rounded-lg">
                    <Sparkles size={13} /> Muy pronto podrás crear tu ruta
                  </span>
                )}
              </div>
              <IlustracionRuta className="w-[200px] sm:w-[260px] shrink-0" />
            </div>
          </section>
        </>
      ) : null}

      {mostrarCuestionario && <CuestionarioRuta rutas={datos.rutas} onClose={() => setMostrarCuestionario(false)} />}
    </div>
  );
}
