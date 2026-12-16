import { useEffect, useState } from 'react';
import { ProductoService } from '../../services/producto.service';
import type { CostoProducto } from '../../services/producto.service';

interface Props {
  idProducto: number;
}

export default function CostoProductoCell({ idProducto }: Props) {
  const [costo, setCosto] = useState<CostoProducto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setCosto(null);
    ProductoService.getCosto(idProducto)
      .then(c => { if (!cancelled) setCosto(c); })
      .catch(() => { if (!cancelled) setCosto(null); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [idProducto]);

  if (loading) return <span className="text-gray-300 text-xs">…</span>;
  if (!costo) return <span className="text-red-700 text-xs">No se pudo consultar</span>;

  if (costo.faltaCotizacionBlue) return <span className="text-amber-800 text-xs">Costo incompleto · Sin cotización blue</span>;
  const fmt = (n: number) =>
    n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <span
      className="text-gray-800 text-sm tabular-nums"
      title={costo.esParcial ? (costo.insumosSinPrecio.length ? `Sin precio: ${costo.insumosSinPrecio.join(', ')}` : 'La fórmula no tiene insumos.') : undefined}
    >
      {costo.esParcial || costo.costoPorPaquete == null ? 'Costo incompleto' : `ARS ${fmt(costo.costoPorPaquete)}`}
      {costo.cotizacionBlue && !costo.cotizacionBlue.esDeHoy && <span className="block text-xs text-amber-800">Cotización anterior</span>}
    </span>
  );
}
