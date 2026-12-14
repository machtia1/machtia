// Carga 6 recursos de ejemplo (los de las imágenes del cliente) en la Biblioteca Digital.
// Uso, después de aplicar la migración:  node prisma/seed-biblioteca.mjs
// Es seguro repetirlo: no duplica los recursos de ejemplo. Después el Administrador
// puede ocultarlos o borrarlos desde "Proveedores" / "Recursos de la Biblioteca".
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const EJEMPLOS = [
  { tipo: 'EBOOK', formato: 'PDF', titulo: 'Finanzas personales para todos', portada: 'finanzas', precio: 149, destacado: true,
    descripcion: 'Guía práctica para ordenar tus ingresos, ahorrar y empezar a invertir paso a paso, con ejercicios y ejemplos reales.' },
  { tipo: 'AUDIOLIBRO', formato: '4 h', titulo: 'Hábitos que perduran', portada: 'habitos', precio: 199, destacado: true,
    descripcion: 'Audiolibro de 4 horas para construir hábitos sencillos y sostenibles que cambian tu rutina diaria.' },
  { tipo: 'PLANTILLA', formato: 'Excel', titulo: 'Control de gastos mensual', portada: 'gastos', precio: 89,
    descripcion: 'Plantilla de Excel con fórmulas listas para registrar tus gastos, ver gráficas y comparar mes con mes.' },
  { tipo: 'INFOGRAFIA', formato: 'PDF', titulo: 'Marketing digital en 1 página', portada: 'marketing', precio: 49,
    descripcion: 'Infografía descargable con el resumen del embudo de ventas, canales y métricas clave.' },
  { tipo: 'SOFTWARE', formato: 'Windows 11', titulo: 'Gestor de inventario', portada: 'inventario', precio: 499, vigenciaTexto: 'por 12 meses',
    sistemaOperativo: 'Windows 11', dispositivo: 'Computadora', licencia: 'Anual · 1 equipo', archivoTamano: 245 * 1024 * 1024,
    requerimientos: 'Windows 11 de 64 bits · 4 GB de RAM · 500 MB de espacio libre · Conexión a internet para activar la licencia.',
    desarrollador: 'Teocalli Dev', soporteTexto: 'Soporte por 12 meses', soporteCorreo: 'soporte@ejemplo.com',
    descripcion: 'Programa para controlar entradas, salidas y existencias de tu negocio con reportes listos para imprimir.' },
  { tipo: 'APLICACION', formato: 'Android', titulo: 'Agenda de estudio', portada: 'agenda', precio: 99, vigenciaTexto: 'pago único',
    sistemaOperativo: 'Android 10 o superior', dispositivo: 'Celular o tableta', licencia: 'Permanente · 1 dispositivo', archivoTamano: 38 * 1024 * 1024,
    descripcion: 'Aplicación para organizar tus materias, tareas y exámenes con recordatorios.' },
];

const dueno = await prisma.user.findFirst({ where: { rol: 'ADMINISTRADOR' }, orderBy: { id: 'asc' }, select: { id: true } });
if (!dueno) {
  console.error('No hay ninguna cuenta de Administrador para asignar los recursos de ejemplo.');
  process.exit(1);
}

let creados = 0;
for (const e of EJEMPLOS) {
  const portadaUrl = `/biblioteca-demo/${e.portada}.svg`;
  const ya = await prisma.recursoDigital.findFirst({ where: { portadaUrl }, select: { id: true } });
  if (ya) continue;
  const { portada, precio, ...resto } = e;
  await prisma.recursoDigital.create({
    data: { ...resto, portadaUrl, gratis: false, precio, proveedorId: dueno.id, activo: true, borrador: false },
  });
  creados++;
}
console.log(`Recursos de ejemplo creados: ${creados} (de ${EJEMPLOS.length}).`);
await prisma.$disconnect();
