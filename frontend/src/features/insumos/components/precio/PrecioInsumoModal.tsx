import { useState } from 'react';
import Modal from '../../../../components/ui/modales/Modal';
import ModalHeader from '../../../../components/ui/modales/ModalHeader';
import { InsumoService } from '../../services/insumo.service';
import type { Insumo, PrecioInsumo } from '../../types/insumo.types';
import PrecioFields from './PrecioFields';
import { campo, leerPrecio, mensajeError } from './precioForm';

interface Props {
  insumos: Insumo[];
  insumoId?: number;
  proveedorId?: number;
  precios: PrecioInsumo[];
  onSaved: () => void;
  onCancel: () => void;
}

export default function PrecioInsumoModal({ insumos, insumoId, proveedorId, precios, onSaved, onCancel }: Props) {
  const [id, setId] = useState(insumoId || 0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [creando, setCreando] = useState(false);
  const referencia = precios.find(p => p.idInsumo === id && p.activo && p.esReferencia);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving || creando) return;
    setSaving(true);
    try {
      await InsumoService.setNuevoPrecio(id, leerPrecio(e.currentTarget));
      onSaved();
    } catch (e) {
      setError(mensajeError(e, 'No se pudo confirmar el precio. Revisá el historial antes de reintentar.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={() => { if (!saving && !creando) onCancel(); }} className="z-[11000]" containerClass="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 max-h-[90vh] flex flex-col">
      <ModalHeader>Cargar precio</ModalHeader>
      <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
        <fieldset disabled={saving} className="p-6 flex-1 overflow-auto min-h-0 space-y-4 text-sm text-gray-700">
          <p className="text-xs">Solo reemplaza el precio vigente de este proveedor. El importe anterior queda en el historial.</p>
          <label className="block">Insumo
            <select className={campo} value={id || ''} onChange={e => setId(Number(e.target.value))} required disabled={insumos.length === 1 && !!insumoId}>
              <option value="">Seleccioná un insumo…</option>
              {insumos.map(i => <option key={i.id} value={i.id}>{i.nombre}</option>)}
            </select>
          </label>
          {referencia && <p className="text-xs">Referencia actual: {referencia.proveedor.nombre}</p>}
          <PrecioFields key={id} proveedorId={proveedorId} referenciaId={referencia?.idProveedor} creandoProveedor={creando} onNuevoProveedor={setCreando} />
          {error && <p role="alert" className="text-xs text-red-700 bg-red-50 rounded-md p-2">{error}</p>}
        </fieldset>
        <div className="flex gap-3 px-6 py-4 border-t">
          <button type="button" disabled={saving} onClick={onCancel} className="flex-1 py-2 text-sm border rounded-lg">Cancelar</button>
          <button type="submit" disabled={saving} className="flex-1 py-2 text-sm text-white bg-[#5d5448] rounded-lg disabled:opacity-50">
            {saving ? 'Guardando…' : 'Guardar precio'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
