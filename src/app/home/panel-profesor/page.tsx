import { Suspense } from 'react';
import LoadingLogo from '@/components/LoadingLogo';
import { PanelProfesorPagina } from '@/components/PaginasPanel';

export default function PanelProfesorPage() {
  return (
    <Suspense fallback={<LoadingLogo fullScreen label="Cargando..." />}>
      <PanelProfesorPagina />
    </Suspense>
  );
}
