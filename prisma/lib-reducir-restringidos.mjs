// ============================================================
// Lógica pura (sin base de datos) del cambio del 3 dic 2026:
//   1) los espacios restringidos pasan de 6 niveles a 5;
//   2) Socio / Socio Fundador desaparecen → todos son Asociado.
//
// Aquí solo se PLANEA (lista de operaciones) y se SIMULA en memoria para
// verificar que no se rompe nada. Quien aplica el plan a la base real es
// prisma/reducir-restringidos-nivel5.mjs. Esto permite probar la lógica
// completa sin tocar ningún dato.
// ============================================================

const ancestro = (nivel, pos, k) => Math.ceil(pos / 2 ** (nivel - k));
const nombreDe = (u) => `${u.nombre} ${u.apellido}`.replace(/\s+/g, ' ').trim();

/**
 * snapshot = {
 *   users: [{ id, nombre, apellido, correo, rol, suscripcion, status, reservado,
 *             padreRedId, ladoEnPadre, creadoEn, anclas }],   // anclas = nº de cosas enganchadas (alterna, invitados, regalías, notificaciones)
 *   slots: [{ id, nivel, posicion, status, inviteLink, usuarioId,
 *             preregistros: [{ id, nombre, correo, confirmado }] }],
 * }
 */
export function planificar(snapshot) {
  const users = new Map(snapshot.users.map((u) => [u.id, u]));
  const slots = snapshot.slots;
  const slotPorPos = new Map(slots.map((s) => [`${s.nivel}-${s.posicion}`, s]));
  const hijosRed = (id) => snapshot.users.filter((u) => u.padreRedId === id);

  const ops = [];
  const informe = { movimientos: [], cancelaciones: [], manuales: [], conversiones: [], placeholdersLiberados: 0, slotsNivel6Eliminados: 0 };
  const procesados = new Set(); // ids de slots de nivel 6 ya resueltos
  const reclamados = new Set(); // ids de slots de nivel 5 ya usados como destino

  const nivel6 = slots.filter((s) => s.nivel === 6);
  const hijosSlot = (t) => [slotPorPos.get(`6-${2 * t.posicion - 1}`), slotPorPos.get(`6-${2 * t.posicion}`)].filter(Boolean);

  /** Un placeholder (fila reservada) se puede borrar solo si no tiene NADA enganchado. */
  const placeholderBorrable = (u) =>
    !!u && u.reservado && (u.anclas ?? 0) === 0 && hijosRed(u.id).length === 0;

  /** ¿Se puede usar el espacio T (nivel 5) como destino? `mover` = quien llega (puede ser su hijo). */
  function destinoLibre(t, mover) {
    if (!t || t.nivel !== 5 || t.status !== 'VACIO' || reclamados.has(t.id) || !t.usuarioId) return false;
    const r = users.get(t.usuarioId);
    if (!r || !r.reservado || (r.anclas ?? 0) > 0) return false;
    const hijos = hijosRed(r.id);
    for (const h of hijos) {
      if (mover && h.id === mover.id) continue;
      // cualquier otro hijo debe ser un placeholder de nivel 6 sin nada enganchado
      const sl = nivel6.find((s) => s.usuarioId === h.id);
      if (!sl || !placeholderBorrable(h)) return false;
    }
    return true;
  }

  const reales6 = nivel6
    .filter((s) => s.usuarioId && users.get(s.usuarioId) && !users.get(s.usuarioId).reservado)
    .sort((a, b) => {
      const ua = users.get(a.usuarioId), ub = users.get(b.usuarioId);
      return new Date(ua.creadoEn) - new Date(ub.creadoEn) || (ua.id < ub.id ? -1 : 1);
    });

  for (const old of reales6) {
    const u = users.get(old.usuarioId);
    const padre5 = slotPorPos.get(`5-${Math.ceil(old.posicion / 2)}`);

    let destino = null;
    let sube = false;
    if (destinoLibre(padre5, u)) {
      destino = padre5;
      sube = true;
    } else {
      const candidatos = slots
        .filter((s) => s.nivel === 5 && destinoLibre(s, null))
        // el destino no puede tener hijos reales (esos son de otro movimiento)
        .filter((s) => !hijosRed(s.usuarioId).some((h) => !placeholderBorrable(h)))
        .map((s) => {
          let compartido = 0;
          for (let k = 5; k >= 1; k--) if (ancestro(6, old.posicion, k) === ancestro(5, s.posicion, k)) { compartido = k; break; }
          return { s, compartido };
        })
        .sort((a, b) => b.compartido - a.compartido || a.s.posicion - b.s.posicion);
      if (candidatos.length) destino = candidatos[0].s;
    }

    if (!destino) {
      informe.manuales.push(`${nombreDe(u)} (6-${old.posicion}): no hay ningún espacio libre en el nivel 5. Se deja sin mover.`);
      procesados.add(old.id); // se reporta; su slot de nivel 6 NO se elimina
      old._bloqueado = true;
      continue;
    }

    reclamados.add(destino.id);
    const r = users.get(destino.usuarioId);

    // 1) las preinscripciones de esta persona se mudan a su nuevo espacio
    for (const p of old.preregistros ?? []) ops.push({ op: 'updatePreregistro', id: p.id, data: { slotRestringidoId: destino.id } });
    ops.push({ op: 'deleteSlot', id: old.id });
    procesados.add(old.id);
    informe.slotsNivel6Eliminados++;

    // 2) los placeholders de nivel 6 que cuelgan del destino se eliminan
    for (const h of hijosRed(r.id)) {
      if (h.id === u.id) continue;
      const sl = nivel6.find((s) => s.usuarioId === h.id);
      if (!sl) continue;
      for (const p of sl.preregistros ?? []) informe.cancelaciones.push(`${p.nombre} <${p.correo}> (invitación al espacio 6-${sl.posicion})`);
      ops.push({ op: 'deletePreregistros', slotId: sl.id });
      ops.push({ op: 'deleteSlot', id: sl.id });
      ops.push({ op: 'deleteUser', id: h.id });
      procesados.add(sl.id);
      informe.slotsNivel6Eliminados++;
      informe.placeholdersLiberados++;
    }

    // 3) la persona ocupa el espacio de nivel 5 (con toda su estructura debajo)
    ops.push({ op: 'updateSlot', id: destino.id, data: { usuarioId: null } });
    ops.push({ op: 'updateUser', id: u.id, data: { padreRedId: null, ladoEnPadre: null } });
    ops.push({ op: 'deleteUser', id: r.id });
    ops.push({ op: 'updateUser', id: u.id, data: { padreRedId: r.padreRedId, ladoEnPadre: r.ladoEnPadre } });
    ops.push({ op: 'updateSlot', id: destino.id, data: { usuarioId: u.id, status: 'OCUPADO', inviteLink: null } });
    informe.placeholdersLiberados++;

    informe.movimientos.push({
      persona: nombreDe(u),
      desde: `6-${old.posicion}`,
      hacia: `5-${destino.posicion}`,
      tipo: sube ? 'sube directo (el lugar de arriba estaba libre)' : 'se asigna un lugar libre del nivel 5',
      personasDebajo: contarDescendientes(snapshot.users, u.id),
    });
  }

  // Resto del nivel 6: espacios sin persona real → se liberan para Afiliados.
  for (const s of nivel6) {
    if (procesados.has(s.id)) continue;
    const u = s.usuarioId ? users.get(s.usuarioId) : null;
    if (u && !u.reservado) {
      informe.manuales.push(`${nombreDe(u)} (6-${s.posicion}) sigue en el nivel 6: revisar a mano.`);
      continue;
    }
    if (u && !placeholderBorrable(u)) {
      informe.manuales.push(`Espacio 6-${s.posicion}: tiene datos enganchados (gente debajo, invitados, regalías o notificaciones). No se borra, revisar a mano.`);
      continue;
    }
    for (const p of s.preregistros ?? []) informe.cancelaciones.push(`${p.nombre} <${p.correo}> (invitación al espacio 6-${s.posicion})`);
    ops.push({ op: 'deletePreregistros', slotId: s.id });
    ops.push({ op: 'deleteSlot', id: s.id });
    if (u) {
      ops.push({ op: 'deleteUser', id: u.id });
      informe.placeholdersLiberados++;
    }
    informe.slotsNivel6Eliminados++;
  }

  // Socio y Socio Fundador desaparecen → Asociado
  for (const u of snapshot.users) {
    if (u.reservado) continue;
    if (u.rol === 'SOCIO' || u.suscripcion === 'SOCIO_FUNDADOR') {
      ops.push({ op: 'updateUser', id: u.id, data: { rol: 'USUARIO', suscripcion: 'ASOCIADO' } });
      informe.conversiones.push(`${nombreDe(u)}: ${u.rol} / ${u.suscripcion ?? '-'} → USUARIO / ASOCIADO${u.status !== 'ACTIVA' ? ` (estado: ${u.status})` : ''}`);
    }
  }

  return { ops, informe };
}

