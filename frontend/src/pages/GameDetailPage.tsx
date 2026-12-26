import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api, { getGuides } from '../context/api';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getApiErrorMessage } from '@/lib/errors';
import type { Game, Guide } from '@/types';

function GameDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [game, setGame] = useState<Game | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [coverFailed, setCoverFailed] = useState(false);
  const [guides, setGuides] = useState<Guide[]>([]);
  const [guidesLoading, setGuidesLoading] = useState(false);
  const [guidesError, setGuidesError] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'newest' | 'rating_desc'>('newest');

  useDocumentTitle(game?.title, game?.description?.slice(0, 150));

  useEffect(() => {
    if (!id) return;

    setIsLoading(true);
    setCoverFailed(false);
    setGuides([]);

    api.get<Game>(`/games/${id}`)
      .then(response => {
        setGame(response.data);
      })
      .catch(() => {
        setGame(null);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [id]);

  useEffect(() => {
    const fetchGuides = async () => {
      if (!game?.id) return;

      setGuidesLoading(true);
      setGuidesError(null);
      try {
        const response = await getGuides({
          game_id: game.id,
          sort: sortOrder,
        });
        setGuides((response.data.data as Guide[]) || []);
      } catch (err: unknown) {
        setGuidesError(getApiErrorMessage(err, 'No se pudieron cargar las guías de este juego.'));
      } finally {
        setGuidesLoading(false);
      }
    };

    void fetchGuides();
  }, [game?.id, sortOrder]);

  if (isLoading) {
    return (
      <p className="text-center p-8 text-[var(--color-text-secondary)]">Cargando detalles del juego...</p>
    );
  }

  if (!game) {
    return (
      <p className="text-center p-8 text-[var(--color-text-secondary)]">Juego no encontrado.</p>
    );
  }

  return (
    <main className="max-w-[900px] my-8 mx-auto p-4 sm:p-8 flex flex-col gap-6">
      <h1 className="font-heading text-4xl sm:text-5xl text-center text-[var(--color-text-primary)] mb-4">
        {game.title}
      </h1>
      {game.cover_image_url && !coverFailed && (
        <img
          src={game.cover_image_url}
          alt={`Portada de ${game.title}`}
          loading="lazy"
          onError={() => setCoverFailed(true)}
          className="w-full max-w-[400px] h-auto rounded-lg mx-auto block border border-[var(--color-border)]"
        />
      )}
      <p className="text-lg leading-relaxed text-[var(--color-text-secondary)] text-justify">
        {game.description}
      </p>

      <div className="flex flex-wrap gap-2 justify-center my-4">
        {game.categories && game.categories.length > 0 ? (
          game.categories.map(category => (
            <Link
              key={category.id}
              to={`/?category_id=${category.id}`}
              className="bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-text-primary)] py-1.5 px-3 rounded-full text-sm font-bold transition-colors"
            >
              {category.name}
            </Link>
          ))
        ) : (
          <span className="bg-[var(--color-accent)] text-[var(--color-text-primary)] py-1.5 px-3 rounded-full text-sm font-bold">
            Sin categoría
          </span>
        )}
      </div>

      <hr className="border-none border-t border-[var(--color-accent)] w-full my-4" />

      <div className="w-full">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-4">
          <h2 className="text-3xl border-b-2 border-[var(--color-primary)] pb-2 text-[var(--color-text-primary)]">
            Guías para {game.title}
          </h2>
          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-[var(--color-text-secondary)]">Ordenar por:</label>
            <select
              id="sort-select"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'newest' | 'rating_desc')}
              className="bg-gray-800 border border-gray-700 text-white rounded px-3 py-1 focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="newest">Más Nuevas</option>
              <option value="rating_desc">Mejor Valoradas</option>
            </select>
          </div>
        </div>

        {guidesLoading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500" />
          </div>
        ) : guidesError ? (
          <div className="p-4 bg-red-900/30 border border-red-700 text-red-200 rounded text-center">
            {guidesError}
          </div>
        ) : guides.length > 0 ? (
          <div className="space-y-4">
            {guides.map(guide => {
              const rawAvg = guide.ratings_avg_rating ?? guide.average_rating;
              const avgRating = rawAvg !== null && rawAvg !== undefined ? Number(rawAvg) : null;

              return (
                <Link
                  key={guide.id}
                  to={`/guides/${guide.slug || guide.id}`}
                  className="block p-4 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors duration-200 border border-gray-700"
                >
                  <h3 className="text-xl font-medium text-white mb-1">{guide.title}</h3>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-300">
                    <span>Por {guide.user?.name || 'Usuario desconocido'}</span>
                    <span>•</span>
                    <span>{guide.created_at ? new Date(guide.created_at).toLocaleDateString() : ''}</span>
                    {typeof guide.views === 'number' && guide.views > 0 && (
                      <>
                        <span>•</span>
                        <span>{guide.views} {guide.views === 1 ? 'vista' : 'vistas'}</span>
                      </>
                    )}
                    {avgRating !== null && !Number.isNaN(avgRating) && avgRating > 0 && (
                      <>
                        <span>•</span>
                        <span className="text-yellow-400">
                          {avgRating.toFixed(1)} ★
                          {guide.ratings_count ? ` (${guide.ratings_count})` : ''}
                        </span>
                      </>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-[var(--color-text-secondary)]">No se encontraron guías para este juego.</p>
            <Link
              to={`/guides/create?gameId=${game.id}`}
              className="inline-block mt-4 bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded transition-colors"
            >
              Crear la primera guía
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}

export default GameDetailPage;

