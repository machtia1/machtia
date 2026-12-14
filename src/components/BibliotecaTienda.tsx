'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, Download, Library, Lock, Search, Share2, ShoppingCart, SlidersHorizontal, X } from 'lucide-react';
import LoadingLogo from './LoadingLogo';
import TarjetaRecurso, { type RecursoTarjeta } from './TarjetaRecurso';
import { PESTANAS } from '@/lib/biblioteca';

type Vista = 'tienda' | 'guardados' | 'compras' | 'compartir';

interface Respuesta {
  recursos: (RecursoTarjeta & { destacado: boolean })[];
  totalCompras: number;
  totalGuardados: number;
  compartirActivo: boolean;
}

/** Biblioteca Digital: tienda de recursos, dos por fila, con Guardados, Mis compras y Compartir. */
export default function BibliotecaTienda() {
  const [vista, setVista] = useState<Vista>('tienda');
  const [pestana, setPestana] = useState('todos');
  const [q, setQ] = useState('');
  const [qAplicada, setQAplicada] = useState('');
  const [filtroOpen, setFiltroOpen] = useState(false);
  const [soloGratis, setSoloGratis] = useState(false);
  const [orden, setOrden] = useState('nuevos');
  const [datos, setDatos] = useState<Respuesta | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [soloDestacados, setSoloDestacados] = useState(false);
  const pedido = useRef(0);

  const cargar = useCallback(async () => {
    const n = ++pedido.current;
    setCargando(true);
    setError('');
    try {
      const p = new URLSearchParams({ pestana, orden });
      if (vista === 'guardados' || vista === 'compras') p.set('vista', vista);
      if (qAplicada) p.set('q', qAplicada);
      if (soloGratis) p.set('gratis', '1');
      const res = await fetch(`/api/biblioteca?${p.toString()}`);
      if (res.status === 401) {
        window.location.href = '/login';
        return;
      }
      const d = (await res.json()) as Respuesta;
      if (n === pedido.current) setDatos(d);
    } catch {
      if (n === pedido.current) setError('No se pudo cargar la Biblioteca. Intenta de nuevo.');
    } finally {
      if (n === pedido.current) setCargando(false);
    }
  }, [pestana, orden, vista, qAplicada, soloGratis]);

  useEffect(() => {
    if (vista !== 'compartir') cargar();
  }, [cargar, vista]);

  async function alternarGuardado(r: RecursoTarjeta) {
    const nuevo = !r.guardado;
    // Cambio inmediato en pantalla; si falla se regresa.
    setDatos((d) =>
      d
        ? {
            ...d,
            totalGuardados: d.totalGuardados + (nuevo ? 1 : -1),
            recursos: d.recursos.map((x) => (x.id === r.id ? { ...x, guardado: nuevo } : x)),
          }
        : d
    );
    try {
      const res = await fetch(`/api/biblioteca/${r.id}/guardar`, { method: nuevo ? 'POST' : 'DELETE' });
      if (!res.ok) throw new Error();
      if (!nuevo && vista === 'guardados') setDatos((d) => (d ? { ...d, recursos: d.recursos.filter((x) => x.id !== r.id) } : d));
    } catch {
      setError('No se pudo guardar. Intenta de nuevo.');
      cargar();
    }
  }

  const recursos = datos?.recursos ?? [];
  const destacados = useMemo(() => recursos.filter((r) => r.destacado), [recursos]);
  const mostrarDestacados = vista === 'tienda' && !qAplicada && destacados.length > 0 && !soloDestacados;
  const lista = vista === 'tienda' && soloDestacados ? destacados : recursos;
  const titulo = vista === 'guardados' ? 'Guardados' : vista === 'compras' ? 'Mis compras' : 'Biblioteca Digital';

  return (
    <div className="max-w-3xl mx-auto px-4 pt-5 pb-28">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h1 className="text-[22px] font-extrabold text-[#1C1E2B] flex items-center gap-2">
          <Library size={22} className="text-cm-primary" />
          {titulo}
        </h1>
        <button
          type="button"
          onClick={() => setVista('compras')}
          aria-label="Mis compras"
          className="relative w-10 h-10 rounded-full border border-[#E4E7EE] bg-white flex items-center justify-center"
        >
          <ShoppingCart size={19} className="text-[#1C1E2B]" />
          <span
            data-testid="contador-carrito"
            className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-cm-primary text-white text-[11px] font-bold flex items-center justify-center"
          >
            {datos?.totalCompras ?? 0}
          </span>
        </button>
      </div>

      {vista !== 'compartir' && (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setQAplicada(q.trim());
            }}
            className="flex gap-2 mb-3"
          >
            <label className="flex-1 flex items-center gap-2 bg-white border border-[#E4E7EE] rounded-xl px-3 h-11">
              <Search size={17} className="text-[#6B7280] shrink-0" />
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  if (!e.target.value.trim()) setQAplicada('');
                }}
                placeholder="Buscar en la biblioteca"
                aria-label="Buscar en la biblioteca"
                className="flex-1 min-w-0 bg-transparent outline-none text-[14px]"
              />
              {q && (
                <button type="button" onClick={() => { setQ(''); setQAplicada(''); }} aria-label="Borrar búsqueda">
                  <X size={16} className="text-[#6B7280]" />
                </button>
              )}
            </label>
            <button
              type="button"
              onClick={() => setFiltroOpen((v) => !v)}
              aria-label="Filtros"
              aria-expanded={filtroOpen}
              className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
                filtroOpen || soloGratis || orden !== 'nuevos' ? 'bg-cm-primary text-white border-cm-primary' : 'bg-white border-[#E4E7EE] text-[#1C1E2B]'
              }`}
            >
              <SlidersHorizontal size={18} />
            </button>
          </form>

          {filtroOpen && (
            <div className="bg-white border border-[#E4E7EE] rounded-xl p-3.5 mb-3 flex flex-wrap items-center gap-x-5 gap-y-3 text-[13.5px]">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={soloGratis} onChange={(e) => setSoloGratis(e.target.checked)} className="w-4 h-4" />
                Solo gratis
              </label>
              <label className="flex items-center gap-2">
                Ordenar:
                <select value={orden} onChange={(e) => setOrden(e.target.value)} className="border border-[#E4E7EE] rounded-lg px-2 py-1.5 bg-white">
                  <option value="nuevos">Más nuevos</option>
                  <option value="precio-asc">Precio: menor a mayor</option>
                  <option value="precio-desc">Precio: mayor a menor</option>
                </select>
              </label>
            </div>
          )}

          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 mb-4" role="tablist" aria-label="Tipo de recurso">
            {PESTANAS.map((p) => (
              <button
                key={p.id}
                role="tab"
                aria-selected={pestana === p.id}
                onClick={() => setPestana(p.id)}
                className={`shrink-0 text-[13px] font-semibold px-4 py-2 rounded-full border whitespace-nowrap ${
                  pestana === p.id ? 'bg-cm-primary text-white border-cm-primary' : 'bg-white text-[#1C1E2B] border-[#E4E7EE]'
                }`}
              >
                {p.etiqueta}
              </button>
            ))}
          </div>
        </>
      )}

      {error && (
        <p role="alert" className="text-red-600 text-[13px] mb-3">
          {error}
        </p>
      )}

      {vista === 'compartir' ? (
        <PanelCompartir activo={datos?.compartirActivo ?? false} />
      ) : cargando && !datos ? (
        <LoadingLogo label="Cargando..." />
      ) : (
        <>
          {vista !== 'tienda' && (
            <button type="button" onClick={() => setVista('tienda')} className="text-[13px] font-semibold text-cm-primary mb-3">
              ← Volver a la Biblioteca
            </button>
          )}
          {mostrarDestacados && (
            <section className="mb-6" aria-label="Destacados">
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="text-[16px] font-extrabold text-[#1C1E2B]">Destacados</h2>
                <button type="button" onClick={() => setSoloDestacados(true)} className="text-[13px] font-semibold text-cm-primary">
                  Ver todo
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3" data-testid="grid-destacados">
                {destacados.slice(0, 2).map((r) => (
                  <TarjetaRecurso key={r.id} r={r} alGuardar={alternarGuardado} />
                ))}
              </div>
            </section>
          )}

          <section aria-label={vista === 'tienda' ? 'Todos los recursos' : titulo}>
            {vista === 'tienda' && (
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="text-[16px] font-extrabold text-[#1C1E2B]">{soloDestacados ? 'Destacados' : mostrarDestacados ? 'Todos los recursos' : 'Recursos'}</h2>
                {soloDestacados && (
                  <button type="button" onClick={() => setSoloDestacados(false)} className="text-[13px] font-semibold text-cm-primary">
                    Ver todos
                  </button>
                )}
              </div>
            )}
            {lista.length === 0 ? (
              <div data-testid="estado-vacio" className="text-center text-[14px] text-[#6B7280] bg-white border border-[#E4E7EE] rounded-2xl py-10 px-4">
                {vista === 'guardados'
                  ? 'Todavía no tienes recursos guardados. Toca el corazón de un producto para guardarlo aquí.'
                  : vista === 'compras'
                    ? 'Aún no has comprado ni descargado recursos.'
                    : qAplicada || soloGratis
                      ? 'No encontramos recursos con esa búsqueda.'
                      : 'Pronto habrá recursos disponibles en esta sección.'}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3" data-testid="grid-recursos">
                {lista.map((r) => (
                  <TarjetaRecurso key={r.id} r={r} alGuardar={alternarGuardado} />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <nav
        aria-label="Mi biblioteca"
        className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E4E7EE] shadow-[0_-4px_16px_rgba(20,24,40,0.06)]"
      >
        <div className="max-w-3xl mx-auto grid grid-cols-3">
          <BotonInferior activo={vista === 'guardados'} onClick={() => setVista(vista === 'guardados' ? 'tienda' : 'guardados')} icono={<Bookmark size={20} />} texto="Guardados" />
          <BotonInferior activo={vista === 'compras'} onClick={() => setVista(vista === 'compras' ? 'tienda' : 'compras')} icono={<Download size={20} />} texto="Mis compras" />
          <BotonInferior
            activo={vista === 'compartir'}
            deshabilitado={datos ? !datos.compartirActivo : true}
            onClick={() => setVista(vista === 'compartir' ? 'tienda' : 'compartir')}
            icono={datos && !datos.compartirActivo ? <Lock size={20} /> : <Share2 size={20} />}
            texto="Compartir"
            nota={datos && !datos.compartirActivo ? 'Próximamente' : undefined}
          />
        </div>
      </nav>
    </div>
  );
}

function BotonInferior({
  activo,
  onClick,
  icono,
  texto,
  deshabilitado,
  nota,
}: {
  activo: boolean;
  onClick: () => void;
  icono: React.ReactNode;
  texto: string;
  deshabilitado?: boolean;
  nota?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={deshabilitado}
      aria-pressed={activo}
      className={`flex flex-col items-center gap-0.5 py-2.5 text-[12px] font-semibold ${
        deshabilitado ? 'text-[#A3A9B8] cursor-not-allowed' : activo ? 'text-cm-primary' : 'text-[#1C1E2B]'
      }`}
    >
      {icono}
      <span>{texto}</span>
      {nota && <span className="text-[10px] font-medium -mt-0.5">{nota}</span>}
    </button>
  );
}

/** Compartir: subir un archivo al repositorio. Apagado por ahora (COMPARTIR_ACTIVO en src/lib/biblioteca.ts). */
function PanelCompartir({ activo }: { activo: boolean }) {
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [archivo, setArchivo] = useState<{ url: string; nombre: string; tamano: number } | null>(null);
  const [userId, setUserId] = useState('');
  const [msg, setMsg] = useState('');
  const [Subir, setSubir] = useState<typeof import('./SubirRecurso').default | null>(null);

  useEffect(() => {
    if (!activo) return;
    fetch('/api/auth/me').then((r) => r.json()).then((d) => setUserId(d.user?.id ?? ''));
    import('./SubirRecurso').then((m) => setSubir(() => m.default));
  }, [activo]);

  if (!activo) {
    return (
      <div className="bg-white border border-[#E4E7EE] rounded-2xl p-6 text-center text-[14px] text-[#6B7280]">
        Compartir archivos estará disponible próximamente.
      </div>
    );
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!archivo) return setMsg('Sube el archivo que quieres compartir.');
    const res = await fetch('/api/biblioteca/compartir', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titulo, descripcion, archivoUrl: archivo.url, archivoNombre: archivo.nombre, archivoTamano: archivo.tamano }),
    });
    const d = await res.json();
    if (res.ok) {
      setMsg('¡Listo! Tu archivo se compartió en el repositorio.');
      setTitulo('');
      setDescripcion('');
      setArchivo(null);
    } else setMsg(d.error ?? 'No se pudo compartir.');
  }

  return (
    <form onSubmit={enviar} className="bg-white border border-[#E4E7EE] rounded-2xl p-4 space-y-3.5">
      <h2 className="text-[16px] font-extrabold">Compartir un archivo</h2>
      <input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Título" className="w-full border border-[#E4E7EE] rounded-lg px-3 py-2.5 text-[14px]" />
      <textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Descripción (opcional)" rows={3} className="w-full border border-[#E4E7EE] rounded-lg px-3 py-2.5 text-[14px]" />
      {Subir && userId && (
        <Subir tipo="compartir" userId={userId} etiqueta="Archivo (máximo 1 GB)" textoBoton="Subir archivo" actual={archivo?.nombre} alSubir={(url, f) => setArchivo({ url, nombre: f.name, tamano: f.size })} />
      )}
      {msg && <p role="status" className="text-[13px] text-[#374151]">{msg}</p>}
      <button type="submit" className="bg-cm-primary text-white font-semibold text-[14px] rounded-lg px-5 py-2.5">
        Compartir
      </button>
      <p className="text-[12px] text-[#6B7280]">Al compartir confirmas que tienes derecho a distribuir este archivo.</p>
    </form>
  );
}
