'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, Clock, Hourglass, Lock, ShoppingCart, Sparkles } from 'lucide-react';
import { formatearPrecio } from '@/lib/preciosCursos';
import { CATEGORIA_LABEL } from './TarjetaCurso';

export interface DatosSinAcceso {
  id: string;
  titulo: string;
  descripcionBreve: string;
  descripcionLarga: string | null;
  temario?: string | null;
  portadaUrl: string | null;
  trailerUrl?: string | null;
  categoria: string;
  duracionMinutos: number;
  horas?: number | null;
  modalidad: 'PLATAFORMA' | 'ESPECIAL';
  estadoCurso: 'ACTIVO' | 'PROXIMAMENTE';
  precio: number | null;
  moneda: string;
  instructor: { nombre: string; especialidad: string; fotoUrl: string | null } | null;
  clases?: { id: string; titulo: string; orden: number }[];
  lecciones: { id: string; titulo: string; duracionMinutos: number; claseId?: string | null }[];
}

/**
 * Ventana de un curso al que todavía no se puede entrar: "Próximamente"
 * (aún se produce) o curso especial sin comprar. Muestra la información
 * pública (tráiler, temario, módulos, precio) sin dar acceso al contenido.
 */
export default function VistaSinAcceso({
  curso,
  motivo,
  volverHref,
  volverTexto,
}: {
  curso: DatosSinAcceso;
  motivo: 'PROXIMAMENTE' | 'REQUIERE_COMPRA';
  volverHref: string;
  volverTexto: string;
}) {
  const [mensajePago, setMensajePago] = useState('');
  const [comprando, setComprando] = useState(false);
  const proximamente = motivo === 'PROXIMAMENTE';
  const horas = curso.horas ?? Math.round((curso.duracionMinutos / 60) * 10) / 10;

  async function comprar() {
    setComprando(true);
    setMensajePago('');
    try {
      const res = await fetch(`/api/cursos/${curso.id}/comprar`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      setMensajePago(data.error || 'Pago disponible próximamente.');
    } catch {
      setMensajePago('Error de conexión. Intenta de nuevo.');
    } finally {
      setComprando(false);
    }
  }

  return (
    <div className="p-4 sm:p-8 max-w-[1100px] mx-auto">
      <Link href={volverHref} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-cm-primary mb-4">
        <ArrowLeft size={14} /> {volverTexto}
      </Link>

      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-cm-primaryDark via-cm-primary to-cm-accent p-5 sm:p-8 mb-6">
        <div className="absolute -right-10 -top-10 w-52 h-52 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-col sm:flex-row gap-6 items-start justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="text-[10px] font-bold uppercase tracking-wide bg-white/20 text-white px-2 py-0.5 rounded-full">
                {curso.modalidad === 'ESPECIAL' ? 'Curso especial' : 'Curso'} · {CATEGORIA_LABEL[curso.categoria] ?? curso.categoria}
              </span>
              {proximamente && (
                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide bg-amber-400 text-[#3B2A00] px-2 py-0.5 rounded-full">
                  <Hourglass size={10} /> Próximamente
                </span>
              )}
            </div>
            <h1 className="text-white text-[21px] sm:text-[25px] font-bold mb-2">{curso.titulo}</h1>
            <p className="text-white/80 text-[13px] max-w-[560px] leading-relaxed mb-3">
              {curso.descripcionLarga || curso.descripcionBreve}
            </p>
            <div className="flex items-center gap-4 text-[12.5px] text-white/85 flex-wrap">
              <span className="flex items-center gap-1.5">
                <Clock size={13} /> {horas > 0 ? `${horas} h` : 'Duración por definir'}
              </span>
              {curso.instructor && <span>{curso.instructor.nombre}</span>}
            </div>
          </div>

          <div className="shrink-0 w-full sm:w-[240px] bg-white/10 backdrop-blur-sm rounded-2xl p-4">
            {curso.precio !== null && (
              <div className="mb-3">
                <p className="text-[10.5px] uppercase tracking-wide text-white/70 font-bold">Precio</p>
                <p data-testid="precio-detalle" className="text-white text-[24px] font-extrabold leading-tight">
                  {formatearPrecio(curso.precio, curso.moneda)}
                </p>
              </div>
            )}
            {proximamente ? (
              <div data-testid="aviso-proximamente" className="rounded-xl bg-amber-400/95 text-[#3B2A00] px-3 py-2.5 text-[12.5px] font-semibold flex items-start gap-2">
                <Hourglass size={15} className="shrink-0 mt-0.5" />
                Este curso estará listo próximamente. Todavía no se puede cursar.
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={comprar}
                  disabled
                  title="Pago disponible próximamente"
                  data-testid="boton-comprar"
                  className="w-full h-11 rounded-xl bg-white/90 text-cm-primary text-[13.5px] font-semibold flex items-center justify-center gap-2 opacity-60 cursor-not-allowed"
                >
                  <ShoppingCart size={15} /> Comprar
                </button>
                <p className="text-[11.5px] text-white/80 mt-2 text-center">Pago disponible próximamente</p>
              </>
            )}
            {mensajePago && !comprando && <p className="text-[11.5px] text-white mt-2 text-center">{mensajePago}</p>}
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-[1fr_320px] gap-6">
        <div className="flex flex-col gap-4">
          <div className="bg-white border border-[#E4E7EE] rounded-2xl overflow-hidden">
            {curso.trailerUrl ? (
              <div className="aspect-video bg-black">
                <video controls preload="metadata" poster={curso.portadaUrl ?? undefined} className="w-full h-full" src={curso.trailerUrl} data-testid="trailer" />
              </div>
            ) : curso.portadaUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={curso.portadaUrl} alt={curso.titulo} className="w-full aspect-video object-cover" />
            ) : (
              <div className="aspect-video bg-[#EEF1F8] flex items-center justify-center">
                <BookOpen className="text-[#9CA3AF]" />
              </div>
            )}
            {curso.trailerUrl && <p className="px-4 py-2.5 text-[12px] text-[#6B7280]">Tráiler del curso</p>}
          </div>

          {curso.temario && (
            <div className="bg-white border border-[#E4E7EE] rounded-2xl p-5">
              <h2 className="text-[14.5px] font-semibold mb-2 flex items-center gap-2">
                <Sparkles size={15} className="text-cm-accent" /> Temario
              </h2>
              <p className="text-[13px] leading-relaxed whitespace-pre-line text-[#374151]">{curso.temario}</p>
            </div>
          )}
        </div>

        <aside className="bg-white border border-[#E4E7EE] rounded-2xl p-4 h-fit">
          <h2 className="text-[14px] font-semibold mb-3">Contenido del curso</h2>
          {curso.lecciones.length === 0 ? (
            <p className="text-[12.5px] text-[#6B7280]">El contenido se anunciará cuando el curso esté listo.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {(curso.clases && curso.clases.length > 0
                ? curso.clases.map((c) => ({ clave: c.id, titulo: `Clase ${c.orden} · ${c.titulo}`, ls: curso.lecciones.filter((l) => l.claseId === c.id) }))
                : [{ clave: 'todas', titulo: '', ls: curso.lecciones }]
              ).map((g) => (
                <div key={g.clave}>
                  {g.titulo && <p className="text-[12.5px] font-semibold mb-1.5">{g.titulo}</p>}
                  <ol className="flex flex-col gap-1.5">
                    {g.ls.map((l, i) => (
                      <li key={l.id} className="flex items-center gap-2.5 text-[12.5px] bg-[#F7F8FC] rounded-lg px-3 py-2">
                        <Lock size={12} className="text-[#9CA3AF] shrink-0" />
                        <span className="min-w-0 flex-1 truncate">
                          {i + 1}. {l.titulo}
                        </span>
                        <span className="text-[11px] text-[#9CA3AF] shrink-0">{l.duracionMinutos} min</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          )}
          <p className="text-[11.5px] text-[#6B7280] mt-3">
            {proximamente ? 'El contenido se habilitará cuando el curso esté disponible.' : 'El contenido se habilita al comprar el curso.'}
          </p>
        </aside>
      </div>
    </div>
  );
}
