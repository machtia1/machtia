# Entrega 4 — Cursos con precio, Cursos Especiales, panel del profesor y menú nuevo (3 dic 2026)

## Migración
`20261203000000_cursos_especiales_precio` (solo agrega columnas/tablas; los cursos existentes quedan como PLATAFORMA + ACTIVO).
Antes: `node prisma/exportar-base-completa.mjs`. Después: `npx prisma migrate deploy`.

## Cursos
- Modalidad (se elige al crear, ya no cambia): Plataforma o Especial.
- Estado: Activo (necesita video en cada módulo) o Próximamente (no necesita material ni módulos).
- Publicar exige portada PNG 1920×1080 (máx 5 MB; validada en el navegador y en el servidor), título y duración total.
- Tráiler opcional (MP4, hasta 200 MB).
- Precio: plataforma opcional (solo lo ve la cuenta "Usuario", el dueño y el admin); especial obligatorio (>0), siempre visible. Moneda USD en `src/lib/preciosCursos.ts` (MONEDA_CURSOS).
- Cambio rápido de precio desde Mis Cursos (PATCH /api/profesor/cursos/[id]/precio).
- Pestañas del profesor: Plataforma / Especiales × Activos / Próximamente.

## Acceso
`src/lib/accesoCursos.ts`: Próximamente = nadie entra (solo dueño/admin); Especial = requiere CompraCurso PAGADO (o ser dueño/admin). Sin acceso no se entregan las URL de video ni se puede inscribir/completar/examinar.
Compra: botón "Comprar" deshabilitado ("Pago disponible próximamente"). Cuando llegue la API de la pasarela: crear la compra en /api/cursos/[id]/comprar y llamar `registrarCompraPagada()` (src/lib/compras.ts) al confirmar el pago.

## Menú / interfaz
- Menú nuevo (Mi Oficina solo Plus/Profesional/Asociado/Asistente/Profesor/Admin); barra superior: Tienda Online y Panel de Ventas (Plus/Profesional/Admin).
- Tipo de cuenta derivado (src/lib/tipoCuenta.ts): Básica/Plus→Plus, Negocios→Profesional, sin suscripción→Usuario. Se sustituye en la Entrega D.
- Profesor: misma interfaz que el Afiliado sin Red ni invitaciones; sus herramientas están en "Panel del Profesor" (/home/panel-profesor).
- Secciones sin contenido: pantalla "Próximamente" uniforme (src/lib/seccionesProximamente.ts).
- Se conservaron "Mi Red", "Publicidad" y la etiqueta "Especiales" del carrusel de Cursos (no se pidió quitarlas).

## Pruebas
tsc 0 errores · 67 pruebas de lógica de servidor · 112 + 294 pruebas visuales (Playwright, escritorio y celular).

---
# Entrega 5 (parcial) — Red: tope de alcance 12 y restringidos (3 dic 2026)

Hecho y listo para desplegar (sin migración):
- "Mi Red 2x15" → "Mi Red 2x12": cada cuenta ve/gana hasta el nivel 12 (src/lib/redConfig.ts). La Red General no tiene tope: se quitó el límite de 15 niveles al insertar gente.
- Socio Fundador ya no es opción al registrar un espacio restringido (solo Asociado o Administrativo/Operativo).
- Panel de admin: el texto de niveles restringidos se calcula con los datos.

Script de simulación (NO se aplica solo): `node prisma/reducir-restringidos-nivel5.mjs`
- Sin argumentos solo lee y muestra el plan (nivel 6 → 5, 18 Socios Fundadores → Asociado, invitaciones del nivel 6 que se cancelan).
- `--aplicar` ejecuta en una transacción y pide escribir APLICAR. Hacer respaldo antes.
- Pruebas: 37 comprobaciones con datos que imitan la red real (estructura conservada, sin choques de posición, idempotente).
- `node prisma/diagnostico-red.mjs` muestra cómo está la red (solo lectura).
