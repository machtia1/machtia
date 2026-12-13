# Etapa 1 (observaciones) y Etapa 2 · Parte 1 — 12 dic 2026

## Observaciones de la Etapa 1
1. **Botón "ojo" de contraseña**: nuevo componente `src/components/CampoPassword.tsx` (área táctil 40×40, conserva el foco).
   Aplicado en Registro (contraseña y confirmar) y Restablecer contraseña. En el Inicio de sesión
   (`VantageLogin.tsx`) el botón se agrandó (34 px) y ya no roba el foco.
2. **Volver / Inicio en todas las pantallas**: `src/components/BarraNavegacion.tsx`, montada en `src/app/home/layout.tsx`.
   Aparece en toda pantalla interna salvo el Inicio (/home). "Volver" usa el historial dentro de la plataforma; si se entró
   directo a una pantalla, lleva a la sección padre o al Inicio (nunca saca de la plataforma). Se oculta al imprimir.

## Cursos, Talleres y Cursos Especiales (estructura y estética compartidas)
- `CursosHub.tsx` (Cursos y Talleres) y `CursosEspeciales.tsx` rediseñados con la referencia del cliente:
  buscador, banner con ilustración, "Continúa aprendiendo", "Explora por categoría", recomendados, rutas con avance,
  nuevos (con instructor), clases cortas, próximos eventos en vivo ("Reservar lugar"), avance del mes, próximo logro,
  instructores (cursos y estudiantes) y CTA "Crear mi ruta".
- "Módulos" → **"Clases"** en tarjetas y vistas del alumno.
- Toda sección se muestra siempre; sin contenido aparece un **mensaje decorativo** (`EstadoVacio.tsx`).
- Ilustraciones propias en SVG: `Ilustraciones.tsx`. Iconos/colores de categorías y niveles: `categorias.tsx`.
- Precios (sin cambios de regla): Cursos y Talleres solo los ve la cuenta Usuario; Cursos Especiales los ve todo el mundo.
  Afiliado Básico/Plus, Estudiante, Asociado, Asistente y Profesor NO ven precio en Cursos/Talleres.
- API `/api/cursos/inicio`: ahora también devuelve horas aprendidas por semana, próximo logro académico, avance por ruta,
  estudiantes por instructor, foto del instructor en eventos y clases completadas.
- API `/api/cursos/especiales`: filtro por categoría, nivel, calificación y foto del instructor.

## Profesor
- El formulario del curso ahora pide **Tipo de contenido (Curso / Taller)** y **Nivel**. Un Taller aparece en la sección
  Talleres. Los cursos especiales siempre son "Curso". No requiere migración (los campos ya existían en la base).

## Pendiente (Parte 2 del cliente)
Licencias (precio/vigencia/vencimiento), links distintos para invitar Usuarios/Estudiantes, comisiones 10–100 %,
Red General 8 %, almacenamiento Cloudflare R2 y app Play Store.
