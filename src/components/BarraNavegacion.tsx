'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronLeft, Home } from 'lucide-react';

/** Nombre legible de la sección según la ruta (para el rastro de la barra). */
const TITULOS: Record<string, string> = {
  cursos: 'Cursos',
  talleres: 'Talleres',
  'cursos-especiales': 'Cursos Especiales',
  'red-general': 'Red General',
  'red-usuarios': 'Mi Red',
  'mis-referidos': 'Mis referidos',
  'mi-oficina': 'Mi Oficina',
  ganancias: 'Mis ganancias',
  logros: 'Mis logros',
  suscripcion: 'Mi suscripción',
  'datos-bancarios': 'Datos de pago',
  'panel-profesor': 'Panel del Profesor',
  'panel-ventas': 'Panel de Ventas',
  'panel-proveedor': 'Panel del Proveedor',
  proveedores: 'Proveedores',
  biblioteca: 'Biblioteca Digital',
  pagar: 'Finalizar compra',
  'tienda-online': 'Tienda Online',
  'campana-lanzamiento': 'Campaña de lanzamiento',
  publicidad: 'Publicidad',
  'publicidad-admin': 'Publicidad',
  anuncios: 'Anuncios',
  aprobaciones: 'Aprobaciones',
  usuarios: 'Usuarios',
  profesores: 'Profesores',
  proximamente: 'Próximamente',
};

const CLAVE_SESION = 'machtia_nav_pasos';

/** Ruta "padre" a la que se vuelve si no hay historial dentro de la plataforma. */
export function rutaPadre(pathname: string): string {
  const partes = pathname.split('/').filter(Boolean);
  if (partes.length <= 2) return '/home';
  return '/' + partes.slice(0, -1).join('/');
}

/**
 * Barra superior de navegación para TODAS las pantallas internas (todo lo que
 * cuelga de /home salvo el Inicio): siempre hay una forma de regresar a la
 * pantalla anterior o ir directo al Inicio.
 *
 * "Volver" usa el historial real de la persona dentro de la plataforma; si
 * entró directo a una pantalla (enlace, recarga), la lleva a la sección padre
 * o al Inicio, para que nunca salga de la plataforma sin querer.
 */
export default function BarraNavegacion() {
  const pathname = usePathname() || '/home';
  const router = useRouter();
  const ultimaRuta = useRef<string | null>(null);

  // Cuenta cuántas pantallas internas ha visitado en esta sesión.
  useEffect(() => {
    if (ultimaRuta.current === pathname) return;
    ultimaRuta.current = pathname;
    try {
      const n = Number(sessionStorage.getItem(CLAVE_SESION) || '0');
      sessionStorage.setItem(CLAVE_SESION, String(n + 1));
    } catch {
      /* almacenamiento no disponible: se usa la ruta padre */
    }
  }, [pathname]);

  if (pathname === '/home') return null;

  const partes = pathname.split('/').filter(Boolean);
  // Último segmento "conocido" para el título (p. ej. /home/cursos/abc → Cursos).
  const claveTitulo = [...partes].reverse().find((p) => TITULOS[p]);
  const titulo = claveTitulo ? TITULOS[claveTitulo] : '';

  const volver = () => {
    let pasos = 0;
    try {
      pasos = Number(sessionStorage.getItem(CLAVE_SESION) || '0');
    } catch {
      pasos = 0;
    }
    if (pasos > 1 && window.history.length > 1) {
      try {
        sessionStorage.setItem(CLAVE_SESION, String(Math.max(0, pasos - 2)));
      } catch {
        /* nada */
      }
      router.back();
    } else {
      router.push(rutaPadre(pathname));
    }
  };

  return (
    <nav
      aria-label="Navegación"
      data-testid="barra-navegacion"
      className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-[#E4E7EE] print:hidden"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 h-12 flex items-center gap-2">
        <button
          type="button"
          onClick={volver}
          data-testid="boton-volver"
          className="flex items-center gap-1 h-9 pl-2 pr-3.5 rounded-full text-[13px] font-semibold text-cm-primary bg-[#ECECFF] hover:bg-[#E0E0FF] active:scale-[0.98] transition"
        >
          <ChevronLeft size={16} /> Volver
        </button>
        {titulo && (
          <span className="text-[13px] font-semibold text-[#1C1E2B] truncate ml-1 hidden sm:block">{titulo}</span>
        )}
        <button
          type="button"
          onClick={() => router.push('/home')}
          data-testid="boton-inicio"
          className="ml-auto flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-semibold text-[#1C1E2B] border border-[#E4E7EE] bg-white hover:bg-[#F4F6FB] active:scale-[0.98] transition"
        >
          <Home size={15} /> Inicio
        </button>
      </div>
    </nav>
  );
}
