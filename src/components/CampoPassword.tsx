'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  /** Clases del <input>. Se agrega espacio a la derecha para el botón del ojo. */
  inputClassName?: string;
  /** Clases extra del contenedor. */
  wrapperClassName?: string;
  /** Color del icono (clase Tailwind). */
  iconClassName?: string;
};

/**
 * Campo de contraseña con botón "ojo" para ver/ocultar mientras se escribe.
 * Área táctil de 40×40 px (cómodo en celular). Conserva el foco del campo y la
 * posición del cursor al alternar.
 */
export default function CampoPassword({
  inputClassName = '',
  wrapperClassName = '',
  iconClassName = 'text-white/60 hover:text-white',
  ...inputProps
}: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <div className={`relative ${wrapperClassName}`}>
      <input
        {...inputProps}
        type={visible ? 'text' : 'password'}
        className={`${inputClassName} pr-12`}
      />
      <button
        type="button"
        tabIndex={0}
        // Evita que el campo pierda el foco al tocar el ojo.
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-pressed={visible}
        title={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        className={`absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full transition-colors ${iconClassName}`}
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
