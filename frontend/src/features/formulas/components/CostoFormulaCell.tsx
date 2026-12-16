import { useEffect, useState } from 'react';
import { FormulaService } from '../services/formula.service';
type Costo = Awaited<ReturnType<typeof FormulaService.getCosto>>;
export default function CostoFormulaCell({ idFormula }: { idFormula: number }) {
  const [costo, setCosto] = useState<Costo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setLoading(true); setCosto(null); setError(false);
    FormulaService.getCosto(idFormula)
      .then(value => { if (!cancelled) setCosto(value); })
      .catch(() => { if (!cancelled) setError(true); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [idFormula]);
  if (loading) return <span className="text-gray-500 text-xs">Calculando…</span>;
  if (error || !costo) return <span className="text-red-700 text-xs">No se pudo consultar</span>;
  if (costo.faltaCotizacionBlue) return <span className="text-amber-800 text-xs">Costo incompleto · Sin cotización blue</span>;
  if (costo.esParcial || costo.costoPorPorcion == null) return <span className="text-amber-800 text-xs" title={costo.insumosSinPrecio.length ? `Sin precio en ARS disponible: ${costo.insumosSinPrecio.join(', ')}` : 'La fórmula no tiene insumos.'}>Costo incompleto</span>;
  return <span className="tabular-nums text-sm">
    ARS {costo.costoPorPorcion.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
    {costo.cotizacionBlue && !costo.cotizacionBlue.esDeHoy && <span className="block text-xs text-amber-800">Cotización anterior</span>}
  </span>;
}
