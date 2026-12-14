# Página informativa en la raíz (14 dic 2026)

- machtiaeducacion.com/ ahora muestra la página informativa "Machtia® | Aprende y gana" (HTML estático en public/landing/machtia.html, servido en "/" mediante un rewrite en next.config.mjs).
- El inicio de sesión pasó a machtiaeducacion.com/login (src/app/login/page.tsx).
- Botones "Iniciar sesión" e "Ir al portal de Machtia®" → /login. "Crear Cuenta" deshabilitado. "Elegir Básico/Plus" conserva su mensaje. Biblioteca digital en "Próximamente".
- Las imágenes se sacaron del HTML (de 3.2 MB a ~18 KB + imágenes en public/landing/img, fotos en WebP) para que cargue rápido en celular. Se agregaron título, descripción, favicon y vista previa para compartir.
- Todas las redirecciones que mandaban a "/" por falta de sesión, cierre de sesión, registro completo y restablecer contraseña ahora mandan a /login. El logo del login regresa a la página informativa.
- La promoción ($299 / $399) termina el jueves 17 dic 2026, 11:59 p. m. (centro de México); la página cambia sola a los precios normales ($899 / $1,199) y oculta el reloj.
- No hay cambios de base de datos: no se requiere migración.
- Para editar la página en el futuro: public/landing/machtia.html.
