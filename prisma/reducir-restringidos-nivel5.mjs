import { PrismaClient } from '@prisma/client';
import readline from 'readline';
import { planificar, simularYVerificar } from './lib-reducir-restringidos.mjs';

const prisma = new PrismaClient();

// ============================================================
// Reducción de los espacios restringidos de 6 a 5 niveles, y
// Socio / Socio Fundador → Asociado (pedido por el cliente el 3 dic 2026).
//
// SIN ARGUMENTOS = SIMULACIÓN: solo lee la base y muestra qué haría.
//                  No modifica NADA.
// CON --aplicar  = ejecuta el plan en UNA sola transacción (si algo falla,
//                  no se cambia nada) y pide escribir APLICAR para confirmar.
//
// Qué hace:
//  1) Las personas reales del nivel 6 pasan al nivel 5 con toda su gente
//     debajo: si el espacio de arriba está libre, suben directo; si no, se
//     les asigna el espacio libre más cercano del nivel 5.
//  2) Los demás espacios del nivel 6 (sin persona) se eliminan y quedan
//     libres para Afiliados (igual que se hizo con el nivel 8).
//  3) Las invitaciones pendientes del nivel 6 se cancelan (se listan).
//  4) Todos los Socios / Socios Fundadores pasan a Asociado.
//
// ANTES de aplicar: node prisma/exportar-base-completa.mjs
// USO: node prisma/reducir-restringidos-nivel5.mjs            (simulación)
//      node prisma/reducir-restringidos-nivel5.mjs --aplicar  (aplica)
// ============================================================

const APLICAR = process.argv.includes('--aplicar');

async function leerSnapshot() {
  const [usuarios, slots, hijosAlterna, invitados, regBenef, regOrigen, notifs] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true, nombre: true, apellido: true, correo: true, rol: true, suscripcion: true, status: true,
        reservado: true, padreRedId: true, ladoEnPadre: true, creadoEn: true,
      },
    }),
    prisma.slotRestringido.findMany({
      include: { preregistros: { select: { id: true, nombre: true, correo: true, confirmado: true } } },
    }),
    prisma.user.groupBy({ by: ['padreAlternaId'], where: { padreAlternaId: { not: null } }, _count: { _all: true } }),
    prisma.user.groupBy({ by: ['invitadoPorId'], where: { invitadoPorId: { not: null } }, _count: { _all: true } }),
    prisma.regaliaRedAlterna.groupBy({ by: ['beneficiarioId'], _count: { _all: true } }),
    prisma.regaliaRedAlterna.groupBy({ by: ['origenId'], _count: { _all: true } }),
    prisma.notificacionUsuario.groupBy({ by: ['destinatarioId'], _count: { _all: true } }),
  ]);
  const anclas = new Map();
  const sumar = (filas, campo) => {
    for (const f of filas) if (f[campo]) anclas.set(f[campo], (anclas.get(f[campo]) ?? 0) + f._count._all);
  };
  sumar(hijosAlterna, 'padreAlternaId');
  sumar(invitados, 'invitadoPorId');
  sumar(regBenef, 'beneficiarioId');
  sumar(regOrigen, 'origenId');
  sumar(notifs, 'destinatarioId');
  return {
    users: usuarios.map((u) => ({ ...u, anclas: anclas.get(u.id) ?? 0 })),
    slots: slots.map((s) => ({
      id: s.id, nivel: s.nivel, posicion: s.posicion, status: s.status, inviteLink: s.inviteLink, usuarioId: s.usuarioId,
      preregistros: s.preregistros,
    })),
  };
}

