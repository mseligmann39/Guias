import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '@/context/api';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage } from '@/lib/errors';
import ConfirmModal from '@/components/ui/ConfirmModal';
import type { Guide } from '@/types';

function UserGuides() {
  const navigate = useNavigate();
  const { user, loading: userLoading } = useAuth();
  const [userGuides, setUserGuides] = useState<Guide[]>([]);
  const [guidesLoading, setGuidesLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [guideToDelete, setGuideToDelete] = useState<Guide | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (user) {
      api
        .get<Guide[]>(`/guides/user/${user.id}`)
        .then((response) => {
          setUserGuides(response.data);
        })
        .catch((err: unknown) => {
          setError(`No se pudieron cargar tus guías. (${getApiErrorMessage(err)})`);
        })
        .finally(() => {
          setGuidesLoading(false);
        });
    } else if (!userLoading) {
      setGuidesLoading(false);
    }
  }, [user, userLoading]);

  const handleConfirmDelete = async () => {
    if (!guideToDelete) return;
    setIsDeleting(true);
    try {
      await api.delete(`/guides/${guideToDelete.id}`);
      setUserGuides((prevGuides) => prevGuides.filter((guide) => guide.id !== guideToDelete.id));
      toast.success('Guía eliminada correctamente');
      setGuideToDelete(null);
    } catch (err: unknown) {
      toast.error(`Error al eliminar la guía: ${getApiErrorMessage(err)}`);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <section className="bg-[#2a2a2a] border border-[var(--color-accent)] rounded-lg p-6 mb-8">
      <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-6 pb-2 border-b border-[var(--color-accent)]">
        Mis guías ({userGuides.length})
      </h2>

      {guidesLoading && (
        <div className="text-center py-4 text-[var(--color-text-secondary)]">
          Cargando guías...
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-900/30 border border-red-700 text-red-200 rounded mb-4">
          {error}
        </div>
      )}

      {userGuides.length > 0 ? (
        <ul className="space-y-4">
          {userGuides.map((guide) => (
            <li
              key={guide.id}
              className="flex flex-col sm:flex-row justify-between sm:items-center p-4 bg-[#1e1e1e] rounded-lg border border-[#3a3a3a]"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <Link
                    to={`/guides/${guide.slug || guide.id}`}
                    className="text-[var(--color-primary)] hover:underline text-lg font-medium"
                  >
                    {guide.title}
                  </Link>
                  {guide.status === 'draft' && (
                    <span className="px-2 py-0.5 text-xs font-semibold rounded bg-amber-900/50 border border-amber-600 text-amber-200">
                      Borrador
                    </span>
                  )}
                </div>
                <p className="text-sm text-[var(--color-text-secondary)]">
                  Para {guide.game?.title || 'Juego no encontrado'}
                  {typeof guide.views === 'number' ? ` • ${guide.views} ${guide.views === 1 ? 'vista' : 'vistas'}` : ''}
                </p>
              </div>

              <div className="flex space-x-2 mt-3 sm:mt-0">
                <Link
                  to={`/guides/edit/${guide.id}`}
                  className="px-3 py-1 text-sm font-medium bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                >
                  Editar
                </Link>
                <button
                  type="button"
                  onClick={() => setGuideToDelete(guide)}
                  className="px-3 py-1 text-sm font-medium bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                >
                  Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="text-center py-6 text-[var(--color-text-secondary)]">
          <p className="mb-4">No tienes ninguna guía publicada aún.</p>
          <button
            type="button"
            onClick={() => navigate('/guides/create')}
            className="px-4 py-2 bg-[var(--color-primary)] text-[var(--color-text-primary)] font-medium rounded hover:opacity-90 transition-all hover:shadow-[0_0_15px_rgba(231,0,0,0.3)]"
          >
            Crear mi primera guía
          </button>
        </div>
      )}

      {userGuides.length > 0 && (
        <div className="mt-6 pt-4 border-t border-[var(--color-accent)]">
          <button
            type="button"
            onClick={() => navigate('/guides/create')}
            className="w-full sm:w-auto px-4 py-2 bg-[var(--color-primary)] text-[var(--color-text-primary)] font-medium rounded hover:opacity-90 transition-all hover:shadow-[0_0_15px_rgba(231,0,0,0.3)]"
          >
            + Agregar nueva guía
          </button>
        </div>
      )}

      <ConfirmModal
        open={Boolean(guideToDelete)}
        title="Eliminar guía"
        message={`¿Estás seguro de que quieres eliminar "${guideToDelete?.title ?? ''}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setGuideToDelete(null)}
      />
    </section>
  );
}

export default UserGuides;
