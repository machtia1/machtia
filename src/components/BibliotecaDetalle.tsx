'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Download, Heart, Headset, Mail, MessageCircle, Play } from 'lucide-react';
import LoadingLogo from './LoadingLogo';
import { AVISO_DESCARGA, etiquetaTipo, formatearPrecioRecurso, formatearTamano } from '@/lib/biblioteca';

interface Recurso {
  id: string;
  tipo: string;
  formato: string;
  titulo: string;
  descripcion: string;
  portadaUrl: string | null;
  trailerUrl: string | null;
  sistemaOperativo: string | null;
  dispositivo: string | null;
  licencia: string | null;
  requerimientos: string | null;
  desarrollador: string | null;
  soporteTexto: string | null;
  soporteCorreo: string | null;
  soporteChatUrl: string | null;
  gratis: boolean;
  precio: number | null;
  vigenciaTexto: string | null;
  archivoNombre: string | null;
  archivoTamano: number;
  guardado: boolean;
  obtenido: boolean;
}

function Fila({ etiqueta, valor }: { etiqueta: string; valor?: string | null }) {
  if (!valor) return null;
  return (
    <div className="flex justify-between gap-4 py-2.5 border-b border-[#EEF0F5] last:border-0 text-[14px]">
      <dt className="text-[#6B7280]">{etiqueta}</dt>
      <dd className="font-semibold text-[#1C1E2B] text-right">{valor}</dd>
    </div>
  );
}

