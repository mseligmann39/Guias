import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '@/context/api';
import { useDebounce } from '@/hooks/useDebounce';
import { getApiErrorMessage } from '@/lib/errors';
import ConfirmModal from '@/components/ui/ConfirmModal';
import HeaderAdmin from './HeaderAdmin';
import type { Guide } from '@/types';

const AdminGuideManagement: React.FC = () => {
  const [guides, setGuides] = useState<Guide[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [guideToDelete, setGuideToDelete] = useState<Guide | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 500);

  const fetchGuides = useCallback(async (currentPage: number, search: string) => {
    setLoading(true);
    try {
      const response = await api.get('/admin/guides', {
        params: {
          page: currentPage,
          search,
          per_page: 20,
        },
      });
      setGuides(response.data.data);
      setTotalPages(response.data.last_page);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Error al cargar las guías'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchGuides(page, debouncedSearch);
  }, [page, debouncedSearch, fetchGuides]);

  const handlePageChange = (newPage: number) => {
    if (newPage > 0 && newPage <= totalPages) {
      setPage(newPage);
    }
  };

  const handleConfirmDelete = async () => {
    if (!guideToDelete) return;
    setIsDeleting(true);
    try {
      await api.delete(`/admin/guides/${guideToDelete.id}`);
      toast.success(`Guía "${guideToDelete.title}" eliminada`);
      setGuideToDelete(null);
      await fetchGuides(page, debouncedSearch);
    } catch (err: unknown) {
      toast.error(`Error al eliminar: ${getApiErrorMessage(err)}`);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div>
      <HeaderAdmin />
      <div className="max-w-7xl mx-auto p-6 text-[var(--color-text-primary)]">
        <div className="flex flex-col md:flex-row justify-between md:items-center mb-6 gap-4">
          <h1 className="text-3xl font-bold">Gestión de Guías</h1>
          <input
            type="text"
            aria-label="Buscar guías por título"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar por título de guía..."
            className="p-2 border border-[#3a3a3a] rounded bg-[#1e1e1e] text-white w-full md:w-72"
          />
        </div>

        {loading && <div className="text-center p-4">Cargando...</div>}
        {error && <div className="text-center p-4 text-red-400">{error}</div>}

        {!loading && !error && (
          <div className="bg-[#2a2a2a] border border-[var(--color-accent)] rounded-lg overflow-x-auto">
            <table className="w-full min-w-[640px] divide-y divide-[#3a3a3a]">
              <thead className="bg-[#1e1e1e]">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Guía</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Juego</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Autor</th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3a3a3a]">
                {guides.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-6 text-center text-sm text-[var(--color-text-secondary)]">
                      No se encontraron resultados.
                    </td>
                  </tr>
                ) : (
                  guides.map(guide => (
                  <tr key={guide.id}>
                    <td className="px-6 py-4 font-medium">{guide.title}</td>
                    <td className="px-6 py-4 text-sm text-[var(--color-text-secondary)]">{guide.game?.title || 'N/A'}</td>
                    <td className="px-6 py-4 text-sm text-[var(--color-text-secondary)]">{guide.user?.name || 'N/A'}</td>
                    <td className="px-6 py-4 text-right text-sm font-medium">
                      <Link
                        to={`/guides/${guide.id}`}
                        className="text-blue-400 hover:text-blue-300 mr-4"
                        target="_blank"
                      >
                        Ver
                      </Link>
                      <button
                        type="button"
                        onClick={() => setGuideToDelete(guide)}
                        className="text-red-400 hover:text-red-300"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex justify-between items-center mt-4">
          <button
            type="button"
            onClick={() => handlePageChange(page - 1)}
            disabled={page <= 1}
            className="px-4 py-2 border border-[var(--color-accent)] rounded disabled:opacity-50"
          >
            Anterior
          </button>
          <span className="text-sm">
            Página {page} de {totalPages}
          </span>
          <button
            type="button"
            onClick={() => handlePageChange(page + 1)}
            disabled={page >= totalPages}
            className="px-4 py-2 border border-[var(--color-accent)] rounded disabled:opacity-50"
          >
            Siguiente
          </button>
        </div>

        <ConfirmModal
          open={Boolean(guideToDelete)}
          title="Eliminar guía"
          message={`¿Seguro que quieres eliminar la guía "${guideToDelete?.title ?? ''}"? Esta acción es irreversible.`}
          confirmLabel="Eliminar"
          isLoading={isDeleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setGuideToDelete(null)}
        />
      </div>
    </div>
  );
};

export default AdminGuideManagement;
