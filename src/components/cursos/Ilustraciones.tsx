/**
 * Ilustraciones decorativas de las secciones de cursos (SVG propios, ligeros y
 * sin imágenes externas): banner principal, CTA de "Crear mi ruta" y los
 * iconos de los mensajes "aún no hay contenido".
 */

/** Laptop con reproductor, libros, birrete, foco y planta (banner principal). */
export function IlustracionHero({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 260" className={className} role="img" aria-label="Laptop con curso en línea, libros y birrete" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="hz-nube" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#BFE6FA" />
          <stop offset="1" stopColor="#8CCBF0" />
        </linearGradient>
        <linearGradient id="hz-pantalla" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#EAF6FD" />
          <stop offset="1" stopColor="#CFE9F8" />
        </linearGradient>
        <linearGradient id="hz-play" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#38B6EF" />
          <stop offset="1" stopColor="#2E3192" />
        </linearGradient>
      </defs>
      {/* nube de fondo */}
      <path d="M60 190c-22-4-30-30-12-46 8-8 20-10 30-6 4-26 34-42 62-34 14-14 44-14 58 4 26-10 58 4 62 32 22-4 44 12 42 34-2 18-18 30-38 30H80c-8 0-14-2-20-4z" fill="url(#hz-nube)" opacity="0.85" />
      {/* foco */}
      <g transform="translate(332 20)">
        <circle cx="26" cy="26" r="26" fill="#FFE27A" opacity="0.35" />
        <path d="M26 8a15 15 0 0 0-8 27c2 1.5 3 3.500 3 6h10c0-2.500 1-4.500 3-6A15 15 0 0 0 26 8z" fill="#FFC93C" />
        <rect x="21" y="42" width="10" height="4" rx="2" fill="#7A869A" />
        <rect x="22" y="46" width="8" height="3" rx="1.500" fill="#5C6A82" />
        <path d="M26 -4v6M2 12l5 3M50 12l-5 3M-4 30h6M50 30h6" stroke="#FFC93C" strokeWidth="2.500" strokeLinecap="round" />
      </g>
      {/* laptop */}
      <g transform="translate(86 40)">
        <rect x="0" y="0" width="190" height="122" rx="10" fill="#1F2266" />
        <rect x="8" y="8" width="174" height="106" rx="5" fill="url(#hz-pantalla)" />
        <rect x="18" y="18" width="70" height="8" rx="4" fill="#9FD3F2" />
        <rect x="18" y="32" width="48" height="6" rx="3" fill="#BFE0F5" />
        <rect x="18" y="82" width="22" height="22" rx="4" fill="#9FD3F2" />
        <rect x="46" y="72" width="22" height="32" rx="4" fill="#38B6EF" />
        <rect x="74" y="60" width="22" height="44" rx="4" fill="#2E3192" />
        <rect x="104" y="22" width="68" height="46" rx="6" fill="#fff" />
        <circle cx="138" cy="45" r="15" fill="url(#hz-play)" />
        <path d="M133 38l14 7-14 7z" fill="#fff" />
        <rect x="104" y="76" width="68" height="6" rx="3" fill="#D5E8F5" />
        <rect x="104" y="88" width="44" height="6" rx="3" fill="#E2EFF9" />
        <path d="M-14 122h218l-10 14H-4z" fill="#2E3192" />
        <rect x="70" y="124" width="50" height="5" rx="2.500" fill="#1F2266" opacity="0.5" />
      </g>
      {/* libros */}
      <g transform="translate(18 176)">
        <rect x="0" y="22" width="120" height="16" rx="3" fill="#2E3192" />
        <rect x="8" y="24" width="104" height="3" fill="#fff" opacity="0.35" />
        <rect x="6" y="6" width="108" height="16" rx="3" fill="#29ABE2" />
        <rect x="14" y="8" width="92" height="3" fill="#fff" opacity="0.4" />
        <rect x="0" y="-9" width="100" height="15" rx="3" fill="#1F2266" />
        <rect x="8" y="-7" width="84" height="3" fill="#fff" opacity="0.3" />
      </g>
      {/* birrete */}
      <g transform="translate(284 130)">
        <path d="M60 4L8 26l52 22 52-22z" fill="#1F2266" />
        <path d="M30 38v18c0 8 14 14 30 14s30-6 30-14V38l-30 12z" fill="#2E3192" />
        <path d="M112 26v26" stroke="#FFC93C" strokeWidth="3" strokeLinecap="round" />
        <circle cx="112" cy="56" r="4.500" fill="#FFC93C" />
      </g>
      {/* lápices */}
      <g transform="translate(300 118) rotate(8)">
        <rect x="0" y="0" width="9" height="44" rx="3" fill="#29ABE2" />
        <rect x="12" y="6" width="9" height="38" rx="3" fill="#FFC93C" />
        <rect x="24" y="2" width="9" height="42" rx="3" fill="#6C63D8" />
      </g>
      {/* planta */}
      <g transform="translate(40 108)">
        <path d="M30 70c-4-22-22-30-24-46 12 0 24 10 24 46z" fill="#3DBE83" />
        <path d="M32 70c2-26 16-38 30-44-2 18-10 34-30 44z" fill="#2FA46F" />
        <path d="M31 70c0-22-2-40 6-58 8 16 6 38-6 58z" fill="#4FD39A" />
        <path d="M10 68h44l-5 26H15z" fill="#F4F6FB" />
        <path d="M10 68h44l-1 6H11z" fill="#DDE3EE" />
      </g>
      {/* destellos */}
      <g fill="#fff" opacity="0.9">
        <path d="M70 40l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
        <path d="M380 150l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
      </g>
    </svg>
  );
}

