import { useEffect } from 'react';

const DEFAULT_TITLE = 'TGuías — Guías de Videojuegos';
const DEFAULT_DESCRIPTION = 'Descubre videojuegos y guías modulares creadas por la comunidad en TGuías.';

export function useDocumentTitle(title?: string, description?: string): void {
  useEffect(() => {
    document.title = title ? `${title} | TGuías` : DEFAULT_TITLE;

    const metaDescription = description?.trim() || DEFAULT_DESCRIPTION;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = metaDescription;
  }, [title, description]);
}
