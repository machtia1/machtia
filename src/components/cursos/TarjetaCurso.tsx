import Link from 'next/link';
import { Star, Clock, PlayCircle, BookOpen, Hourglass, MonitorPlay } from 'lucide-react';
import { formatearPrecio } from '@/lib/preciosCursos';
import { NIVEL_ESTILO, abreviarCantidad, formatearDuracion } from './categorias';

export const CATEGORIA_LABEL: Record<string, string> = {
  NEGOCIOS: 'Negocios',
  FINANZAS: 'Finanzas',
  MARKETING: 'Marketing',
  SALUD: 'Salud',
  IDIOMAS: 'Idiomas',
  HABILIDADES_DIGITALES: 'Habilidades digitales',
};

export const NIVEL_LABEL: Record<string, string> = {
  BASICO: 'Básico',
  INTERMEDIO: 'Intermedio',
  AVANZADO: 'Avanzado',
};

export interface TarjetaCursoData {
  id: string;
  titulo: string;
  descripcionBreve: string;
  portadaUrl: string | null;
  categoria: string;
  nivel: string;
  duracionMinutos: number;
  calificacionPromedio: number;
  numCalificaciones: number;
  instructor: { nombre: string; fotoUrl?: string | null } | null;
  estadoCurso?: string;
  modalidad?: string;
  /** Solo viene cuando el precio debe mostrarse a esta persona. */
  precio?: number | null;
  rapido?: boolean;
  _count: { lecciones: number; clases?: number };
}

/** Portada 16:9 con degradado de marca cuando el curso aún no tiene imagen. */
function Portada({ curso, className = '' }: { curso: TarjetaCursoData; className?: string }) {
  return (
    <div className={`relative w-full aspect-video bg-gradient-to-br from-cm-primary to-cm-accent overflow-hidden ${className}`}>
      {curso.portadaUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={curso.portadaUrl} alt={curso.titulo} loading="lazy" className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <BookOpen size={30} className="text-white/40" />
        </div>
      )}
    </div>
  );
}

function EtiquetaNivel({ nivel }: { nivel: string }) {
  const e = NIVEL_ESTILO[nivel] ?? NIVEL_ESTILO.BASICO;
  return (
    <span
      className="absolute top-2 left-2 text-[10px] font-bold px-2.5 py-0.5 rounded-md shadow-sm"
      style={{ color: e.texto, background: e.fondo }}
    >
      {NIVEL_LABEL[nivel] ?? nivel}
    </span>
  );
}

/**
 * Tarjeta de curso/taller al estilo de la referencia del cliente (diciembre
 * 2026): portada con etiqueta de nivel, título, número de CLASES, duración y
 * calificación. Se adapta al ancho que le dé su contenedor.
 */
