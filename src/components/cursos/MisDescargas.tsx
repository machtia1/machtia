'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Clock, Download, MonitorPlay } from 'lucide-react';
import EstadoVacio from './EstadoVacio';

interface Descarga {
  id: string;
  titulo: string;
  portadaUrl: string | null;
  tipo: 'CURSO' | 'TALLER';
  modalidad: 'PLATAFORMA' | 'ESPECIAL';
  rapido: boolean;
  clases: number;
  lecciones: number;
  minutos: number;
}

/** "Mis descargas": cursos que la persona guardó con el botón Descargar. */
export default function MisDescargas({ filtro }: { filtro: (d: Descarga) => boolean }) {
  const [lista, setLista] = useState<Descarga[] | null>(null);

  useEffect(() => {
    let vivo = true;
    fetch('/api/cursos/descargas')
      .then((r) => (r.ok ? r.json() : { descargas: [] }))
      .then((d) => vivo && setLista(d.descargas ?? []))
      .catch(() => vivo && setLista([]));
    return () => {
      vivo = false;
    };
  }, []);

  const visibles = (lista ?? []).filter(filtro);

  return (
    <section className="mb-8" data-testid="seccion-descargas">
      <h2 className="text-[16px] font-bold text-[#1C1E2B] flex items-center gap-2 mb-3">
        <Download size={16} className="text-cm-accent" /> Mis descargas
      </h2>
      {visibles.length === 0 ? (
        <EstadoVacio
          icono={<Download size={30} />}
          tono="verde"
          titulo="Aún no has guardado nada"
          texto="Usa el botón Descargar dentro de un curso y lo tendrás aquí a la mano. La descarga sin internet llegará con la App."
        />
      ) : (
        <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibles.map((d) => {
            const conClases = !d.rapido && d.clases > 0;
            const n = conClases ? d.clases : d.lecciones;
            return (
              <Link
                key={d.id}
                href={`/home/${d.tipo === 'TALLER' && d.modalidad === 'PLATAFORMA' ? 'talleres' : 'cursos'}/${d.id}`}
                data-testid={`descarga-${d.id}`}
                className="bg-white border border-[#E4E7EE] rounded-2xl overflow-hidden hover:shadow-lg transition-all"
              >
                <div className="aspect-video bg-gradient-to-br from-cm-primary to-cm-accent flex items-center justify-center">
                  {d.portadaUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={d.portadaUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <BookOpen className="text-white/40" />
                  )}
                </div>
                <div className="p-3">
                  <h3 className="text-[13px] font-bold leading-snug line-clamp-2">{d.titulo}</h3>
                  <p className="flex items-center gap-3 mt-2 text-[11px] text-[#6B7280]">
                    <span className="flex items-center gap-1">
                      <MonitorPlay size={12} /> {n} {conClases ? (n === 1 ? 'clase' : 'clases') : n === 1 ? 'lección' : 'lecciones'}
                    </span>
                    {d.minutos > 0 && (
                      <span className="flex items-center gap-1">
                        <Clock size={12} /> {d.minutos} min
                      </span>
                    )}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
