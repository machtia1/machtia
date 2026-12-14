'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import LoadingLogo from './LoadingLogo';
import AdminTabs from './AdminTabs';
import { etiquetaTipo, formatearPrecioRecurso } from '@/lib/biblioteca';

interface Proveedor {
  id: string;
  nombre: string;
  apellido: string;
  correo: string;
  status: string;
  totalRecursos: number;
}

interface RecursoAdmin {
  id: string;
  titulo: string;
  tipo: string;
  gratis: boolean;
  precio: number | null;
  activo: boolean;
  borrador: boolean;
  ocultoPorAdmin: boolean;
  proveedor: { nombre: string; apellido: string };
}

const input = 'w-full border border-[#D5DAE5] rounded-lg px-3 py-2.5 text-[14px] bg-white';

/** Administrador: crea perfiles de Proveedor y puede ocultar cualquier recurso de la Biblioteca. */
export default function AdminProveedores() {
  const [proveedores, setProveedores] = useState<Proveedor[] | null>(null);
  const [recursos, setRecursos] = useState<RecursoAdmin[] | null>(null);
  const [f, setF] = useState({ nombre: '', apellido: '', correo: '', password: '' });
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const [verPass, setVerPass] = useState(false);
  const [creando, setCreando] = useState(false);

  const cargar = useCallback(async () => {
    const [a, b] = await Promise.all([fetch('/api/admin/proveedores'), fetch('/api/admin/recursos')]);
    setProveedores(a.ok ? (await a.json()).proveedores : []);
    setRecursos(b.ok ? (await b.json()).recursos : []);
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setCreando(true);
    try {
      const res = await fetch('/api/admin/proveedores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(f),
      });
      const d = await res.json();
      if (!res.ok) return setMsg({ ok: false, texto: d.error ?? 'No se pudo crear el perfil.' });
      setMsg({ ok: true, texto: `Perfil creado. Entrégale a ${f.nombre} su correo y contraseña para iniciar sesión.` });
      setF({ nombre: '', apellido: '', correo: '', password: '' });
      cargar();
    } catch {
      setMsg({ ok: false, texto: 'No se pudo crear el perfil. Intenta de nuevo.' });
    } finally {
      setCreando(false);
    }
  }

  async function alternarCuenta(p: Proveedor) {
    await fetch(`/api/admin/proveedores/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activo: p.status !== 'ACTIVA' }),
    });
    cargar();
  }

  async function alternarOculto(r: RecursoAdmin) {
    await fetch(`/api/admin/recursos/${r.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ oculto: !r.ocultoPorAdmin }),
    });
    cargar();
  }

  if (!proveedores || !recursos) return <LoadingLogo fullScreen label="Cargando..." />;

  return (
    <div className="max-w-3xl mx-auto px-4 pt-5 pb-16">
      <AdminTabs />
      <h1 className="text-[22px] font-extrabold mb-1">Proveedores de la Biblioteca</h1>
      <p className="text-[13.5px] text-[#6B7280] mb-4">
        Los Proveedores suben recursos digitales (en lugar de cursos). Tú creas su perfil; ellos no se registran solos.{' '}
        <Link href="/home/panel-proveedor" className="text-cm-primary font-semibold">Subir un recurso yo mismo →</Link>
      </p>

      <form onSubmit={crear} className="bg-white border border-[#E4E7EE] rounded-2xl p-4 space-y-3 mb-6" noValidate>
        <h2 className="text-[16px] font-extrabold">Crear perfil de Proveedor</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <input aria-label="Nombre" placeholder="Nombre" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} className={input} />
          <input aria-label="Apellido" placeholder="Apellido" value={f.apellido} onChange={(e) => setF({ ...f, apellido: e.target.value })} className={input} />
        </div>
        <input aria-label="Correo" type="email" placeholder="Correo electrónico" value={f.correo} onChange={(e) => setF({ ...f, correo: e.target.value })} className={input} />
        <div className="relative">
          <input
            aria-label="Contraseña"
            type={verPass ? 'text' : 'password'}
            placeholder="Contraseña (mínimo 8 caracteres)"
            value={f.password}
            onChange={(e) => setF({ ...f, password: e.target.value })}
            className={`${input} pr-11`}
            autoComplete="new-password"
          />
          <button type="button" onClick={() => setVerPass((v) => !v)} aria-label={verPass ? 'Ocultar contraseña' : 'Mostrar contraseña'} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280]">
            {verPass ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {msg && (
          <p role="status" className={`text-[13px] font-semibold ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>
            {msg.texto}
          </p>
        )}
        <button type="submit" disabled={creando} className="bg-cm-primary text-white font-semibold text-[14px] rounded-lg px-5 py-2.5 disabled:opacity-60">
          {creando ? 'Creando…' : 'Crear Proveedor'}
        </button>
      </form>

      <h2 className="text-[16px] font-extrabold mb-2">Proveedores ({proveedores.length})</h2>
      {proveedores.length === 0 ? (
        <p data-testid="sin-proveedores" className="text-[14px] text-[#6B7280] mb-6">Aún no hay Proveedores.</p>
      ) : (
        <ul className="space-y-2 mb-6">
          {proveedores.map((p) => (
            <li key={p.id} data-testid="proveedor" className="bg-white border border-[#E4E7EE] rounded-xl p-3 flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[14.5px] font-bold truncate">{p.nombre} {p.apellido}</p>
                <p className="text-[12.5px] text-[#6B7280] truncate">{p.correo} · {p.totalRecursos} recursos</p>
              </div>
              <button type="button" onClick={() => alternarCuenta(p)} className={`text-[12.5px] font-semibold rounded-md px-3 py-1.5 border ${p.status === 'ACTIVA' ? 'text-red-600 border-red-200' : 'text-emerald-700 border-emerald-200'}`}>
                {p.status === 'ACTIVA' ? 'Desactivar' : 'Activar'}
              </button>
            </li>
          ))}
        </ul>
      )}

      <h2 className="text-[16px] font-extrabold mb-2">Recursos de la Biblioteca ({recursos.length})</h2>
      {recursos.length === 0 ? (
        <p className="text-[14px] text-[#6B7280]">Aún no hay recursos.</p>
      ) : (
        <ul className="space-y-2">
          {recursos.map((r) => (
            <li key={r.id} data-testid="recurso-admin" className="bg-white border border-[#E4E7EE] rounded-xl p-3 flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[14.5px] font-bold truncate">{r.titulo}</p>
                <p className="text-[12.5px] text-[#6B7280] truncate">
                  {etiquetaTipo(r.tipo)} · {r.gratis ? 'Gratis' : formatearPrecioRecurso(r.precio)} · {r.proveedor.nombre} {r.proveedor.apellido}
                  {r.borrador ? ' · Borrador' : ''}
                </p>
              </div>
              <button type="button" onClick={() => alternarOculto(r)} className={`text-[12.5px] font-semibold rounded-md px-3 py-1.5 border ${r.ocultoPorAdmin ? 'text-emerald-700 border-emerald-200' : 'text-red-600 border-red-200'}`}>
                {r.ocultoPorAdmin ? 'Mostrar' : 'Ocultar'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
