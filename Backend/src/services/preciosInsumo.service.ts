import type { Prisma } from '@prisma/client';
import { cotizacionParaPrecios, presentarPrecio } from './cotizacionBlue';
import { prisma } from '../lib/prisma';

export type NuevoPrecio = {
  idProveedor: number;
  precioPorKg: number;
  moneda?: string;
  observacion?: string;
  esReferencia?: boolean;
};

async function bloquearInsumo(tx: Prisma.TransactionClient, id: number, permitirInactivo = false) {
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error('Insumo inválido');
  const [insumo] = await tx.$queryRaw<{ activo: boolean }[]>`SELECT "activo" FROM "INSUMOS" WHERE "id" = ${id} FOR UPDATE`;
  if (!insumo || (!permitirInactivo && !insumo.activo)) throw new Error('Insumo no encontrado');
}

async function quitarReferencia(tx: Prisma.TransactionClient, idInsumo: number) {
  await tx.precioInsumo.updateMany({
    where: { idInsumo, esReferencia: true },
    data: { esReferencia: false },
  });
}

export async function guardarPrecio(tx: Prisma.TransactionClient, idInsumo: number, data: NuevoPrecio) {
  const { moneda = 'ARS', idProveedor, precioPorKg, esReferencia = false } = data;
  if (moneda !== 'ARS' && moneda !== 'USD') throw new Error('Moneda inválida');
  if (typeof esReferencia !== 'boolean') throw new Error('Referencia inválida');
  if (!Number.isFinite(precioPorKg) || precioPorKg <= 0) throw new Error('El precio debe ser mayor a 0');
  if (!Number.isSafeInteger(idProveedor) || idProveedor <= 0) throw new Error('Proveedor inválido');

  await bloquearInsumo(tx, idInsumo);
  const proveedor = await tx.$queryRaw<{ id: number }[]>`SELECT "id" FROM "PROVEEDOR" WHERE "id" = ${idProveedor} AND "activo" FOR SHARE`;
  if (!proveedor.length) throw new Error('Proveedor no encontrado');

  const referencia = await tx.precioInsumo.findFirst({ where: { idInsumo, esReferencia: true } });
  if (!referencia && !esReferencia) throw new Error('Marcá el primer precio como referencia para calcular costos.');

  const ahora = new Date();
  await tx.precioInsumo.updateMany({
    where: { idInsumo, idProveedor, activo: true },
    data: { activo: false, esReferencia: false, fechaHasta: ahora },
  });
  if (esReferencia && referencia && referencia.idProveedor !== idProveedor) await quitarReferencia(tx, idInsumo);

  return tx.precioInsumo.create({
    data: {
      idInsumo, idProveedor, precioPorKg, moneda,
      observacion: data.observacion?.trim() || null,
      activo: true, fechaDesde: ahora,
      esReferencia: esReferencia || referencia?.idProveedor === idProveedor,
    },
    include: { proveedor: true },
  });
}

export class PreciosInsumoService {
  async listByInsumo(idInsumo?: number) {
    if (idInsumo !== undefined && !await prisma.insumo.findUnique({ where: { id: idInsumo } })) {
      throw new Error('Insumo no encontrado');
    }
    const precios = await prisma.precioInsumo.findMany({
      where: { idInsumo },
      include: { proveedor: true, insumo: { select: { id: true, nombre: true, activo: true } } },
      orderBy: [{ activo: 'desc' }, { fechaDesde: 'desc' }, { id: 'desc' }],
    });
    const blue = await cotizacionParaPrecios(precios);
    return precios.map(p => presentarPrecio(p, blue));
  }

  async setNuevoPrecio(idInsumo: number, data: NuevoPrecio) {
    return prisma.$transaction(tx => guardarPrecio(tx, idInsumo, data));
  }

  async modificarVigente(idInsumo: number, id: number, accion: 'referencia' | 'cerrar') {
    return prisma.$transaction(async tx => {
      await bloquearInsumo(tx, idInsumo, true);
      const precio = await tx.precioInsumo.findFirst({ where: { id, idInsumo, activo: true } });
      if (!precio) throw new Error('El precio ya no está vigente para este insumo.');
      if (accion === 'cerrar') {
        if (precio.esReferencia && await tx.precioInsumo.findFirst({ where: { idInsumo, activo: true, NOT: { id } } })) {
          throw new Error('Elegí otra referencia antes de cerrar este precio.');
        }
        return tx.precioInsumo.update({ where: { id }, data: { activo: false, esReferencia: false, fechaHasta: new Date() } });
      }
      await quitarReferencia(tx, idInsumo);
      return tx.precioInsumo.update({ where: { id }, data: { esReferencia: true } });
    });
  }

  async deletePrecio(_idInsumo: number, _precioId: number) {
    throw new Error('El historial de precios se conserva. Cargá un nuevo precio para reemplazar el vigente.');
  }
}
