# Pausa del conteo de ganancias + archivo de pagos y ganancias (5 dic 2026)

## 1) Conteo de ganancias PAUSADO hasta nuevo aviso
Pedido del cliente: se harán pruebas con mucha gente y no debe sumar nada.
- Interruptor maestro: `src/lib/conteoGanancias.ts` → `CONTEO_GANANCIAS_PAUSADO = true`.
- Con `true` no se guarda ninguna ganancia nueva (ni regalías por invitación ni pago simulado de
  espacios restringidos), aunque se registren o aprueben personas. Lo ya guardado no se toca.
- Aparte, la Red Alterna ya está cerrada desde el 30 nov 2026, 10 PM (y el motor de la Red General
  todavía no existe). El interruptor es la garantía extra.
- Los scripts manuales que guardan ganancias (`backfill-red-alterna`, `regenerar-regalias-red-alterna`,
  `simular-primer-invitado-restringidos`) se niegan a correr mientras esté la pausa, salvo `--forzar`.
- Para reanudar el conteo cuando el cliente lo pida: cambiar `true` por `false`.
- Para confirmar que en Vercel no hay una variable que reabra la campaña (solo lectura):
  `node prisma/verificar-estado-red-alterna.mjs`

## 2) Archivo del Administrador: datos de pago + ganancias
- Botón "Descargar pagos y ganancias (CSV)" en Admin → Datos bancarios.
- Ahora salen TODOS los usuarios reales (sin espacios reservados), tengan o no datos de pago capturados.
- Columnas: nombre, correo, rol, suscripción, estado, si capturó datos de pago, banco, wallet,
  total ganado (MXN), número de regalías, nivel 1 a 5, y cuánto de lo ganado es pago simulado.
- Las ganancias son solo las de la Red Alterna (la Red General aún no calcula nada).
- Solo Administrador; cada descarga queda registrada en los logs. Nombre: pagos-y-ganancias-AAAA-MM-DD.csv.
- Si los datos de pago de alguien no se pueden descifrar, esa fila dice "No se pudo leer" y el archivo sigue.

Archivos: src/lib/conteoGanancias.ts, src/lib/redAlterna.ts, src/lib/exportarPagosGanancias.ts,
src/app/api/admin/datos-bancarios/exportar/route.ts, src/components/AdminDatosBancarios.tsx,
prisma/lib-conteo-pausado.mjs y los 3 scripts manuales.
