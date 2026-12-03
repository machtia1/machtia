'use client';

import Link from 'next/link';
import { ArrowLeft, Hourglass, Sparkles } from 'lucide-react';

/** Pantalla estándar para las secciones que todavía no tienen contenido. */
export default function ProximamenteGenerico({
  titulo,
  descripcion,
  padre,
  acciones,
}: {
  titulo: string;
  descripcion?: string;
  padre?: string;
  /** Botones o enlaces opcionales debajo del aviso. */
  acciones?: React.ReactNode;
}) {
  return (
    <div className="p-4 sm:p-8 max-w-[960px] mx-auto">
      <Link href="/home" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-cm-primary mb-4">
        <ArrowLeft size={14} /> Volver a inicio
      </Link>
      {padre && <p className="text-[12px] font-semibold uppercase tracking-wide text-[#9297A6] mb-0.5">{padre}</p>}
      <h1 className="text-[22px] sm:text-[26px] font-semibold mb-5">{titulo}</h1>

      <div className="relative overflow-hidden bg-white border border-[#E4E7EE] rounded-3xl px-6 py-12 sm:py-16 flex flex-col items-center text-center gap-4">
        <div aria-hidden="true" className="absolute -top-16 -right-16 w-52 h-52 rounded-full bg-cm-primary/5" />
        <div aria-hidden="true" className="absolute -bottom-20 -left-12 w-56 h-56 rounded-full bg-cm-accent/5" />
        <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-cm-primary to-cm-accent flex items-center justify-center shadow-lg shadow-cm-primary/20">
          <Sparkles size={28} className="text-white" />
        </div>
        <span className="relative inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wide text-amber-700 bg-amber-50 border border-amber-200 px-3.5 py-1 rounded-full">
          <Hourglass size={12} /> Próximamente
        </span>
        <p className="relative text-[#4B5563] text-[14.5px] max-w-md leading-relaxed">
          {descripcion ?? 'Esta sección todavía no está disponible.'}
        </p>
        <p className="relative text-[#9297A6] text-[12.5px] max-w-sm">
          Estamos preparando esta sección con mucho cuidado. En cuanto esté lista, aparecerá aquí.
        </p>
        {acciones && <div className="relative mt-2 flex flex-wrap justify-center gap-3">{acciones}</div>}
      </div>
    </div>
  );
}
