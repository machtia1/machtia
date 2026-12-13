import { BarChart3, Briefcase, Globe, Heart, Laptop, Megaphone, type LucideIcon } from 'lucide-react';

/** Icono y color de cada categoría (chips "Explora por categoría" y etiquetas). */
export const CATEGORIA_ESTILO: Record<string, { icono: LucideIcon; color: string; fondo: string }> = {
  NEGOCIOS: { icono: Briefcase, color: '#2E7DF0', fondo: '#E6F0FE' },
  FINANZAS: { icono: BarChart3, color: '#1E9E5F', fondo: '#E4F6EC' },
  MARKETING: { icono: Megaphone, color: '#7B4FD6', fondo: '#F0EAFC' },
  SALUD: { icono: Heart, color: '#E0457B', fondo: '#FDE8EF' },
  IDIOMAS: { icono: Globe, color: '#E8801A', fondo: '#FEF0E0' },
  HABILIDADES_DIGITALES: { icono: Laptop, color: '#2E7DF0', fondo: '#E6F0FE' },
};

export const ESTILO_CATEGORIA_DEFECTO = { icono: Briefcase, color: '#2E3192', fondo: '#ECECFF' };

/** Colores de la etiqueta de nivel en las portadas. */
export const NIVEL_ESTILO: Record<string, { texto: string; fondo: string }> = {
  BASICO: { texto: '#157347', fondo: '#D9F3E4' },
  INTERMEDIO: { texto: '#9A5B00', fondo: '#FFEBC7' },
  AVANZADO: { texto: '#8A1F5B', fondo: '#FBDDEC' },
};

/** 1250 → "1.2k" (cantidad de calificaciones). */
export function abreviarCantidad(n: number): string {
  if (n >= 1000) return `${(Math.floor(n / 100) / 10).toString().replace(/\.0$/, '')}k`;
  return String(n);
}

/** 135 → "2 h 15 min" · 45 → "45 min". */
export function formatearDuracion(minutos: number): string {
  if (!minutos || minutos <= 0) return '';
  const h = Math.floor(minutos / 60);
  const m = Math.round(minutos % 60);
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}