/** Detalle de un recurso: descripción, ficha técnica, soporte y barra de compra/descarga. */
export default function BibliotecaDetalle({ id }: { id: string }) {
  const router = useRouter();
  const [r, setR] = useState<Recurso | null>(null);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [descargando, setDescargando] = useState(false);

  useEffect(() => {
    fetch(`/api/biblioteca/${id}`)
      .then(async (res) => {
        if (res.status === 401) return router.push('/login');
        const d = await res.json();
        if (!res.ok) setError(d.error ?? 'Este recurso no está disponible.');
        else setR(d.recurso);
      })
      .catch(() => setError('No se pudo cargar el recurso.'));
  }, [id, router]);

  async function corazon() {
    if (!r) return;
    const nuevo = !r.guardado;
    setR({ ...r, guardado: nuevo });
    const res = await fetch(`/api/biblioteca/${r.id}/guardar`, { method: nuevo ? 'POST' : 'DELETE' });
    if (!res.ok) setR({ ...r, guardado: !nuevo });
  }

  async function descargar() {
    if (!r) return;
    setDescargando(true);
    setAviso('');
    try {
      const res = await fetch(`/api/biblioteca/${r.id}/descargar`, { method: 'POST' });
      const d = await res.json();
      if (!res.ok) {
        setAviso(d.error ?? 'No se pudo descargar.');
        return;
      }
      setR({ ...r, obtenido: true });
      setAviso(`${AVISO_DESCARGA} Tu descarga empezó y quedó en "Mis compras".`);
      window.open(d.url, '_blank', 'noopener');
    } catch {
      setAviso('No se pudo descargar. Revisa tu conexión e intenta de nuevo.');
    } finally {
      setDescargando(false);
    }
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-8 text-center">
        <p className="text-[#6B7280] text-[15px] mb-4">{error}</p>
        <Link href="/home/biblioteca" className="text-cm-primary font-semibold text-[14px]">← Volver a la Biblioteca</Link>
      </div>
    );
  }
  if (!r) return <LoadingLogo fullScreen label="Cargando..." />;

  const puedeDescargar = r.gratis || r.obtenido;
  const hayFicha = r.sistemaOperativo || r.archivoTamano || r.dispositivo || r.licencia;
  const hayDev = r.desarrollador || r.soporteTexto || r.soporteCorreo || r.soporteChatUrl;

  return (
    <div className="max-w-3xl mx-auto pb-36">
      <div className="px-4 pt-4 flex items-center justify-between">
        <Link href="/home/biblioteca" className="flex items-center gap-1.5 text-[14px] font-semibold text-[#1C1E2B]">
          <ArrowLeft size={18} /> Biblioteca
        </Link>
        <button
          type="button"
          onClick={corazon}
          aria-pressed={r.guardado}
          aria-label={r.guardado ? 'Quitar de guardados' : 'Guardar'}
          className="w-10 h-10 rounded-full border border-[#E4E7EE] bg-white flex items-center justify-center"
        >
          <Heart size={19} className={r.guardado ? 'fill-rose-500 text-rose-500' : 'text-[#5B6275]'} />
        </button>
      </div>

      <div className="px-4 mt-3">
        <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-[#EEF1FB] to-[#DDE3F6] aspect-[16/10] sm:aspect-[16/8]">
          {r.portadaUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={r.portadaUrl} alt={r.titulo} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-cm-primary/50 font-semibold">{etiquetaTipo(r.tipo)}</div>
          )}
        </div>
        <p className="mt-4 text-[13px] text-[#6B7280]">
          {etiquetaTipo(r.tipo)} · {r.formato}
        </p>
        <h1 className="text-[22px] font-extrabold text-[#1C1E2B] leading-tight mt-0.5">{r.titulo}</h1>

        {r.descripcion && (
          <section className="mt-5">
            <h2 className="text-[16px] font-extrabold mb-1.5">Descripción y uso</h2>
            <p className="text-[14.5px] text-[#374151] whitespace-pre-line leading-relaxed">{r.descripcion}</p>
          </section>
        )}

        {r.trailerUrl && (
          <a
            href={r.trailerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 w-full flex items-center justify-center gap-2 border border-cm-primary/40 text-cm-primary font-semibold text-[14px] rounded-xl py-3"
          >
            <Play size={17} /> Ver Tráiler del Producto
          </a>
        )}

        {hayFicha && (
          <dl className="mt-5 bg-white border border-[#E4E7EE] rounded-2xl px-4" data-testid="ficha">
            <Fila etiqueta="Sistema operativo" valor={r.sistemaOperativo} />
            <Fila etiqueta="Peso de descarga" valor={r.archivoTamano ? formatearTamano(r.archivoTamano) : null} />
            <Fila etiqueta="Dispositivo" valor={r.dispositivo} />
            <Fila etiqueta="Licencia" valor={r.licencia} />
          </dl>
        )}

        {r.requerimientos && (
          <section className="mt-5">
            <h2 className="text-[16px] font-extrabold mb-1.5">Requerimientos técnicos</h2>
            <p className="text-[14.5px] text-[#374151] whitespace-pre-line leading-relaxed">{r.requerimientos}</p>
          </section>
        )}

        {hayDev && (
          <section className="mt-5 bg-white border border-[#E4E7EE] rounded-2xl p-4" data-testid="desarrollador">
            <h2 className="text-[16px] font-extrabold mb-2">Desarrollador y soporte</h2>
            {r.desarrollador && <p className="text-[14.5px] font-semibold">{r.desarrollador}</p>}
            {r.soporteTexto && (
              <p className="text-[13.5px] text-[#6B7280] flex items-center gap-1.5 mt-1">
                <Headset size={15} /> {r.soporteTexto}
              </p>
            )}
            <div className="flex flex-wrap gap-2.5 mt-3">
              {r.soporteCorreo && (
                <a href={`mailto:${r.soporteCorreo}`} className="flex items-center gap-1.5 text-[13px] font-semibold text-cm-primary border border-cm-primary/30 rounded-lg px-3 py-2">
                  <Mail size={15} /> {r.soporteCorreo}
                </a>
              )}
              {r.soporteChatUrl && (
                <a href={r.soporteChatUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-[13px] font-semibold text-cm-primary border border-cm-primary/30 rounded-lg px-3 py-2">
                  <MessageCircle size={15} /> Chat de soporte
                </a>
              )}
            </div>
          </section>
        )}
      </div>

      <div className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E4E7EE] shadow-[0_-4px_16px_rgba(20,24,40,0.08)]">
        <div className="max-w-3xl mx-auto px-4 py-3">
          {aviso && (
            <p role="status" className="text-[12.5px] text-[#374151] mb-2" data-testid="aviso-descarga">
              {aviso}
            </p>
          )}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              {r.gratis ? (
                <p className="text-[20px] font-extrabold text-emerald-600">Gratis</p>
              ) : (
                <>
                  <p className="text-[20px] font-extrabold text-[#1C1E2B]">{formatearPrecioRecurso(r.precio)}</p>
                  {r.vigenciaTexto && <p className="text-[12px] text-[#6B7280]">{r.vigenciaTexto}</p>}
                </>
              )}
            </div>
            {puedeDescargar ? (
              <button
                type="button"
                onClick={descargar}
                disabled={descargando}
                className="flex items-center gap-2 bg-cm-primary text-white font-bold text-[15px] rounded-xl px-6 py-3 disabled:opacity-60"
              >
                <Download size={18} /> {descargando ? 'Preparando…' : 'Descargar'}
              </button>
            ) : (
              <Link href={`/home/biblioteca/${r.id}/pagar`} className="bg-cm-primary text-white font-bold text-[15px] rounded-xl px-6 py-3">
                Comprar ahora
              </Link>
            )}
          </div>
          {puedeDescargar && <p className="text-[11.5px] text-[#6B7280] mt-1.5">{AVISO_DESCARGA}</p>}
        </div>
      </div>
    </div>
  );
}
