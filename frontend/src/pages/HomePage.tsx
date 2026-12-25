import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../context/api';
import Pagination from '../components/Pagination';
import Header from '../components/layout/Header';
import Card from '../components/ui/Card';
import PopularGuides from '../components/PopularGuides';

interface Game {
  id: number | string;
  title: string;
  cover_image_url: string;
}

interface PaginationLink {
  url: string | null;
  label: string;
  active: boolean;
}

function HomePage() {
  const [games, setGames] = useState<Game[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [links, setLinks] = useState<PaginationLink[]>([]);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const page = searchParams.get('page') || '1';

    const fetchGames = async () => {
      setIsLoading(true);
      try {
        const response = await api.get('/games', { params: { page } });
        setGames(response.data.data);
        setLinks(response.data.links);
      } catch (error) {
        console.error('Error al cargar los juegos:', error);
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
    <>
      <Header />

      <main className="p-8">
        {isLoading ? (
          <p className="text-center p-8 text-[var(--color-text-secondary)]">Cargando juegos...</p>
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
        <div className="container mx-auto px-4">
          <PopularGuides />
        </div>
      </main>
    </>
  );
}

export default HomePage;
