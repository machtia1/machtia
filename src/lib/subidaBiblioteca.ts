import { upload } from '@vercel/blob/client';
import { MAX_PORTADA_RECURSO_BYTES, MAX_RECURSO_BYTES } from '@/lib/biblioteca';
import { formatearTamano } from '@/lib/biblioteca';

export type TipoSubidaBiblioteca = 'recurso' | 'portada' | 'compartir';

/** Revisa el archivo antes de subirlo; devuelve un mensaje o null si está bien. */
export function revisarArchivoBiblioteca(file: File, tipo: TipoSubidaBiblioteca): string | null {
  if (tipo === 'portada') {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return 'La portada debe ser una imagen JPG, PNG o WEBP.';
    if (file.size > MAX_PORTADA_RECURSO_BYTES) return `La portada pesa ${formatearTamano(file.size)} y el máximo es 8 MB.`;
    return null;
  }
  if (file.size === 0) return 'El archivo está vacío.';
  if (file.size > MAX_RECURSO_BYTES) return `El archivo pesa ${formatearTamano(file.size)} y el máximo es 1 GB.`;
  return null;
}

/** Subida directa a Vercel Blob (sin pasar por el servidor), con barra de avance. */
export async function subirABiblioteca(
  file: File,
  tipo: TipoSubidaBiblioteca,
  userId: string,
  alProgreso?: (porcentaje: number) => void
): Promise<string> {
  const nombreSeguro = file.name.replace(/[^A-Za-z0-9._-]+/g, '_').slice(-80) || 'archivo';
  const r = await upload(`biblioteca/${userId}/${tipo}/${nombreSeguro}`, file, {
    access: 'public',
    handleUploadUrl: '/api/biblioteca/subida',
    clientPayload: JSON.stringify({ tipo }),
    multipart: file.size > 20 * 1024 * 1024,
    onUploadProgress: (e) => alProgreso?.(Math.round(e.percentage)),
  });
  return r.url;
}
