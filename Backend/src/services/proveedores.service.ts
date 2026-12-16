import { cotizacionParaPrecios, presentarPrecio } from './cotizacionBlue';
import { prisma } from '../lib/prisma';

export class ProveedoresService {
  async list() {
    return prisma.proveedor.findMany({
      where: { activo: true },
      orderBy: { nombre: 'asc' },
    });
  }

  async detail(id: number) {
    if (!Number.isInteger(id) || id <= 0) throw new Error('Proveedor inválido');
    const proveedor = await prisma.proveedor.findUnique({
      where: { id },
      include: {
        precios: {
          include: { insumo: { select: { id: true, nombre: true, activo: true } } },
          orderBy: [{ activo: 'desc' }, { fechaDesde: 'desc' }, { id: 'desc' }],
        },
      },
    });
    if (!proveedor) throw new Error('Proveedor no encontrado');
    const blue = await cotizacionParaPrecios(proveedor.precios);
    return { ...proveedor, precios: proveedor.precios.map(p => presentarPrecio(p, blue)) };
  }

  async create(data: {
    nombre: string;
    telefono?: string;
    email?: string;
    cuit?: string;
    razonSocial?: string;
  }) {
    if (!data.nombre?.trim()) throw new Error('El nombre del proveedor es obligatorio');
    const ficha = {
        nombre: data.nombre.trim(),
        telefono: data.telefono?.trim() || null,
        email: data.email?.trim() || null,
        cuit: data.cuit?.trim() || null,
        razonSocial: data.razonSocial?.trim() || null,
    };
    return prisma.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(464703, hashtext(${ficha.nombre}))`;
      const existente = await tx.proveedor.findFirst({ where: { ...ficha, activo: true } });
      return existente ?? tx.proveedor.create({ data: ficha });
    });
  }

  async update(
    id: number,
    data: {
      nombre?: string;
      telefono?: string | null;
      email?: string | null;
      cuit?: string | null;
      razonSocial?: string | null;
    }
  ) {
    const existing = await prisma.proveedor.findUnique({ where: { id } });
    if (!existing || !existing.activo) throw new Error('Proveedor no encontrado');
    if (data.nombre !== undefined && !data.nombre.trim()) throw new Error('El nombre no puede estar vacío');
    return prisma.proveedor.update({
      where: { id },
      data: {
        ...(data.nombre !== undefined && { nombre: data.nombre.trim() }),
        ...(data.telefono !== undefined && { telefono: data.telefono?.trim() || null }),
        ...(data.email !== undefined && { email: data.email?.trim() || null }),
        ...(data.cuit !== undefined && { cuit: data.cuit?.trim() || null }),
        ...(data.razonSocial !== undefined && { razonSocial: data.razonSocial?.trim() || null }),
      },
    });
  }

  async remove(id: number) {
    return prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT "id" FROM "PROVEEDOR" WHERE "id" = ${id} FOR UPDATE`;
      const existing = await tx.proveedor.findUnique({
        where: { id },
        include: { precios: { where: { activo: true }, take: 1 } },
      });
      if (!existing?.activo) throw new Error('Proveedor no encontrado');
      if (existing.precios.length > 0) {
        throw new Error('Primero cerrá los precios vigentes de este proveedor en Precios de insumos.');
      }
      return tx.proveedor.update({ where: { id }, data: { activo: false } });
    });
  }
}
