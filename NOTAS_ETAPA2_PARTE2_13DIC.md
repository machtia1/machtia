# Etapa 2 · Parte 2 — Visualización de Cursos (13 dic 2026)

## Qué incluye
- Estructura: Curso con tráiler → 2-12 Clases → 2-4 Lecciones (5-15 min, duración leída del video; se bloquea fuera de rango). Curso/Taller Rápido: 2-6 Lecciones, 10-40 min, sin Clases (solo Cursos y Talleres).
- Preguntas (las elige el Profesor): entre Lecciones (≤2), por Clase (≤8), al final (≤30) o ninguna. Obligatorias para avanzar. Hasta 6 opciones, hasta 2 correctas (acierta con una o con ambas). Puntos por pregunta (promedio ponderado).
- Política: mostrar respuestas, o hasta 3 intentos; al agotarlos: avanzar / repetir Lección / repetir Clase (al final del curso siempre termina).
- Pantalla: tráiler, Ver temario, Descargar (guarda en "Mis descargas"), Clases con "Iniciar clase", preguntas dentro del reproductor.
- Modo Estudiante / Modo Monitor (elegido al iniciar; cambiar reinicia, con aviso). Misma Constancia, sin calificación impresa.
- Lección vista solo al llegar al final del video, sin adelantar (se puede retroceder).
- Tarjetas muestran Clases reales. "Mis descargas" en Cursos, Talleres y Especiales.
- Cursos de Profesores con estructura anterior: archivados (inscripciones, avance y constancias se conservan); el Profesor los vuelve a subir.

## Migración 20261213000000_clases_modos_descargas
Antes: `node prisma/exportar-base-completa.mjs`. Después: `npx prisma migrate deploy` y `npx prisma generate`.
