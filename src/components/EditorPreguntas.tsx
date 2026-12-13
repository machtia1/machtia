'use client';

import { LIMITES } from '@/lib/estructuraCurso';
import { preguntaVacia, type PreguntaPayload } from '@/lib/cursosProfesor';

const campo =
  'w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8DCE6] text-[14px] outline-none focus:border-cm-primary focus:ring-2 focus:ring-cm-primary/15';
const etiquetaCss = 'block text-[12px] font-semibold text-[#374151] mb-1.5';

/**
 * Lista de preguntas de un bloque (una Lección, una Clase o el final del curso):
 * número de preguntas, y por pregunta: texto, 2 a 6 opciones, hasta 2 correctas y puntos.
 */
export default function EditorPreguntas({
  idBase,
  etiqueta,
  max,
  preguntas,
  alCambiar,
}: {
  idBase: string;
  etiqueta: string;
  max: number;
  preguntas: PreguntaPayload[];
  alCambiar: (p: PreguntaPayload[]) => void;
}) {
  const ajustarNum = (n: number) => {
    const nuevas = preguntas.slice(0, n);
    while (nuevas.length < n) nuevas.push(preguntaVacia());
    alCambiar(nuevas);
  };
  const cambiar = (j: number, parcial: Partial<PreguntaPayload>) =>
    alCambiar(preguntas.map((q, n) => (n === j ? { ...q, ...parcial } : q)));

  function ajustarOpciones(j: number, n: number) {
    const q = preguntas[j];
    const opciones = q.opciones.slice(0, n);
    while (opciones.length < n) opciones.push('');
    cambiar(j, { opciones, correctas: q.correctas.filter((c) => c < n) });
  }

  function alternarCorrecta(j: number, k: number) {
    const q = preguntas[j];
    if (q.correctas.includes(k)) {
      cambiar(j, { correctas: q.correctas.filter((c) => c !== k) });
    } else if (q.correctas.length < LIMITES.CORRECTAS_MAX) {
      cambiar(j, { correctas: [...q.correctas, k].sort((a, b) => a - b) });
    }
  }

  return (
    <div className="flex flex-col gap-3" data-testid={`preguntas-${idBase}`}>
      <div className="max-w-[240px]">
        <label htmlFor={`${idBase}-num`} className={etiquetaCss}>{etiqueta}</label>
        <select id={`${idBase}-num`} value={preguntas.length} onChange={(e) => ajustarNum(Number(e.target.value))} className={campo}>
          {Array.from({ length: max + 1 }, (_, k) => k).map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </div>

      {preguntas.map((q, j) => (
        <fieldset key={j} data-testid={`pregunta-${idBase}-${j + 1}`} className="border border-[#E4E7EE] rounded-xl p-3.5 bg-white">
          <legend className="text-[13px] font-semibold px-1">Pregunta {j + 1}</legend>
          <div className="flex flex-col gap-3">
            <div>
              <label htmlFor={`${idBase}-q${j}-texto`} className={etiquetaCss}>Pregunta</label>
              <input id={`${idBase}-q${j}-texto`} value={q.texto} onChange={(e) => cambiar(j, { texto: e.target.value })} maxLength={500} className={campo} />
            </div>
            <div className="grid grid-cols-2 gap-3 max-w-[420px]">
              <div>
                <label htmlFor={`${idBase}-q${j}-numop`} className={etiquetaCss}>Número de opciones</label>
                <select id={`${idBase}-q${j}-numop`} value={q.opciones.length} onChange={(e) => ajustarOpciones(j, Number(e.target.value))} className={campo}>
                  {Array.from({ length: LIMITES.OPCIONES_MAX - LIMITES.OPCIONES_MIN + 1 }, (_, k) => k + LIMITES.OPCIONES_MIN).map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`${idBase}-q${j}-pts`} className={etiquetaCss}>Puntos (peso)</label>
                <select id={`${idBase}-q${j}-pts`} value={q.puntos} onChange={(e) => cambiar(j, { puntos: Number(e.target.value) })} className={campo}>
                  {Array.from({ length: LIMITES.PUNTOS_MAX }, (_, k) => k + 1).map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-[12px] text-[#6B7280]">
                Escribe las opciones y marca la correcta (puedes marcar hasta {LIMITES.CORRECTAS_MAX}: la persona acierta con una de ellas o con las dos).
              </p>
              {q.opciones.map((o, k) => (
                <div key={k} className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    aria-label={`Marcar opción ${k + 1} como correcta`}
                    checked={q.correctas.includes(k)}
                    onChange={() => alternarCorrecta(j, k)}
                    className="h-5 w-5 accent-[#2E3192] shrink-0"
                  />
                  <input
                    aria-label={`Opción ${k + 1} de la pregunta ${j + 1}`}
                    value={o}
                    onChange={(e) => cambiar(j, { opciones: q.opciones.map((x, n) => (n === k ? e.target.value : x)) })}
                    maxLength={300}
                    placeholder={`Opción ${k + 1}`}
                    className={campo}
                  />
                </div>
              ))}
            </div>
          </div>
        </fieldset>
      ))}
    </div>
  );
}
