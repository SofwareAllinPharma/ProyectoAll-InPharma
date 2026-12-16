import { useEffect, useState } from 'react';
import { useAuth } from '../../../lib/auth';
import { Navigate, useSearchParams } from 'react-router-dom';
import PageShell from '../../../components/PageShell';
import ConfirmModal from '../../../components/ui/modales/ConfirmModal';
import { useGlobalSnack } from '../../../components/ui/overlay/GlobalSnackContext';
import { ProveedorService } from '../../proveedores/services/proveedor.service';
import { InsumoService } from '../services/insumo.service';
import PrecioInsumoModal from '../components/precio/PrecioInsumoModal';
import PrecioReferencia, { NotaCotizacion } from '../components/precio/PrecioReferencia';
import { campo, mensajeError } from '../components/precio/precioForm';

const cargar = () => Promise.all([
  InsumoService.listarPrecios(),
  InsumoService.getAllInsumos(),
  ProveedorService.list(),
]);
type Datos = Awaited<ReturnType<typeof cargar>>;
type Precio = Datos[0][number];
type Cambio = { precio: Precio; accion: 'referencia' | 'cerrar' };
const fecha = (valor: string) => new Date(valor).toLocaleString('es-AR', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Argentina/Cordoba',
});

export default function PreciosPage() {
  const { isAdminSis, isAdminFab } = useAuth();
  return isAdminSis || isAdminFab ? <PreciosCatalogo /> : <Navigate to="/perfiles" replace />;
}

