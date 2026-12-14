import BibliotecaDetalle from '@/components/BibliotecaDetalle';

export default function RecursoPage({ params }: { params: { id: string } }) {
  return <BibliotecaDetalle id={params.id} />;
}
