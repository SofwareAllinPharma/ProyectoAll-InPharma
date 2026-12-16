import type { EstimacionOrden } from '../../types/pedido.types';
import type { InsumoRequerido } from '../../utils/insumos.utils';
import { formatCantidadOrden, formatCostoOrden, referenciaOrden, resumenOrden } from '../../utils/ordenExport';

type Props = { insumos: InsumoRequerido[]; estimacion?: EstimacionOrden | null };

export default function InsumosRequeridosTable({ insumos, estimacion }: Props) {
  const advertencia = estimacion?.totalArs == null || estimacion.blue?.esDeHoy === false;
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <h3 className="text-base font-semibold text-gray-900 mb-3">Insumos requeridos</h3>
      {!insumos.length ? (
        <p className="text-sm text-gray-500">Composición no disponible. Verificá la fórmula antes de elaborar.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-600">
              <tr>
                <th className="p-2 text-left">Insumo y referencia</th>
                <th className="p-2 text-right">Cantidad</th>
                <th className="p-2 text-right">Aporte estimado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {insumos.map(i => (
                <tr key={i.idInsumo} className="hover:bg-gray-50">
                  <td className="p-2 text-gray-900">
                    {i.nombre}
                    {i.aporte && <div className="text-xs text-gray-600">{referenciaOrden(i.aporte)}</div>}
                  </td>
                  <td className="p-2 text-right tabular-nums">{formatCantidadOrden(i.cantidad)}</td>
                  <td className="p-2 text-right font-medium tabular-nums">{formatCostoOrden(i.aporte?.aporteArs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className={`mt-3 rounded-md p-3 text-sm ${advertencia ? 'bg-amber-50 text-amber-900' : 'bg-gray-50 text-gray-800'}`}>
        {resumenOrden(estimacion)}
      </p>
    </section>
  );
}
