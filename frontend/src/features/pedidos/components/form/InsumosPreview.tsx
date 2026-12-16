import { useEffect, useState } from 'react';
import type { Producto } from '../../../productos/types/producto.types';
import type { EstimacionOrden } from '../../types/pedido.types';
import { PedidoService } from '../../services/pedido.service';
import { insumosEstimados } from '../../utils/insumos.utils';
import InsumosRequeridosTable from '../detail/InsumosRequeridosTable';

interface Props {
  selected?: Producto | null;
  gramos?: number | null;
  error?: string;
}

export default function InsumosPreview({ selected, gramos, error }: Props) {
  const id = selected?.idProducto;
  const cantidad = Number(gramos?.toFixed(4));
  const [resultado, setResultado] = useState<{ id: number; cantidad: number; estimacion: EstimacionOrden | null }>();
  useEffect(() => {
    if (!id || !(cantidad > 0)) return;
    let vigente = true;
    const timer = setTimeout(async () => {
      const estimacion = await PedidoService.estimar(id, cantidad).catch(() => null);
      if (vigente) setResultado({ id, cantidad, estimacion });
    }, 250);
    return () => { vigente = false; clearTimeout(timer); };
  }, [id, cantidad]);

  if (error) return <p className="text-sm text-red-700">{error}</p>;
  if (!id || !(cantidad > 0)) return <p className="text-sm text-gray-500">Elegí un producto y una cantidad para estimar los insumos.</p>;
  if (resultado?.id !== id || resultado.cantidad !== cantidad) return <p role="status">Calculando insumos…</p>;
  if (!resultado.estimacion) return <p role="alert" className="text-sm text-amber-900">No se pudo consultar la estimación. Verificá el detalle al crear la orden.</p>;
  return <>
    <InsumosRequeridosTable insumos={insumosEstimados(resultado.estimacion)} estimacion={resultado.estimacion} />
    <p className="mt-2 text-xs text-gray-600">Vista previa. Al crear la orden se guardarán los precios vigentes en ese momento.</p>
  </>;
}
