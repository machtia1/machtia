-- CreateEnum
CREATE TYPE "ModalidadCurso" AS ENUM ('PLATAFORMA', 'ESPECIAL');

-- CreateEnum
CREATE TYPE "EstadoCurso" AS ENUM ('ACTIVO', 'PROXIMAMENTE');

-- CreateEnum
CREATE TYPE "EstadoCompra" AS ENUM ('PENDIENTE', 'PAGADO', 'REEMBOLSADO');

-- AlterTable
ALTER TABLE "Curso" ADD COLUMN     "modalidad" "ModalidadCurso" NOT NULL DEFAULT 'PLATAFORMA',
ADD COLUMN     "estadoCurso" "EstadoCurso" NOT NULL DEFAULT 'ACTIVO',
ADD COLUMN     "precio" DECIMAL(10,2),
ADD COLUMN     "trailerUrl" TEXT;

-- CreateTable
CREATE TABLE "CompraCurso" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "cursoId" TEXT NOT NULL,
    "monto" DECIMAL(10,2) NOT NULL,
    "moneda" TEXT NOT NULL DEFAULT 'USD',
    "estado" "EstadoCompra" NOT NULL DEFAULT 'PENDIENTE',
    "referenciaPago" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pagadaEn" TIMESTAMP(3),

    CONSTRAINT "CompraCurso_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CompraCurso_cursoId_idx" ON "CompraCurso"("cursoId");

-- CreateIndex
CREATE UNIQUE INDEX "CompraCurso_usuarioId_cursoId_key" ON "CompraCurso"("usuarioId", "cursoId");

-- CreateIndex
CREATE INDEX "Curso_modalidad_activo_idx" ON "Curso"("modalidad", "activo");

-- AddForeignKey
ALTER TABLE "CompraCurso" ADD CONSTRAINT "CompraCurso_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompraCurso" ADD CONSTRAINT "CompraCurso_cursoId_fkey" FOREIGN KEY ("cursoId") REFERENCES "Curso"("id") ON DELETE CASCADE ON UPDATE CASCADE;
