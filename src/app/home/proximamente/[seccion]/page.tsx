import { notFound } from 'next/navigation';
import ProximamenteGenerico from '@/components/ProximamenteGenerico';
import { SECCIONES_PROXIMAMENTE } from '@/lib/seccionesProximamente';

export default function ProximamentePage({ params }: { params: { seccion: string } }) {
  const seccion = SECCIONES_PROXIMAMENTE[params.seccion];
  if (!seccion) notFound();
  return <ProximamenteGenerico titulo={seccion.titulo} descripcion={seccion.descripcion} padre={seccion.padre} />;
}