export default function TarjetaCurso({
  curso,
  progreso,
  tipo = 'cursos',
  conInstructor = false,
}: {
  curso: TarjetaCursoData;
  progreso?: number;
  tipo?: 'cursos' | 'talleres';
  /** Muestra la foto y el nombre del instructor (sección "Nuevos en Machtia"). */
  conInstructor?: boolean;
}) {
  const duracion = formatearDuracion(curso.duracionMinutos);
  // Cursos completos: se cuentan las Clases; Rápidos y contenido anterior: las Lecciones.
  const conClases = !curso.rapido && (curso._count.clases ?? 0) > 0;
  const clases = conClases ? (curso._count.clases as number) : curso._count.lecciones;
  const unidad = conClases ? ['clase', 'clases'] : ['lección', 'lecciones'];

  return (
    <Link
      href={`/home/${tipo}/${curso.id}`}
      data-testid="tarjeta-curso"
      className="block w-full bg-white border border-[#E4E7EE] rounded-2xl overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
    >
      <div className="relative">
        <Portada curso={curso} />
        <EtiquetaNivel nivel={curso.nivel} />
        {curso.estadoCurso === 'PROXIMAMENTE' && (
          <span className="absolute top-2 right-2 flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-wide bg-amber-400 text-[#3B2A00] px-2 py-0.5 rounded-full">
            <Hourglass size={10} /> Próximamente
          </span>
        )}
        {typeof progreso === 'number' && (
          <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-black/25">
            <div className="h-full bg-cm-accent" style={{ width: `${Math.min(100, progreso)}%` }} />
          </div>
        )}
      </div>
      <div className="p-3">
        <h3 className="text-[13px] font-bold leading-snug line-clamp-2 min-h-[36px] text-[#1C1E2B]">{curso.titulo}</h3>

        {conInstructor && curso.instructor && (
          <div className="flex items-center gap-1.5 mt-1.5">
            {curso.instructor.fotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={curso.instructor.fotoUrl} alt="" className="w-5 h-5 rounded-full object-cover" />
            ) : (
              <span className="w-5 h-5 rounded-full bg-gradient-to-br from-cm-primary to-cm-accent text-white text-[9px] font-bold flex items-center justify-center">
                {curso.instructor.nombre.charAt(0).toUpperCase()}
              </span>
            )}
            <span className="text-[11.5px] text-[#6B7280] truncate">{curso.instructor.nombre}</span>
          </div>
        )}

        <div className="flex items-center gap-3 mt-2 text-[11px] text-[#6B7280]">
          <span className="flex items-center gap-1" data-testid="tarjeta-clases">
            <MonitorPlay size={12} className="text-[#9297A6]" /> {clases} {clases === 1 ? unidad[0] : unidad[1]}
          </span>
          {duracion && (
            <span className="flex items-center gap-1">
              <Clock size={12} className="text-[#9297A6]" /> {duracion}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between mt-2 min-h-[18px]">
          {curso.calificacionPromedio > 0 ? (
            <span className="flex items-center gap-1 text-[11.5px] font-bold text-[#1C1E2B]">
              <Star size={12} className="fill-[#F59E0B] text-[#F59E0B]" /> {curso.calificacionPromedio.toFixed(1)}
              <span className="font-medium text-[#9297A6]">({abreviarCantidad(curso.numCalificaciones)})</span>
            </span>
          ) : (
            <span className="text-[11px] text-[#9297A6]">Aún sin calificaciones</span>
          )}
          {typeof curso.precio === 'number' && (
            <span className="text-[13px] font-extrabold text-cm-primary" data-testid="precio-tarjeta">
              {formatearPrecio(curso.precio)}
            </span>
          )}
        </div>

        {typeof progreso === 'number' && (
          <p className="text-[10.5px] font-semibold text-cm-primary mt-1.5 flex items-center gap-1">
            <PlayCircle size={11} /> {Math.round(progreso)}% completado
          </p>
        )}
      </div>
    </Link>
  );
}

/** Tarjeta de "Clases cortas para hoy": portada con botón de play y duración. */
export function TarjetaClaseCorta({ curso, tipo = 'cursos' }: { curso: TarjetaCursoData; tipo?: 'cursos' | 'talleres' }) {
  const duracion = curso.duracionMinutos > 0 ? `${curso.duracionMinutos} min` : '';
  const etiqueta = CATEGORIA_LABEL[curso.categoria] ?? curso.categoria;
  return (
    <Link
      href={`/home/${tipo}/${curso.id}`}
      data-testid="tarjeta-corta"
      className="block w-full bg-white border border-[#E4E7EE] rounded-2xl overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
    >
      <div className="relative">
        <Portada curso={curso} />
        <span className="absolute left-2.5 bottom-2.5 w-8 h-8 rounded-full bg-cm-primary/90 text-white flex items-center justify-center shadow-md">
          <PlayCircle size={18} />
        </span>
        {duracion && (
          <span className="absolute right-2 bottom-2 text-[10px] font-semibold bg-black/65 text-white px-1.5 py-0.5 rounded">
            {duracion}
          </span>
        )}
      </div>
      <div className="p-3">
        <h3 className="text-[12.5px] font-bold leading-snug line-clamp-2 min-h-[34px] text-[#1C1E2B]">{curso.titulo}</h3>
        <span className="inline-block mt-1.5 text-[10.5px] font-semibold text-cm-primary bg-[#ECECFF] px-2 py-0.5 rounded-md">
          {etiqueta}
        </span>
      </div>
    </Link>
  );
}
