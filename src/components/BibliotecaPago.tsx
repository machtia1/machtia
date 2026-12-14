'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Lock } from 'lucide-react';
import LoadingLogo from './LoadingLogo';
import { AVISO_COMPRAS, etiquetaTipo, formatearPrecioRecurso } from '@/lib/biblioteca';

interface Resumen {
  id: string;
  tipo: string;
  formato: string;
  titulo: string;
  portadaUrl: string | null;
  gratis: boolean;
  precio: number | null;
  vigenciaTexto: string | null;
  obtenido: boolean;
}

const campo = 'w-full border border-[#D5DAE5] rounded-lg px-3 py-3 text-[15px] bg-white focus:outline-none focus:ring-2 focus:ring-cm-primary/30';

/**
 * Pantalla de pago de demostración (estilo Stripe) para capacitar. Se pueden
 * llenar los datos, pero al pagar solo se muestra el aviso de que las compras
 * directas aún no están disponibles: no se cobra ni se guarda nada.
 */
export default function BibliotecaPago({ id }: { id: string }) {
  const router = useRouter();
  const [r, setR] = useState<Resumen | null>(null);
  const [error, setError] = useState('');
  const [correo, setCorreo] = useState('');
  const [tarjeta, setTarjeta] = useState('');
  const [vence, setVence] = useState('');
  const [cvc, setCvc] = useState('');
  const [titular, setTitular] = useState('');
  const [pais, setPais] = useState('México');
  const [msg, setMsg] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    fetch(`/api/biblioteca/${id}`)
      .then(async (res) => {
        if (res.status === 401) return router.push('/login');
        const d = await res.json();
        if (!res.ok) return setError(d.error ?? 'Este recurso no está disponible.');
        if (d.recurso.gratis || d.recurso.obtenido) return router.replace(`/home/biblioteca/${id}`);
        setR(d.recurso);
      })
      .catch(() => setError('No se pudo cargar el recurso.'));
  }, [id, router]);

  function formatoTarjeta(v: string) {
    return v.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim();
  }
  function formatoVence(v: string) {
    const d = v.replace(/\D/g, '').slice(0, 4);
    return d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d;
  }

  async function pagar(e?: React.FormEvent) {
    e?.preventDefault();
    setMsg('');
    setEnviando(true);
    try {
      const res = await fetch(`/api/biblioteca/${id}/comprar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo, tarjeta, vence, cvc, titular, pais }),
      });
      const d = await res.json().catch(() => ({}));
      setMsg(d.noDisponible ? AVISO_COMPRAS : d.error ?? AVISO_COMPRAS);
    } catch {
      setMsg(AVISO_COMPRAS);
    } finally {
      setEnviando(false);
    }
  }

  if (error) {
    return (
      <div className="max-w-md mx-auto px-4 pt-8 text-center">
        <p className="text-[#6B7280] text-[15px] mb-4">{error}</p>
        <Link href="/home/biblioteca" className="text-cm-primary font-semibold text-[14px]">← Volver a la Biblioteca</Link>
      </div>
    );
  }
  if (!r) return <LoadingLogo fullScreen label="Cargando..." />;

  const total = formatearPrecioRecurso(r.precio);
  const esNoDisponible = msg === AVISO_COMPRAS;

  return (
    <div className="max-w-md mx-auto px-4 pt-4 pb-10">
      <Link href={`/home/biblioteca/${r.id}`} className="flex items-center gap-1.5 text-[14px] font-semibold text-[#1C1E2B]">
        <ArrowLeft size={18} /> Volver
      </Link>
      <h1 className="text-[22px] font-extrabold mt-3 mb-4">Finalizar compra</h1>

      <div className="flex gap-3 items-center bg-white border border-[#E4E7EE] rounded-2xl p-3">
        <div className="w-16 h-16 rounded-xl overflow-hidden bg-gradient-to-br from-[#EEF1FB] to-[#DDE3F6] shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {r.portadaUrl && <img src={r.portadaUrl} alt="" className="w-full h-full object-cover" />}
        </div>
        <div className="min-w-0">
          <p className="text-[12px] text-[#6B7280]">{etiquetaTipo(r.tipo)} · {r.formato}</p>
          <p className="text-[15px] font-bold leading-snug">{r.titulo}</p>
        </div>
      </div>

      <div className="mt-4 bg-white border border-[#E4E7EE] rounded-2xl p-4">
        <p className="text-[13px] text-[#6B7280]">Total a pagar</p>
        <p className="text-[26px] font-extrabold text-[#1C1E2B]" data-testid="total">{total}</p>
        <p className="text-[12.5px] text-[#6B7280] mt-0.5">
          {r.vigenciaTexto ? `Un solo pago ${r.vigenciaTexto}. Sin renovación automática.` : 'Un solo pago. Sin renovación automática.'}
        </p>
      </div>

      <button
        type="button"
        onClick={() => pagar()}
        className="mt-4 w-full bg-black text-white font-semibold text-[16px] rounded-xl py-3.5"
      >
        <span className="font-bold">G</span> Pay
      </button>

      <div className="flex items-center gap-3 my-4 text-[12.5px] text-[#6B7280]">
        <span className="flex-1 h-px bg-[#E4E7EE]" /> o paga con tarjeta <span className="flex-1 h-px bg-[#E4E7EE]" />
      </div>

      <form onSubmit={pagar} className="space-y-3.5" noValidate>
        <div>
          <label htmlFor="pg-correo" className="block text-[13px] font-semibold mb-1">Correo electrónico</label>
          <input id="pg-correo" type="email" autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} placeholder="correo@ejemplo.com" className={campo} />
        </div>
        <div>
          <label htmlFor="pg-tarjeta" className="block text-[13px] font-semibold mb-1">Datos de la tarjeta</label>
          <input id="pg-tarjeta" inputMode="numeric" autoComplete="off" value={tarjeta} onChange={(e) => setTarjeta(formatoTarjeta(e.target.value))} placeholder="1234 1234 1234 1234" className={`${campo} rounded-b-none`} />
          <div className="grid grid-cols-2">
            <input aria-label="Vencimiento MM/AA" inputMode="numeric" autoComplete="off" value={vence} onChange={(e) => setVence(formatoVence(e.target.value))} placeholder="MM / AA" className={`${campo} rounded-t-none rounded-r-none border-t-0`} />
            <input aria-label="CVC" inputMode="numeric" autoComplete="off" value={cvc} onChange={(e) => setCvc(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="CVC" className={`${campo} rounded-t-none rounded-l-none border-t-0 border-l-0`} />
          </div>
        </div>
        <div>
          <label htmlFor="pg-titular" className="block text-[13px] font-semibold mb-1">Nombre del titular</label>
          <input id="pg-titular" autoComplete="off" value={titular} onChange={(e) => setTitular(e.target.value)} placeholder="Como aparece en la tarjeta" className={campo} />
        </div>
        <div>
          <label htmlFor="pg-pais" className="block text-[13px] font-semibold mb-1">País o región</label>
          <select id="pg-pais" value={pais} onChange={(e) => setPais(e.target.value)} className={campo}>
            {['México', 'Argentina', 'Chile', 'Colombia', 'Ecuador', 'España', 'Estados Unidos', 'Perú'].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>

        {msg && (
          <p
            role="alert"
            data-testid="aviso-pago"
            className={`rounded-lg px-3.5 py-3 text-[14px] font-semibold ${esNoDisponible ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-red-50 text-red-700 border border-red-200'}`}
          >
            {msg}
          </p>
        )}

        <button type="submit" disabled={enviando} className="w-full bg-cm-primary text-white font-bold text-[16px] rounded-xl py-3.5 disabled:opacity-60">
          Pagar {total}
        </button>
        <p className="text-center text-[12px] text-[#6B7280] flex items-center justify-center gap-1.5">
          <Lock size={13} /> Pago seguro con Stripe · Vista de demostración
        </p>
      </form>
    </div>
  );
}
