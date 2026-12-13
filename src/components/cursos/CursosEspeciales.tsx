'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, CheckCircle2, Clock, Hourglass, MonitorPlay, Search, ShoppingCart, Sparkles, Star, X, Crown } from 'lucide-react';
import LoadingLogo from '@/components/LoadingLogo';
import { formatearPrecio } from '@/lib/preciosCursos';
import { CATEGORIA_LABEL, NIVEL_LABEL } from './TarjetaCurso';
import MisDescargas from './MisDescargas';
import EstadoVacio from './EstadoVacio';
import { IlustracionHero } from './Ilustraciones';
import { CATEGORIA_ESTILO, ESTILO_CATEGORIA_DEFECTO, NIVEL_ESTILO, abreviarCantidad, formatearDuracion } from './categorias';

interface CursoEspecial {
  id: string;
  titulo: string;
  descripcionBreve: string;
  portadaUrl: string | null;
  categoria: string;
  nivel?: string;
  calificacionPromedio?: number;
  numCalificaciones?: number;
  horas: number | null;
  duracionMinutos: number;
  estadoCurso: 'ACTIVO' | 'PROXIMAMENTE';
  precio: number | null;
  comprado: boolean;
  instructor: { nombre: string; fotoUrl?: string | null } | null;
  rapido?: boolean;
  _count: { lecciones: number; clases?: number };
}

const FILTROS = [
  { valor: '', texto: 'Todos' },
  { valor: 'ACTIVO', texto: 'Disponibles' },
  { valor: 'PROXIMAMENTE', texto: 'Próximamente' },
] as const;

/**
 * Cursos Especiales: misma estructura y estética que Cursos y Talleres (banner,
 * categorías, tarjetas con clases, duración y calificación), con el precio
 * SIEMPRE visible para todas las cuentas.
 */
