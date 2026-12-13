import { MedallonVacio } from './Ilustraciones';

/**
 * Mensaje decorativo cuando una sección todavía no tiene contenido. Las
 * secciones SIEMPRE se muestran; si no hay nada, aparece esto en su lugar.
 */
export default function EstadoVacio({
  icono,
  titulo,
  texto,
  tono = 'azul',
  compacto = false,
  accion,
}: {
  icono: React.ReactNode;
  titulo: string;
  texto: string;
  tono?: 'azul' | 'verde' | 'violeta' | 'ambar' | 'rosa';
  compacto?: boolean;
  accion?: React.ReactNode;
}) {
  return (
    <div
      data-testid="estado-vacio"
      className={`relative overflow-hidden rounded-2xl border border-dashed border-[#CBD5E8] bg-gradient-to-br from-white to-[#F4F8FD] flex ${
        compacto ? 'flex-row items-center gap-4 p-4' : 'flex-col sm:flex-row items-center gap-4 sm:gap-5 p-5 sm:p-6 text-center sm:text-left'
      }`}
    >
      <MedallonVacio tono={tono}>{icono}</MedallonVacio>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold text-[#1C1E2B]">{titulo}</p>
        <p className="text-[12.5px] text-[#6B7280] mt-0.5 leading-relaxed">{texto}</p>
        {accion && <div className="mt-3">{accion}</div>}
      </div>
    </div>
  );
}
