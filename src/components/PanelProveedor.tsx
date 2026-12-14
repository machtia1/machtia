'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import LoadingLogo from './LoadingLogo';
import SubirRecurso from './SubirRecurso';
import { etiquetaTipo, formatearPrecioRecurso, formatearTamano, TIPOS_RECURSO } from '@/lib/biblioteca';

interface Yo {
  id: string;
  nombre: string;
  apellido: string;
  rol: string;
}

interface ResumenRecurso {
  id: string;
  titulo: string;
  tipo: string;
  formato: string;
  gratis: boolean;
  precio: number | null;
  portadaUrl: string | null;
  activo: boolean;
  borrador: boolean;
  ocultoPorAdmin: boolean;
  archivoTamano: number;
  _count: { obtenidos: number; guardados: number };
}

interface Formulario {
  tipo: string;
  formato: string;
  titulo: string;
  descripcion: string;
  portadaUrl: string;
  trailerUrl: string;
  sistemaOperativo: string;
  dispositivo: string;
  licencia: string;
  requerimientos: string;
  desarrollador: string;
  soporteTexto: string;
  soporteCorreo: string;
  soporteChatUrl: string;
  gratis: boolean;
  precio: string;
  vigenciaTexto: string;
  archivoUrl: string;
  archivoNombre: string;
  archivoTamano: number;
  destacado: boolean;
}

const VACIO: Formulario = {
  tipo: 'EBOOK', formato: '', titulo: '', descripcion: '', portadaUrl: '', trailerUrl: '', sistemaOperativo: '', dispositivo: '',
  licencia: '', requerimientos: '', desarrollador: '', soporteTexto: '', soporteCorreo: '', soporteChatUrl: '', gratis: true,
  precio: '', vigenciaTexto: '', archivoUrl: '', archivoNombre: '', archivoTamano: 0, destacado: false,
};

const input = 'w-full border border-[#D5DAE5] rounded-lg px-3 py-2.5 text-[14px] bg-white';

function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[12px] font-semibold text-[#374151] mb-1.5">{etiqueta}</label>
      {children}
    </div>
  );
}

/**
 * Panel del Proveedor (también lo usa el Administrador para subir recursos):
 * lista de "Mis recursos" y formulario para crear o editar uno.
 */
