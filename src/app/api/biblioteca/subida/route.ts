import { NextResponse } from 'next/server';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { MAX_PORTADA_RECURSO_BYTES, MAX_RECURSO_BYTES, COMPARTIR_ACTIVO } from '@/lib/biblioteca';
import { sesionBiblioteca } from '@/lib/bibliotecaServidor';

/**
 * Subida directa de archivos de la Biblioteca (a Vercel Blob, directo desde el
 * navegador). Recurso: cualquier tipo de archivo hasta 1 GB. Portada: imagen.
 * Solo Proveedor/Administrador suben recursos; "compartir" queda apagado.
 */
export async function POST(request: Request) {
  const cuerpo = (await request.json()) as HandleUploadBody;
  try {
    const respuesta = await handleUpload({
      body: cuerpo,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const sesion = sesionBiblioteca();
        if (!sesion) throw new Error('No autorizado');
        let tipo = 'recurso';
        try {
          tipo = JSON.parse(clientPayload ?? '{}').tipo ?? 'recurso';
        } catch {
          /* tipo por defecto */
        }
        const puedeSubir = sesion.rol === 'PROVEEDOR' || sesion.rol === 'ADMINISTRADOR';
        if (tipo === 'compartir') {
          if (!COMPARTIR_ACTIVO) throw new Error('Compartir archivos aún no está habilitado.');
        } else if (!puedeSubir) {
          throw new Error('No autorizado');
        }
        if (!pathname.startsWith(`biblioteca/${sesion.userId}/`)) throw new Error('Ruta no permitida');

        if (tipo === 'portada') {
          return {
            allowedContentTypes: ['image/jpeg', 'image/png', 'image/webp'],
            maximumSizeInBytes: MAX_PORTADA_RECURSO_BYTES,
            addRandomSuffix: true,
          };
        }
        // Recurso o archivo compartido: cualquier tipo, hasta 1 GB.
        return { maximumSizeInBytes: MAX_RECURSO_BYTES, addRandomSuffix: true };
      },
      onUploadCompleted: async () => {
        /* la URL se guarda al guardar el recurso */
      },
    });
    return NextResponse.json(respuesta);
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
