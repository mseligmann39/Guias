import React from 'react';
import { Link } from 'react-router-dom';

const Footer: React.FC = () => {
  return (
    <footer className="mt-auto border-t border-[var(--color-border)] bg-[var(--color-bg)] py-6 px-8 text-sm text-[var(--color-text-secondary)]">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <p>© {new Date().getFullYear()} TGuias — Plataforma de Guías de Videojuegos</p>
        <div className="flex items-center gap-6">
          <Link to="/" className="hover:text-[var(--color-primary)] transition-colors">
            Catálogo
          </Link>
          <Link to="/guides/create" className="hover:text-[var(--color-primary)] transition-colors">
            Crear Guía
          </Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
