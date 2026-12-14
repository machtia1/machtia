/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // La página informativa (HTML estático) vive en la raíz; el inicio de sesión está en /login.
  async rewrites() {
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
