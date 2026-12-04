import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ============================================================
// Diagnóstico de la Red General y los espacios restringidos
// (3 dic 2026). SOLO LEE: no modifica ni borra nada.
//
// Sirve para planear, con datos reales, tres cambios:
//  1) pasar los espacios restringidos a Asociado / Asistente,
//  2) bajar los espacios restringidos del nivel 6 al nivel 5,
//  3) topar el alcance de cada cuenta en el nivel 12.
//
// USO: node prisma/diagnostico-red.mjs
// ============================================================

const fila = (c) => c.map((x) => String(x ?? '-')).join(' | ');

async function main() {
  const slots = await prisma.slotRestringido.findMany({
    orderBy: [{ nivel: 'asc' }, { posicion: 'asc' }],
    include: {
      usuario: {
        select: {
          id: true, nombre: true, apellido: true, rol: true, suscripcion: true,
          status: true, reservado: true, padreRedId: true,
        },
      },
    },
  });

  console.log('== ESPACIOS RESTRINGIDOS POR NIVEL ==');
  const niveles = [...new Set(slots.map((s) => s.nivel))];
  for (const n of niveles) {
    const delNivel = slots.filter((s) => s.nivel === n);
    const cuenta = (e) => delNivel.filter((s) => s.status === e).length;
    console.log(`Nivel ${n}: total ${delNivel.length} | vacíos ${cuenta('VACIO')} | invitados ${cuenta('INVITADO')} | ocupados ${cuenta('OCUPADO')}`);
  }

  console.log('\n== OCUPANTES REALES (rol / suscripción) ==');
  const ocupados = slots.filter((s) => s.usuario && !s.usuario.reservado);
  const porTipo = {};
  for (const s of ocupados) {
    const k = `${s.usuario.rol} / ${s.usuario.suscripcion ?? 'sin suscripción'}`;
    porTipo[k] = (porTipo[k] ?? 0) + 1;
  }
  for (const [k, v] of Object.entries(porTipo)) console.log(`${v} × ${k}`);
  console.log(`Total ocupantes reales en espacios restringidos: ${ocupados.length}`);

  console.log('\n== DETALLE (nivel-posición | nombre | rol | suscripción | estado) ==');
  for (const s of ocupados) {
    const u = s.usuario;
    console.log(fila([`${s.nivel}-${s.posicion}`, `${u.nombre} ${u.apellido}`, u.rol, u.suscripcion, u.status]));
  }

  // ---- Nivel 6: ¿cuáles tienen arriba (nivel 5) un lugar libre?
  console.log('\n== NIVEL 6: ocupantes reales y estado del espacio de arriba (nivel 5) ==');
  const porId = new Map(slots.filter((s) => s.usuarioId).map((s) => [s.usuarioId, s]));
  const nivel6 = ocupados.filter((s) => s.nivel === 6);
  if (nivel6.length === 0) console.log('No hay personas reales en el nivel 6.');
  for (const s of nivel6) {
    const u = s.usuario;
    const padre = u.padreRedId ? porId.get(u.padreRedId) : null;
    const padreUser = padre?.usuario;
    const estadoPadre = !padre
      ? 'sin espacio restringido arriba'
      : padreUser?.reservado
        ? 'LIBRE (reservado sin reclamar)'
        : `ocupado por ${padreUser?.nombre} ${padreUser?.apellido}`;
    console.log(fila([`${s.nivel}-${s.posicion}`, `${u.nombre} ${u.apellido}`, `arriba ${padre ? `${padre.nivel}-${padre.posicion}` : '?'}: ${estadoPadre}`]));
  }

  // ---- Profundidad real del árbol de la Red General
  console.log('\n== PROFUNDIDAD DEL ÁRBOL (Red General) ==');
  const usuarios = await prisma.user.findMany({
    where: { fueraDeRed: false },
    select: { id: true, padreRedId: true, reservado: true },
  });
  const hijos = new Map();
  const raices = [];
  for (const u of usuarios) {
    if (!u.padreRedId) raices.push(u.id);
    else {
      if (!hijos.has(u.padreRedId)) hijos.set(u.padreRedId, []);
      hijos.get(u.padreRedId).push(u.id);
    }
  }
  const real = new Map(usuarios.map((u) => [u.id, !u.reservado]));
  const porNivelReal = {};
  let cola = raices.map((id) => ({ id, nivel: 1 }));
  let maxNivel = 0;
  while (cola.length) {
    const { id, nivel } = cola.shift();
    if (real.get(id)) {
      porNivelReal[nivel] = (porNivelReal[nivel] ?? 0) + 1;
      if (nivel > maxNivel) maxNivel = nivel;
    }
    for (const h of hijos.get(id) ?? []) cola.push({ id: h, nivel: nivel + 1 });
  }
  console.log(`Raíces del árbol: ${raices.length}`);
  console.log(`Nivel más profundo con personas reales: ${maxNivel}`);
  for (const n of Object.keys(porNivelReal).sort((a, b) => a - b)) console.log(`Nivel ${n}: ${porNivelReal[n]} personas reales`);

  console.log('\n== CUENTAS POR ROL / SUSCRIPCIÓN (toda la base, sin reservados) ==');
  const todos = await prisma.user.groupBy({
    by: ['rol', 'suscripcion'],
    where: { reservado: false },
    _count: { _all: true },
  });
  for (const t of todos) console.log(`${t._count._all} × ${t.rol} / ${t.suscripcion ?? 'sin suscripción'}`);

  console.log('\n(Diagnóstico terminado. No se modificó nada.)');
}

main()
  .catch((e) => {
    console.error('Error:', e.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
