-- CreateEnum
CREATE TYPE "TipoRecurso" AS ENUM ('EBOOK', 'AUDIOLIBRO', 'PLANTILLA', 'INFOGRAFIA', 'SOFTWARE', 'APLICACION');

-- AlterEnum
ALTER TYPE "Rol" ADD VALUE 'PROVEEDOR';

-- CreateTable
CREATE TABLE "RecursoDigital" (
    "id" TEXT NOT NULL,
    "proveedorId" TEXT NOT NULL,
    "tipo" "TipoRecurso" NOT NULL,
    "formato" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL DEFAULT '',
    "portadaUrl" TEXT,
    "trailerUrl" TEXT,
    "sistemaOperativo" TEXT,
    "dispositivo" TEXT,
    "licencia" TEXT,
    "requerimientos" TEXT,
    "desarrollador" TEXT,
    "soporteTexto" TEXT,
    "soporteCorreo" TEXT,
    "soporteChatUrl" TEXT,
    "gratis" BOOLEAN NOT NULL DEFAULT true,
    "precio" DECIMAL(10,2),
    "vigenciaTexto" TEXT,
    "archivoUrl" TEXT,
    "archivoNombre" TEXT,
    "archivoTamano" INTEGER NOT NULL DEFAULT 0,
    "destacado" BOOLEAN NOT NULL DEFAULT false,
    "activo" BOOLEAN NOT NULL DEFAULT false,
    "borrador" BOOLEAN NOT NULL DEFAULT true,
    "ocultoPorAdmin" BOOLEAN NOT NULL DEFAULT false,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecursoDigital_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecursoGuardado" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "recursoId" TEXT NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecursoGuardado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecursoObtenido" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "recursoId" TEXT NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecursoObtenido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArchivoCompartido" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL DEFAULT '',
    "archivoUrl" TEXT NOT NULL,
    "archivoNombre" TEXT NOT NULL,
    "archivoTamano" INTEGER NOT NULL DEFAULT 0,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ArchivoCompartido_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RecursoDigital_activo_tipo_idx" ON "RecursoDigital"("activo", "tipo");

-- CreateIndex
CREATE INDEX "RecursoDigital_proveedorId_idx" ON "RecursoDigital"("proveedorId");

-- CreateIndex
CREATE INDEX "RecursoGuardado_usuarioId_idx" ON "RecursoGuardado"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "RecursoGuardado_usuarioId_recursoId_key" ON "RecursoGuardado"("usuarioId", "recursoId");

-- CreateIndex
CREATE INDEX "RecursoObtenido_usuarioId_idx" ON "RecursoObtenido"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "RecursoObtenido_usuarioId_recursoId_key" ON "RecursoObtenido"("usuarioId", "recursoId");

-- CreateIndex
CREATE INDEX "ArchivoCompartido_usuarioId_idx" ON "ArchivoCompartido"("usuarioId");

-- AddForeignKey
ALTER TABLE "RecursoDigital" ADD CONSTRAINT "RecursoDigital_proveedorId_fkey" FOREIGN KEY ("proveedorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecursoGuardado" ADD CONSTRAINT "RecursoGuardado_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecursoGuardado" ADD CONSTRAINT "RecursoGuardado_recursoId_fkey" FOREIGN KEY ("recursoId") REFERENCES "RecursoDigital"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecursoObtenido" ADD CONSTRAINT "RecursoObtenido_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecursoObtenido" ADD CONSTRAINT "RecursoObtenido_recursoId_fkey" FOREIGN KEY ("recursoId") REFERENCES "RecursoDigital"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArchivoCompartido" ADD CONSTRAINT "ArchivoCompartido_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

