import React from 'react';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const NotFoundPage: React.FC = () => {
  useDocumentTitle('Página no encontrada');

  return (
    <main className="max-w-2xl mx-auto px-6 py-20 text-center">
      <p className="text-6xl font-bold text-[var(--color-primary)] mb-4">404</p>
      <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-3">
        Página no encontrada
      </h1>
      <p className="text-[var(--color-text-secondary)] mb-8">
        La ruta que estás buscando no existe o ha sido movida.
      </p>
      <Link
        to="/"
        className="inline-block px-6 py-3 bg-[var(--color-primary)] text-white font-semibold rounded hover:opacity-90 transition-opacity"
      >
        Volver al catálogo
      </Link>
    </main>
  );
};

export default NotFoundPage;
