'use client';

import Link from 'next/link';
import { Heart } from 'lucide-react';
import { etiquetaTipo, formatearPrecioRecurso } from '@/lib/biblioteca';

export interface RecursoTarjeta {
  id: string;
  tipo: string;
  formato: string;
  titulo: string;
  portadaUrl: string | null;
  gratis: boolean;
  precio: number | null;
  guardado: boolean;
  obtenido: boolean;
}

/** Tarjeta de producto de la Biblioteca (dos por fila). */
export default function TarjetaRecurso({ r, alGuardar }: { r: RecursoTarjeta; alGuardar: (r: RecursoTarjeta) => void }) {
  return (
    <div data-testid="tarjeta-recurso" className="bg-white rounded-2xl border border-[#E4E7EE] overflow-hidden flex flex-col shadow-sm">
      <div className="relative">
        <Link href={`/home/biblioteca/${r.id}`} aria-label={`Ver ${r.titulo}`}>
          <div className="aspect-[4/5] bg-gradient-to-br from-[#EEF1FB] to-[#DDE3F6] overflow-hidden">
            {r.portadaUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.portadaUrl} alt={r.titulo} className="w-full h-full object-cover" loading="lazy" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-cm-primary/50 text-[13px] font-semibold px-3 text-center">
                {etiquetaTipo(r.tipo)}
              </div>
            )}
          </div>
        </Link>
        <button
          type="button"
          onClick={() => alGuardar(r)}
          aria-label={r.guardado ? 'Quitar de guardados' : 'Guardar'}
          aria-pressed={r.guardado}
          data-testid="corazon"
          className="absolute top-2 right-2 w-9 h-9 rounded-full bg-white/95 shadow flex items-center justify-center"
        >
          <Heart size={18} className={r.guardado ? 'fill-rose-500 text-rose-500' : 'text-[#5B6275]'} />
        </button>
      </div>
      <Link href={`/home/biblioteca/${r.id}`} className="p-3 flex flex-col gap-1 flex-1">
        <span className="text-[11.5px] text-[#6B7280]">
          {etiquetaTipo(r.tipo)} · {r.formato}
        </span>
        <span className="text-[14px] font-bold text-[#1C1E2B] leading-snug line-clamp-2">{r.titulo}</span>
        <span className={`mt-auto pt-1 text-[14px] font-extrabold ${r.gratis ? 'text-emerald-600' : 'text-cm-primary'}`}>
          {r.gratis ? 'Gratis' : formatearPrecioRecurso(r.precio)}
        </span>
      </Link>
    </div>
  );
}