export default function PanelProveedor() {
  const router = useRouter();
  const [yo, setYo] = useState<Yo | null>(null);
  const [recursos, setRecursos] = useState<ResumenRecurso[] | null>(null);
  const [editando, setEditando] = useState<{ id: string | null; datos: Formulario } | null>(null);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        if (!d.user) return router.push('/login');
        if (d.user.rol !== 'PROVEEDOR' && d.user.rol !== 'ADMINISTRADOR') return router.replace('/home');
        setYo(d.user);
      })
      .catch(() => router.push('/login'));
  }, [router]);

  const cargar = useCallback(async () => {
    const res = await fetch('/api/proveedor/recursos');
    const d = await res.json();
    setRecursos(res.ok ? d.recursos : []);
  }, []);

  useEffect(() => {
    if (yo) cargar();
  }, [yo, cargar]);

  async function abrir(id: string | null) {
    setError('');
    if (!id) return setEditando({ id: null, datos: { ...VACIO } });
    const res = await fetch(`/api/proveedor/recursos/${id}`);
    const d = await res.json();
    if (!res.ok) return setError(d.error ?? 'No se pudo abrir el recurso.');
    const r = d.recurso;
    const s = (v: unknown) => (typeof v === 'string' ? v : '');
    setEditando({
      id,
      datos: {
        tipo: r.tipo, formato: s(r.formato), titulo: s(r.titulo), descripcion: s(r.descripcion), portadaUrl: s(r.portadaUrl),
        trailerUrl: s(r.trailerUrl), sistemaOperativo: s(r.sistemaOperativo), dispositivo: s(r.dispositivo), licencia: s(r.licencia),
        requerimientos: s(r.requerimientos), desarrollador: s(r.desarrollador), soporteTexto: s(r.soporteTexto),
        soporteCorreo: s(r.soporteCorreo), soporteChatUrl: s(r.soporteChatUrl), gratis: !!r.gratis,
        precio: r.precio == null ? '' : String(r.precio), vigenciaTexto: s(r.vigenciaTexto), archivoUrl: s(r.archivoUrl),
        archivoNombre: s(r.archivoNombre), archivoTamano: r.archivoTamano ?? 0, destacado: !!r.destacado,
      },
    });
  }

  async function guardar(publicar: boolean) {
    if (!editando) return;
    setError('');
    setGuardando(true);
    try {
      const res = await fetch(editando.id ? `/api/proveedor/recursos/${editando.id}` : '/api/proveedor/recursos', {
        method: editando.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...editando.datos, precio: editando.datos.gratis ? null : editando.datos.precio, publicar }),
      });
      const d = await res.json();
      if (!res.ok) return setError(d.error ?? 'No se pudo guardar.');
      setEditando(null);
      await cargar();
    } catch {
      setError('No se pudo guardar. Revisa tu conexión e intenta de nuevo.');
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar(r: ResumenRecurso) {
    if (!window.confirm(`¿Eliminar "${r.titulo}"? Esta acción no se puede deshacer.`)) return;
    const res = await fetch(`/api/proveedor/recursos/${r.id}`, { method: 'DELETE' });
    if (res.ok) cargar();
    else setError('No se pudo eliminar el recurso.');
  }

  if (!yo) return <LoadingLogo fullScreen label="Cargando..." />;

  if (editando) {
    const f = editando.datos;
    const set = <K extends keyof Formulario>(k: K, v: Formulario[K]) => setEditando({ ...editando, datos: { ...f, [k]: v } });
    return (
      <div className="max-w-2xl mx-auto px-4 pt-5 pb-16">
        <button type="button" onClick={() => setEditando(null)} className="text-[13px] font-semibold text-cm-primary mb-3">
          ← Volver a Mis recursos
        </button>
        <h1 className="text-[21px] font-extrabold mb-4">{editando.id ? 'Editar recurso' : 'Nuevo recurso'}</h1>
        <div className="space-y-4 bg-white border border-[#E4E7EE] rounded-2xl p-4">
          <div className="grid grid-cols-2 gap-3">
            <Campo etiqueta="Tipo">
              <select value={f.tipo} onChange={(e) => set('tipo', e.target.value)} className={input} aria-label="Tipo">
                {TIPOS_RECURSO.map((t) => (
                  <option key={t.id} value={t.id}>{t.etiqueta}</option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Formato (PDF, Excel, Windows 11, 4 h…)">
              <input value={f.formato} onChange={(e) => set('formato', e.target.value)} className={input} aria-label="Formato" maxLength={40} />
            </Campo>
          </div>
          <Campo etiqueta="Título">
            <input value={f.titulo} onChange={(e) => set('titulo', e.target.value)} className={input} aria-label="Título" maxLength={120} />
          </Campo>
          <Campo etiqueta="Descripción y uso">
            <textarea value={f.descripcion} onChange={(e) => set('descripcion', e.target.value)} rows={4} className={input} aria-label="Descripción" maxLength={4000} />
          </Campo>

          <div className="grid grid-cols-2 gap-3 items-end">
            <label className="flex items-center gap-2 text-[14px] font-semibold pb-2.5">
              <input type="checkbox" checked={f.gratis} onChange={(e) => set('gratis', e.target.checked)} className="w-4 h-4" />
              Recurso gratis
            </label>
            {!f.gratis && (
              <Campo etiqueta="Precio en pesos (MXN)">
                <input value={f.precio} onChange={(e) => set('precio', e.target.value.replace(/[^\d.]/g, ''))} inputMode="decimal" className={input} aria-label="Precio" />
              </Campo>
            )}
          </div>
          {!f.gratis && (
            <Campo etiqueta="Vigencia (opcional, ejemplo: por 12 meses)">
              <input value={f.vigenciaTexto} onChange={(e) => set('vigenciaTexto', e.target.value)} className={input} maxLength={60} />
            </Campo>
          )}

          <SubirRecurso
            tipo="portada"
            userId={yo.id}
            etiqueta="Portada (JPG, PNG o WEBP, máximo 8 MB)"
            textoBoton="Subir portada"
            accept="image/jpeg,image/png,image/webp"
            actual={f.portadaUrl ? 'Portada lista' : undefined}
            alSubir={(url) => set('portadaUrl', url)}
          />
          <SubirRecurso
            tipo="recurso"
            userId={yo.id}
            etiqueta="Archivo del recurso (cualquier tipo, máximo 1 GB)"
            textoBoton="Subir archivo"
            actual={f.archivoUrl ? `${f.archivoNombre} · ${formatearTamano(f.archivoTamano)}` : undefined}
            alSubir={(url, a) => setEditando({ ...editando, datos: { ...f, archivoUrl: url, archivoNombre: a.name, archivoTamano: a.size } })}
          />
          <Campo etiqueta="Enlace del tráiler (opcional)">
            <input value={f.trailerUrl} onChange={(e) => set('trailerUrl', e.target.value)} placeholder="https://…" className={input} aria-label="Tráiler" />
          </Campo>

          <details className="border border-[#E4E7EE] rounded-xl p-3">
            <summary className="text-[14px] font-bold cursor-pointer">Ficha técnica y soporte (opcional)</summary>
            <div className="space-y-3.5 mt-3.5">
              <div className="grid grid-cols-2 gap-3">
                <Campo etiqueta="Sistema operativo"><input value={f.sistemaOperativo} onChange={(e) => set('sistemaOperativo', e.target.value)} className={input} /></Campo>
                <Campo etiqueta="Dispositivo"><input value={f.dispositivo} onChange={(e) => set('dispositivo', e.target.value)} className={input} /></Campo>
              </div>
              <Campo etiqueta="Licencia (ejemplo: Anual · 1 equipo)"><input value={f.licencia} onChange={(e) => set('licencia', e.target.value)} className={input} /></Campo>
              <Campo etiqueta="Requerimientos técnicos"><textarea value={f.requerimientos} onChange={(e) => set('requerimientos', e.target.value)} rows={3} className={input} /></Campo>
              <Campo etiqueta="Desarrollador"><input value={f.desarrollador} onChange={(e) => set('desarrollador', e.target.value)} className={input} /></Campo>
              <Campo etiqueta="Soporte (ejemplo: Soporte por 12 meses)"><input value={f.soporteTexto} onChange={(e) => set('soporteTexto', e.target.value)} className={input} /></Campo>
              <div className="grid grid-cols-2 gap-3">
                <Campo etiqueta="Correo de soporte"><input value={f.soporteCorreo} onChange={(e) => set('soporteCorreo', e.target.value)} className={input} aria-label="Correo de soporte" /></Campo>
                <Campo etiqueta="Enlace del chat de soporte"><input value={f.soporteChatUrl} onChange={(e) => set('soporteChatUrl', e.target.value)} placeholder="https://…" className={input} /></Campo>
              </div>
            </div>
          </details>

          {yo.rol === 'ADMINISTRADOR' && (
            <label className="flex items-center gap-2 text-[14px] font-semibold">
              <input type="checkbox" checked={f.destacado} onChange={(e) => set('destacado', e.target.checked)} className="w-4 h-4" />
              Mostrar en Destacados
            </label>
          )}

          {error && (
            <p role="alert" className="text-red-600 text-[13px]">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-3 pt-1">
            <button type="button" disabled={guardando} onClick={() => guardar(true)} className="bg-cm-primary text-white font-semibold text-[14px] rounded-lg px-5 py-2.5 disabled:opacity-60">
              {guardando ? 'Guardando…' : 'Publicar'}
            </button>
            <button type="button" disabled={guardando} onClick={() => guardar(false)} className="border border-cm-primary/40 text-cm-primary font-semibold text-[14px] rounded-lg px-5 py-2.5 disabled:opacity-60">
              Guardar borrador
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 pt-5 pb-16">
      <div className="flex items-center justify-between gap-3 mb-1">
        <h1 className="text-[22px] font-extrabold">{yo.rol === 'ADMINISTRADOR' ? 'Recursos de la Biblioteca' : 'Panel del Proveedor'}</h1>
        <button type="button" onClick={() => abrir(null)} className="flex items-center gap-1.5 bg-cm-primary text-white font-semibold text-[14px] rounded-lg px-4 py-2.5">
          <Plus size={16} /> Nuevo recurso
        </button>
      </div>
      <p className="text-[13.5px] text-[#6B7280] mb-4">
        Hola, {yo.nombre}. Aquí subes tus recursos digitales a la Biblioteca. Tus ganancias estarán disponibles próximamente.
      </p>
      {error && <p role="alert" className="text-red-600 text-[13px] mb-3">{error}</p>}
      {!recursos ? (
        <LoadingLogo label="Cargando..." />
      ) : recursos.length === 0 ? (
        <div data-testid="sin-recursos" className="bg-white border border-[#E4E7EE] rounded-2xl p-8 text-center text-[14px] text-[#6B7280]">
          Aún no has subido recursos. Toca “Nuevo recurso” para empezar.
        </div>
      ) : (
        <ul className="space-y-3">
          {recursos.map((r) => (
            <li key={r.id} data-testid="recurso-propio" className="bg-white border border-[#E4E7EE] rounded-2xl p-3 flex gap-3 items-center">
              <div className="w-14 h-14 rounded-lg overflow-hidden bg-gradient-to-br from-[#EEF1FB] to-[#DDE3F6] shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {r.portadaUrl && <img src={r.portadaUrl} alt="" className="w-full h-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[14.5px] font-bold leading-snug truncate">{r.titulo}</p>
                <p className="text-[12px] text-[#6B7280]">
                  {etiquetaTipo(r.tipo)} · {r.formato} · {r.gratis ? 'Gratis' : formatearPrecioRecurso(r.precio)}
                </p>
                <p className="text-[12px] mt-0.5">
                  {r.ocultoPorAdmin ? (
                    <span className="text-red-600 font-semibold flex items-center gap-1"><EyeOff size={12} /> Oculto por el administrador</span>
                  ) : r.borrador ? (
                    <span className="text-amber-700 font-semibold">Borrador</span>
                  ) : (
                    <span className="text-emerald-700 font-semibold flex items-center gap-1"><Eye size={12} /> Publicado · {r._count.obtenidos} descargas · {r._count.guardados} guardados</span>
                  )}
                </p>
              </div>
              <button type="button" onClick={() => abrir(r.id)} aria-label={`Editar ${r.titulo}`} className="p-2 text-cm-primary"><Pencil size={18} /></button>
              <button type="button" onClick={() => eliminar(r)} aria-label={`Eliminar ${r.titulo}`} className="p-2 text-red-600"><Trash2 size={18} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
