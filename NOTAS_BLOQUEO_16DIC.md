# Bloqueo total del sitio (16 dic 2026)

Interruptor ÚNICO: archivo `bloqueo.json` en la raíz.
- `{ "activo": true }`  -> TODO el sitio (informativa "/", /login, /home, registro, invitaciones, cualquier ruta) muestra solo la tarjeta roja "SISTEMA BLOQUEADO POR FALTA DE PAGO".
- `{ "activo": false }` -> todo normal.

Para quitarlo: cambiar a false, `git add -A`, `git commit`, `git push machtia main`. No requiere migración.
No toca base de datos, cálculos, regalías ni correos: solo cambia lo que se ve.
