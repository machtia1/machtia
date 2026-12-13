'use client';

import { useEffect, useState } from 'react';
import LoadingLogo from './LoadingLogo';
import SubirArchivo from './SubirArchivo';
import { duracionVideoSegundos, formatearMB } from '@/lib/subidaDirecta';
import { MONEDA_CURSOS } from '@/lib/preciosCursos';
import EditorPreguntas from './EditorPreguntas';
import {
  LIMITES,
  MODOS_PREGUNTAS,
  formatearSegundos,
  revisarDuracionLeccion,
  topePreguntas,
  type AccionAlAgotar,
  type PoliticaRespuesta,
} from '@/lib/estructuraCurso';
import {
  CATEGORIAS,
  PORTADA_ALTO,
  PORTADA_ANCHO,
  NIVELES_PAYLOAD,
  claseVacia,
  cursoVacio,
  faltantesParaPublicar,
  leccionVacia,
  minutosTotales,
  validarCurso,
  type ClasePayload,
  type CursoPayload,
  type LeccionPayload,
} from '@/lib/cursosProfesor';

const campo =
  'w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8DCE6] text-[14px] outline-none focus:border-cm-primary focus:ring-2 focus:ring-cm-primary/15';
const etiquetaCss = 'block text-[12px] font-semibold text-[#374151] mb-1.5';

function Tarjeta({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="bg-white border border-[#E4E7EE] rounded-2xl p-5 sm:p-6">
      <h2 className="text-[16px] font-semibold mb-4">{titulo}</h2>
      {children}
    </section>
  );
}

