import BibliotecaPago from '@/components/BibliotecaPago';

export default function PagarRecursoPage({ params }: { params: { id: string } }) {
  return <BibliotecaPago id={params.id} />;
}
