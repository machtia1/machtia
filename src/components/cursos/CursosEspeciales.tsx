'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, CheckCircle2, Clock, Hourglass, Search, ShoppingCart, Sparkles } from 'lucide-react';
import LoadingLogo from '@/components/LoadingLogo';
import { formatearPrecio } from '@/lib/preciosCursos';
import { CATEGORIA_LABEL } from './TarjetaCurso';

interface CursoEspecial {
  id: string;
  titulo: string;
  descripcionBreve: string;
  portadaUrl: string | null;
  categoria: string;
  horas: number | null;
  duracionMinutos: number;
  estadoCurso: 'ACTIVO' | 'PROXIMAMENTE';
  precio: number | null;
  comprado: boolean;
  instructor: { nombre: string } | null;
  _count: { lecciones: number };
}

const FILTROS = [
  { valor: '', texto: 'Todos' },
  { valor: 'ACTIVO', texto: 'Disponibles' },
  { valor: 'PROXIMAMENTE', texto: 'Próximamente' },
] as const;

/** Tienda de Cursos Especiales: tarjetas con portada, profesor, duración y precio siempre visible. */
export default function CursosEspeciales() {
  const [cursos, setCursos] = useState<CursoEspecial[] | null>(null);
  const [moneda, setMoneda] = useState('USD');
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [estado, setEstado] = useState<string>('');

  useEffect(() => {
    let vigente = true;
    const t = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams();
        if (q.trim()) params.set('q', q.trim());
        if (estado) params.set('estado', estado);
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
  }, [q, estado]);

  return (
    <div className="p-4 sm:p-8 max-w-[1200px] mx-auto">
      <Link href="/home" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-cm-primary mb-4">
        <ArrowLeft size={14} /> Volver a inicio
      </Link>

      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-cm-primaryDark via-cm-primary to-cm-accent p-6 sm:p-9 mb-6">
        <div className="absolute -right-10 -top-10 w-56 h-56 rounded-full bg-white/10 blur-2xl" />
        <div className="relative max-w-[640px]">
          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wide bg-white/20 text-white px-2.5 py-1 rounded-full mb-3">
            <Sparkles size={12} /> Tienda
          </span>
          <h1 className="text-white text-[24px] sm:text-[30px] font-bold mb-2">Cursos Especiales</h1>
          <p className="text-white/85 text-[13.5px] leading-relaxed">
            Cursos premium creados por nuestros profesores. Cada uno se adquiere por separado y se queda contigo para siempre.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between mb-5">
        <div className="relative sm:w-[320px]">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9297A6]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar un curso especial"
            aria-label="Buscar un curso especial"
            className="w-full h-11 pl-10 pr-3 rounded-xl bg-white border border-[#D8DCE6] text-[14px] outline-none focus:border-cm-primary focus:ring-2 focus:ring-cm-primary/15"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {FILTROS.map((f) => (
            <button
              key={f.valor}
              type="button"
              onClick={() => setEstado(f.valor)}
              className={`shrink-0 text-[13px] font-semibold px-4 py-2 rounded-full border ${
                estado === f.valor ? 'bg-[#1C1E2B] text-white border-[#1C1E2B]' : 'bg-white border-[#E4E7EE]'
              }`}
            >
              {f.texto}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="text-red-600 text-[13px]">{error}</p>}
      {!cursos && !error && <LoadingLogo size={30} label="Cargando cursos especiales..." />}

      {cursos && cursos.length === 0 && (
        <div className="bg-white border border-[#E4E7EE] rounded-2xl p-10 text-center">
          <BookOpen size={32} className="mx-auto text-cm-primary mb-3" />
          <p className="text-[14px] text-[#6B7280] max-w-md mx-auto">
            {q || estado ? 'No encontramos cursos con ese filtro.' : 'Pronto verás aquí los cursos especiales de nuestros profesores.'}
          </p>
        </div>
      )}

      {cursos && cursos.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {cursos.map((c) => {
            const proximamente = c.estadoCurso === 'PROXIMAMENTE';
            const horas = c.horas ?? Math.round((c.duracionMinutos / 60) * 10) / 10;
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
                    <img src={c.portadaUrl} alt={c.titulo} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <BookOpen size={34} className="text-white/40" />
                    </div>
                  )}
                  <span className="absolute top-2.5 left-2.5 text-[10px] font-bold uppercase tracking-wide bg-black/45 text-white px-2.5 py-1 rounded-full backdrop-blur-sm">
                    {CATEGORIA_LABEL[c.categoria] ?? c.categoria}
                  </span>
                  {proximamente && (
                    <span className="absolute top-2.5 right-2.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide bg-amber-400 text-[#3B2A00] px-2.5 py-1 rounded-full">
                      <Hourglass size={11} /> Próximamente
                    </span>
                  )}
                </div>
                <div className="p-4 flex flex-col gap-2 flex-1">
                  <h2 className="text-[15px] font-semibold leading-snug line-clamp-2">{c.titulo}</h2>
                  <p className="text-[12.5px] text-[#6B7280] line-clamp-2">{c.descripcionBreve}</p>
                  <div className="flex items-center justify-between text-[12px] text-[#6B7280] mt-1">
                    <span className="truncate pr-2">{c.instructor?.nombre ?? 'Machtia'}</span>
                    <span className="flex items-center gap-1 shrink-0">
                      <Clock size={12} /> {horas > 0 ? `${horas} h` : '—'}
                    </span>
                  </div>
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
                  {!c.comprado && !proximamente && (
                    <p className="text-[11px] text-[#9297A6] -mt-1">Pago disponible próximamente</p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