/** Crear o editar un curso: datos, módulos (video + preguntas), calificación y archivos. */
export default function EditorCurso({
  userId,
  cursoId,
  alCerrar,
  modalidadInicial = 'PLATAFORMA',
}: {
  userId: string;
  cursoId: string | null;
  alCerrar: () => void;
  /** Modalidad con la que se crea un curso nuevo (viene de la pestaña desde donde se pulsó "Crear"). */
  modalidadInicial?: 'PLATAFORMA' | 'ESPECIAL';
}) {
  const [id, setId] = useState<string | null>(cursoId);
  const [datos, setDatos] = useState<CursoPayload>({ ...cursoVacio(), modalidad: modalidadInicial });
  const [cargando, setCargando] = useState(!!cursoId);
  const [guardando, setGuardando] = useState(false);
  const [errores, setErrores] = useState<string[]>([]);
  const [resultado, setResultado] = useState<{ publicado: boolean; faltan: string[]; oculto: boolean } | null>(null);
  const [nombresVideo, setNombresVideo] = useState<Record<string, string>>({});
  const [anterior, setAnterior] = useState(false);
  const [ocultoAdmin, setOcultoAdmin] = useState(false);

  useEffect(() => {
    if (!cursoId) return;
    fetch(`/api/profesor/cursos/${cursoId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.datos) {
          setDatos(d.datos);
          setOcultoAdmin(!!d.ocultoPorAdmin);
          setAnterior(!!d.estructuraAnterior);
        }
      })
      .catch(() => setErrores(['No se pudo cargar el curso.']))
      .finally(() => setCargando(false));
  }, [cursoId]);

  const cambiar = (parcial: Partial<CursoPayload>) => setDatos((d) => ({ ...d, ...parcial }));
  const cambiarClase = (i: number, parcial: Partial<ClasePayload>) =>
    setDatos((d) => ({ ...d, clases: d.clases.map((c, k) => (k === i ? { ...c, ...parcial } : c)) }));
  const cambiarLeccionDeClase = (i: number, k: number, parcial: Partial<LeccionPayload>) =>
    setDatos((d) => ({
      ...d,
      clases: d.clases.map((c, n) => (n === i ? { ...c, lecciones: c.lecciones.map((l, m) => (m === k ? { ...l, ...parcial } : l)) } : c)),
    }));
  const cambiarLeccionRapida = (k: number, parcial: Partial<LeccionPayload>) =>
    setDatos((d) => ({ ...d, lecciones: d.lecciones.map((l, m) => (m === k ? { ...l, ...parcial } : l)) }));

  function ajustarNumClases(n: number) {
    setDatos((d) => {
      const clases = d.clases.slice(0, n);
      while (clases.length < n) clases.push(claseVacia());
      return { ...d, clases };
    });
  }

  function ajustarNumLecciones(i: number, n: number) {
    setDatos((d) => ({
      ...d,
      clases: d.clases.map((c, k) => {
        if (k !== i) return c;
        const lecciones = c.lecciones.slice(0, n);
        while (lecciones.length < n) lecciones.push(leccionVacia());
        return { ...c, lecciones };
      }),
    }));
  }

  function ajustarNumRapidas(n: number) {
    setDatos((d) => {
      const lecciones = d.lecciones.slice(0, n);
      while (lecciones.length < n) lecciones.push(leccionVacia());
      return { ...d, lecciones };
    });
  }

  /** Cambia entre Curso completo (con Clases) y Curso Rápido (lecciones sueltas). */
  function cambiarFormato(rapido: boolean) {
    setDatos((d) => {
      if (d.rapido === rapido) return d;
      if (rapido) {
        const lecciones = d.lecciones.length ? d.lecciones : [leccionVacia(), leccionVacia()];
        return { ...d, rapido: true, lecciones, modoPreguntas: d.modoPreguntas === 'POR_CLASE' ? 'ENTRE_LECCIONES' : d.modoPreguntas };
      }
      const clases = d.clases.length ? d.clases : [claseVacia(), claseVacia()];
      return { ...d, rapido: false, clases };
    });
  }

  /** Revisa la duración ANTES de subir: cada lección de 5 a 15 min (el Curso Rápido, 10 a 40 en total). */
  async function revisarVideoLeccion(archivo: File): Promise<string | null> {
    const seg = await duracionVideoSegundos(archivo);
    return revisarDuracionLeccion(seg);
  }

  async function subirLeccion(url: string, archivo: File, alCambiar: (p: Partial<LeccionPayload>) => void, clave: string) {
    const seg = await duracionVideoSegundos(archivo);
    alCambiar({ videoUrl: url, duracionSegundos: seg });
    setNombresVideo((n) => ({ ...n, [clave]: `${archivo.name} · ${formatearMB(archivo.size)} · ${formatearSegundos(seg)} min` }));
  }

  async function guardar() {
    setResultado(null);
    const { errores: errs, limpio } = validarCurso(datos);
    setErrores(errs);
    if (!limpio) return;

    setGuardando(true);
    try {
      const res = await fetch(id ? `/api/profesor/cursos/${id}` : '/api/profesor/cursos', {
        method: id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrores(data.errores ?? [data.error || 'No se pudo guardar el curso.']);
        return;
      }
      setId(data.id);
      setAnterior(false);
      // Recarga para conservar los ids de Clases y Lecciones (así los cambios siguientes no duplican nada).
      const fresco = await fetch(`/api/profesor/cursos/${data.id}`).then((r) => r.json()).catch(() => null);
      if (fresco?.datos) {
        setDatos(fresco.datos);
        setOcultoAdmin(!!fresco.ocultoPorAdmin);
      }
      setResultado({ publicado: !!data.publicado, faltan: faltantesParaPublicar(datos), oculto: !!fresco?.ocultoPorAdmin });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setErrores(['Error de conexión. Intenta de nuevo.']);
    } finally {
      setGuardando(false);
    }
  }

  if (cargando) return <LoadingLogo size={28} label="Cargando curso..." />;

  return (
    <div className="flex flex-col gap-5 max-w-3xl">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={alCerrar} className="text-[13px] font-semibold text-cm-primary">
          ← Volver a Mis Cursos
        </button>
        <h1 className="text-[18px] font-semibold text-right">{id ? 'Editar curso' : 'Crear nuevo curso'}</h1>
      </div>

      {resultado && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-[13.5px] ${
            resultado.publicado ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-amber-50 border-amber-300 text-amber-800'
          }`}
        >
          {resultado.publicado
            ? datos.modalidad === 'ESPECIAL'
            ? '✅ Curso guardado y publicado: ya aparece en Cursos Especiales.'
            : `✅ ${datos.tipo === 'TALLER' ? 'Taller guardado y publicado: ya aparece en la sección Talleres.' : 'Curso guardado y publicado: ya aparece en la sección Cursos.'}`
            : resultado.oculto
            ? 'Curso guardado, pero un administrador lo tiene oculto por ahora.'
            : `Curso guardado como borrador. Para publicarlo falta: ${resultado.faltan.join(', ')}.`}
        </div>
      )}
      {ocultoAdmin && !resultado && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 text-amber-800 px-4 py-3 text-[13.5px]">
          Un administrador tiene este curso oculto por ahora.
        </div>
      )}

      {anterior && (
        <div role="note" data-testid="aviso-estructura-anterior" className="rounded-xl border border-amber-300 bg-amber-50 text-amber-900 px-4 py-3 text-[13px]">
          <p className="font-semibold mb-0.5">Este curso tiene la estructura anterior (archivado)</p>
          Ahora los cursos se organizan en Clases y Lecciones. Tus datos generales se conservan; vuelve a subir los videos con la nueva estructura y, al guardar,
          el curso se publica de nuevo. Mientras tanto no aparece para los alumnos; sus inscripciones y constancias se conservan.
        </div>
      )}

      <Tarjeta titulo="1. Datos del curso">
        <div className="flex flex-col gap-4">
          <div className="rounded-xl bg-[#F4F6FB] border border-[#E4E7EE] px-4 py-3 text-[12.5px] text-[#4B5563]">
            <p className="font-semibold text-[#1C1E2B] mb-0.5">
              {datos.modalidad === 'ESPECIAL' ? 'Curso especial' : 'Curso de plataforma'}
            </p>
            {datos.modalidad === 'ESPECIAL'
              ? 'Se vende por separado en la sección Cursos Especiales. El precio siempre es visible para todos.'
              : 'Está incluido en la plataforma. Su precio solo lo ven las cuentas tipo Usuario.'}
          </div>
          <div>
            <SubirArchivo
              tipo="portada"
              userId={userId}
              etiqueta={`Portada del curso (PNG de ${PORTADA_ANCHO}×${PORTADA_ALTO} px, máximo 5 MB)`}
              textoBoton="Subir portada"
              accept="image/png"
              actual={datos.portadaUrl ? 'Portada cargada' : undefined}
              alSubir={(url) => cambiar({ portadaUrl: url })}
            />
            <p className="text-[11.5px] text-[#6B7280] mt-1.5">
              Es obligatoria para publicar. Si la imagen no mide exactamente {PORTADA_ANCHO}×{PORTADA_ALTO} px no se aceptará.
            </p>
          </div>
          {datos.portadaUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={datos.portadaUrl} alt="Portada" className="w-full max-w-xs aspect-video object-cover rounded-xl border border-[#E4E7EE]" />
          )}
          <div>
            <label htmlFor="curso-titulo" className={etiquetaCss}>Título del curso</label>
            <input id="curso-titulo" value={datos.titulo} onChange={(e) => cambiar({ titulo: e.target.value })} maxLength={120} className={campo} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="curso-categoria" className={etiquetaCss}>Categoría</label>
              <select id="curso-categoria" value={datos.categoria} onChange={(e) => cambiar({ categoria: e.target.value })} className={campo}>
                {CATEGORIAS.map((c) => (
                  <option key={c.valor} value={c.valor}>{c.etiqueta}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="curso-horas" className={etiquetaCss}>Duración total del curso (horas)</label>
              <input
                id="curso-horas"
                type="number"
                min={0.5}
                step={0.5}
                value={Number.isFinite(datos.horas) ? datos.horas : ''}
                onChange={(e) => cambiar({ horas: e.target.value === '' ? NaN : Number(e.target.value) })}
                className={campo}
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {datos.modalidad !== 'ESPECIAL' && (
              <div>
                <label htmlFor="curso-tipo" className={etiquetaCss}>Tipo de contenido</label>
                <select
                  id="curso-tipo"
                  value={datos.tipo}
                  onChange={(e) => cambiar({ tipo: e.target.value as 'CURSO' | 'TALLER' })}
                  className={campo}
                >
                  <option value="CURSO">Curso — más teórico</option>
                  <option value="TALLER">Taller — más práctico (teoría y práctica)</option>
                </select>
                <p className="text-[11.5px] text-[#6B7280] mt-1.5">
                  {datos.tipo === 'TALLER' ? 'Aparecerá en la sección Talleres.' : 'Aparecerá en la sección Cursos.'}
                </p>
              </div>
            )}
            <div>
              <label htmlFor="curso-nivel" className={etiquetaCss}>Nivel</label>
              <select
                id="curso-nivel"
                value={datos.nivel}
                onChange={(e) => cambiar({ nivel: e.target.value as 'BASICO' | 'INTERMEDIO' | 'AVANZADO' })}
                className={campo}
              >
                {NIVELES_PAYLOAD.map((n) => (
                  <option key={n.valor} value={n.valor}>{n.texto}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="curso-tema" className={etiquetaCss}>Tema</label>
            <input id="curso-tema" value={datos.tema} onChange={(e) => cambiar({ tema: e.target.value })} maxLength={200} placeholder="De qué trata el curso, en una frase" className={campo} />
          </div>
          <div>
            <label htmlFor="curso-temario" className={etiquetaCss}>Temario (opcional)</label>
            <textarea id="curso-temario" value={datos.temario} onChange={(e) => cambiar({ temario: e.target.value })} rows={4} maxLength={4000} placeholder="Lista de lo que se verá en el curso" className={campo} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="curso-estado" className={etiquetaCss}>Estado del curso</label>
              <select
                id="curso-estado"
                value={datos.estadoCurso}
                onChange={(e) => cambiar({ estadoCurso: e.target.value as 'ACTIVO' | 'PROXIMAMENTE' })}
                className={campo}
              >
                <option value="ACTIVO">Activo — el material ya está listo</option>
                <option value="PROXIMAMENTE">Próximamente — aún lo estoy produciendo</option>
              </select>
              <p className="text-[11.5px] text-[#6B7280] mt-1.5">
                {datos.estadoCurso === 'PROXIMAMENTE'
                  ? 'Se anuncia con su portada, temario y tráiler, pero nadie puede cursarlo todavía.'
                  : 'Para publicarlo necesita el video de cada Lección.'}
              </p>
            </div>
            <div>
              <label htmlFor="curso-precio" className={etiquetaCss}>
                {datos.modalidad === 'ESPECIAL' ? `Precio sugerido (${MONEDA_CURSOS})` : `Precio (${MONEDA_CURSOS}, opcional)`}
              </label>
              <input
                id="curso-precio"
                type="number"
                min={0}
                step={0.01}
                inputMode="decimal"
                value={datos.precio === null || !Number.isFinite(datos.precio) ? '' : datos.precio}
                onChange={(e) => cambiar({ precio: e.target.value === '' ? null : Number(e.target.value) })}
                className={campo}
              />
              <p className="text-[11.5px] text-[#6B7280] mt-1.5">Puedes cambiarlo cuando quieras desde Mis Cursos.</p>
            </div>
          </div>
          {datos.modalidad === 'ESPECIAL' && (
            <div role="note" className="rounded-xl border border-amber-300 bg-amber-50 text-amber-900 px-4 py-3 text-[13px]">
              <p className="font-semibold mb-0.5">Importante sobre el precio</p>
              Del precio de un curso especial te corresponde el <strong>100%</strong>. Define un precio razonable y atractivo:
              los Afiliados lo venderán más fácilmente si es accesible.
            </div>
          )}
          <SubirArchivo
            tipo="video"
            userId={userId}
            etiqueta="Tráiler del curso (opcional, MP4 hasta 200 MB)"
            textoBoton="Subir tráiler"
            accept="video/mp4"
            actual={datos.trailerUrl ? 'Tráiler cargado' : undefined}
            alSubir={(url) => cambiar({ trailerUrl: url })}
          />
          {datos.trailerUrl && (
            <button type="button" onClick={() => cambiar({ trailerUrl: '' })} className="self-start text-[12.5px] font-semibold text-red-600">
              Quitar tráiler
            </button>
          )}
        </div>
      </Tarjeta>

      <Tarjeta titulo="2. Estructura: Clases y Lecciones">
        {datos.modalidad !== 'ESPECIAL' && (
          <div className="mb-4">
            <p className={etiquetaCss}>Formato</p>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {[
                { rapido: false, t: 'Curso completo', d: 'De 2 a 12 Clases; cada Clase con 2 a 4 Lecciones de 5 a 15 min.' },
                { rapido: true, t: datos.tipo === 'TALLER' ? 'Taller Rápido' : 'Curso Rápido', d: 'De 2 a 6 Lecciones sueltas, sin Clases; de 10 a 40 min en total.' },
              ].map((o) => (
                <label
                  key={String(o.rapido)}
                  className={`cursor-pointer rounded-xl border p-3.5 text-[13px] ${datos.rapido === o.rapido ? 'border-cm-primary bg-cm-primary/5 ring-2 ring-cm-primary/15' : 'border-[#D8DCE6] bg-white'}`}
                >
                  <input type="radio" name="formato" className="sr-only" checked={datos.rapido === o.rapido} onChange={() => cambiarFormato(o.rapido)} data-testid={o.rapido ? 'formato-rapido' : 'formato-completo'} />
                  <span className="block font-semibold text-[14px]">{o.t}</span>
                  <span className="text-[#6B7280]">{o.d}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {!datos.rapido ? (
          <>
            <div className="mb-4 max-w-[220px]">
              <label htmlFor="curso-num-clases" className={etiquetaCss}>Número de Clases</label>
              <select id="curso-num-clases" value={datos.clases.length} onChange={(e) => ajustarNumClases(Number(e.target.value))} className={campo}>
                {Array.from({ length: LIMITES.CLASES_MAX + 1 }, (_, k) => k)
                  .filter((n) => n >= (datos.estadoCurso === 'PROXIMAMENTE' ? 0 : LIMITES.CLASES_MIN))
                  .map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
              </select>
            </div>

            <div className="flex flex-col gap-4">
              {datos.clases.map((c, i) => (
                <div key={i} data-testid={`clase-${i + 1}`} className="border border-[#E4E7EE] rounded-xl p-4 bg-[#FAFBFD]">
                  <h3 className="text-[14.5px] font-semibold mb-3">Clase {i + 1}</h3>
                  <div className="flex flex-col gap-4">
                    <div>
                      <label htmlFor={`cl-${i}-titulo`} className={etiquetaCss}>Título de la Clase</label>
                      <input id={`cl-${i}-titulo`} value={c.titulo} onChange={(e) => cambiarClase(i, { titulo: e.target.value })} maxLength={120} className={campo} />
                    </div>
                    <div className="max-w-[220px]">
                      <label htmlFor={`cl-${i}-numlec`} className={etiquetaCss}>Número de Lecciones</label>
                      <select id={`cl-${i}-numlec`} value={c.lecciones.length} onChange={(e) => ajustarNumLecciones(i, Number(e.target.value))} className={campo}>
                        {Array.from({ length: LIMITES.LECCIONES_POR_CLASE_MAX - LIMITES.LECCIONES_POR_CLASE_MIN + 1 }, (_, k) => k + LIMITES.LECCIONES_POR_CLASE_MIN).map((n) => (
                          <option key={n} value={n}>{n}</option>
                        ))}
                      </select>
                    </div>

                    {c.lecciones.map((l, k) => (
                      <div key={k} data-testid={`leccion-${i + 1}-${k + 1}`} className="border border-[#E4E7EE] rounded-xl p-3.5 bg-white flex flex-col gap-3">
                        <h4 className="text-[13.5px] font-semibold">Lección {k + 1}</h4>
                        <div>
                          <label htmlFor={`le-${i}-${k}-titulo`} className={etiquetaCss}>Título de la Lección</label>
                          <input id={`le-${i}-${k}-titulo`} value={l.titulo} onChange={(e) => cambiarLeccionDeClase(i, k, { titulo: e.target.value })} maxLength={120} className={campo} />
                        </div>
                        <SubirArchivo
                          tipo="video"
                          userId={userId}
                          etiqueta="Video de la Lección (MP4, hasta 200 MB; de 5 a 15 minutos)"
                          textoBoton="Subir video"
                          accept="video/mp4"
                          actual={l.videoUrl ? nombresVideo[`${i}-${k}`] ?? `Video cargado${l.duracionSegundos ? ` · ${formatearSegundos(l.duracionSegundos)} min` : ''}` : undefined}
                          revisarAntes={revisarVideoLeccion}
                          alSubir={(url, archivo) => subirLeccion(url, archivo, (p) => cambiarLeccionDeClase(i, k, p), `${i}-${k}`)}
                        />
                        {datos.modoPreguntas === 'ENTRE_LECCIONES' && (
                          <EditorPreguntas
                            idBase={`${i + 1}-${k + 1}`}
                            etiqueta="Preguntas al terminar esta Lección"
                            max={LIMITES.PREGUNTAS_ENTRE_LECCIONES}
                            preguntas={l.preguntas}
                            alCambiar={(preguntas) => cambiarLeccionDeClase(i, k, { preguntas })}
                          />
                        )}
                      </div>
                    ))}

                    {datos.modoPreguntas === 'POR_CLASE' && (
                      <EditorPreguntas
                        idBase={`clase-${i + 1}`}
                        etiqueta="Preguntas al terminar esta Clase"
                        max={LIMITES.PREGUNTAS_POR_CLASE}
                        preguntas={c.preguntas}
                        alCambiar={(preguntas) => cambiarClase(i, { preguntas })}
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="mb-4 max-w-[220px]">
              <label htmlFor="curso-num-rapidas" className={etiquetaCss}>Número de Lecciones</label>
              <select id="curso-num-rapidas" value={datos.lecciones.length} onChange={(e) => ajustarNumRapidas(Number(e.target.value))} className={campo}>
                {Array.from({ length: LIMITES.RAPIDO_LECCIONES_MAX + 1 }, (_, k) => k)
                  .filter((n) => n >= (datos.estadoCurso === 'PROXIMAMENTE' ? 0 : LIMITES.RAPIDO_LECCIONES_MIN))
                  .map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
              </select>
              <p className="text-[11.5px] text-[#6B7280] mt-1.5" data-testid="total-rapido">Duración total: {minutosTotales(datos)} min (debe estar entre 10 y 40).</p>
            </div>
            <div className="flex flex-col gap-4">
              {datos.lecciones.map((l, k) => (
                <div key={k} data-testid={`leccion-${k + 1}`} className="border border-[#E4E7EE] rounded-xl p-4 bg-[#FAFBFD] flex flex-col gap-3">
                  <h3 className="text-[14.5px] font-semibold">Lección {k + 1}</h3>
                  <div>
                    <label htmlFor={`lr-${k}-titulo`} className={etiquetaCss}>Título de la Lección</label>
                    <input id={`lr-${k}-titulo`} value={l.titulo} onChange={(e) => cambiarLeccionRapida(k, { titulo: e.target.value })} maxLength={120} className={campo} />
                  </div>
                  <SubirArchivo
                    tipo="video"
                    userId={userId}
                    etiqueta="Video de la Lección (MP4, hasta 200 MB; de 5 a 15 minutos)"
                    textoBoton="Subir video"
                    accept="video/mp4"
                    actual={l.videoUrl ? nombresVideo[`r-${k}`] ?? `Video cargado${l.duracionSegundos ? ` · ${formatearSegundos(l.duracionSegundos)} min` : ''}` : undefined}
                    revisarAntes={revisarVideoLeccion}
                    alSubir={(url, archivo) => subirLeccion(url, archivo, (p) => cambiarLeccionRapida(k, p), `r-${k}`)}
                  />
                  {datos.modoPreguntas === 'ENTRE_LECCIONES' && (
                    <EditorPreguntas
                      idBase={`r${k + 1}`}
                      etiqueta="Preguntas al terminar esta Lección"
                      max={LIMITES.PREGUNTAS_ENTRE_LECCIONES}
                      preguntas={l.preguntas}
                      alCambiar={(preguntas) => cambiarLeccionRapida(k, { preguntas })}
                    />
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </Tarjeta>

      <Tarjeta titulo="3. Preguntas, calificación y archivos">
        <div className="flex flex-col gap-5 mb-5">
          <div>
            <label htmlFor="curso-modo-preg" className={etiquetaCss}>¿Dónde van las preguntas?</label>
            <select
              id="curso-modo-preg"
              value={datos.modoPreguntas}
              onChange={(e) => cambiar({ modoPreguntas: e.target.value as CursoPayload['modoPreguntas'] })}
              className={campo}
            >
              {MODOS_PREGUNTAS.filter((m) => !(datos.rapido && m.valor === 'POR_CLASE')).map((m) => (
                <option key={m.valor} value={m.valor}>{m.texto}</option>
              ))}
            </select>
            <p className="text-[11.5px] text-[#6B7280] mt-1.5">
              {MODOS_PREGUNTAS.find((m) => m.valor === datos.modoPreguntas)?.ayuda}{' '}
              {datos.modoPreguntas !== 'SIN_PREGUNTAS' && 'Si hay preguntas, son obligatorias para avanzar en Modo Estudiante.'}
            </p>
          </div>

          {datos.modoPreguntas === 'AL_FINAL' && (
            <EditorPreguntas
              idBase="final"
              etiqueta="Preguntas al final del curso"
              max={topePreguntas('AL_FINAL')}
              preguntas={datos.preguntasFinales}
              alCambiar={(preguntasFinales) => cambiar({ preguntasFinales })}
            />
          )}

          {datos.modoPreguntas !== 'SIN_PREGUNTAS' && (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="curso-cal-min" className={etiquetaCss}>Calificación mínima para aprobar</label>
                  <input id="curso-cal-min" type="number" min={0} value={Number.isFinite(datos.calificacionMinima) ? datos.calificacionMinima : ''} onChange={(e) => cambiar({ calificacionMinima: e.target.value === '' ? NaN : Number(e.target.value) })} className={campo} />
                </div>
                <div>
                  <label htmlFor="curso-cal-max" className={etiquetaCss}>Calificación máxima</label>
                  <input id="curso-cal-max" type="number" min={1} value={Number.isFinite(datos.calificacionMaxima) ? datos.calificacionMaxima : ''} onChange={(e) => cambiar({ calificacionMaxima: e.target.value === '' ? NaN : Number(e.target.value) })} className={campo} />
                </div>
              </div>
              <p className="text-[11.5px] text-[#6B7280] -mt-3">
                La calificación de cada bloque es el promedio ponderado según los puntos de cada pregunta.
              </p>

              <div>
                <label htmlFor="curso-politica" className={etiquetaCss}>Al contestar las preguntas</label>
                <select
                  id="curso-politica"
                  value={datos.politicaRespuesta}
                  onChange={(e) => cambiar({ politicaRespuesta: e.target.value as PoliticaRespuesta })}
                  className={campo}
                >
                  <option value="MOSTRAR_RESPUESTAS">Mostrar las respuestas correctas después de responder</option>
                  <option value="REINTENTOS">Dar hasta 3 intentos antes de avanzar</option>
                </select>
              </div>

              {datos.politicaRespuesta === 'REINTENTOS' && (
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="curso-intentos" className={etiquetaCss}>Número de intentos</label>
                    <select id="curso-intentos" value={datos.maxIntentos} onChange={(e) => cambiar({ maxIntentos: Number(e.target.value) })} className={campo}>
                      {Array.from({ length: LIMITES.INTENTOS_MAX }, (_, k) => k + 1).map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="curso-accion" className={etiquetaCss}>Si agota los intentos sin aprobar</label>
                    <select id="curso-accion" value={datos.accionAlAgotar} onChange={(e) => cambiar({ accionAlAgotar: e.target.value as AccionAlAgotar })} className={campo}>
                      <option value="AVANZAR">Dejarlo avanzar</option>
                      <option value="REPETIR_LECCION">Repetir la Lección</option>
                      {!datos.rapido && <option value="REPETIR_CLASE">Repetir la Clase</option>}
                    </select>
                    <p className="text-[11.5px] text-[#6B7280] mt-1.5">En las preguntas del final del curso siempre puede terminar.</p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
        <p className="text-[12px] text-[#6B7280] mb-5">
          Quien termine el curso, en Modo Estudiante o en Modo Monitor, recibe su Constancia automáticamente (sin calificación impresa).
        </p>

        <label className="flex items-center gap-2.5 text-[14px] font-medium mb-3 cursor-pointer">
          <input type="checkbox" checked={datos.permiteArchivos} onChange={(e) => cambiar({ permiteArchivos: e.target.checked })} className="h-5 w-5 accent-[#2E3192]" />
          Este curso incluye archivos adicionales
        </label>

        {datos.permiteArchivos && (
          <div className="flex flex-col gap-3">
            <SubirArchivo
              tipo="archivo"
              userId={userId}
              etiqueta="Agregar archivo (PDF, Word, PowerPoint, Excel o ZIP, hasta 50 MB)"
              textoBoton="Agregar archivo"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.txt"
              alSubir={(url, archivo) => cambiar({ archivos: [...datos.archivos, { nombre: archivo.name, url, tamano: archivo.size }] })}
            />
            {datos.archivos.length > 0 && (
              <ul className="flex flex-col gap-1.5">
                {datos.archivos.map((a, k) => (
                  <li key={k} className="flex items-center justify-between gap-3 text-[13px] bg-[#F4F6FB] rounded-lg px-3 py-2">
                    <span className="min-w-0 break-all">{a.nombre} · {formatearMB(a.tamano)}</span>
                    <button type="button" onClick={() => cambiar({ archivos: datos.archivos.filter((_, n) => n !== k) })} className="text-red-600 font-semibold shrink-0">
                      Quitar
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Tarjeta>

      {errores.length > 0 && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 text-red-700 px-4 py-3 text-[13.5px]">
          <p className="font-semibold mb-1">Revisa lo siguiente:</p>
          <ul className="list-disc pl-5">
            {errores.map((e, k) => (
              <li key={k}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 pb-6">
        <button type="button" onClick={guardar} disabled={guardando} className="bg-cm-primary text-white text-[14.5px] font-semibold px-7 py-3 rounded-xl disabled:opacity-60">
          {guardando ? 'Guardando...' : 'Guardar curso'}
        </button>
        <p className="text-[12px] text-[#6B7280]">
          Se publica solo al guardarlo si tiene portada, título y duración
          {datos.estadoCurso === 'ACTIVO' ? ' y el video de todas sus Lecciones' : ' (en Próximamente no hace falta el material)'}.
        </p>
      </div>
    </div>
  );
}
