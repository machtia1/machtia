'use client';

import { useEffect } from 'react';

/** Id del contenedor que se "congela" mientras el aviso está activo. */
export const ID_CONTENIDO_BLOQUEABLE = 'contenido-bloqueable';

/**
 * Aviso rojo a pantalla completa: SISTEMA BLOQUEADO POR FALTA DE PAGO.
 * Se activa desde src/lib/bloqueoPago.ts. Tapa toda la plataforma, impide hacer
 * clic, tocar o usar el teclado en lo de abajo y no deja desplazar la página.
 * Lo que está por detrás sigue funcionando (solo se congela lo que se ve).
 */
export default function BloqueoPago() {
  useEffect(() => {
    const contenido = document.getElementById(ID_CONTENIDO_BLOQUEABLE);
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // "inert" desactiva clics, toques, foco y teclado en todo el contenido.
    contenido?.setAttribute('inert', '');
    return () => {
      document.body.style.overflow = overflowAnterior;
      contenido?.removeAttribute('inert');
    };
  }, []);

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="bloqueo-pago-titulo"
      aria-describedby="bloqueo-pago-texto"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483647,
        background: 'linear-gradient(135deg, #7f0000 0%, #b91c1c 50%, #7f0000 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        overflow: 'hidden',
        touchAction: 'none',
      }}
    >
      <div
        style={{
          background: '#ffffff',
          color: '#1f2937',
          maxWidth: '460px',
          width: '100%',
          borderRadius: '16px',
          padding: '32px 24px',
          textAlign: 'center',
          boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
          fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif',
        }}
      >
        <div style={{ fontSize: '48px', lineHeight: 1 }} aria-hidden="true">
          ⚠️
        </div>
        <h1
          id="bloqueo-pago-titulo"
          style={{
            margin: '16px 0 8px',
            fontSize: '22px',
            fontWeight: 800,
            color: '#b91c1c',
            letterSpacing: '0.02em',
            lineHeight: 1.25,
          }}
        >
          SISTEMA BLOQUEADO POR FALTA DE PAGO
        </h1>
        <p id="bloqueo-pago-texto" style={{ margin: 0, fontSize: '15px', lineHeight: 1.5 }}>
          Lo sentimos, queridos usuarios. El sistema se encuentra temporalmente bloqueado por falta de pago. Se reactivará en cuanto se regularice.
        </p>
      </div>
    </div>
  );
}
