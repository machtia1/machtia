'use client';

import { useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { LIMITES } from '@/lib/estructuraCurso';

const esVideoDirecto = (url: string) => /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
const esYoutube = (url: string) => /youtube\.com|youtu\.be/i.test(url);
function embedYoutube(url: string) {
  const m = url.match(/(?:v=|youtu\.be\/)([\w-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : url;
}

export interface LeccionReproducible {
  id: string;
  titulo: string;
  tipoContenido: 'VIDEO' | 'LECTURA';
  contenidoUrl: string | null;
  contenidoTexto: string | null;
}

/**
 * Reproductor de una Lección. La Lección cuenta como vista solo al llegar al
 * FINAL del video, sin saltar hacia adelante más allá de lo ya visto (se puede
 * retroceder). En contenido anterior que no es un MP4 propio (YouTube, lectura)
 * se mantiene el botón "Marcar como completada".
 */
export default function ReproductorLeccion({
  leccion,
  completada,
  puedeCompletar,
  alCompletar,
}: {
  leccion: LeccionReproducible;
  completada: boolean;
  /** false si hay preguntas pendientes antes de esta Lección. */
  puedeCompletar: boolean;
  alCompletar: () => Promise<void>;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const maxVisto = useRef(0);
  const [aviso, setAviso] = useState('');
  const [guardando, setGuardando] = useState(false);

  const completar = async () => {
    if (guardando) return;
    setGuardando(true);
    try {
      await alCompletar();
    } finally {
      setGuardando(false);
    }
  };

  const alAvanzar = () => {
    const v = ref.current;
    if (!v || completada) return;
    // Solo cuenta el avance continuo (reproducción normal), no los saltos.
    if (!v.seeking && v.currentTime > maxVisto.current && v.currentTime - maxVisto.current < 2.5) maxVisto.current = v.currentTime;
  };

  const alBuscar = () => {
    const v = ref.current;
    if (!v || completada) return;
    if (v.currentTime > maxVisto.current + 1) {
      v.currentTime = maxVisto.current;
      setAviso('No puedes adelantar el video: mira la Lección completa.');
      setTimeout(() => setAviso(''), 3500);
    }
  };

  const alTerminar = () => {
    const v = ref.current;
    if (!v || completada) return;
    if (!puedeCompletar) {
      setAviso('Primero responde las preguntas pendientes.');
      return;
    }
    if (maxVisto.current >= v.duration - LIMITES.MARGEN_FINAL_SEG) {
      void completar();
    } else {
      v.currentTime = maxVisto.current;
      setAviso('Debes ver la Lección completa para marcarla como vista.');
      setTimeout(() => setAviso(''), 3500);
    }
  };

  const directo = leccion.tipoContenido === 'VIDEO' && !!leccion.contenidoUrl && esVideoDirecto(leccion.contenidoUrl);

  return (
    <div data-testid="reproductor">
      {leccion.tipoContenido === 'VIDEO' && leccion.contenidoUrl ? (
        <div className="aspect-video bg-black relative">
          {directo ? (
            <video
              ref={ref}
              key={leccion.id}
              controls
              controlsList="nodownload"
              playsInline
              className="w-full h-full"
              src={leccion.contenidoUrl}
              onTimeUpdate={alAvanzar}
              onSeeking={alBuscar}
              onEnded={alTerminar}
              data-testid="video-leccion"
            />
          ) : (
            <iframe
              src={esYoutube(leccion.contenidoUrl) ? embedYoutube(leccion.contenidoUrl) : leccion.contenidoUrl}
              className="w-full h-full"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
            />
          )}
          {aviso && (
            <p role="status" data-testid="aviso-video" className="absolute bottom-14 left-1/2 -translate-x-1/2 bg-black/80 text-white text-[12.5px] px-3.5 py-2 rounded-lg max-w-[90%] text-center">
              {aviso}
            </p>
          )}
        </div>
      ) : (
        <div className="p-6 max-h-[420px] overflow-y-auto">
          <p className="text-[13.5px] leading-relaxed whitespace-pre-line">
            {leccion.contenidoTexto || 'Esta lección todavía no tiene contenido.'}
          </p>
        </div>
      )}
      <div className="px-4 py-3 flex items-center justify-between gap-3 border-t border-[#E4E7EE]">
        <p className="text-[13.5px] font-semibold truncate min-w-0">{leccion.titulo}</p>
        {completada ? (
          <span className="shrink-0 flex items-center gap-1.5 text-[12.5px] font-semibold px-3 py-1.5 rounded-xl bg-[#E7F8EF] text-[#16A34A]" data-testid="leccion-vista">
            <CheckCircle2 size={14} /> Vista
          </span>
        ) : directo ? (
          <span className="shrink-0 text-[11.5px] text-[#6B7280]">{guardando ? 'Guardando...' : 'Se marca al terminar el video'}</span>
        ) : (
          <button
            type="button"
            onClick={completar}
            disabled={guardando || !puedeCompletar}
            className="shrink-0 flex items-center gap-1.5 text-[12.5px] font-semibold px-3.5 py-2 rounded-xl bg-cm-primary text-white disabled:opacity-60"
          >
            <CheckCircle2 size={14} /> {guardando ? 'Guardando...' : 'Marcar como completada'}
          </button>
        )}
      </div>
    </div>
  );
}
