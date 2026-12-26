import { Link } from 'react-router-dom';
import type { Guide } from '@/types';

interface GuideListProps {
  guides: Guide[];
}

function GuideList({ guides }: GuideListProps) {
  if (guides.length === 0) {
    return null;
  }

  return (
    <ul className="space-y-2">
      {guides.map(guide => (
        <li key={guide.id}>
          <Link
            to={`/guides/${guide.slug || guide.id}`}
            className="block p-3 bg-[#1e1e1e] border border-[var(--color-border)] rounded hover:border-[var(--color-primary)] transition-colors text-[var(--color-text-primary)]"
          >
            <span className="font-medium">{guide.title}</span>
            {guide.game?.title && (
              <span className="ml-2 text-sm text-[var(--color-text-secondary)]">
                — {guide.game.title}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default GuideList;
