# Cambio de nombre visible: "Club Machtia" → "Machtia" — 23 nov 2026

Solicitud del cliente: que en los textos aparezca solo "Machtia".

**Cambiado (solo textos visibles, sin migración):** aviso de datos bancarios; login (subtítulo y encabezado); Dashboard; Mis Logros; Cursos y Talleres ("Cursos Machtia", "Talleres Machtia"); correos de confirmación de registro y de creación de contraseña (asunto y cuerpo); certificado (título de pestaña, leyenda y texto de emisión); nombre del invitador en la invitación restringida; nombre del remitente por defecto de los correos; textos alternativos de logos; nombre del archivo de descarga de publicidad.

**No cambiado a propósito:** nombre del repositorio y carpetas, correos internos `@interno.clubmachtia` y enlaces de datos guardados (`clubmachtia.com/...`), comentarios de código, README y seeds.

**Pendientes a revisar:**
- Si en Vercel existe la variable `BREVO_REMITENTE_NOMBRE`, esa tiene prioridad sobre el valor por defecto; ajustarla a "Machtia" si dice "Club Machtia".
- Las imágenes de logo (`public/brand`) no se tocaron; si alguna dice "Club" dentro de la imagen, se necesita el archivo nuevo.
- Las pantallas de invitación mencionan "clubmachtia.com" en el texto de error; el dominio real es machtiaeducacion.com. Confirmar con el cliente cuál mostrar.
