import { Link } from 'react-router-dom';

interface CardProps {
  imageUrl?: string | null;
  title: string;
  linkUrl: string;
}

function Card({ imageUrl, title, linkUrl }: CardProps) {
  return (
    <div className="relative aspect-[16/10] rounded-lg overflow-hidden transition-transform duration-300 ease-in-out bg-[#262626] hover:scale-105 group border border-[var(--color-border)]">
      <Link to={linkUrl} className="block w-full h-full no-underline">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={`Portada de ${title}`}
            className="w-full h-full object-cover block transition-opacity duration-300 group-hover:opacity-75"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[#262626] text-[var(--color-text-secondary)] text-sm px-4 text-center">
            Sin portada
          </div>
        )}
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/85 to-transparent">
          <h3 className="text-[var(--color-text-primary)] font-heading text-xl m-0">{title}</h3>
        </div>
      </Link>
    </div>
  );
}

export default Card;

