import React from 'react';
import ReactMarkdown from 'react-markdown';
import { API_ORIGIN, buildStorageUrl } from '@/config';
import { getVideoEmbedUrl } from '@/lib/videoEmbed';
import type { GuideSection } from '@/types';

interface GuideSectionRendererProps {
  section: GuideSection;
}

const GuideSectionRenderer: React.FC<GuideSectionRendererProps> = ({ section }) => {
  switch (section.type) {
    case 'text':
      return (
        <div className="prose prose-invert prose-guide max-w-none text-[var(--color-text-primary)] mb-4">
          <ReactMarkdown>{section.content || ''}</ReactMarkdown>
        </div>
      );

    case 'image': {
      const imageSrc = section.image_path ? buildStorageUrl(section.image_path) : null;

      return (
        <div className="my-4 flex justify-center">
          {imageSrc ? (
            <img
              src={imageSrc}
              alt="Sección de la guía"
              loading="lazy"
              className="max-w-full h-auto rounded-lg border border-[var(--color-accent)] md:max-w-xl lg:max-w-2xl"
              onError={(event) => {
                if (!section.image_path) return;
                const fallback = `${API_ORIGIN}/storage/${section.image_path.replace(/^\/+/, '')}`;
                if (event.currentTarget.src !== fallback) {
                  event.currentTarget.src = fallback;
                } else {
                  event.currentTarget.onerror = null;
                  event.currentTarget.style.display = 'none';
                }
              }}
            />
          ) : (
            <div className="text-sm text-[var(--color-text-secondary)] italic">
              Imagen no disponible
            </div>
          )}
        </div>
      );
    }

    case 'video': {
      const embedUrl = section.content ? getVideoEmbedUrl(section.content) : null;

      return embedUrl ? (
        <div className="my-4 aspect-video">
          <iframe
            className="w-full h-full rounded-lg border border-[var(--color-accent)]"
            src={embedUrl}
            title="Video de la guía"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : (
        <p className="text-red-400">Video no válido: {section.content}</p>
      );
    }

    default:
      return <p className="text-[var(--color-text-secondary)]">Tipo de sección desconocido</p>;
  }
};

export default GuideSectionRenderer;
