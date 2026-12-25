import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../context/api';
import { getApiErrorMessage } from '@/lib/errors';
import Pagination from '../components/Pagination';
import Card from '../components/ui/Card';
import PopularGuides from '../components/PopularGuides';
import type { Game, PaginationLink } from '@/types';

function HomePage() {
  const [games, setGames] = useState<Game[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [links, setLinks] = useState<PaginationLink[]>([]);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const page = searchParams.get('page') || '1';

    const fetchGames = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await api.get('/games', { params: { page } });
        setGames(response.data.data || []);
        setLinks(response.data.links || []);
      } catch (err: unknown) {
        setError(getApiErrorMessage(err, 'No se pudieron cargar los juegos.'));
      } finally {
        setIsLoading(false);
      }
    };

    void fetchGames();
  }, [searchParams]);

  const handlePageChange = (url: string) => {
    if (!url) return;

    const pageQuery = new URL(url).searchParams.get('page');
    if (pageQuery) {
      setSearchParams({ page: pageQuery });
      window.scrollTo(0, 0);
    }
  };

  return (
    <main className="p-4 sm:p-8">
      {isLoading ? (
        <p className="text-center p-8 text-[var(--color-text-secondary)]">Cargando juegos...</p>
      ) : error ? (
        <div className="max-w-xl mx-auto p-4 bg-red-900/30 border border-red-700 text-red-200 rounded text-center mb-8">
          {error}
        </div>
      ) : games.length === 0 ? (
        <p className="text-center p-8 text-[var(--color-text-secondary)]">No hay juegos disponibles en el catálogo.</p>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-6">
            {games.map(game => (
              <Card
                key={game.id}
                title={game.title}
                imageUrl={game.cover_image_url}
                linkUrl={`/games/${game.id}`}
              />
            ))}
          </div>

          <Pagination links={links} onPageChange={handlePageChange} />
        </>
      )}
      <div className="container mx-auto px-0 sm:px-4 mt-10">
        <PopularGuides />
      </div>
    </main>
  );
}

export default HomePage;

