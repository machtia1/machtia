/**
 * Interruptor del aviso "SISTEMA BLOQUEADO POR FALTA DE PAGO".
 *
 *   true  = después de iniciar sesión se muestra el aviso rojo y no se puede
 *           tocar nada de la plataforma.
 *   false = todo funciona normal.
 *
 * Solo cubre lo que está después del login (/home/...). La pantalla de inicio
 * de sesión, el registro y las invitaciones siguen funcionando. No toca la base
 * de datos, las regalías, los correos ni ningún dato de nadie.
 */
export const BLOQUEO_POR_FALTA_DE_PAGO = false;
