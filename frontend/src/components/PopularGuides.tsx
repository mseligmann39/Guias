import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '@/context/api';
import { getApiErrorMessage } from '@/lib/errors';
import type { Guide } from '@/types';

const PopularGuides: React.FC = () => {
  const [guides, setGuides] = useState<Guide[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPopularGuides = async () => {
      try {
        const response = await api.get<Guide[]>('/guides/popular');
        setGuides(response.data);
      } catch (err: unknown) {
        setError(getApiErrorMessage(err, 'Error al cargar las guías populares'));
      } finally {
        setIsLoading(false);
      }
    };

    void fetchPopularGuides();
  }, []);

  if (isLoading) {
    return <div className="text-center py-4">Cargando guías populares...</div>;
  }

  if (error) {
    return <div className="text-center py-4 text-red-500">{error}</div>;
  }

  if (guides.length === 0) {
    return <div className="text-center py-4">No hay guías populares disponibles</div>;
  }

  return (
    <div className="bg-[#2a2a2a] rounded-lg p-6 shadow-lg">
      <h2 className="text-xl font-bold mb-4 text-white">Guías Populares</h2>
      <div className="space-y-4">
        {guides.map((guide) => {
          const ratingRaw = guide.ratings_avg_rating;
          const rating =
            ratingRaw === null || ratingRaw === undefined
              ? null
              : typeof ratingRaw === 'number'
                ? ratingRaw
                : Number(ratingRaw);
          const hasRating = rating !== null && Number.isFinite(rating);

          return (
            <Link
              to={`/guides/${guide.slug || guide.id}`}
              key={guide.id}
              className="block p-3 hover:bg-[#3a3a3a] rounded transition-all duration-300 hover:scale-105 hover:shadow-xl"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-medium text-white">{guide.title}</h3>
                  <p className="text-sm text-gray-400">
                    {guide.game?.title ? `${guide.game.title} • ` : ''}Por {guide.user?.name || 'Autor desconocido'}
                  </p>
                </div>
                {hasRating && (
                  <div className="flex items-center bg-[var(--color-primary)] text-white text-sm px-2 py-1 rounded">
                    {rating.toFixed(1)} ★
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default PopularGuides;
