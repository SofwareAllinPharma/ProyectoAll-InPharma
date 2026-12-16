import type { PrecioInsumo, Prisma } from '@prisma/client';
import type { LineaComposicion } from './composicion';
import { precioEnArs, ultimaBlue } from './cotizacionBlue';

type LineaOrden = LineaComposicion & { insumo: { nombre: string } };

type Referencia = Pick<PrecioInsumo, 'id' | 'idInsumo' | 'moneda' | 'precioPorKg' | 'fechaDesde'> & {
  proveedor: { id: number; nombre: string };
};

export function estimarOrden(
  lineas: LineaOrden[],
  gramosOrden: number,
  precios: Referencia[],
  blue: Awaited<ReturnType<typeof ultimaBlue>>,
) {
  const porcion = lineas.reduce((suma, l) => suma + l.cantidadInsumo, 0);
  if (!Number.isFinite(porcion) || porcion <= 0) throw new Error('Porción de orden inválida');
  const referencias = new Map(precios.map(p => [p.idInsumo, p]));
  const detalle = lineas.map(({ idInsumo, cantidadInsumo, insumo }) => {
    const gramos = cantidadInsumo * (gramosOrden / porcion);
    if (!Number.isFinite(gramos) || gramos <= 0) throw new Error('Cantidad de insumo inválida');
    const precio = referencias.get(idInsumo);
    const precioArsPorKg = precioEnArs(precio, blue);
    const aporteArs = precioArsPorKg === null ? null : gramos / 1000 * precioArsPorKg;
    return {
      idInsumo, nombre: insumo.nombre, gramosPorPorcion: cantidadInsumo, gramos, precioArsPorKg, aporteArs,
      referencia: precio ? {
        id: precio.id, proveedor: precio.proveedor, moneda: precio.moneda,
        precioPorKg: precio.precioPorKg, fechaDesde: precio.fechaDesde.toISOString(),
      } : null,
    };
  });
  const totalArs = detalle.some(d => d.aporteArs === null)
    ? null : detalle.reduce((suma, d) => suma + d.aporteArs!, 0);
  if (totalArs !== null && !Number.isFinite(totalArs)) throw new Error('El costo excede el rango permitido');
  return {
    detalle, totalArs,
    blue: blue ? {
      ventaArsPorUsd: blue.ventaArsPorUsd, publicadaEn: blue.publicadaEn.toISOString(),
      fuente: blue.fuente, esDeHoy: blue.esDeHoy,
    } : null,
  };
}

export async function cotizarOrden(tx: Prisma.TransactionClient, lineas: LineaOrden[], gramos: number) {
  const precios = await tx.precioInsumo.findMany({
    where: { idInsumo: { in: lineas.map(l => l.idInsumo) }, activo: true, esReferencia: true },
    select: {
      id: true, idInsumo: true, moneda: true, precioPorKg: true, fechaDesde: true,
      proveedor: { select: { id: true, nombre: true } },
    },
  });
  const blue = precios.some(p => p.moneda === 'USD') ? await ultimaBlue(tx) : null;
  return estimarOrden(lineas, gramos, precios, blue);
}