function PreciosCatalogo() {
  const { show } = useGlobalSnack();
  const [params, setParams] = useSearchParams();
  const [datos, setDatos] = useState<Datos>();
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [nuevo, setNuevo] = useState<{ insumo?: number; proveedor?: number }>();
  const [cambio, setCambio] = useState<Cambio>();
  const [guardando, setGuardando] = useState(false);
  const idInsumo = Number(params.get('insumo'));
  const idProveedor = Number(params.get('proveedor'));
  const estado = params.get('estado') || 'vigentes';
  const [precios, insumos, proveedores] = datos ?? [[], [], []];
  const visibles = precios.filter(p =>
    (!idInsumo || p.idInsumo === idInsumo) && (!idProveedor || p.idProveedor === idProveedor)
    && (estado === 'todos' || (estado === 'referencias' ? p.activo && p.esReferencia : p.activo)));
  const blue = precios.find(p => p.moneda === 'USD')?.cotizacionBlue;
  const referencias = new Map(precios.filter(p => p.activo && p.esReferencia).map(p => [p.idInsumo, p]));

  useEffect(() => {
    let cancelado = false;
    setError('');
    setDatos(undefined);
    cargar().then(data => { if (!cancelado) setDatos(data); })
      .catch(() => { if (!cancelado) setError('No se pudieron consultar los precios y catálogos.'); });
    return () => { cancelado = true; };
  }, [revision]);

  function filtrar(nombre: string, valor: string) {
    const filtros = new URLSearchParams(params);
    if (valor) filtros.set(nombre, valor);
    else filtros.delete(nombre);
    setParams(filtros, { replace: true });
  }

  async function confirmar() {
    if (!cambio || guardando) return;
    setGuardando(true);
    try {
      await InsumoService.cambiarPrecio(cambio.precio, cambio.accion);
      show({ type: 'success', message: cambio.accion === 'cerrar' ? 'Vigencia finalizada' : 'Referencia actualizada' });
    } catch (e) {
      show({ type: 'error', message: mensajeError(e, 'No se pudo confirmar el cambio. Revisá los precios actualizados.') });
    } finally {
      setGuardando(false);
      setCambio(undefined);
      setRevision(r => r + 1);
    }
  }

  return (
    <PageShell title="Precios de insumos" subtitle="Un precio vigente por proveedor. Solo la referencia se usa para calcular costos."
      loading={!datos && !error}
      createLabel="Cargar precio"
      onCreate={insumos.length ? () => setNuevo({
        insumo: insumos.find(i => i.id === idInsumo)?.id,
        proveedor: proveedores.find(p => p.id === idProveedor)?.id,
      }) : undefined}
      searchNode={datos && <div className="grid gap-3 sm:grid-cols-3 text-sm text-gray-700">
        <label>Insumo
          <select className={campo} value={idInsumo || ''} onChange={e => filtrar('insumo', e.target.value)}>
            <option value="">Todos los insumos</option>
            {[...new Map([...precios.map(p => p.insumo), ...insumos].map(i => [i.id, i.nombre]))].sort((a,b) => a[1].localeCompare(b[1])).map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
          </select>
        </label>
        <label>Proveedor
          <select className={campo} value={idProveedor || ''} onChange={e => filtrar('proveedor', e.target.value)}>
            <option value="">Todos los proveedores</option>
            {[...new Map([...precios.map(p => p.proveedor), ...proveedores].map(p => [p.id, p.nombre]))].sort((a,b) => a[1].localeCompare(b[1])).map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
          </select>
        </label>
        <label>Mostrar
          <select className={campo} value={estado} onChange={e => filtrar('estado', e.target.value)}>
            <option value="vigentes">Vigentes</option>
            <option value="referencias">Solo referencias</option>
            <option value="todos">Historial completo</option>
          </select>
        </label>
      </div>}
      modals={<>
        {nuevo && <PrecioInsumoModal insumos={insumos} insumoId={nuevo.insumo} proveedorId={nuevo.proveedor}
          precios={precios} onCancel={() => setNuevo(undefined)} onSaved={() => {
            setNuevo(undefined);
            setRevision(r => r + 1);
            show({ type: 'success', message: 'Precio guardado' });
          }} />}
        {cambio && <ConfirmModal open title={cambio.accion === 'cerrar' ? 'Finalizar vigencia' : 'Cambiar referencia de costos'}
          danger={cambio.accion === 'cerrar'} onCancel={() => { if (!guardando) setCambio(undefined); }} onConfirm={confirmar}
          description={<div className="space-y-2">
            <strong>{cambio.precio.insumo.nombre} · {cambio.precio.proveedor.nombre}</strong>
            <div><PrecioReferencia precio={cambio.precio} detalle /></div>
            {cambio.accion === 'referencia'
              ? <p>Reemplaza la referencia de {referencias.get(cambio.precio.idInsumo)?.proveedor.nombre}. Se recalcularán fórmulas y productos. Las órdenes ya generadas conservan su estimación.</p>
              : <p>El precio queda en el historial. {cambio.precio.esReferencia && 'El insumo quedará sin referencia y los costos quedarán incompletos.'}</p>}
          </div>} />}
      </>}>
      {error ? <p role="alert" className="text-red-700">{error} <button className="underline" onClick={() => setRevision(r => r + 1)}>Reintentar</button></p>
      : <>
        {blue ? <p className="mb-3 text-xs"><NotaCotizacion blue={blue} /> · Los equivalentes del historial usan esta cotización.</p>
          : precios.some(p => p.moneda === 'USD') && <p className="mb-3 text-sm text-amber-800">Sin cotización blue disponible. Los costos en USD quedan incompletos.</p>}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-600">
              <tr>{['Insumo', 'Proveedor', 'Precio por kg', 'Vigencia', 'Estado', 'Acciones'].map(t => <th key={t} className="px-3 py-3">{t}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visibles.map(p => <tr key={p.id} className="hover:bg-gray-50">
                <th className="p-3 font-medium">{p.insumo.nombre}{!p.insumo.activo && ' (inactivo)'}</th>
                <td className="p-3">{p.proveedor.nombre}{p.observacion && <p className="text-xs text-gray-500 max-w-52 break-words">{p.observacion}</p>}</td>
                <td className="p-3 tabular-nums"><PrecioReferencia precio={p} /></td>
                <td className="p-3 text-xs text-gray-600">Desde {fecha(p.fechaDesde)}{p.fechaHasta && <div>Hasta {fecha(p.fechaHasta)}</div>}</td>
                <td className="p-3">{!p.activo ? 'Histórico' : p.esReferencia
                  ? <span className="rounded-full bg-green-100 text-green-800 px-2 py-1 text-xs font-medium">Referencia</span> : 'Vigente'}</td>
                <td className="p-3">{p.activo && <div className="flex flex-col items-start gap-2 text-xs text-[#5d5448]">
                  {p.insumo.activo && <button className="underline" onClick={() => setNuevo({ insumo: p.idInsumo, proveedor: p.idProveedor })}>Actualizar precio</button>}
                  {p.insumo.activo && !p.esReferencia && <button className="underline" onClick={() => setCambio({ precio: p, accion: 'referencia' })}>Usar como referencia</button>}
                  {(!p.esReferencia || !precios.some(o => o.activo && o.idInsumo === p.idInsumo && o.id !== p.id)) &&
                    <button className="underline text-red-700" onClick={() => setCambio({ precio: p, accion: 'cerrar' })}>Finalizar vigencia</button>}
                </div>}</td>
              </tr>)}
            </tbody>
          </table>
          {!visibles.length && <p className="py-8 text-center text-sm text-gray-500">{insumos.length ? 'No hay precios para estos filtros.' : 'Primero registrá un insumo.'}</p>}
        </div>
      </>}
    </PageShell>
  );
}