export default function CursosEspeciales() {
  const [cursos, setCursos] = useState<CursoEspecial[] | null>(null);
  const [moneda, setMoneda] = useState('USD');
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [estado, setEstado] = useState<string>('');
  const [categoria, setCategoria] = useState<string>('');

  useEffect(() => {
    let vigente = true;
    const t = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams();
        if (q.trim()) params.set('q', q.trim());
        if (estado) params.set('estado', estado);
        if (categoria) params.set('categoria', categoria);
        const res = await fetch(`/api/cursos/especiales?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) throw new Error();
        if (vigente) {
          setCursos(data.cursos);
          setMoneda(data.moneda ?? 'USD');
          setError('');
        }
      } catch {
        if (vigente) setError('No se pudieron cargar los cursos. Intenta de nuevo más tarde.');
      }
    }, 250);
    return () => {
      vigente = false;
      window.clearTimeout(t);
    };
  }, [q, estado, categoria]);

  const hayFiltros = !!(q.trim() || estado || categoria);

  return (
    <div className="p-4 sm:p-8 max-w-[1200px] mx-auto">
      {/* Buscador */}
      <div className="relative mb-5">
        <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9297A6]" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="¿Qué curso especial buscas?"
          aria-label="Buscar un curso especial"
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

      {/* Banner */}
      <section className="relative overflow-hidden rounded-3xl mb-7 bg-gradient-to-r from-[#EEEDFC] via-[#E2E8FB] to-[#CFE6F8] border border-[#D5DDF3]" data-testid="hero-seccion">
        <div className="absolute -left-10 -bottom-16 w-56 h-56 rounded-full bg-white/50 blur-2xl" />
        <div className="relative flex flex-col sm:flex-row items-center gap-2 sm:gap-6 px-6 sm:px-10 py-7 sm:py-8">
          <div className="flex-1 min-w-0 text-center sm:text-left">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wide bg-white/80 text-cm-primary px-2.5 py-1 rounded-full mb-3">
              <Crown size={12} /> Tienda
            </span>
            <h1 className="text-[28px] sm:text-[38px] leading-[1.1] font-extrabold tracking-tight">
              <span className="text-[#1F2266] block">Cursos Especiales.</span>
              <span className="text-cm-accent block">Aprende de los mejores.</span>
            </h1>
            <p className="text-[13px] text-[#4B5C7A] mt-3 max-w-[420px]">
              Cursos premium creados por nuestros profesores. Cada uno se adquiere por separado y se queda contigo para siempre.
            </p>
          </div>
          <IlustracionHero className="w-[240px] sm:w-[340px] shrink-0 -mb-2" />
        </div>
      </section>

      {/* Categorías */}
      <section className="mb-6" aria-label="Categorías">
        <h2 className="text-[16px] font-bold text-[#1C1E2B] mb-3">Explora por categoría</h2>
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none]">
          {Object.entries(CATEGORIA_LABEL).map(([valor, etiqueta]) => {
            const est = CATEGORIA_ESTILO[valor] ?? ESTILO_CATEGORIA_DEFECTO;
            const Icono = est.icono;
            const activo = categoria === valor;
            return (
              <button
                key={valor}
                type="button"
                onClick={() => setCategoria(activo ? '' : valor)}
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
          {FILTROS.map((f) => (
            <button
              key={f.valor}
              type="button"
              onClick={() => setEstado(f.valor)}
              aria-pressed={estado === f.valor}
              className={`shrink-0 text-[12px] font-semibold px-3 py-1.5 rounded-full border transition-colors ${
                estado === f.valor ? 'bg-cm-primary text-white border-cm-primary' : 'bg-white text-[#6B7280] border-[#E4E7EE] hover:border-cm-primary/30'
              }`}
            >
              {f.texto}
            </button>
          ))}
          {hayFiltros && (
            <button
              type="button"
              onClick={() => {
                setQ('');
                setEstado('');
                setCategoria('');
              }}
              className="shrink-0 flex items-center gap-1 text-[12px] font-semibold px-3 py-1.5 rounded-full text-red-600 hover:bg-red-50"
            >
              <X size={12} /> Quitar filtros
            </button>
          )}
        </div>
      </section>

      {error && <p className="text-red-600 text-[13px]">{error}</p>}
      {!cursos && !error && <LoadingLogo size={30} label="Cargando cursos especiales..." />}

      {cursos && cursos.length === 0 && (
        <EstadoVacio
          icono={hayFiltros ? <Search size={30} /> : <Sparkles size={30} />}
          tono={hayFiltros ? 'ambar' : 'violeta'}
          titulo={hayFiltros ? 'No encontramos cursos con esos criterios' : 'Muy pronto verás aquí los cursos especiales'}
          texto={
            hayFiltros
              ? 'Prueba con otra palabra o categoría, o quita los filtros para ver todo.'
              : 'Nuestros profesores están preparando cursos premium. Cuando se publiquen, aparecerán en esta sección.'
          }
        />
      )}

      {cursos && cursos.length > 0 && (
        <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 gap-4">
          {cursos.map((c) => {
            const proximamente = c.estadoCurso === 'PROXIMAMENTE';
            const minutos = c.duracionMinutos || Math.round((c.horas ?? 0) * 60);
            const duracion = formatearDuracion(minutos);
            const conClases = !c.rapido && (c._count.clases ?? 0) > 0;
            const clases = conClases ? (c._count.clases as number) : c._count.lecciones;
            const nivel = c.nivel ? NIVEL_ESTILO[c.nivel] : null;
            return (
              <Link
                key={c.id}
                href={`/home/cursos/${c.id}`}
                data-testid={`especial-${c.id}`}
                className="group bg-white border border-[#E4E7EE] rounded-2xl overflow-hidden flex flex-col hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="relative aspect-video bg-gradient-to-br from-cm-primary to-cm-accent">
                  {c.portadaUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.portadaUrl} alt={c.titulo} loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <BookOpen size={34} className="text-white/40" />
                    </div>
                  )}
                  {nivel && c.nivel && (
                    <span className="absolute top-2.5 left-2.5 text-[10px] font-bold px-2.5 py-0.5 rounded-md shadow-sm" style={{ color: nivel.texto, background: nivel.fondo }}>
                      {NIVEL_LABEL[c.nivel] ?? c.nivel}
                    </span>
                  )}
                  {proximamente && (
                    <span className="absolute top-2.5 right-2.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide bg-amber-400 text-[#3B2A00] px-2.5 py-1 rounded-full">
                      <Hourglass size={11} /> Próximamente
                    </span>
                  )}
                </div>
                <div className="p-4 flex flex-col gap-2 flex-1">
                  <span className="text-[10.5px] font-semibold text-cm-primary bg-[#ECECFF] px-2 py-0.5 rounded-md self-start">
                    {CATEGORIA_LABEL[c.categoria] ?? c.categoria}
                  </span>
                  <h2 className="text-[15px] font-bold leading-snug line-clamp-2">{c.titulo}</h2>
                  <p className="text-[12.5px] text-[#6B7280] line-clamp-2">{c.descripcionBreve}</p>
                  <div className="flex items-center gap-3 text-[11.5px] text-[#6B7280]">
                    <span className="flex items-center gap-1">
                      <MonitorPlay size={12} className="text-[#9297A6]" /> {clases} {conClases ? (clases === 1 ? 'clase' : 'clases') : clases === 1 ? 'lección' : 'lecciones'}
                    </span>
                    {duracion && (
                      <span className="flex items-center gap-1">
                        <Clock size={12} className="text-[#9297A6]" /> {duracion}
                      </span>
                    )}
                    {(c.calificacionPromedio ?? 0) > 0 && (
                      <span className="flex items-center gap-1 font-bold text-[#1C1E2B]">
                        <Star size={12} className="fill-[#F59E0B] text-[#F59E0B]" /> {c.calificacionPromedio?.toFixed(1)}
                        <span className="font-medium text-[#9297A6]">({abreviarCantidad(c.numCalificaciones ?? 0)})</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-[#6B7280] truncate">{c.instructor?.nombre ?? 'Machtia'}</p>
                  <div className="flex items-center justify-between gap-3 mt-auto pt-3 border-t border-[#EEF0F5]">
                    <p data-testid="precio-especial" className="text-[18px] font-extrabold text-cm-primary">
                      {c.precio !== null ? formatearPrecio(c.precio, moneda) : '—'}
                    </p>
                    {c.comprado ? (
                      <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                        <CheckCircle2 size={14} /> Adquirido
                      </span>
                    ) : proximamente ? (
                      <span className="text-[12.5px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                        Muy pronto
                      </span>
                    ) : (
                      <span
                        aria-disabled="true"
                        title="Pago disponible próximamente"
                        className="flex items-center gap-1.5 text-[12.5px] font-semibold text-white bg-cm-primary/50 rounded-lg px-3 py-2 cursor-not-allowed"
                      >
                        <ShoppingCart size={14} /> Comprar
                      </span>
                    )}
                  </div>
                  {!c.comprado && !proximamente && <p className="text-[11px] text-[#9297A6] -mt-1">Pago disponible próximamente</p>}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <div className="mt-8">
        <MisDescargas filtro={(d) => d.modalidad === 'ESPECIAL'} />
      </div>
    </div>
  );
}
