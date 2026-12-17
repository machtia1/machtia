// Página vacía: con el bloqueo encendido, src/app/layout.tsx dibuja la tarjeta roja
// en su lugar. Sirve de destino para la página informativa de la raíz.
export const metadata = { robots: { index: false, follow: false } };

export default function Bloqueado() {
  return null;
}
