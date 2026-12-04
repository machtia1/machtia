/**
 * Configuración de la Red General (árbol binario). Confirmado por el
 * cliente el 3 dic 2026:
 *  - La Red General NO tiene tope: puede haber gente en el nivel 16, 17…
 *  - Lo único que tiene tope es el ALCANCE de cada cuenta (Plus o
 *    Profesional): ve y gana hasta el nivel 12 (antes 15) → "Mi Red 2x12".
 */
export const NIVELES_ALCANCE_RED = 12;

/** Nombre corto con el que se muestra la red de cada cuenta. */
export const NOMBRE_RED_USUARIO = `Mi Red 2x${NIVELES_ALCANCE_RED}`;

/**
 * Límite técnico (no de negocio) de la búsqueda de lugar libre al insertar
 * a alguien, solo para que el recorrido nunca pueda ciclarse. Muy por
 * encima de cualquier profundidad real.
 */
export const NIVELES_MAX_BUSQUEDA_INSERCION = 1000;