/** Cuenta las PERSONAS REALES debajo de `id` (los espacios reservados no cuentan). */
export function contarDescendientes(users, id) {
  let total = 0;
  const cola = [id];
  while (cola.length) {
    const x = cola.shift();
    for (const u of users) {
      if (u.padreRedId !== x) continue;
      if (!u.reservado) total++;
      cola.push(u.id);
    }
  }
  return total;
}

/**
 * Aplica el plan en memoria y revisa que nada se rompa. Devuelve una lista de
 * problemas (vacía = todo bien).
 */
export function simularYVerificar(snapshot, ops) {
  const users = new Map(snapshot.users.map((u) => [u.id, { ...u }]));
  const slots = new Map(snapshot.slots.map((s) => [s.id, { ...s, preregistros: (s.preregistros ?? []).map((p) => ({ ...p })) }]));
  const prereg = new Map();
  for (const s of snapshot.slots) for (const p of s.preregistros ?? []) prereg.set(p.id, { ...p, slotRestringidoId: s.id });
  const problemas = [];

  const unicoPadreLado = () => {
    const vistos = new Set();
    for (const u of users.values()) {
      if (!u.padreRedId) continue;
      const k = `${u.padreRedId}|${u.ladoEnPadre}`;
      if (vistos.has(k)) return k;
      vistos.add(k);
    }
    return null;
  };

  for (const o of ops) {
    if (o.op === 'updateUser') {
      const u = users.get(o.id);
      if (!u) { problemas.push(`updateUser sobre usuario inexistente ${o.id}`); continue; }
      Object.assign(u, o.data);
    } else if (o.op === 'deleteUser') {
      const hijos = [...users.values()].filter((x) => x.padreRedId === o.id);
      if (hijos.length) problemas.push(`Se borra a ${o.id} pero aún tiene ${hijos.length} hijo(s) en el árbol`);
      if ([...slots.values()].some((s) => s.usuarioId === o.id)) problemas.push(`Se borra a ${o.id} pero un espacio aún lo referencia`);
      users.delete(o.id);
    } else if (o.op === 'updateSlot') {
      const s = slots.get(o.id);
      if (!s) { problemas.push(`updateSlot sobre espacio inexistente ${o.id}`); continue; }
      Object.assign(s, o.data);
      if (o.data.usuarioId) {
        const otros = [...slots.values()].filter((x) => x.id !== o.id && x.usuarioId === o.data.usuarioId);
        if (otros.length) problemas.push(`Dos espacios apuntan al mismo usuario ${o.data.usuarioId}`);
      }
    } else if (o.op === 'deleteSlot') {
      const pend = [...prereg.values()].filter((p) => p.slotRestringidoId === o.id);
      if (pend.length) problemas.push(`Se borra el espacio ${o.id} con ${pend.length} preinscripción(es) aún ligada(s)`);
      slots.delete(o.id);
    } else if (o.op === 'updatePreregistro') {
      Object.assign(prereg.get(o.id), o.data);
    } else if (o.op === 'deletePreregistros') {
      for (const [id, p] of prereg) if (p.slotRestringidoId === o.slotId) prereg.delete(id);
    }
    const choque = unicoPadreLado();
    if (choque) problemas.push(`Dos personas en la misma posición del árbol (${choque}) tras ${o.op}`);
  }

  // Invariantes finales
  const antes = snapshot.users.filter((u) => !u.reservado);
  for (const u of antes) if (!users.has(u.id)) problemas.push(`Se perdió a la persona real ${nombreDe(u)}`);
  for (const u of users.values()) if (u.padreRedId && !users.has(u.padreRedId)) problemas.push(`${nombreDe(u)} apunta a un padre que ya no existe`);
  for (const s of slots.values()) if (s.usuarioId && !users.has(s.usuarioId)) problemas.push(`El espacio ${s.nivel}-${s.posicion} apunta a un usuario inexistente`);
  for (const p of prereg.values()) if (p.slotRestringidoId && !slots.has(p.slotRestringidoId)) problemas.push(`Preinscripción ${p.id} apunta a un espacio inexistente`);
  // La estructura debajo de cada persona real no cambia: quien se mueve se lleva
  // a toda su gente, y las demás personas conservan la suya. (Solo quienes están
  // arriba de alguien que se mudó pueden perder a esa persona, y es lo esperado.)
  const originales = new Map(snapshot.users.map((u) => [u.id, u]));
  const movidos = new Set();
  for (const o of ops) {
    if (o.op !== 'updateUser' || !o.data.padreRedId) continue;
    const orig = originales.get(o.id);
    if (orig && orig.padreRedId !== o.data.padreRedId) movidos.add(o.id);
  }
  const esAncestro = (lista, a, b) => {
    // ¿a es ancestro de b en `lista`?
    const m = new Map(lista.map((u) => [u.id, u]));
    let x = m.get(b);
    for (let i = 0; i < 5000 && x?.padreRedId; i++) {
      if (x.padreRedId === a) return true;
      x = m.get(x.padreRedId);
    }
    return false;
  };
  const despuesLista = [...users.values()];
  for (const u of antes) {
    const ant = contarDescendientes(snapshot.users, u.id);
    const des = contarDescendientes(despuesLista, u.id);
    if (ant === des) continue;
    const afectadoPorMudanza = [...movidos].some((m) => m !== u.id && (esAncestro(snapshot.users, u.id, m) || esAncestro(despuesLista, u.id, m)));
    if (!afectadoPorMudanza) problemas.push(`${nombreDe(u)}: tenía ${ant} personas debajo y ahora ${des}`);
  }
  // Los que se mudaron conservan exactamente a su gente.
  for (const id of movidos) {
    const ant = contarDescendientes(snapshot.users, id);
    const des = contarDescendientes(despuesLista, id);
    if (ant !== des) problemas.push(`${nombreDe(originales.get(id))} se mudó y su gente cambió (${ant} → ${des})`);
  }
  // Total de personas reales en el árbol: no se pierde a nadie.
  if (despuesLista.filter((u) => !u.reservado).length !== antes.length) problemas.push('Cambió el total de personas reales');
  const quedan6 = [...slots.values()].filter((s) => s.nivel === 6).length;
  return { problemas, quedan6, final: { users: [...users.values()], slots: [...slots.values()] } };
}
