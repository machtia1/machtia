-- CreateEnum
CREATE TYPE "ModoPreguntas" AS ENUM ('ENTRE_LECCIONES', 'POR_CLASE', 'AL_FINAL', 'SIN_PREGUNTAS');

-- CreateEnum
CREATE TYPE "PoliticaRespuesta" AS ENUM ('MOSTRAR_RESPUESTAS', 'REINTENTOS');

-- CreateEnum
CREATE TYPE "AccionAlAgotar" AS ENUM ('AVANZAR', 'REPETIR_LECCION', 'REPETIR_CLASE');

-- CreateEnum
CREATE TYPE "ModoVisualizacion" AS ENUM ('ESTUDIANTE', 'MONITOR');

-- AlterTable
ALTER TABLE "Curso" ADD COLUMN     "accionAlAgotar" "AccionAlAgotar" NOT NULL DEFAULT 'AVANZAR',
ADD COLUMN     "estructuraAnterior" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "maxIntentos" INTEGER NOT NULL DEFAULT 3,
ADD COLUMN     "modoPreguntas" "ModoPreguntas" NOT NULL DEFAULT 'ENTRE_LECCIONES',
ADD COLUMN     "politicaRespuesta" "PoliticaRespuesta" NOT NULL DEFAULT 'REINTENTOS',
ADD COLUMN     "rapido" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Leccion" ADD COLUMN     "claseId" TEXT,
ADD COLUMN     "duracionSegundos" INTEGER;

-- AlterTable
ALTER TABLE "PreguntaModulo" ADD COLUMN     "claseId" TEXT,
ADD COLUMN     "cursoId" TEXT,
ADD COLUMN     "puntos" INTEGER NOT NULL DEFAULT 1,
ALTER COLUMN "leccionId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "InscripcionCurso" ADD COLUMN     "modo" "ModoVisualizacion";

-- AlterTable
ALTER TABLE "Certificado" ALTER COLUMN "calificacion" DROP NOT NULL;

-- CreateTable
CREATE TABLE "Clase" (
    "id" TEXT NOT NULL,
    "cursoId" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "orden" INTEGER NOT NULL,

    CONSTRAINT "Clase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResultadoBloque" (
    "id" TEXT NOT NULL,
    "inscripcionId" TEXT NOT NULL,
    "bloque" TEXT NOT NULL,
    "mejorNota" INTEGER NOT NULL DEFAULT 0,
    "ultimaNota" INTEGER NOT NULL DEFAULT 0,
    "intentos" INTEGER NOT NULL DEFAULT 0,
    "resuelto" BOOLEAN NOT NULL DEFAULT false,
    "aprobado" BOOLEAN NOT NULL DEFAULT false,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResultadoBloque_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DescargaCurso" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "cursoId" TEXT NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DescargaCurso_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Clase_cursoId_orden_key" ON "Clase"("cursoId", "orden");

-- CreateIndex
CREATE UNIQUE INDEX "ResultadoBloque_inscripcionId_bloque_key" ON "ResultadoBloque"("inscripcionId", "bloque");

-- CreateIndex
CREATE INDEX "DescargaCurso_usuarioId_idx" ON "DescargaCurso"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "DescargaCurso_usuarioId_cursoId_key" ON "DescargaCurso"("usuarioId", "cursoId");

-- CreateIndex
CREATE UNIQUE INDEX "PreguntaModulo_claseId_orden_key" ON "PreguntaModulo"("claseId", "orden");

-- CreateIndex
CREATE UNIQUE INDEX "PreguntaModulo_cursoId_orden_key" ON "PreguntaModulo"("cursoId", "orden");

-- AddForeignKey
ALTER TABLE "Clase" ADD CONSTRAINT "Clase_cursoId_fkey" FOREIGN KEY ("cursoId") REFERENCES "Curso"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Leccion" ADD CONSTRAINT "Leccion_claseId_fkey" FOREIGN KEY ("claseId") REFERENCES "Clase"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreguntaModulo" ADD CONSTRAINT "PreguntaModulo_claseId_fkey" FOREIGN KEY ("claseId") REFERENCES "Clase"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreguntaModulo" ADD CONSTRAINT "PreguntaModulo_cursoId_fkey" FOREIGN KEY ("cursoId") REFERENCES "Curso"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResultadoBloque" ADD CONSTRAINT "ResultadoBloque_inscripcionId_fkey" FOREIGN KEY ("inscripcionId") REFERENCES "InscripcionCurso"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DescargaCurso" ADD CONSTRAINT "DescargaCurso_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DescargaCurso" ADD CONSTRAINT "DescargaCurso_cursoId_fkey" FOREIGN KEY ("cursoId") REFERENCES "Curso"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Datos: los cursos de Profesores creados con la estructura anterior (sin Clases)
-- se ARCHIVAN (no se borra nada: inscripciones, progreso y certificados se conservan).
-- El Profesor los vuelve a subir con la nueva estructura de Clases y Lecciones.
UPDATE "Curso"
SET "estructuraAnterior" = true, "activo" = false, "borrador" = true
WHERE "autorId" IS NOT NULL;

-- Datos: los resultados de exámenes por módulo anteriores pasan al nuevo formato
-- ("L:<leccionId>"), para que los cursos anteriores (sin Clases) conserven lo ya hecho.
INSERT INTO "ResultadoBloque" ("id", "inscripcionId", "bloque", "mejorNota", "ultimaNota", "intentos", "resuelto", "aprobado", "actualizadoEn")
SELECT 'mig_' || r."id", r."inscripcionId", 'L:' || r."leccionId", r."mejorNota", r."ultimaNota", r."intentos",
       true, (r."mejorNota" >= c."calificacionMinima"), CURRENT_TIMESTAMP
FROM "ResultadoModulo" r
JOIN "Leccion" l ON l."id" = r."leccionId"
JOIN "Curso" c ON c."id" = l."cursoId"
ON CONFLICT ("inscripcionId", "bloque") DO NOTHING;

-- Quienes ya cursaban (con avance o constancia) quedan en Modo Estudiante para no perder su camino.
UPDATE "InscripcionCurso" SET "modo" = 'ESTUDIANTE'
WHERE "modo" IS NULL AND ("progreso" > 0 OR "completado" = true);
