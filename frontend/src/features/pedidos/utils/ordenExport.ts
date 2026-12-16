import type { Pedido, AporteOrden, EstimacionOrden } from '../types/pedido.types';
import type { Producto } from '../../productos/types/producto.types';
import { productoParaOrden, descripcionComposicion } from './productoOrden';
import { computeInsumosRequeridos } from './insumos.utils';

export const COMPOSICION_ACTUAL = 'Composición actual al emitir. Requerimientos estimados; no representan consumo real ni una copia histórica de la receta.';
export const ESTADO_LABELS: Record<string, string> = {
  Creado: 'Creado', EnElaboración: 'En elaboración',
  ElaboradoYDepositadoEnFábrica: 'Finalizado', Cancelado: 'Cancelado',
};
export const formatOrdenNumber = (value: number | null | undefined) =>
  value != null && Number.isFinite(value) ? value.toLocaleString('es-AR', { maximumFractionDigits: 4 }) : 'No disponible';
export const formatOrdenDate = (value: string | Date) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'No disponible' : date.toLocaleString('es-AR', {
    timeZone: 'America/Argentina/Cordoba', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  });
};

export const formatCantidadOrden = (gramos: number) =>
  `${gramos.toLocaleString('es-AR', { maximumFractionDigits: 6 })} g / ${(gramos / 1000).toLocaleString('es-AR', { maximumFractionDigits: 9 })} kg`;

export const formatCostoOrden = (valor?: number | null) =>
  valor == null ? 'Sin dato' : 'ARS ' + valor.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 4 });

export function referenciaOrden(aporte?: AporteOrden) {
  if (!aporte) return 'Sin captura histórica';
  const r = aporte.referencia;
  if (!r) return 'Sin referencia';
  const conversion = r.moneda === 'USD' && aporte.precioArsPorKg != null ? ` · ${formatCostoOrden(aporte.precioArsPorKg)}/kg` : '';
  return `${r.proveedor.nombre} · ${r.moneda} ${formatOrdenNumber(r.precioPorKg)}/kg${conversion} · ${formatOrdenDate(r.fechaDesde)}`;
}

export function resumenOrden(estimacion?: EstimacionOrden | null) {
  if (!estimacion) return 'Orden sin captura histórica de costos. No se aplican precios actuales.';
  const { totalArs, blue } = estimacion;
  const total = totalArs == null ? 'Total incompleto' : formatCostoOrden(totalArs);
  const cotizacion = blue
    ? ` Blue venta DolarHoy: ${formatCostoOrden(blue.ventaArsPorUsd)} por USD · ${formatOrdenDate(blue.publicadaEn)}${blue.esDeHoy ? '' : ' (cotización de un día anterior)'}.`
    : estimacion.detalle.some(d => d.referencia?.moneda === 'USD') ? ' Cotización blue no disponible.' : '';
  return `Materias primas · ${total}. Estimación para la cantidad planificada. No representa el costo real del lote.${cotizacion}`;
}

export function buildOrdenExport(pedido: Pedido, producto: Producto | null | undefined) {
  const productoRegistrado = productoParaOrden(pedido, producto);
  const formula = productoRegistrado?.formula;
  const insumos = computeInsumosRequeridos(pedido, productoRegistrado);
  const nutrientes = formula ? [
    ['Energía', formula.kcaloriasPorPorcion, 'kcal'], ['Energía', formula.kjPorPorcion, 'kJ'],
    ['Proteínas', formula.proteinasPorPorcion, 'g'], ['Carbohidratos', formula.carbohidratosPorPorcion, 'g'],
    ['Grasas totales', formula.grasaTotalPorPorcion, 'g'], ['Grasas saturadas', formula.grasaSaturadaPorPorcion, 'g'],
    ['Grasas trans', formula.grasaTransPorPorcion, 'g'], ['Fibra', formula.fibraPorPorcion, 'g'],
    ['Sodio (unidad registrada)', formula.sodioPorPorcion, 'g'],
    ['Otros (dato registrado)', formula.otrosPorPorcion, 'g'],
  ].map(([label, value, unit]) => ({ label: String(label), value: typeof value === 'number' && Number.isFinite(value) ? `${formatOrdenNumber(value)} ${unit}` : 'No disponible' })) : [];
  const faltantes = !formula || insumos.length === 0 || !Number.isFinite(formula.porcion) || formula.porcion <= 0;
  const finalizacion = [...(pedido.cambios ?? [])].reverse().find(c => c.estado?.nombre === 'ElaboradoYDepositadoEnFábrica');
  return {
    resumen: resumenOrden(pedido.estimacion),
    formula, insumos, nutrientes, producto: productoRegistrado,
    descripcionComposicion: descripcionComposicion(pedido),
    advertencia: faltantes ? 'Composición incompleta o no disponible. No usar este informe como receta de elaboración sin verificar la fórmula.' : null,
    estado: ESTADO_LABELS[pedido.cambioActual?.estado?.nombre ?? ''] ?? pedido.cambioActual?.estado?.nombre ?? 'No disponible',
    elaborador: finalizacion?.responsable ?? null,
    depositador: finalizacion?.depositador ?? null,
  };
}
