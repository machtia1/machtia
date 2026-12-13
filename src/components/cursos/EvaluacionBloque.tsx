'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, RotateCcw, XCircle } from 'lucide-react';

interface PreguntaVista {
  id: string;
  texto: string;
  opciones: string[];
  multiple: boolean;
  puntos: number;
}

interface Info {
  preguntas: PreguntaVista[];
  calificacionMinima: number;
  calificacionMaxima: number;
  politica: 'MOSTRAR_RESPUESTAS' | 'REINTENTOS';
  maxIntentos: number;
  resultado: { mejorNota: number; ultimaNota: number; intentos: number; resuelto: boolean; aprobado: boolean } | null;
}

export interface RespuestaEvaluacion {
  nota: number;
  aciertos: number;
  total: number;
  aprobado: boolean;
  resuelto: boolean;
  intentos: number;
  quedan: number | null;
  reinicio: { leccionIdInicio: string | null; alcance: 'LECCION' | 'CLASE' } | null;
  detalle?: Record<string, boolean>;
  correctas?: Record<string, number[]>;
  curso: { terminado: boolean; folio: string | null } | null;
}

/**
 * Preguntas dentro del reproductor (sin salir de la pantalla): se contestan,
 * se califican en el servidor y se aplica la política del Profesor
 * (mostrar respuestas, o intentos y qué hacer al agotarlos).
 */
