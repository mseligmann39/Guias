import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';

const AppLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-background)] text-[var(--color-text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:bg-[var(--color-primary)] focus:text-white focus:rounded focus:font-medium"
      >
        Saltar al contenido principal
      </a>
      <Header />
      <div id="main-content" className="flex-1" tabIndex={-1}>
        <Outlet />
      </div>
      <Footer />
    </div>
  );
};

export default AppLayout;

