import { prisma } from '../lib/prisma';

// Coincidencias exactas: no confundir Farmacia ni otros depósitos con el punto de venta.
export const nombresDeposito = {
  atras: ['Depósito Atrás', 'Fábrica-Atrás'],
  intermedio: ['Depósito Intermedio', 'Intermedio'],
  estanteria: ['Estantería', 'Estanteria'],
};

export async function depositoOperativo(rol: keyof typeof nombresDeposito, db: Pick<typeof prisma, 'deposito'> = prisma) {
  const nombres = nombresDeposito[rol];
  const activos = await db.deposito.findMany({
    where: { estado: true, nombre: { in: nombres } },
    select: { id: true },
  });
  if (activos.length > 1) throw new Error(`Hay más de un depósito activo para ${nombres[0]}. Revisá los nombres antes de continuar.`);
  return activos[0] ?? null;
}
