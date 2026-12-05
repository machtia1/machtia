/**
 * Archivo CSV del Administrador: datos de pago + ganancias de cada usuario.
 * Lógica pura (sin base de datos) para poder probarla a fondo.
 */
import type { DatosGuardados } from './datosBancarios';

export interface GananciasUsuario {
  total: number; // todo lo ganado en la Red Alterna (MXN), incluye pagos simulados
  cantidad: number; // número de regalías
  porNivel: [number, number, number, number, number]; // niveles 1 a 5 (MXN)
  simulado: number; // parte del total que es pago simulado de espacio restringido
}

export interface FilaExportacion {
  nombre: string;
  correo: string;
  rol: string;
  suscripcion: string | null;
  estado: string;
  /** null = no tiene datos de pago capturados; 'ERROR' = existen pero no se pudieron descifrar */
  datosPago: DatosGuardados | null | 'ERROR';
  ganancias: GananciasUsuario;
}

export const GANANCIAS_VACIAS: GananciasUsuario = { total: 0, cantidad: 0, porNivel: [0, 0, 0, 0, 0], simulado: 0 };

export const ENCABEZADO_PAGOS_GANANCIAS = [
  'Nombre', 'Correo', 'Rol', 'Suscripción', 'Estado de la cuenta',
  'Datos de pago capturados',
  'Tipo de cuenta', 'Banco', 'País del banco', 'CLABE / Cuenta', 'Beneficiario', 'Datos adicionales banco',
  'Moneda wallet', 'Red wallet', 'Dirección wallet', 'Datos adicionales wallet',
  'Total ganado (MXN)', 'Número de regalías',
  'Nivel 1 (MXN)', 'Nivel 2 (MXN)', 'Nivel 3 (MXN)', 'Nivel 4 (MXN)', 'Nivel 5 (MXN)',
  'De lo ganado: pago simulado (MXN)',
];

/** Evita que Excel interprete una celda como fórmula (=, +, -, @) y escapa comillas. */
export function celdaCsv(v: unknown): string {
  let t = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return `"${t.replace(/"/g, '""')}"`;
}

const dinero = (n: number) => (Number.isFinite(n) ? n : 0).toFixed(2);

function textoDatosPago(d: FilaExportacion['datosPago']): string {
  if (d === 'ERROR') return 'No se pudo leer';
  if (!d || (!d.banco && !d.wallet)) return 'No';
  if (d.banco && d.wallet) return 'Sí (banco y wallet)';
  return d.banco ? 'Sí (banco)' : 'Sí (wallet)';
}

export function lineaCsv(f: FilaExportacion): string {
  const d = f.datosPago && f.datosPago !== 'ERROR' ? f.datosPago : null;
  const g = f.ganancias;
  return [
    f.nombre, f.correo, f.rol, f.suscripcion ?? '', f.estado,
    textoDatosPago(f.datosPago),
    d?.banco ? (d.banco.tipo === 'MEXICO' ? 'México (CLABE)' : 'Internacional') : '',
    d?.banco?.banco, d?.banco?.pais, d?.banco?.cuenta, d?.banco?.titular, d?.banco?.adicionales,
    d?.wallet?.moneda, d?.wallet?.red, d?.wallet?.direccion, d?.wallet?.adicionales,
    dinero(g.total), g.cantidad,
    ...g.porNivel.map(dinero),
    dinero(g.simulado),
  ].map(celdaCsv).join(',');
}

/** CSV completo (con BOM para que Excel respete los acentos). */
export function construirCsvPagosGanancias(filas: FilaExportacion[]): string {
  const lineas = [ENCABEZADO_PAGOS_GANANCIAS.map(celdaCsv).join(','), ...filas.map(lineaCsv)];
  return '﻿' + lineas.join('\r\n');
}

/** Suma las regalías agrupadas (beneficiario, nivel, simulada) en un resumen por usuario. */
export function resumirGanancias(
  grupos: { beneficiarioId: string; nivel: number; simulada: boolean; monto: number; cantidad: number }[]
): Map<string, GananciasUsuario> {
  const mapa = new Map<string, GananciasUsuario>();
  for (const g of grupos) {
    let r = mapa.get(g.beneficiarioId);
    if (!r) {
      r = { total: 0, cantidad: 0, porNivel: [0, 0, 0, 0, 0], simulado: 0 };
      mapa.set(g.beneficiarioId, r);
    }
    r.total += g.monto;
    r.cantidad += g.cantidad;
    if (g.nivel >= 1 && g.nivel <= 5) r.porNivel[g.nivel - 1] += g.monto;
    if (g.simulada) r.simulado += g.monto;
  }
  return mapa;
}

export function nombreArchivoPagosGanancias(ahora: Date = new Date()): string {
  // Fecha en hora de México para que coincida con la del cliente.
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' }).format(ahora);
  return `pagos-y-ganancias-${f}.csv`;
}
