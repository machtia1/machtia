# Etapa 2 – Biblioteca Digital (13 dic 2026)

## Qué se hizo
- Menú: Biblioteca Digital → "Recursos Nativos" ahora abre la tienda (/home/biblioteca). Logo, encabezados y resto del menú sin cambios.
- Tienda (imagen 1): título, carrito con contador (= recursos comprados/descargados), buscador, filtros (solo gratis y orden), pestañas Todos / Ebooks / Audiolibros / Plantillas (incluye infografías) / Software (incluye aplicaciones), "Destacados" con "Ver todo", tarjetas de 2 por fila con corazón, y barra inferior Guardados / Mis compras / Compartir.
- Detalle (imagen 2): portada, descripción y uso, tráiler, ficha técnica, requerimientos, desarrollador y soporte, barra con precio y "Comprar ahora" (o "Descargar" si es gratis).
- Pago de demostración (imagen 3): se pueden llenar los datos; al pagar solo aparece "Compras directas aún no disponibles". No se cobra, no se guardan datos de tarjeta y no se registra ninguna compra.
- Gratis: se marcan como "Gratis"; al descargar quedan en "Mis compras". Descarga solo con sesión iniciada y con aviso de responsabilidad.
- Corazón → pestaña Guardados.
- Compartir: construido y funcionando, pero APAGADO. Para encenderlo: src/lib/biblioteca.ts → COMPARTIR_ACTIVO = true.
- Nuevo rol PROVEEDOR: el Administrador lo crea en Administración → Proveedores (nombre, apellido, correo, contraseña). El Proveedor tiene su "Panel del Proveedor" para subir recursos (archivo de cualquier tipo, máximo 1 GB, portada, precio o gratis, ficha técnica, soporte; borrador o publicado). No forma parte de la Red.
- El Administrador puede ocultar/mostrar cualquier recurso, activar/desactivar Proveedores, marcar Destacados y subir recursos él mismo.
- Ganancias/comisiones del Proveedor: siguiente parte.

## Base de datos
Migración 20261214000000_biblioteca_digital: valor PROVEEDOR en Rol; tablas RecursoDigital, RecursoGuardado, RecursoObtenido, ArchivoCompartido; enum TipoRecurso.

## Recursos de ejemplo (opcional)
`node prisma/seed-biblioteca.mjs` carga los 6 productos de las imágenes (a nombre del primer Administrador). Se pueden ocultar desde Administración → Proveedores.

## Pendientes / notas
- La subida real de 1 GB no se pudo probar en el entorno de desarrollo; probar en producción con un archivo grande.
- Más adelante conviene mover los archivos pesados a Cloudflare R2.
- Pasarela real (Stripe) y comisiones: pendientes de definición del cliente.
