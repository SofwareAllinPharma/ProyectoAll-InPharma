import { useEffect, useState } from 'react';
import { campo } from './precioForm';
import { ProveedorService } from '../../../proveedores/services/proveedor.service';
import type { Proveedor } from '../../../proveedores/types/proveedor.types';
import ProveedorFormModal from '../../../proveedores/components/ProveedorFormModal';

interface Props {
  proveedorId?: number;
  inicial?: boolean;
  referenciaId?: number;
  onNuevoProveedor: (abierto: boolean) => void;
  creandoProveedor: boolean;
}

export default function PrecioFields({ proveedorId, inicial, referenciaId, onNuevoProveedor, creandoProveedor }: Props) {
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [id, setId] = useState(proveedorId || 0);
  const [error, setError] = useState(false);
  const [creado, setCreado] = useState('');
  const mantiene = !!id && id === referenciaId;

  useEffect(() => {
    let cancelado = false;
    ProveedorService.list()
      .then(lista => { if (!cancelado) setProveedores(actual => [...actual, ...lista.filter(p => !actual.some(a => a.id === p.id))]); })
      .catch(() => { if (!cancelado) setError(true); });
    return () => { cancelado = true; };
  }, []);

  return <>
    <div>
      <div className="flex justify-between gap-3">
        <label htmlFor="precio-proveedor">Proveedor</label>
        <button type="button" className="text-[#5d5448] underline" onClick={() => onNuevoProveedor(true)}>Nuevo proveedor</button>
      </div>
      <select id="precio-proveedor" className={campo} name="idProveedor" required value={id || ''} onChange={e => setId(Number(e.target.value))}>
        <option value="">Seleccioná un proveedor…</option>
        {proveedores.map(p => <option key={p.id} value={p.id}>{p.nombre}{p.cuit && ' · ' + p.cuit}</option>)}
      </select>
      {error && <p role="alert" className="text-red-700">No se pudo cargar la lista de proveedores. Volvé a abrir el formulario.</p>}
      {creado && <p role="status" className="mt-1 text-xs text-green-800">Proveedor {creado} creado. Queda registrado aunque canceles este formulario.</p>}
    </div>
    <label className="block">Precio por kg (USD)
      <input className={campo} type="number" name="precioPorKg" min="0" step="any" required placeholder="0,00"
        onInput={e => e.currentTarget.setCustomValidity(e.currentTarget.valueAsNumber <= 0 ? 'Ingresá un precio mayor a cero.' : '')} />
    </label>
    <label className="block">Observación (opcional)
      <input className={campo} name="observacion" maxLength={300} />
    </label>
    {!inicial && (mantiene
      ? <p className="text-sm text-green-800">Este proveedor es la referencia. El nuevo precio actualizará los costos.</p>
      : <label className="flex gap-2 items-center" key={id}>
          <input type="checkbox" name="esReferencia" required={!referenciaId} className="accent-[#5d5448]" />
          Usar como referencia de costos{!referenciaId && ' (obligatorio para el primer precio)'}
        </label>)}
    {creandoProveedor && <ProveedorFormModal open onCancel={() => onNuevoProveedor(false)} onSave={async dto => {
      // Si se perdió la respuesta de un alta anterior, volver a consultar antes de repetirla.
      const lista = await ProveedorService.list();
      setProveedores(lista);
      const campos = ['nombre', 'cuit', 'razonSocial', 'email', 'telefono'] as const;
      const coincide = lista.some(p => campos.every(k => (p[k] ?? '') === (dto[k] ?? '')));
      if (coincide) throw new Error('El proveedor ya figura en el catálogo. Cancelá esta ventana y elegilo en la lista.');
      const nuevo = await ProveedorService.create(dto);
      setProveedores(lista => [...lista.filter(p => p.id !== nuevo.id), nuevo]);
      setId(nuevo.id);
      setCreado(nuevo.nombre);
      onNuevoProveedor(false);
    }} />}
  </>;
}