export default function EvaluacionBloque({
  cursoId,
  bloque,
  titulo,
  alResolver,
  alReiniciar,
}: {
  cursoId: string;
  bloque: string;
  titulo: string;
  /** El bloque quedó resuelto: se puede continuar. */
  alResolver: (r: RespuestaEvaluacion) => void;
  /** Se agotaron los intentos y toca repetir (Lección o Clase). */
  alReiniciar: (r: RespuestaEvaluacion) => void;
}) {
  const [info, setInfo] = useState<Info | null>(null);
  const [error, setError] = useState('');
  const [respuestas, setRespuestas] = useState<Record<string, number[]>>({});
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<RespuestaEvaluacion | null>(null);

  useEffect(() => {
    let vivo = true;
    setInfo(null);
    setError('');
    setRespuestas({});
    setResultado(null);
    fetch(`/api/cursos/${cursoId}/bloques/${encodeURIComponent(bloque)}/evaluacion`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'No se pudieron cargar las preguntas');
        return d as Info;
      })
      .then((d) => vivo && setInfo(d))
      .catch((e: Error) => vivo && setError(e.message));
    return () => {
      vivo = false;
    };
  }, [cursoId, bloque]);

  const marcar = (p: PreguntaVista, i: number) =>
    setRespuestas((prev) => {
      const actual = prev[p.id] ?? [];
      if (!p.multiple) return { ...prev, [p.id]: [i] };
      return { ...prev, [p.id]: actual.includes(i) ? actual.filter((x) => x !== i) : [...actual, i] };
    });

  async function enviar() {
    setEnviando(true);
    setError('');
    try {
      const res = await fetch(`/api/cursos/${cursoId}/bloques/${encodeURIComponent(bloque)}/evaluacion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ respuestas }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || 'No se pudo enviar');
        return;
      }
      setResultado(d as RespuestaEvaluacion);
    } catch {
      setError('Error de conexión. Intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  }

  const reintentar = () => {
    setRespuestas({});
    setResultado(null);
    setError('');
  };

  if (error && !info) {
    return (
      <div className="p-6" data-testid="evaluacion-error">
        <p role="alert" className="text-[13px] text-red-600">{error}</p>
      </div>
    );
  }
  if (!info) return <div className="p-6 text-[13px] text-[#6B7280]">Cargando preguntas...</div>;

  const max = info.calificacionMaxima;

  /* ---------------------------- Resultado ---------------------------- */
  if (resultado) {
    const mostrar = !!resultado.correctas;
    return (
      <div className="p-5 sm:p-6 flex flex-col gap-4" data-testid="evaluacion-resultado">
        <div className="text-center">
          <p className="text-[30px] font-bold text-cm-primary leading-none">
            {resultado.nota} <span className="text-[16px] text-[#6B7280] font-semibold">/ {max}</span>
          </p>
          <p className="text-[12.5px] text-[#6B7280] mt-1">
            {resultado.aciertos} de {resultado.total} preguntas correctas · mínimo para aprobar: {info.calificacionMinima}
          </p>
          <p
            className={`inline-flex items-center gap-1.5 mt-2 text-[12.5px] font-semibold px-3 py-1 rounded-full ${
              resultado.aprobado ? 'bg-[#E7F8EF] text-[#16A34A]' : 'bg-amber-50 text-[#B45309]'
            }`}
          >
            {resultado.aprobado ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
            {resultado.aprobado ? 'Aprobaste esta evaluación' : 'Aún no alcanzas la calificación mínima'}
          </p>
        </div>

        {mostrar && (
          <div className="flex flex-col gap-3" data-testid="respuestas-correctas">
            {info.preguntas.map((p, n) => {
              const ok = resultado.detalle?.[p.id];
              const buenas = resultado.correctas?.[p.id] ?? [];
              const dadas = respuestas[p.id] ?? [];
              return (
                <div key={p.id} className={`rounded-xl border p-3 ${ok ? 'border-[#BBE7CC] bg-[#F3FBF6]' : 'border-[#F5C6C6] bg-[#FEF6F6]'}`}>
                  <p className="text-[13px] font-medium mb-2">{n + 1}. {p.texto}</p>
                  <div className="flex flex-col gap-1">
                    {p.opciones.map((op, i) => (
                      <p
                        key={i}
                        className={`text-[12.5px] px-3 py-1.5 rounded-lg border ${
                          buenas.includes(i) ? 'border-[#16A34A] bg-white font-semibold text-[#15803D]' : dadas.includes(i) ? 'border-[#DC2626] bg-white text-[#B91C1C]' : 'border-transparent text-[#4B5563]'
                        }`}
                      >
                        {buenas.includes(i) ? '✓ ' : dadas.includes(i) ? '✗ ' : ''}{op}
                      </p>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {resultado.reinicio ? (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-center" data-testid="evaluacion-reinicio">
            <p className="text-[13px] text-amber-900 mb-3">
              Agotaste tus {info.maxIntentos} intentos. Debes repetir {resultado.reinicio.alcance === 'CLASE' ? 'la Clase' : 'la Lección'} para continuar.
            </p>
            <button type="button" onClick={() => alReiniciar(resultado)} className="h-10 px-5 rounded-xl bg-cm-primary text-white text-[13px] font-semibold">
              Repetir {resultado.reinicio.alcance === 'CLASE' ? 'la Clase' : 'la Lección'}
            </button>
          </div>
        ) : resultado.resuelto ? (
          <div className="text-center">
            {!resultado.aprobado && info.politica === 'REINTENTOS' && (
              <p className="text-[12.5px] text-[#6B7280] mb-2">Agotaste tus intentos; puedes continuar con el curso.</p>
            )}
            <button type="button" onClick={() => alResolver(resultado)} data-testid="evaluacion-continuar" className="h-10 px-5 rounded-xl bg-cm-primary text-white text-[13px] font-semibold">
              Continuar
            </button>
          </div>
        ) : (
          <div className="text-center">
            <p className="text-[12.5px] text-[#6B7280] mb-2" data-testid="intentos-restantes">
              Te {resultado.quedan === 1 ? 'queda 1 intento' : `quedan ${resultado.quedan} intentos`}.
            </p>
            <button type="button" onClick={reintentar} className="h-10 px-5 rounded-xl bg-cm-primary text-white text-[13px] font-semibold inline-flex items-center gap-2">
              <RotateCcw size={14} /> Intentar de nuevo
            </button>
          </div>
        )}
      </div>
    );
  }

  /* --------------------------- Preguntas ---------------------------- */
  const previos = info.resultado?.intentos ?? 0;
  return (
    <div className="p-5 sm:p-6 flex flex-col gap-4" data-testid="evaluacion-preguntas">
      <div>
        <h2 className="text-[15px] font-semibold flex items-center gap-2">
          <ClipboardCheck size={17} className="text-cm-accent" /> {titulo}
        </h2>
        <p className="text-[12px] text-[#6B7280] mt-1">
          Responde para continuar. Mínimo para aprobar: {info.calificacionMinima} de {max}.
          {info.politica === 'REINTENTOS'
            ? ` Tienes hasta ${info.maxIntentos} intento${info.maxIntentos === 1 ? '' : 's'}${previos > 0 ? ` (llevas ${previos})` : ''}.`
            : ' Al terminar verás las respuestas correctas.'}
        </p>
      </div>
      {info.preguntas.map((p, n) => (
        <div key={p.id} data-testid={`pregunta-${n + 1}`}>
          <p className="text-[13.5px] font-medium mb-1">
            {n + 1}. {p.texto}
          </p>
          {p.multiple && <p className="text-[11px] text-[#6B7280] mb-2">Puede haber una o dos respuestas correctas: marca las que creas correctas.</p>}
          <div className="flex flex-col gap-1.5">
            {p.opciones.map((op, i) => {
              const marcada = (respuestas[p.id] ?? []).includes(i);
              return (
                <label
                  key={i}
                  className={`text-[13px] px-3 py-2.5 rounded-xl border cursor-pointer flex items-center gap-2.5 ${
                    marcada ? 'border-cm-primary bg-cm-primary/5' : 'border-[#E4E7EE] hover:bg-[#F8F9FC]'
                  }`}
                >
                  <input
                    type={p.multiple ? 'checkbox' : 'radio'}
                    name={`p-${p.id}`}
                    className="h-4 w-4 accent-[#2E3192] shrink-0"
                    checked={marcada}
                    onChange={() => marcar(p, i)}
                  />
                  {op}
                </label>
              );
            })}
          </div>
        </div>
      ))}
      {error && <p role="alert" className="text-[12.5px] text-red-600">{error}</p>}
      <button
        type="button"
        onClick={enviar}
        data-testid="evaluacion-enviar"
        disabled={enviando || info.preguntas.some((p) => (respuestas[p.id] ?? []).length === 0)}
        className="h-11 px-5 rounded-xl bg-cm-primary text-white text-[13.5px] font-semibold self-start disabled:opacity-50"
      >
        {enviando ? 'Enviando...' : 'Enviar respuestas'}
      </button>
    </div>
  );
}