/** Lista de verificación y brújula (CTA "¿No sabes qué aprender?"). */
export function IlustracionRuta({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 150" className={className} role="img" aria-label="Lista de verificación y brújula" xmlns="http://www.w3.org/2000/svg">
      <circle cx="205" cy="80" r="46" fill="#D4EBFA" />
      <circle cx="40" cy="120" r="22" fill="#CDEFE0" />
      <circle cx="244" cy="22" r="6" fill="#B9C2F5" />
      <g transform="translate(40 12)">
        <rect width="124" height="124" rx="16" fill="#fff" stroke="#DCE3F0" strokeWidth="2" />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(14 ${16 + i * 34})`}>
            <rect width="26" height="26" rx="7" fill={i === 0 ? '#2E7DF0' : i === 1 ? '#38B6EF' : '#7FD0F5'} />
            <path d="M7 13l5 5 9-10" stroke="#fff" strokeWidth="3.500" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="36" y="4" width="58" height="7" rx="3.500" fill="#C9D4E8" />
            <rect x="36" y="16" width="38" height="6" rx="3" fill="#E1E8F4" />
          </g>
        ))}
      </g>
      <g transform="translate(176 52)">
        <circle cx="32" cy="32" r="32" fill="#2E3192" />
        <circle cx="32" cy="32" r="25" fill="#fff" />
        <path d="M32 11l8 21-8 4-8-4z" fill="#29ABE2" />
        <path d="M32 53l-8-21 8-4 8 4z" fill="#1F2266" />
        <circle cx="32" cy="32" r="3.500" fill="#FFC93C" />
        <rect x="26" y="-6" width="12" height="9" rx="3" fill="#2E3192" />
      </g>
      <g fill="#29ABE2" opacity="0.8">
        <path d="M18 28l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
      </g>
    </svg>
  );
}

type TonoVacio = 'azul' | 'verde' | 'violeta' | 'ambar' | 'rosa';

const TONOS: Record<TonoVacio, { fondo: string; icono: string; aro: string }> = {
  azul: { fondo: '#E8F4FD', icono: '#29ABE2', aro: '#CBE8F9' },
  verde: { fondo: '#E7F7EF', icono: '#27A66B', aro: '#C5EBD8' },
  violeta: { fondo: '#EEEDFC', icono: '#5B54D6', aro: '#D6D3F7' },
  ambar: { fondo: '#FFF4DD', icono: '#E49B0F', aro: '#FBE4AE' },
  rosa: { fondo: '#FDEAF0', icono: '#E0457B', aro: '#F8CCDA' },
};

/** Medallón decorativo para los mensajes de "aún no hay contenido". */
export function MedallonVacio({ children, tono = 'azul' }: { children: React.ReactNode; tono?: TonoVacio }) {
  const t = TONOS[tono];
  return (
    <div className="relative w-[72px] h-[72px] shrink-0" aria-hidden="true">
      <div className="absolute inset-0 rounded-full" style={{ background: t.aro, opacity: 0.55 }} />
      <div className="absolute inset-[7px] rounded-full flex items-center justify-center" style={{ background: t.fondo, color: t.icono }}>
        {children}
      </div>
      <span className="absolute -top-0.5 right-1 w-2.5 h-2.5 rounded-full" style={{ background: t.icono, opacity: 0.55 }} />
      <span className="absolute bottom-1 -left-1 w-2 h-2 rounded-full" style={{ background: t.icono, opacity: 0.35 }} />
    </div>
  );
}
