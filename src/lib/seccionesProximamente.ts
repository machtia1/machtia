/**
 * Secciones del menú que todavía no tienen contenido definido. Todas usan la
 * misma pantalla "Próximamente" (ProximamenteGenerico). Cuando el cliente
 * defina el contenido de una sección, se reemplaza su página por la real.
 */
export interface SeccionProximamente {
  titulo: string;
  /** Texto breve de qué va a ofrecer la sección. */
  descripcion: string;
  /** Sección padre, para mostrar "Sección › Subsección". */
  padre?: string;
}

export const SECCIONES_PROXIMAMENTE: Record<string, SeccionProximamente> = {
  // Biblioteca Digital
  'recursos-nativos': { titulo: 'Recursos Nativos', padre: 'Biblioteca Digital', descripcion: 'Material descargable y de consulta creado por Machtia.' },
  'recursos-externos': { titulo: 'Recursos Externos', padre: 'Biblioteca Digital', descripcion: 'Una selección de recursos de terceros recomendados por Machtia.' },
  // Eventos Especiales
  'seminarios-online': { titulo: 'Seminarios Online', padre: 'Eventos Especiales', descripcion: 'Sesiones en línea con especialistas, con calendario y registro.' },
  masterclass: { titulo: 'Masterclass', padre: 'Eventos Especiales', descripcion: 'Clases magistrales con invitados de primer nivel.' },
  'cursos-presenciales': { titulo: 'Cursos Presenciales', padre: 'Eventos Especiales', descripcion: 'Cursos en sede, con fechas, cupo y registro.' },
  // Emprendimientos
  'negocios-comunidad': { titulo: 'Negocios de la Comunidad', padre: 'Emprendimientos', descripcion: 'Aquí conocerás los negocios de nuestra comunidad. Todos podrán verlos; solo las cuentas Plus y Profesional podrán publicar los suyos.' },
  'servicios-comunidad': { titulo: 'Servicios de la Comunidad', padre: 'Emprendimientos', descripcion: 'Aquí encontrarás los servicios que ofrecen los miembros de la comunidad. Todos podrán verlos; solo las cuentas Plus y Profesional podrán publicar los suyos.' },
  'bolsa-trabajo': { titulo: 'Bolsa de Trabajo', padre: 'Emprendimientos', descripcion: 'Vacantes y oportunidades laborales de la comunidad. Todos podrán verlas; solo las cuentas Plus y Profesional podrán publicar.' },
  // Educación Profesional
  primaria: { titulo: 'Primaria', padre: 'Educación Profesional', descripcion: 'Programas académicos de nivel primaria.' },
  secundaria: { titulo: 'Secundaria', padre: 'Educación Profesional', descripcion: 'Programas académicos de nivel secundaria.' },
  preparatoria: { titulo: 'Preparatoria', padre: 'Educación Profesional', descripcion: 'Programas académicos de nivel preparatoria.' },
  licenciaturas: { titulo: 'Licenciaturas', padre: 'Educación Profesional', descripcion: 'Programas de licenciatura.' },
  // Secciones sueltas
  'sep-conocer': { titulo: 'SEP-CONOCER', descripcion: 'Certificación de competencias laborales con respaldo oficial.' },
  'machtia-supportme': { titulo: 'Machtia SupportMe', descripcion: 'Un espacio de apoyo y acompañamiento para la comunidad.' },
  romi: { titulo: 'Romi®', descripcion: 'Tu asistente inteligente dentro de Machtia.' },
  'promociones-alianzas': { titulo: 'Promociones y Alianzas', descripcion: 'Descuentos y beneficios de nuestros aliados comerciales.' },
  sorteos: { titulo: 'Sorteos', descripcion: 'Participa en los sorteos de la comunidad.' },
  'fundacion-machtia': { titulo: 'Fundación Machtia®', descripcion: 'Nuestra labor social y cómo puedes sumarte.' },
  // Anteriores (se conservan por si alguien tiene guardado un enlace)
  'biblioteca-digital': { titulo: 'Biblioteca Digital', descripcion: 'Recursos nativos y externos para tu aprendizaje.' },
  'universidad-machtia': { titulo: 'Educación Profesional', descripcion: 'Primaria, Secundaria, Preparatoria y Licenciaturas.' },
  'eventos-especiales': { titulo: 'Eventos Especiales', descripcion: 'Seminarios online, masterclass y cursos presenciales.' },
  'servicios-digitales': { titulo: 'Servicios Digitales', descripcion: 'Servicios digitales para tu negocio.' },
  'negocios-alianzas': { titulo: 'Promociones y Alianzas', descripcion: 'Descuentos y beneficios de nuestros aliados comerciales.' },
  emprendimientos: { titulo: 'Emprendimientos', descripcion: 'Negocios, servicios y bolsa de trabajo de la comunidad.' },
};
