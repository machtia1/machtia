'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Hourglass, Pencil, Plus, Sparkles } from 'lucide-react';
import LoadingLogo from './LoadingLogo';
import EditorCurso from './EditorCurso';
import { MONEDA_CURSOS, formatearPrecio } from '@/lib/preciosCursos';

type Modalidad = 'PLATAFORMA' | 'ESPECIAL';
type Estado = 'ACTIVO' | 'PROXIMAMENTE';

interface CursoResumen {
  id: string;
  titulo: string;
  portadaUrl: string | null;
  horas: number | null;
  modalidad: Modalidad;
  estadoCurso: Estado;
  precio: number | null;
  activo: boolean;
  borrador: boolean;
  ocultoPorAdmin: boolean;
  rapido: boolean;
  estructuraAnterior: boolean;
  _count: { lecciones: number; clases: number; inscripciones: number };
}

function etiquetaPublicacion(c: CursoResumen): { texto: string; css: string } {
  if (c.ocultoPorAdmin) return { texto: 'Oculto por administrador', css: 'bg-red-50 border-red-200 text-red-700' };
  if (c.estructuraAnterior) return { texto: 'Archivado · estructura anterior', css: 'bg-slate-100 border-slate-300 text-slate-700' };
  if (c.borrador) return { texto: 'Borrador', css: 'bg-amber-50 border-amber-300 text-amber-700' };
  return { texto: 'Publicado', css: 'bg-emerald-50 border-emerald-300 text-emerald-700' };
}

const MODALIDADES: { id: Modalidad; titulo: string; texto: string; icono: typeof BookOpen }[] = [
  { id: 'PLATAFORMA', titulo: 'Cursos de Plataforma', texto: 'Incluidos en la plataforma', icono: BookOpen },
  { id: 'ESPECIAL', titulo: 'Cursos Especiales', texto: 'Se venden aparte, con precio propio', icono: Sparkles },
];