function imprimirInforme(informe) {
  console.log('\n== 1) SOCIOS Y SOCIOS FUNDADORES → ASOCIADO ==');
  if (!informe.conversiones.length) console.log('Nadie por convertir.');
  informe.conversiones.forEach((c) => console.log(' •', c));

  console.log('\n== 2) PERSONAS DEL NIVEL 6 QUE PASAN AL NIVEL 5 ==');
  if (!informe.movimientos.length) console.log('Nadie por mover.');
  informe.movimientos.forEach((m) =>
    console.log(` • ${m.persona}: ${m.desde} → ${m.hacia} (${m.tipo}). Personas reales debajo que se mueven con ella: ${m.personasDebajo}`)
  );

  console.log('\n== 3) INVITACIONES PENDIENTES QUE SE CANCELAN ==');
  if (!informe.cancelaciones.length) console.log('Ninguna.');
  informe.cancelaciones.forEach((c) => console.log(' •', c));

  console.log('\n== 4) ESPACIOS DEL NIVEL 6 ==');
  console.log(` • Espacios de nivel 6 que se eliminan (quedan libres para Afiliados): ${informe.slotsNivel6Eliminados}`);
  console.log(` • Espacios reservados (sin persona) que se borran: ${informe.placeholdersLiberados}`);

  console.log('\n== REQUIEREN REVISIÓN MANUAL ==');
  if (!informe.manuales.length) console.log('Ninguno.');
  informe.manuales.forEach((m) => console.log(' ⚠️ ', m));
}

function preguntar(texto) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((res) => rl.question(texto, (r) => { rl.close(); res(r); }));
}

async function ejecutar(tx, o) {
  switch (o.op) {
    case 'updateUser': return tx.user.update({ where: { id: o.id }, data: o.data });
    case 'deleteUser': return tx.user.delete({ where: { id: o.id } });
    case 'updateSlot': return tx.slotRestringido.update({ where: { id: o.id }, data: o.data });
    case 'deleteSlot': return tx.slotRestringido.delete({ where: { id: o.id } });
    case 'updatePreregistro': return tx.preregistro.update({ where: { id: o.id }, data: o.data });
    case 'deletePreregistros': return tx.preregistro.deleteMany({ where: { slotRestringidoId: o.slotId } });
    default: throw new Error(`Operación desconocida: ${o.op}`);
  }
}

async function main() {
  console.log(APLICAR ? '== REDUCIR RESTRINGIDOS A 5 NIVELES — MODO APLICAR ==' : '== REDUCIR RESTRINGIDOS A 5 NIVELES — SIMULACIÓN (no modifica nada) ==');
  const snapshot = await leerSnapshot();
  const { ops, informe } = planificar(snapshot);
  imprimirInforme(informe);

  const sim = simularYVerificar(snapshot, ops);
  console.log('\n== VERIFICACIÓN INTERNA (se simula todo en memoria antes de tocar la base) ==');
  if (sim.problemas.length) {
    console.log('❌ Se encontraron problemas, NO se debe aplicar:');
    sim.problemas.forEach((p) => console.log(' -', p));
    process.exitCode = 1;
    return;
  }
  console.log(`✅ Sin problemas. Operaciones planeadas: ${ops.length}. Espacios de nivel 6 que quedarían: ${sim.quedan6}.`);

  if (!APLICAR) {
    console.log('\n(Simulación terminada. No se modificó nada. Para aplicar: node prisma/reducir-restringidos-nivel5.mjs --aplicar)');
    return;
  }
  if (informe.manuales.length) {
    console.log('\nHay casos que requieren revisión manual (arriba). Se aplicará todo lo demás y esos casos quedarán como están.');
  }
  const r = await preguntar('\n⚠️  Esto modifica la Red General y NO se puede deshacer fácilmente.\n¿Hiciste el respaldo (exportar-base-completa)? Escribe APLICAR para continuar: ');
  if (r.trim() !== 'APLICAR') {
    console.log('Cancelado. No se modificó nada.');
    return;
  }
  await prisma.$transaction(
    async (tx) => {
      for (const o of ops) await ejecutar(tx, o);
    },
    { timeout: 300000, maxWait: 30000 }
  );
  console.log(`\n✅ Listo. Se aplicaron ${ops.length} operaciones en una sola transacción.`);
  console.log('Corre otra vez node prisma/diagnostico-red.mjs para ver cómo quedó.');
}

main()
  .catch((e) => {
    console.error('Error (la transacción se revirtió, no se cambió nada):', e.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
