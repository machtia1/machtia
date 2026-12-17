import { readFileSync } from 'node:fs';

// Mismo interruptor que usa src/app/layout.tsx (bloqueo.json en la raíz).
function bloqueoActivo() {
  try {
    const url = new URL('./bloqueo.json', import.meta.url);
    return JSON.parse(readFileSync(url, 'utf8')).activo === true;
  } catch {
    return false;
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // La página informativa (HTML estático) vive en la raíz; el inicio de sesión está en /login.
  async rewrites() {
    // Con el bloqueo encendido, la página informativa (y su archivo directo)
    // muestran la misma tarjeta roja que el resto del sitio.
    if (bloqueoActivo()) {
      return {
        beforeFiles: [
          { source: '/', destination: '/bloqueado' },
          { source: '/landing/machtia.html', destination: '/bloqueado' },
        ],
      };
    }
    return {
      beforeFiles: [{ source: '/', destination: '/landing/machtia.html' }],
    };
  },
  async headers() {
    return [
      {
        source: '/landing/img/:archivo*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/landing/machtia.html',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400' }],
      },
    ];
  },
};

export default nextConfig;
