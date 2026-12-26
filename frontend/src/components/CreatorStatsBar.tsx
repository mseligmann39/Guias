import React, { useEffect, useState } from 'react';
import { getUserStats } from '@/context/api';
import type { CreatorStats } from '@/types';

interface CreatorStatsBarProps {
  userId: number | string;
}

const CreatorStatsBar: React.FC<CreatorStatsBarProps> = ({ userId }) => {
  const [stats, setStats] = useState<CreatorStats | null>(null);

  useEffect(() => {
    let active = true;

    const loadStats = async () => {
      try {
        const res = await getUserStats(userId);
        if (active) {
          setStats(res.data as CreatorStats);
        }
      } catch {
        if (active) {
          setStats(null);
        }
      }
    };

    void loadStats();
    return () => {
      active = false;
    };
  }, [userId]);

  if (!stats) {
    return null;
  }

  return (
    <section
      aria-label="Estadísticas de creador"
      className="grid grid-cols-2 md:grid-cols-4 gap-4 my-6"
    >
      <div className="bg-[#2a2a2a] border border-[var(--color-border)] rounded-lg p-4 text-center">
        <p className="text-2xl font-bold text-[var(--color-text-primary)]">{stats.guides_count}</p>
        <p className="text-xs uppercase tracking-wide text-[var(--color-text-secondary)] mt-1">
          Guías publicadas
        </p>
      </div>
      <div className="bg-[#2a2a2a] border border-[var(--color-border)] rounded-lg p-4 text-center">
        <p className="text-2xl font-bold text-yellow-400">
          {stats.average_rating !== null ? `${stats.average_rating.toFixed(1)} ★` : '—'}
        </p>
        <p className="text-xs uppercase tracking-wide text-[var(--color-text-secondary)] mt-1">
          Media global
        </p>
      </div>
      <div className="bg-[#2a2a2a] border border-[var(--color-border)] rounded-lg p-4 text-center">
        <p className="text-2xl font-bold text-[var(--color-primary)]">{stats.favorites_received}</p>
        <p className="text-xs uppercase tracking-wide text-[var(--color-text-secondary)] mt-1">
          Favoritos recibidos
        </p>
      </div>
      <div className="bg-[#2a2a2a] border border-[var(--color-border)] rounded-lg p-4 text-center">
        <p className="text-2xl font-bold text-[var(--color-text-primary)]">{stats.total_views}</p>
        <p className="text-xs uppercase tracking-wide text-[var(--color-text-secondary)] mt-1">
          Vistas totales
        </p>
      </div>
    </section>
  );
};

export default CreatorStatsBar;
