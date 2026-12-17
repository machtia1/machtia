/**
 * Pantalla de bloqueo de todo el sitio: SISTEMA BLOQUEADO POR FALTA DE PAGO.
 * Se activa/desactiva con "activo" en bloqueo.json (raíz del proyecto).
 * Reemplaza por completo lo que se ve: no hay nada que tocar. No toca la base
 * de datos, las regalías, los correos ni ningún dato de nadie.
 */
export default function BloqueoTemporal() {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="bloqueo-titulo"
      aria-describedby="bloqueo-texto"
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
        <div style={{ fontSize: '48px', lineHeight: 1 }} aria-hidden="true">⚠️</div>
        <h1
          id="bloqueo-titulo"
          style={{
            margin: '16px 0 8px',
            fontSize: '22px',
            fontWeight: 800,
            color: '#b91c1c',
            letterSpacing: '0.02em',
          }}
        >
          SISTEMA BLOQUEADO POR FALTA DE PAGO
        </h1>
        <p id="bloqueo-texto" style={{ margin: 0, fontSize: '15px', lineHeight: 1.5 }}>
          Lo sentimos, queridos usuarios. El sistema se encuentra temporalmente bloqueado por falta de pago. Se reactivará en cuanto se regularice.
        </p>
      </div>
    </div>
  );
}
