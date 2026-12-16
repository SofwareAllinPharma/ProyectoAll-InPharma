import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useRoutePrefix } from '../../../hooks/useRoutePrefix';
import PageShell from '../../../components/PageShell';
import { ProveedorService } from '../services/proveedor.service';
import type { Proveedor, CreateProveedorDto } from '../types/proveedor.types';
import ProveedorFormModal from '../components/ProveedorFormModal';
import ConfirmModal from '../../../components/ui/modales/ConfirmModal';
import { useAuth } from '../../../lib/auth';
import ProveedorDetailModal from '../components/ProveedorDetailModal';
import { useGlobalSnack } from '../../../components/ui/overlay/GlobalSnackContext';

export default function ProveedoresPage() {
  const prefix = useRoutePrefix();
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState<Proveedor | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { show } = useGlobalSnack();
  const { isAdminSis, isAdminFab } = useAuth();
  const canManage = isAdminSis || isAdminFab;
  const [search, setSearch] = useState('');
  const [viewing, setViewing] = useState<Proveedor | null>(null);
  const term = search.trim().toLocaleLowerCase('es-AR');
  const filtered = proveedores.filter(p => [p.nombre, p.razonSocial, p.cuit].some(value => value?.toLocaleLowerCase('es-AR').includes(term)));

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProveedores(await ProveedorService.list());
    } catch (e: any) {
      setError(e?.message ?? 'Error cargando proveedores');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const handleSave = async (dto: CreateProveedorDto) => {
    if (selected) {
      await ProveedorService.update(selected.id, dto);
      show({ message: 'Proveedor actualizado', type: 'success' });
    } else {
      await ProveedorService.create(dto);
      show({ message: 'Proveedor creado', type: 'success' });
    }
    setFormOpen(false);
    setSelected(null);
    void load();
  };

  const handleDelete = async () => {
    if (!selected) return;
    await ProveedorService.remove(selected.id).then(() => {
      show({ message: 'Proveedor eliminado', type: 'success' });
      setDeleteOpen(false);
      setSelected(null);
      void load();
    }).catch((e: any) => {
      show({ message: e?.message ?? 'Error al eliminar', type: 'error' });
    });
  };

  return (
    <PageShell
      title="Proveedores"
      subtitle="Gestión de proveedores de insumos"
      onCreate={canManage ? () => { setSelected(null); setFormOpen(true); } : undefined}
      createLabel="Nuevo proveedor"
      searchNode={<label className="block text-sm text-gray-600">Buscar proveedor
        <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Nombre, razón social o CUIT" className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2" />
      </label>}
      loading={loading}
      error={error}
      onDismissError={() => setError(null)}
      modals={(
        <>
          <ProveedorDetailModal proveedor={viewing} onClose={() => setViewing(null)} />
          <ProveedorFormModal
            open={formOpen}
            proveedor={selected}
            onSave={handleSave}
            onCancel={() => { setFormOpen(false); setSelected(null); }}
          />
          <ConfirmModal
            open={deleteOpen}
            title="Eliminar proveedor"
            description={(
              <div className="space-y-2">
                <p>¿Confirma que desea eliminar <strong>{selected?.nombre}</strong>?</p>
                <p className="text-xs text-gray-500">Solo se puede eliminar si no tiene precios activos en insumos.</p>
              </div>
            )}
            confirmLabel="Eliminar"
            onCancel={() => setDeleteOpen(false)}
            onConfirm={handleDelete}
            danger
          />
        </>
      )}
    >
      {proveedores.length === 0 && !loading ? (
        <div className="text-center py-12 text-gray-500">
          <p className="text-lg mb-1">No hay proveedores registrados</p>
          <p className="text-sm">Agregá el primero con el botón "Nuevo proveedor"</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-gray-600 text-xs uppercase tracking-wide">
                <th className="px-4 py-3 text-left">Nombre</th>
                <th className="px-4 py-3 text-left hidden md:table-cell">Razón Social</th>
                <th className="px-4 py-3 text-left hidden lg:table-cell">CUIT</th>
                <th className="px-4 py-3 text-left hidden md:table-cell">Contacto</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-gray-500">Sin proveedores para esa búsqueda.</td></tr>}
              {filtered.map(p => (
                <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{p.nombre}</td>
                  <td className="px-4 py-3 text-gray-600 hidden md:table-cell">{p.razonSocial ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-600 hidden lg:table-cell">{p.cuit ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-600 hidden md:table-cell">
                    <div>{p.telefono ?? ''}</div>
                    <div className="text-xs text-gray-400">{p.email ?? ''}</div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-2 justify-end">
                      {canManage && <Link className="self-center px-2 text-xs text-[#5d5448] underline" to={`${prefix}/precios?proveedor=${p.id}`}>Precios</Link>}
                      {canManage && <button type="button" onClick={() => setViewing(p)} className="px-3 py-1 text-xs font-medium text-[#5d5448] underline">Ver ficha</button>}
                      {canManage && <button
                        onClick={() => { setSelected(p); setFormOpen(true); }}
                        className="px-3 py-1 text-xs font-medium text-[#5d5448] border border-[#5d5448]/30 rounded-md hover:bg-[#5d5448]/5 transition-colors"
                      >
                        Editar
                      </button>}
                      {canManage && <button
                        onClick={() => { setSelected(p); setDeleteOpen(true); }}
                        className="px-3 py-1 text-xs font-medium text-red-600 border border-red-200 rounded-md hover:bg-red-50 transition-colors"
                      >
                        Eliminar
                      </button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PageShell>
  );
}