/** Cambio rápido de precio de un curso, sin abrir el editor. */
function PrecioEditable({ curso, alCambiar }: { curso: CursoResumen; alCambiar: () => void }) {
  const [editando, setEditando] = useState(false);
  const [valor, setValor] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const especial = curso.modalidad === 'ESPECIAL';

  function abrir() {
    setValor(curso.precio === null ? '' : String(curso.precio));
    setError('');
    setEditando(true);
  }

  async function guardar() {
    setGuardando(true);
    setError('');
    try {
      const res = await fetch(`/api/profesor/cursos/${curso.id}/precio`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ precio: valor.trim() === '' ? null : valor }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setError(data.error || 'No se pudo guardar el precio.');
      setEditando(false);
      alCambiar();
    } catch {
      setError('Error de conexión.');
    } finally {
      setGuardando(false);
    }
  }

  if (!editando) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg bg-[#F4F6FB] px-3 py-2">
        <div className="min-w-0">
          <p className="text-[10.5px] font-bold uppercase tracking-wide text-[#6B7280]">
            {especial ? 'Precio sugerido' : 'Precio'}
          </p>
          <p data-testid={`precio-${curso.id}`} className="text-[14px] font-extrabold text-cm-primary">
            {curso.precio === null ? 'Sin precio' : formatearPrecio(curso.precio)}
          </p>
        </div>
        <button type="button" onClick={abrir} aria-label={`Cambiar precio de ${curso.titulo}`} className="flex items-center gap-1 text-[12.5px] font-semibold text-cm-primary border border-cm-primary/30 rounded-lg px-2.5 py-1.5 bg-white">
          <Pencil size={12} /> Cambiar
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-lg bg-[#F4F6FB] px-3 py-2">
      <label htmlFor={`pr-${curso.id}`} className="text-[10.5px] font-bold uppercase tracking-wide text-[#6B7280]">
        {especial ? 'Precio sugerido' : 'Precio'} ({MONEDA_CURSOS})
      </label>
      <div className="flex items-center gap-2 mt-1">
        <input
          id={`pr-${curso.id}`}
          type="number"
          min={0}
          step={0.01}
          inputMode="decimal"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          className="min-w-0 flex-1 px-3 py-2 rounded-lg bg-white border border-[#D8DCE6] text-[14px] outline-none focus:border-cm-primary"
        />
        <button type="button" onClick={guardar} disabled={guardando} aria-label="Guardar precio" className="flex items-center gap-1 bg-cm-primary text-white text-[12.5px] font-semibold px-3 py-2 rounded-lg disabled:opacity-60">
          <Check size={14} /> {guardando ? '...' : 'Guardar'}
        </button>
        <button type="button" onClick={() => setEditando(false)} className="text-[12.5px] font-semibold text-[#6B7280] px-1.5">
          Cancelar
        </button>
      </div>
      {error && <p role="alert" className="text-red-600 text-[12px] mt-1">{error}</p>}
    </div>
  );
}

/** "Mis Cursos" del profesor: Cursos de Plataforma / Cursos Especiales, cada uno con Activos y Próximamente. */
export default function MisCursosProfesor({ userId }: { userId: string }) {
  const [cursos, setCursos] = useState<CursoResumen[] | null>(null);
  const [error, setError] = useState('');
  const [modalidad, setModalidad] = useState<Modalidad>('PLATAFORMA');
  const [estado, setEstado] = useState<Estado>('ACTIVO');
  // undefined = viendo la lista; null = curso nuevo; string = editando ese curso
  const [editando, setEditando] = useState<string | null | undefined>(undefined);

  const cargar = useCallback(async () => {
    setError('');
    try {
      const res = await fetch('/api/profesor/cursos');
      const data = await res.json();
      if (!res.ok) return setError(data.error || 'No se pudieron cargar tus cursos.');
      setCursos(data.cursos);
    } catch {
      setError('Error de conexión.');
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const conteo = useMemo(() => {
    const r = { PLATAFORMA: { ACTIVO: 0, PROXIMAMENTE: 0 }, ESPECIAL: { ACTIVO: 0, PROXIMAMENTE: 0 } };
    (cursos ?? []).forEach((c) => {
      r[c.modalidad][c.estadoCurso] += 1;
    });
    return r;
  }, [cursos]);

  const visibles = (cursos ?? []).filter((c) => c.modalidad === modalidad && c.estadoCurso === estado);

  async function borrar(c: CursoResumen) {
    if (!window.confirm(`¿Borrar el curso "${c.titulo}"? Esta acción no se puede deshacer.`)) return;
    const res = await fetch(`/api/profesor/cursos/${c.id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) setError(data.error || 'No se pudo borrar el curso.');
    await cargar();
  }

  if (editando !== undefined) {
    return (
      <EditorCurso
        key={editando ?? `nuevo-${modalidad}`}
        userId={userId}
        cursoId={editando}
        modalidadInicial={modalidad}
        alCerrar={() => {
          setEditando(undefined);
          cargar();
        }}
      />
    );
  }

  const nombreModalidad = modalidad === 'ESPECIAL' ? 'curso especial' : 'curso de plataforma';

  return (
    <section aria-label="Mis Cursos">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-[17px] font-semibold">Mis Cursos</h2>
        <button
          type="button"
          onClick={() => setEditando(null)}
          className="flex items-center gap-1.5 bg-cm-primary text-white text-[13.5px] font-semibold px-4 py-2.5 rounded-xl"
        >
          <Plus size={16} /> Crear {nombreModalidad}
        </button>
      </div>

      <div role="tablist" aria-label="Tipo de curso" className="grid sm:grid-cols-2 gap-3 mb-4">
        {MODALIDADES.map((m) => {
          const activa = modalidad === m.id;
          const total = conteo[m.id].ACTIVO + conteo[m.id].PROXIMAMENTE;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={activa}
              onClick={() => setModalidad(m.id)}
              className={`text-left flex items-center gap-3 rounded-2xl border px-4 py-3.5 transition ${
                activa ? 'bg-cm-primary text-white border-cm-primary shadow-md' : 'bg-white border-[#E4E7EE] hover:border-cm-primary/40'
              }`}
            >
              <span className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${activa ? 'bg-white/20' : 'bg-[#EEF1FB] text-cm-primary'}`}>
                <m.icono size={20} />
              </span>
              <span className="min-w-0">
                <span className="block text-[14.5px] font-semibold leading-tight">{m.titulo}</span>
                <span className={`block text-[12px] ${activa ? 'text-white/80' : 'text-[#6B7280]'}`}>
                  {m.texto} · {total}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div role="tablist" aria-label="Estado del curso" className="flex gap-2 mb-5">
        {([
          { id: 'ACTIVO', texto: 'Activos', icono: Check },
          { id: 'PROXIMAMENTE', texto: 'Próximamente', icono: Hourglass },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={estado === t.id}
            onClick={() => setEstado(t.id)}
            className={`flex items-center gap-1.5 text-[13px] font-semibold px-4 py-2 rounded-full border ${
              estado === t.id ? 'bg-[#1C1E2B] text-white border-[#1C1E2B]' : 'bg-white text-[#1C1E2B] border-[#E4E7EE]'
            }`}
          >
            <t.icono size={14} /> {t.texto} ({conteo[modalidad][t.id]})
          </button>
        ))}
      </div>

      {modalidad === 'ESPECIAL' && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 text-amber-900 px-4 py-3 text-[13px] mb-4">
          En los cursos especiales el 100% del precio es para ti, y es el precio que verán todos. Elige uno razonable y atractivo para que los Afiliados lo puedan vender fácilmente.
        </div>
      )}

      {error && <p className="text-red-600 text-[13px] mb-3">{error}</p>}
      {!cursos && !error && <LoadingLogo size={28} label="Cargando tus cursos..." />}

      {cursos && visibles.length === 0 && (
        <div className="bg-white border border-[#E4E7EE] rounded-2xl p-8 text-center">
          {estado === 'ACTIVO' ? <BookOpen size={30} className="mx-auto text-cm-primary mb-3" /> : <Hourglass size={30} className="mx-auto text-cm-primary mb-3" />}
          <p className="text-[14px] text-[#6B7280] max-w-md mx-auto">
            {estado === 'ACTIVO'
              ? `Todavía no tienes ${modalidad === 'ESPECIAL' ? 'cursos especiales' : 'cursos de plataforma'} activos. Toca "Crear ${nombreModalidad}" para empezar.`
              : 'Aquí aparecerán los cursos que estás produciendo y quieres anunciar como "Próximamente".'}
          </p>
        </div>
      )}

      {cursos && visibles.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-4">
          {visibles.map((c) => {
            const e = etiquetaPublicacion(c);
            return (
              <div key={c.id} data-testid={`curso-${c.id}`} className="bg-white border border-[#E4E7EE] rounded-2xl overflow-hidden flex flex-col">
                <div className="aspect-video bg-[#EEF1F8] flex items-center justify-center">
                  {c.portadaUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.portadaUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <BookOpen className="text-[#9CA3AF]" />
                  )}
                </div>
                <div className="p-4 flex flex-col gap-2.5 flex-1">
                  <span className={`self-start text-[10.5px] font-bold uppercase px-2 py-0.5 rounded-full border ${e.css}`}>{e.texto}</span>
                  <h3 className="text-[15px] font-semibold leading-snug">{c.titulo}</h3>
                  <p className="text-[12px] text-[#6B7280]">
                    {c.estructuraAnterior
                      ? 'Vuelve a subirlo con Clases y Lecciones'
                      : c.rapido
                      ? `${c._count.lecciones} ${c._count.lecciones !== 1 ? 'lecciones' : 'lección'}`
                      : `${c._count.clases} ${c._count.clases !== 1 ? 'clases' : 'clase'} · ${c._count.lecciones} ${c._count.lecciones !== 1 ? 'lecciones' : 'lección'}`}
                    {c.horas ? ` · ${c.horas} h` : ''} · {c._count.inscripciones} alumno{c._count.inscripciones !== 1 ? 's' : ''}
                  </p>
                  <PrecioEditable curso={c} alCambiar={cargar} />
                  <div className="flex gap-2 mt-auto pt-1">
                    <button type="button" onClick={() => setEditando(c.id)} className="flex-1 text-[13px] font-semibold border border-cm-primary/40 text-cm-primary rounded-lg py-2">
                      Editar
                    </button>
                    {c._count.inscripciones === 0 && (
                      <button type="button" onClick={() => borrar(c)} className="text-[13px] font-semibold border border-red-200 text-red-600 rounded-lg px-3 py-2">
                        Borrar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
