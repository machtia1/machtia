import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import ProximamenteGenerico from '@/components/ProximamenteGenerico';

export default function TiendaOnlinePage() {
  return (
    <ProximamenteGenerico
      titulo="Tienda Online"
      descripcion="Muy pronto podrás comprar aquí los productos y servicios de Machtia."
      acciones={
        <Link
          href="/home/cursos-especiales"
          className="inline-flex items-center gap-2 bg-cm-primary text-white text-[13.5px] font-semibold px-5 py-2.5 rounded-xl"
        >
          <Sparkles size={15} /> Ver Cursos Especiales
        </Link>
      }
    />
  );
}
