import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '@/context/api';
import { useDebounce } from '@/hooks/useDebounce';
import { getApiErrorMessage } from '@/lib/errors';
import ConfirmModal from '@/components/ui/ConfirmModal';
import HeaderAdmin from './HeaderAdmin';
import type { User } from '@/types';

const AdminUserManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 500);

  const fetchUsers = useCallback(async (currentPage: number, search: string) => {
    setLoading(true);
    try {
      const response = await api.get('/admin/users', {
        params: {
          page: currentPage,
          search,
          per_page: 20,
        },
      });
      setUsers(response.data.data);
      setTotalPages(response.data.last_page);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Error al cargar los usuarios'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchUsers(page, debouncedSearch);
  }, [page, debouncedSearch, fetchUsers]);

  const handlePageChange = (newPage: number) => {
    if (newPage > 0 && newPage <= totalPages) {
      setPage(newPage);
    }
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    try {
      await api.delete(`/admin/users/${userToDelete.id}`);
      toast.success(`Usuario "${userToDelete.name}" eliminado`);
      setUserToDelete(null);
      await fetchUsers(page, debouncedSearch);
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
          <h1 className="text-3xl font-bold">Gestión de Usuarios</h1>
          <input
            type="text"
            aria-label="Buscar usuarios por nombre o email"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar por nombre o email..."
            className="p-2 border border-[#3a3a3a] rounded bg-[#1e1e1e] text-white w-full md:w-72"
          />
        </div>

        {loading && <div className="text-center p-4">Cargando...</div>}
        {error && <div className="text-center p-4 text-red-400">{error}</div>}

        {!loading && !error && (
          <div className="bg-[#2a2a2a] border border-[var(--color-accent)] rounded-lg overflow-x-auto">
            <table className="w-full min-w-[600px] divide-y divide-[#3a3a3a]">
              <thead className="bg-[#1e1e1e]">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Usuario</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Rol</th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3a3a3a]">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-6 py-6 text-center text-sm text-[var(--color-text-secondary)]">
                      No se encontraron resultados.
                    </td>
                  </tr>
                ) : (
                  users.map(user => (
                  <tr key={user.id}>
                    <td className="px-6 py-4">
                      <div className="font-medium">{user.name}</div>
                      <div className="text-sm text-[var(--color-text-secondary)]">{user.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      {user.is_admin ? (
                        <span className="px-2 py-1 text-xs font-semibold bg-red-600 text-white rounded-full">Admin</span>
                      ) : (
                        <span className="px-2 py-1 text-xs font-semibold bg-gray-600 text-gray-200 rounded-full">Usuario</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right text-sm font-medium">
                      <button
                        type="button"
                        onClick={() => setUserToDelete(user)}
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
          open={Boolean(userToDelete)}
          title="Eliminar usuario"
          message={`¿Seguro que quieres eliminar al usuario "${userToDelete?.name ?? ''}" (${userToDelete?.email ?? ''})?`}
          confirmLabel="Eliminar"
          isLoading={isDeleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setUserToDelete(null)}
        />
      </div>
    </div>
  );
};

export default AdminUserManagement;
