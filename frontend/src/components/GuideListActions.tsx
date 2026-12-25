import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { postGuideListStatus } from '../context/api';
import { useAuth } from '../context/AuthContext';
import type { GuideListStatus } from '@/types';
import ReporteModal from './ReporteModal';

interface GuideListActionsProps {
  guideId: string | number;
  initialStatus?: GuideListStatus;
}

function GuideListActions({ guideId, initialStatus }: GuideListActionsProps) {
  const { user } = useAuth();
  const isAuthenticated = !!user;
  const [showMenu, setShowMenu] = useState(false);
  const [showReporteModal, setShowReporteModal] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const [status, setStatus] = useState<GuideListStatus>(() => initialStatus ?? { is_favorite: false, progress_status: null });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setStatus(initialStatus ?? { is_favorite: false, progress_status: null });
  }, [initialStatus]);

  const handleUpdate = async (updateData: Partial<GuideListStatus>) => {
    if (!isAuthenticated) {
      toast.error('Debes iniciar sesión para hacer esto');
      return;
    }

    const oldStatus = status;
    const newStatus = { ...status, ...updateData };

    setStatus(newStatus);
    setIsSubmitting(true);

    try {
      await postGuideListStatus(guideId, {
        is_favorite: newStatus.is_favorite,
        progress_status: newStatus.progress_status,
      });
    } catch {
      toast.error('No se pudo guardar el cambio. Inténtalo de nuevo.');
      setStatus(oldStatus);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleFavorite = () => {
    void handleUpdate({ is_favorite: !status.is_favorite });
  };

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowMenu(false);
      }
    };

    if (showMenu) {
      document.addEventListener('click', onClick);
      document.addEventListener('keydown', onKeyDown);
    }
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [showMenu]);

  return (
    <nav className="relative inline-flex items-center" ref={menuRef} aria-label="Acciones de guía">
      <button
        type="button"
        onClick={() => setShowMenu(v => !v)}
        className="p-2 rounded-full hover:bg-[var(--color-bg-secondary)] transition-colors"
        aria-label="Acciones de la guía"
        aria-haspopup="true"
        aria-expanded={showMenu}
        aria-controls={`guide-actions-${guideId}`}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="currentColor" viewBox="0 0 20 20">
          <path d="M6 10a2 2 0 11-4 0 2 2 0 014 0zm6 0a2 2 0 11-4 0 2 2 0 014 0zm6 0a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      </button>

      {showMenu && (
        <div id={`guide-actions-${guideId}`} role="menu" className="absolute right-0 top-full mt-2 w-56 bg-slate-800 border border-[var(--color-border)] rounded shadow-lg z-50">
          <ul className="flex flex-col py-2 bg-slate-800" role="none">
            <li role="none">
              <button
                type="button"
                role="menuitem"
                onClick={() => { setShowMenu(false); handleToggleFavorite(); }}
                className={`w-full text-left px-4 py-2 text-sm hover:bg-[var(--color-bg-secondary)] ${!isAuthenticated || isSubmitting ? 'opacity-60 cursor-not-allowed' : ''}`}
                disabled={!isAuthenticated || isSubmitting}
              >
                {status.is_favorite ? '★ Quitar favorito' : '☆ Añadir a favoritos'}
              </button>
            </li>

            <li role="none">
              <button
                type="button"
                role="menuitem"
                onClick={() => { setShowMenu(false); setShowReporteModal(true); }}
                className="w-full text-left px-4 py-2 text-sm hover:bg-[var(--color-bg-secondary)]"
              >
                ⚠️ Reportar guía
              </button>
            </li>

            <li><div className="border-t border-[var(--color-border)] my-1" /></li>

            <li role="none">
              <div className="px-4 py-2 text-sm text-[var(--color-text-secondary)]">Marcar como:</div>
            </li>

            <li role="none">
              <button
                type="button"
                role="menuitem"
                onClick={() => { setShowMenu(false); void handleUpdate({ progress_status: 'todo' }); }}
                className={`w-full text-left px-4 py-2 text-sm hover:bg-[var(--color-bg-secondary)] ${!isAuthenticated || isSubmitting ? 'opacity-60 cursor-not-allowed' : ''}`}
                disabled={!isAuthenticated || isSubmitting}
              >
                Por Hacer
              </button>
            </li>

            <li role="none">
              <button
                type="button"
                role="menuitem"
                onClick={() => { setShowMenu(false); void handleUpdate({ progress_status: 'completed' }); }}
                className={`w-full text-left px-4 py-2 text-sm hover:bg-[var(--color-bg-secondary)] ${!isAuthenticated || isSubmitting ? 'opacity-60 cursor-not-allowed' : ''}`}
                disabled={!isAuthenticated || isSubmitting}
              >
                Completado
              </button>
            </li>

            <li role="none">
              <button
                type="button"
                role="menuitem"
                onClick={() => { setShowMenu(false); void handleUpdate({ progress_status: null }); }}
                className={`w-full text-left px-4 py-2 text-sm hover:bg-[var(--color-bg-secondary)] ${!isAuthenticated || isSubmitting ? 'opacity-60 cursor-not-allowed' : ''}`}
                disabled={!isAuthenticated || isSubmitting}
              >
                Quitar marca
              </button>
            </li>
          </ul>
        </div>
      )}

      {showReporteModal && (
        <ReporteModal guiaId={guideId} onClose={() => setShowReporteModal(false)} />
      )}

      {isSubmitting && <span className="text-sm text-[var(--color-text-secondary)] ml-2">Guardando...</span>}
    </nav>
  );
}

export default GuideListActions;
