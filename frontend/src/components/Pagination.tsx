import type { PaginationLink } from '@/types';

interface PaginationProps {
  links: PaginationLink[];
  onPageChange: (url: string) => void;
}

const labelMap: Record<string, string> = {
  '&laquo; Previous': 'Anterior',
  'Next &raquo;': 'Siguiente',
};

function Pagination({ links, onPageChange }: PaginationProps) {
  if (!links || links.length <= 3) {
    return null;
  }

  return (
    <nav className="flex justify-center my-8" aria-label="Paginación">
      <ul className="flex flex-wrap items-center justify-center gap-2">
        {links.map((link, index) => {
          const itemKey = `${link.label}-${index}`;

          if (!link.url) {
            return (
              <li key={itemKey} className="px-4 py-2 rounded text-gray-500">
                <span dangerouslySetInnerHTML={{ __html: labelMap[link.label] || link.label }} />
              </li>
            );
          }

          return (
            <li key={itemKey}>
              <button
                type="button"
                onClick={() => link.url && onPageChange(link.url)}
                className={`
                  px-4 py-2 rounded transition-colors
                  ${link.active ? 'bg-[var(--color-primary)] text-white font-bold' : 'bg-[#2a2a2a] text-white hover:bg-gray-700'}
                  ${(link.label.includes('Previous') || link.label.includes('Next')) ? 'font-medium' : ''}
                `}
                aria-current={link.active ? 'page' : undefined}
                disabled={!link.url}
              >
                <span dangerouslySetInnerHTML={{ __html: labelMap[link.label] || link.label }} />
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default Pagination;
