import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// SOLO LEE. Muestra qué tienen enganchado los espacios de nivel 6 que la
// simulación marcó como "revisar a mano" (3 dic 2026).
// USO: node prisma/inspeccionar-nivel6.mjs

const POSICIONES = [1];
const nom = (u) => (u ? `${u.nombre} ${u.apellido}`.replace(/\s+/g, ' ').trim() : '-');

async function main() {
  for (const pos of POSICIONES) {
    const slot = await prisma.slotRestringido.findFirst({
      where: { nivel: 6, posicion: pos },
      include: { usuario: true, preregistros: true },
    });
    console.log(`\n=== Espacio 6-${pos} ===`);
    if (!slot) { console.log('No existe.'); continue; }
    const u = slot.usuario;
    console.log(`Estado del espacio: ${slot.status} | Reservado: ${u?.reservado} | Link de invitación: ${slot.inviteLink ? 'sí' : 'no'}`);
    console.log(`Preinscripciones ligadas: ${slot.preregistros.length}${slot.preregistros.map((p) => ` [${p.nombre} <${p.correo}> confirmado=${p.confirmado}]`).join('')}`);
    if (!u) continue;

    const [hijosRed, hijosAlterna, invitados, regBenef, regOrigen, notifs] = await Promise.all([
      prisma.user.findMany({ where: { padreRedId: u.id }, select: { id: true, nombre: true, apellido: true, status: true, reservado: true, ladoEnPadre: true } }),
      prisma.user.findMany({ where: { padreAlternaId: u.id }, select: { nombre: true, apellido: true } }),
      prisma.user.findMany({ where: { invitadoPorId: u.id }, select: { nombre: true, apellido: true, status: true } }),
      prisma.regaliaRedAlterna.count({ where: { beneficiarioId: u.id } }),
      prisma.regaliaRedAlterna.count({ where: { origenId: u.id } }),
      prisma.notificacionUsuario.count({ where: { destinatarioId: u.id } }),
    ]);
    console.log(`Gente debajo en la Red General (${hijosRed.length}): ${hijosRed.map((h) => `${nom(h)} [${h.ladoEnPadre}, ${h.status}${h.reservado ? ', reservado' : ''}]`).join('; ') || '-'}`);
    console.log(`Gente debajo en la Red Alterna (${hijosAlterna.length}): ${hijosAlterna.map(nom).join('; ') || '-'}`);
    console.log(`Personas que invitó esta fila (${invitados.length}): ${invitados.map((i) => `${nom(i)} [${i.status}]`).join('; ') || '-'}`);
    console.log(`Regalías ganadas: ${regBenef} | Regalías generadas: ${regOrigen} | Notificaciones: ${notifs}`);
    const detalle = await prisma.regaliaRedAlterna.findMany({
      where: { OR: [{ beneficiarioId: u.id }, { origenId: u.id }] },
      include: { beneficiario: { select: { nombre: true, apellido: true, reservado: true } }, origen: { select: { nombre: true, apellido: true, reservado: true } } },
    });
    for (const r of detalle) {
      console.log(`  Regalía: monto ${r.monto} | nivel ${r.nivel} | ${r.creadoEn.toISOString()} | gana: ${nom(r.beneficiario)}${r.beneficiario.reservado ? ' [reservado]' : ''} | origen: ${nom(r.origen)}${r.origen.reservado ? ' [reservado]' : ''}`);
    }
  }
  console.log('\n(Solo lectura. No se modificó nada.)');
}

main()
  .catch((e) => { console.error('Error:', e.message); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
