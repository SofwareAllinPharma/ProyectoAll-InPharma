import { useState } from 'react';
import { useAuth } from '../../../lib/auth';
import InsumoDetailModal from '../components/InsumoDetailModal';
import type { Insumo } from '../types/insumo.types';
import { useInsumos } from '../hooks/useInsumos';
import InsumosTable from '../components/InsumosTable';
import SearchBar from '../components/SearchBar';
import InsumoFormModal from '../components/form/InsumoFormModal';
import DeleteConfirmModal from '../components/form/DeleteConfirmModal';
import PageShell from '../../../components/PageShell';
import TipBox from '../../../components/ui/TipBox';

export default function InsumosPage() {
  const { isAdminSis, isAdminFab } = useAuth();
  const canManage = isAdminSis || isAdminFab;
  const [viewing, setViewing] = useState<Insumo | null>(null);

  const {
    insumos, searchTerm, setSearchTerm, loading, error, formModalOpen, deleteModalOpen,
    selectedInsumo, formLoading,
    handleEditFromTable, handleDeleteFromTable, handleCreateNew,
    handleFormSave, handleDeleteConfirm, closeAllModals, dismissError,
  } = useInsumos();

  return (
    <PageShell
      title="Insumos"
      subtitle="Catálogo, nutrición y precios de referencia de insumos"
      onCreate={canManage ? handleCreateNew : undefined}
      createLabel="Agregar Insumo"
      loading={loading}
      error={formModalOpen ? null : error}
      onDismissError={dismissError}
      noContainer={true}
      searchNode={(
        <SearchBar searchTerm={searchTerm} onSearch={setSearchTerm} placeholder="Buscar por nombre del insumo..." />
      )}
      helpTip={(
        <div className="-mt-4">
          <TipBox mt="mt-4">
            <><strong>Tip:</strong> Usá el botón de tres puntos en cada fila para consultar la ficha del insumo</>
          </TipBox>
        </div>
      )}
      modals={(
        <>
          <InsumoDetailModal insumo={viewing} onClose={() => setViewing(null)} />
          <InsumoFormModal
            open={formModalOpen}
            insumo={selectedInsumo}
            onSave={handleFormSave}
            onCancel={closeAllModals}
            loading={formLoading}
            error={error}
          />

          <DeleteConfirmModal
            open={deleteModalOpen}
            insumo={selectedInsumo}
            onConfirm={handleDeleteConfirm}
            onCancel={closeAllModals}
            loading={formLoading}
          />
        </>
      )}
    >
      <InsumosTable
        insumos={insumos}
        onView={setViewing}
        canManage={canManage}
        onEdit={handleEditFromTable}
        onDelete={handleDeleteFromTable}
        searchTerm={searchTerm}
      />
    </PageShell>
  );
}