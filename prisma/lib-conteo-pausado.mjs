// Protección para los scripts manuales que GUARDAN ganancias.
// Si el conteo está pausado (src/lib/conteoGanancias.ts), se niegan a correr,
// salvo que se agregue --forzar a propósito.
import { readFileSync } from 'node:fs';

export function exigirConteoActivo() {
  let pausado = true; // ante la duda, se considera pausado
  try {
    const ruta = new URL('../src/lib/conteoGanancias.ts', import.meta.url);
    const m = readFileSync(ruta, 'utf8').match(/CONTEO_GANANCIAS_PAUSADO\s*=\s*(true|false)/);
    if (m) pausado = m[1] === 'true';
  } catch {
    /* si no se puede leer, se queda pausado */
  }
  if (pausado && !process.argv.includes('--forzar')) {
    console.log('⛔ El conteo de ganancias está PAUSADO (src/lib/conteoGanancias.ts).');
    console.log('   Este script guardaría ganancias, así que no se ejecutó. Para correrlo de todos modos: agrega --forzar.');
    process.exit(0);
  }
}
