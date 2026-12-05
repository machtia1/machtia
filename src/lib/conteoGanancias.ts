/**
 * Interruptor MAESTRO del conteo de ganancias.
 *
 *   true  = el conteo está PAUSADO: no se genera ninguna ganancia nueva
 *           (ni regalías por invitación ni pagos simulados de espacios
 *           restringidos), aunque se registren o aprueben personas.
 *   false = el conteo funciona según las reglas de cada red.
 *
 * Pausado a pedido del cliente el 5 dic 2026, mientras se hacen pruebas con
 * mucha gente, y hasta nuevo aviso. Lo que ya está registrado NO se toca y las
 * personas siguen viendo sus ganancias anteriores. Cualquier motor de ganancias
 * nuevo (por ejemplo el de la Red General) debe revisar este valor antes de
 * guardar algo.
 */
export const CONTEO_GANANCIAS_PAUSADO = true;
