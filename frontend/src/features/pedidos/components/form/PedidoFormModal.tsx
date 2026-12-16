import React, { useEffect, useState } from "react";
import { useAuth } from "../../../../lib/auth";
import { selectAssignedProfile } from "../../../../utils/roles";
import { useToast } from "../../../../components/ui/toast/ToastContext";
import Modal from "../../../../components/ui/modales/Modal";
import ModalHeader from "../../../../components/ui/modales/ModalHeader";
import Button from "../../../../components/ui/Button";
import { ProductoService } from "../../../productos/services/producto.service";
import type { Producto } from "../../../productos/types/producto.types";
import QuantityControl from "./QuantityControl";
import ProductSelector from "./ProductSelector";
import InsumosPreview from "./InsumosPreview";
import CreatorInfo from "./CreatorInfo";
import type { CreatePedidoRequest } from "../../types/pedido.types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreatePedidoRequest) => Promise<void>;
}

const PedidoFormModal: React.FC<Props> = ({ isOpen, onClose, onSubmit }) => {
  const { user } = useAuth();
  const [productos, setProductos] = useState<Producto[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [value, setValue] = useState<number | string>("");
  const [observacion, setObservacion] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ producto?: string; cantidad?: string; insumos?: string }>({});
  const { show } = useToast();

  useEffect(() => {
    void ProductoService.getAllProductos({ search: "", buscarPor: "producto" })
      .then(setProductos)
      .catch(() => setProductos([]));
  }, []);

  // Reset form state when modal opens (ensure stale data doesn't persist)
  const resetForm = () => {
    setSelectedId(null);
    setValue('');
    setObservacion('');
    setSubmitting(false);
    setValidationError(null);
    setErrors({});
  };

  // Reset form whenever the modal open state changes (open or close)
  useEffect(() => {
    resetForm();
  }, [isOpen]);

  // ensure we clear state before notifying parent that modal closed
  const handleClose = () => {
    resetForm();
    onClose();
  };

  const selected = productos.find((p) => p.idProducto === selectedId);

  const creatorMail = user?.mail ?? "Sesión no disponible";
  const [creationDate] = useState(() => new Date().toLocaleString());


  function calcular() {
    if (!selected || typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) return null;
    const porcion = Number(selected.formula?.porcion);
    const gramos = Number((value * selected.pesoNeto).toFixed(4));
    if (!Number.isFinite(gramos) || gramos <= 0 || !Number.isFinite(porcion) || porcion <= 0) return null;
    return { gramos, paquetes: value, porciones: gramos / porcion };
  }

  const handleSubmit = async () => {
    // reset errors
    setErrors({});
    setValidationError(null);

    if (!selectedId) {
      setErrors((s) => ({ ...s, producto: 'Seleccione un producto' }));
      // don't show global toast for validation errors; keep inline only
      return;
    }

    const conv = calcular();
    if (!conv) {
      setErrors((s) => ({ ...s, cantidad: 'Ingrese una cantidad válida' }));
      return;
    }

    const creatorProfile = selectAssignedProfile(user?.perfiles ?? [], localStorage.getItem('activeRole'), ['ADMINSIS', 'ADMINFAB']);
    if (!user || !creatorProfile) {
      setValidationError('Tu usuario no tiene un perfil habilitado para crear órdenes. Iniciá sesión nuevamente.');
      return;
    }
    const payload: CreatePedidoRequest = {
      idProducto: selectedId,
      gramos: conv.gramos,
      paquetes: conv.paquetes,
      porciones: Number(conv.porciones.toFixed(4)),
      observacion: observacion || undefined,
      mailUsuarioCreador: user.mail,
      idPerfilCreador: creatorProfile.idPerfil,
    };
    setSubmitting(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      show({ message: (err as Error)?.message || 'Error creando pedido', type: 'error' });
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const conv = calcular();

  

  const formatQty = (v: number | undefined) => {
    if (v === undefined || v === null) return '-';
    if (Number.isInteger(v)) return String(v);
    return String(Number(v.toFixed(4)));
  };

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      containerClass="bg-white rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] flex flex-col"
    >
      <ModalHeader>Crear Orden de Producción</ModalHeader>

      <div className="overflow-y-auto px-6 py-4 flex-1">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSubmit();
          }}
          className="space-y-4"
        >
            <ProductSelector productos={productos} selectedId={selectedId} setSelectedId={setSelectedId} error={errors.producto} />

            <div className="border-t border-gray-100 pt-4">
              <div className="mb-2 text-sm text-gray-500"><span className="font-medium text-gray-700">Paquetes</span></div>
              <QuantityControl
                value={value}
                setValue={setValue}
                disabled={!selected}
              />
              {conv && (
                <div className="mt-2 p-2 bg-[#F5F3EB] rounded-md text-xs text-gray-700 text-center border border-gray-200">
                  <span className="text-xs text-gray-500 mr-1">Equivalencias:</span>
                  <span className="font-medium text-[#5d5448]">{formatQty(conv.gramos)} g</span>
                  <span className="mx-1 text-gray-400">•</span>
                  <span className="font-medium text-[#5d5448]">{conv.paquetes} {conv.paquetes === 1 ? 'paquete' : 'paquetes'}</span>
                  <span className="mx-1 text-gray-400">•</span>
                  <span className="font-medium text-[#5d5448]">{formatQty(conv.porciones)} porciones</span>
                </div>
              )}
              {validationError && (
                <div className="mt-2 text-xs text-red-600 bg-red-50 p-2 rounded-md border border-red-200">{validationError}</div>
              )}
              {errors.cantidad && <p className="mt-2 text-xs text-red-600 bg-red-50 p-2 rounded-md border border-red-200">{errors.cantidad}</p>}
            </div>

            <div className="border-t border-gray-100 pt-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Observación
              </label>
              <textarea
                className="block w-full px-3 py-2 border border-gray-200 rounded-md focus:ring-1 focus:ring-[#5d5448] focus:border-[#5d5448] text-sm transition-colors"
                rows={2}
                maxLength={256}
                value={observacion}
                onChange={(e) => setObservacion(e.target.value)}
                placeholder="Notas adicionales…"
              />
              <div className="mt-1 text-xs text-gray-400 text-right">
                {observacion.length}/256
              </div>
            </div>
            
            <div className="border-t border-gray-100 pt-4">
              <CreatorInfo creatorMail={creatorMail} creationDate={creationDate} />
            </div>

            <div className="border-t border-gray-100 pt-4">
              <InsumosPreview selected={selected} gramos={conv?.gramos ?? null} error={errors.insumos} />
            </div>
        </form>
      </div>

      <div className="border-t border-gray-100 px-6 py-4 flex-none bg-white">
        <div className="flex gap-3 justify-center sm:justify-end">
          <Button variant="outline" onClick={handleClose} className="px-6 py-2">
            Cancelar
          </Button>
          <Button
            onClick={() => {
              setValidationError(null);
              void handleSubmit();
            }}
            className="px-6 py-2"
            ariaLabel="Crear Orden de Producción"
          >
            {submitting ? "Creando..." : "Crear Orden"}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default PedidoFormModal;