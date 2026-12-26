import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { getCategories } from '../context/api';
import { useDebounce } from '@/hooks/useDebounce';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getApiErrorMessage } from '@/lib/errors';
import Pagination from '../components/Pagination';
import Card from '../components/ui/Card';
import PopularGuides from '../components/PopularGuides';
import type { Category, Game, PaginationLink } from '@/types';

type GameSortOption = 'title_asc' | 'title_desc' | 'newest' | 'release_desc' | 'guides_desc';

function HomePage() {
  useDocumentTitle(
    'Catálogo de Videojuegos',
    'Descubre videojuegos y guías modulares creadas por la comunidad en TGuías.'
  );

  const [games, setGames] = useState<Game[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [links, setLinks] = useState<PaginationLink[]>([]);
  const [searchParams, setSearchParams] = useSearchParams();

  const currentPage = searchParams.get('page') || '1';
  const currentCategory = searchParams.get('category_id') || '';
  const currentSort = (searchParams.get('sort') || 'title_asc') as GameSortOption;
  const currentSearch = searchParams.get('search') || '';

  const [searchInput, setSearchInput] = useState(currentSearch);
  const debouncedSearch = useDebounce(searchInput, 400);

  useEffect(() => {
    setSearchInput(currentSearch);
  }, [currentSearch]);

  useEffect(() => {
    let active = true;
    const loadCategories = async () => {
      try {
        const res = await getCategories();
        if (active && Array.isArray(res.data)) {
          setCategories(res.data as Category[]);
        }
      } catch {
        if (active) {
          setCategories([]);
        }
      }
    };
    void loadCategories();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (debouncedSearch.trim() === currentSearch) return;

    const next = new URLSearchParams(searchParams);
    if (debouncedSearch.trim()) {
      next.set('search', debouncedSearch.trim());
    } else {
      next.delete('search');
    }
    next.set('page', '1');
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, currentSearch, searchParams, setSearchParams]);

  useEffect(() => {
    const fetchGames = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const params: Record<string, string> = {
          page: currentPage,
          sort: currentSort,
        };
        if (currentCategory) params.category_id = currentCategory;
        if (currentSearch) params.search = currentSearch;

        const response = await api.get('/games', { params });
        setGames((response.data.data as Game[]) || []);
        setLinks((response.data.links as PaginationLink[]) || []);
      } catch (err: unknown) {
        setError(getApiErrorMessage(err, 'No se pudieron cargar los juegos.'));
      } finally {
        setIsLoading(false);
      }
    };

    void fetchGames();
  }, [currentPage, currentCategory, currentSort, currentSearch]);

  const updateFilter = (key: 'category_id' | 'sort', value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    next.set('page', '1');
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const handlePageChange = (url: string) => {
    if (!url) return;

    const pageQuery = new URL(url).searchParams.get('page');
    if (pageQuery) {
      const next = new URLSearchParams(searchParams);
      next.set('page', pageQuery);
      setSearchParams(next);
      window.scrollTo(0, 0);
    }
  };

  const hasActiveFilters = Boolean(currentCategory || currentSearch || currentSort !== 'title_asc');

  return (
    <main className="p-4 sm:p-8 max-w-[1600px] mx-auto">
      <section aria-label="Filtros del catálogo" className="mb-8 bg-[#262626] border border-[var(--color-border)] rounded-lg p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
          <input
            type="text"
            aria-label="Filtrar catálogo por título"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Filtrar juegos por título..."
            className="w-full md:max-w-sm p-2.5 bg-[#1a1a1a] border border-[var(--color-border)] rounded text-[var(--color-text-primary)] placeholder:text-gray-400"
          />

          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="catalog-sort" className="text-sm text-[var(--color-text-secondary)]">
              Ordenar por:
            </label>
            <select
              id="catalog-sort"
              value={currentSort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              className="p-2.5 bg-[#1a1a1a] border border-[var(--color-border)] rounded text-[var(--color-text-primary)]"
            >
              <option value="title_asc">Título (A–Z)</option>
              <option value="title_desc">Título (Z–A)</option>
              <option value="guides_desc">Más guías</option>
              <option value="release_desc">Lanzamiento reciente</option>
              <option value="newest">Añadidos recientemente</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="px-3 py-2 text-sm border border-[var(--color-border)] rounded text-[var(--color-text-secondary)] hover:bg-[#333333] hover:text-white transition-colors"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        </div>

        {categories.length > 0 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoría">
            <button
              type="button"
              onClick={() => updateFilter('category_id', '')}
              aria-pressed={!currentCategory}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                !currentCategory
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'bg-[#1a1a1a] text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:border-[var(--color-primary)]'
              }`}
            >
              Todas
            </button>
            {categories.map((category) => {
              const isActive = currentCategory === String(category.id);
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => updateFilter('category_id', isActive ? '' : String(category.id))}
                  aria-pressed={isActive}
                  className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'bg-[#1a1a1a] text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:border-[var(--color-primary)]'
                  }`}
                >
                  {category.name}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {isLoading ? (
        <p className="text-center p-8 text-[var(--color-text-secondary)]">Cargando juegos...</p>
      ) : error ? (
        <div className="max-w-xl mx-auto p-4 bg-red-900/30 border border-red-700 text-red-200 rounded text-center mb-8">
          {error}
        </div>
      ) : games.length === 0 ? (
        <div className="text-center p-10 bg-[#262626] border border-[var(--color-border)] rounded-lg">
          <p className="text-[var(--color-text-secondary)] mb-4">
            No se encontraron videojuegos con los filtros seleccionados.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="px-4 py-2 bg-[var(--color-primary)] text-white rounded font-medium hover:opacity-90 transition-opacity"
            >
              Ver todo el catálogo
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-6">
            {games.map(game => (
              <Card
                key={game.id}
                title={game.title}
                imageUrl={game.cover_image_url}
                linkUrl={`/games/${game.slug || game.id}`}
                badge={
                  typeof game.guides_count === 'number' && game.guides_count > 0
                    ? `${game.guides_count} ${game.guides_count === 1 ? 'guía' : 'guías'}`
                    : undefined
                }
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


