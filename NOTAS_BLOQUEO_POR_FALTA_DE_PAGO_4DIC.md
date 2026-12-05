# Aviso "SISTEMA BLOQUEADO POR FALTA DE PAGO" (4 dic 2026)

Qué hace
- Después de iniciar sesión (todo /home/...) aparece un aviso rojo a pantalla completa y no se puede tocar nada:
  sin clic, sin toque, sin teclado y sin desplazarse.
- Login, registro, recuperar contraseña e invitaciones siguen funcionando normal.
- No toca la base de datos, regalías, correos ni datos de nadie. Solo congela lo que se ve.

Cómo se apaga (un cambio de una línea)
- Archivo: src/lib/bloqueoPago.ts
- Cambiar `BLOQUEO_POR_FALTA_DE_PAGO = true` por `false`, subir a git (Vercel despliega solo).

Archivos
- src/lib/bloqueoPago.ts (interruptor)
- src/components/BloqueoPago.tsx (aviso)
- src/app/home/layout.tsx (lo aplica solo a lo de después del login)
- El bloqueo anterior de todo el sitio (BLOQUEO_ACTIVO en src/app/layout.tsx) sigue apagado.

Estado 5 dic 2026: DESACTIVADO (BLOQUEO_POR_FALTA_DE_PAGO = false) como favor al cliente.
Si no paga el lunes 7 dic, volver a poner `true`.
