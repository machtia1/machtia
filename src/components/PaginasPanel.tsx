'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import LoadingLogo from './LoadingLogo';
import PanelProfesor from './PanelProfesor';
import ProximamenteGenerico from './ProximamenteGenerico';
import { CON_PANEL_VENTAS, derivarTipoCuenta } from '@/lib/tipoCuenta';

interface Yo {
  id: string;
  nombre: string;
  apellido: string;
  correo: string;
  rol: string;
  suscripcion: string | null;
  fotoPerfilUrl: string | null;
}

function useYo(): Yo | null {
  const router = useRouter();
  const [yo, setYo] = useState<Yo | null>(null);
  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => (d.user ? setYo(d.user) : router.push('/login')))
      .catch(() => router.push('/login'));
  }, [router]);
  return yo;
}

/** Herramientas del Profesor: ganancias, Mis Cursos y perfil público. */
export function PanelProfesorPagina() {
  const router = useRouter();
  const params = useSearchParams();
  const yo = useYo();
  useEffect(() => {
    if (yo && yo.rol !== 'PROFESOR_FACILITADOR') router.replace('/home');
  }, [yo, router]);
  if (!yo || yo.rol !== 'PROFESOR_FACILITADOR') return <LoadingLogo fullScreen label="Cargando..." />;
  const s = params.get('seccion');
  const inicial = s === 'ganancias' || s === 'perfil' || s === 'cursos' ? s : 'cursos';
  return <PanelProfesor user={yo} seccionInicial={inicial} />;
}

/** Panel de Ventas: visible solo para Plus, Profesional y administradores. */
export function PanelVentasPagina() {
  const router = useRouter();
  const yo = useYo();
  const permitido = yo ? CON_PANEL_VENTAS.includes(derivarTipoCuenta(yo.rol, yo.suscripcion)) : false;
  useEffect(() => {
    if (yo && !permitido) router.replace('/home');
  }, [yo, permitido, router]);
  if (!yo || !permitido) return <LoadingLogo fullScreen label="Cargando..." />;
  return (
    <ProximamenteGenerico
      titulo="Panel de Ventas"
      descripcion="Aquí podrás consultar tus ventas y comisiones cuando esta sección esté disponible."
    />
  );
}
