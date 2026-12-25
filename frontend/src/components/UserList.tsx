import { useState, useEffect } from 'react';
import { getUserLists } from '../context/api';
import GuideList from './GuideList';
import type { Guide } from '@/types';

interface UserListsData {
  favorites: Guide[];
  todo: Guide[];
  completed: Guide[];
}

function UserLists() {
  const [lists, setLists] = useState<UserListsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLists = async () => {
      setLoading(true);
      try {
        const response = await getUserLists();
        setLists(response.data);
      } catch (err) {
        console.error('Error al cargar las listas:', err);
      } finally {
        setLoading(false);
      }
    };

    void fetchLists();
  }, []);

  if (loading) {
    return (
      <div className="text-center text-[var(--color-text-primary)] p-4">
        Cargando mis listas...
      </div>
    );
  }

  if (!lists) {
    return (
      <div className="bg-red-900/30 border border-red-700 text-red-200 p-4 rounded text-center mt-8">
        No se pudieron cargar tus listas. Inténtalo más tarde.
      </div>
    );
  }

  return (
    <section className="bg-[#2a2a2a] border border-[var(--color-accent)] rounded-lg p-6 mt-8">
      <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-4 pb-2 border-b border-[var(--color-accent)]">
        Mis Listas Personales
      </h2>

      <div className="space-y-8">
        <section>
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-3">
            ★ Mis Favoritos
          </h3>
          <GuideList guides={lists.favorites} />
          {lists.favorites.length === 0 && (
            <p className="text-[var(--color-text-secondary)] italic">Aún no has añadido guías a favoritos.</p>
          )}
        </section>

        <section>
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-3">
            📋 Por Hacer
          </h3>
          <GuideList guides={lists.todo} />
          {lists.todo.length === 0 && (
            <p className="text-[var(--color-text-secondary)] italic">No tienes guías marcadas "Por Hacer".</p>
          )}
        </section>

        <section>
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-3">
            ✓ Completadas
          </h3>
          <GuideList guides={lists.completed} />
          {lists.completed.length === 0 && (
            <p className="text-[var(--color-text-secondary)] italic">Aún no has completado ninguna guía.</p>
          )}
        </section>
      </div>
    </section>
  );
}

export default UserLists;
