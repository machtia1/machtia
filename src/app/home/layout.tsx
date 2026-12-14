import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifySession } from '@/lib/auth';
import { BLOQUEO_POR_FALTA_DE_PAGO } from '@/lib/bloqueoPago';
import BarraNavegacion from '@/components/BarraNavegacion';
import BloqueoPago, { ID_CONTENIDO_BLOQUEABLE } from '@/components/BloqueoPago';

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  const token = cookies().get('session')?.value;
  const session = token ? verifySession(token) : null;

  if (!session) {
    redirect('/login');
  }

  // Aviso de bloqueo por falta de pago (se apaga en src/lib/bloqueoPago.ts).
  if (BLOQUEO_POR_FALTA_DE_PAGO) {
    return (
      <>
        <div id={ID_CONTENIDO_BLOQUEABLE} aria-hidden="true">
          <BarraNavegacion />
          {children}
        </div>
        <BloqueoPago />
      </>
    );
  }

  return (
    <>
      <BarraNavegacion />
      {children}
    </>
  );
}
