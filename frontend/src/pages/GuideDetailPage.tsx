import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '@/context/api';
import { useAuth } from '@/context/AuthContext';
import { buildStorageUrl } from '@/config';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getApiErrorMessage } from '@/lib/errors';
import type { Guide, Comment as CommentType } from '@/types';
import CommentList from '../components/CommentList';
import CommentInput from '../components/CommentInput';
import StarRating from '../components/StarRating';
import StarInput, { type RatingUpdateResult } from '@/components/StarInput';
import GuideListActions from '@/components/GuideListActions';
import GuideSectionRenderer from '@/components/GuideSectionRenderer';
import ConfirmModal from '@/components/ui/ConfirmModal';

const resolveUserAvatar = (icon?: string | null) => {
  if (!icon) {
    return { type: 'image' as const, src: '/favicon.png' };
  }

  const trimmed = icon.trim();
  const looksLikeImage =
    /^(https?:|data:)/i.test(trimmed) ||
    trimmed.startsWith('/') ||
    trimmed.includes('/');

  if (looksLikeImage) {
    return {
      type: 'image' as const,
      src: buildStorageUrl(trimmed) ?? trimmed,
    };
  }

  return { type: 'emoji' as const, value: trimmed };
};

const GuideDetailPage: React.FC = () => {
  const { guideId } = useParams<{ guideId: string }>();
  const navigate = useNavigate();
  const { user: currentUser, loading: userLoading } = useAuth();

  const [guide, setGuide] = useState<Guide | null>(null);
  const [comments, setComments] = useState<CommentType[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  useDocumentTitle(guide?.title);

  const fetchGuideData = useCallback(async () => {
    if (!guideId) return;
    setError(null);
    try {
      const guideRes = await api.get<Guide>(`/guides/${guideId}`);
      setGuide(guideRes.data);
      setComments(guideRes.data.comments || []);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'No se pudo cargar la guía.'));
    } finally {
      setLoading(false);
    }
  }, [guideId]);

  useEffect(() => {
    setLoading(true);
    void fetchGuideData();
  }, [fetchGuideData]);

  if (loading || userLoading) {
    return (
      <main className="text-center p-12 text-[var(--color-text-secondary)]">
        Cargando guía...
      </main>
    );
  }

  if (error) {
    return (
      <main className="text-center p-12 text-red-400">Error: {error}</main>
    );
  }

  if (!guide) {
    return (
      <main className="text-center p-12 text-[var(--color-text-secondary)]">
        Guía no encontrada.
      </main>
    );
  }

  const canEdit = Boolean(
    currentUser && (currentUser.is_admin || (guide.user && currentUser.id === guide.user.id))
  );
  const authorAvatar = guide.user ? resolveUserAvatar(guide.user.profileIcon) : null;

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      await api.delete(`/guides/${guide.id}`);
      toast.success('Guía eliminada correctamente');
      setShowDeleteModal(false);
      if (guide.game) {
        navigate(`/games/${guide.game.slug || guide.game.id}`);
      } else {
        navigate('/profile');
      }
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'No se pudo eliminar la guía.'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleRatingSubmitted = (result: RatingUpdateResult) => {
    if (typeof result.average_rating === 'number' && typeof result.rating_count === 'number') {
      setGuide(prev =>
        prev
          ? {
              ...prev,
              user_rating: result.rating,
              average_rating: result.average_rating,
              rating_count: result.rating_count,
            }
          : prev
      );
      return;
    }
    void fetchGuideData();
  };

  const handleCommentPosted = (newComment?: CommentType) => {
    if (newComment && newComment.id) {
      setComments(prev => [...prev, newComment]);
      return;
    }
    void fetchGuideData();
  };

  return (
    <main className="max-w-xl md:max-w-3xl lg:max-w-5xl xl:max-w-7xl mx-auto p-6">
        <article className="bg-[#2a2a2a] border border-[var(--color-accent)] rounded-lg p-8 shadow-lg">
          {guide.status === 'draft' && (
            <div className="mb-6 p-3 rounded bg-amber-900/40 border border-amber-600 text-amber-200 text-sm font-medium">
              Esta guía es un <strong>borrador privado</strong>: solo tú y los administradores podéis verla hasta que la publiques.
            </div>
          )}

          <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-6 pb-4 border-b border-[var(--color-accent)]">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-bold text-[var(--color-text-primary)]">
                  {guide.title}
                </h1>
                {guide.status === 'draft' && (
                  <span className="px-2.5 py-0.5 text-xs font-semibold rounded bg-amber-900/50 border border-amber-600 text-amber-200">
                    Borrador
                  </span>
                )}
              </div>
              {guide.game && (
                <p className="text-lg text-[var(--color-text-secondary)] mt-2">
                  Para:
                  <Link
                    to={`/games/${guide.game.slug || guide.game.id}`}
                    className="text-[var(--color-primary)] hover:underline ml-1"
                  >
                    {guide.game.title}
                  </Link>
                </p>
              )}
            </div>
            <div className="mt-4 sm:mt-0 flex flex-wrap items-center gap-3 self-start sm:self-center">
              {canEdit && (
                <>
                  <Link
                    to={`/guides/edit/${guide.id}`}
                    className="px-4 py-2 bg-blue-600 text-white font-medium rounded hover:bg-blue-700 transition-colors"
                  >
                    Editar Guía
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShowDeleteModal(true)}
                    className="px-4 py-2 bg-red-600 text-white font-medium rounded hover:bg-red-700 transition-colors"
                  >
                    Eliminar
                  </button>
                </>
              )}
              {guide.status !== 'draft' && (
                <GuideListActions guideId={guide.id} initialStatus={guide.list_status} />
              )}
            </div>
          </div>

          {guide.user && (
            <div className="mb-6 flex items-center space-x-3">
              {authorAvatar?.type === 'image' ? (
                <img
                  src={authorAvatar.src}
                  alt={guide.user.name}
                  className="w-10 h-10 rounded-full bg-gray-700 object-cover"
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = '/favicon.png';
                  }}
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center text-2xl">
                  {authorAvatar?.value || '👤'}
                </div>
              )}
              <div>
                <p className="text-[var(--color-text-primary)] font-semibold">
                  Por:
                  <Link
                    to={`/profile/${guide.user.id}`}
                    className="text-[var(--color-primary)] hover:underline ml-1"
                  >
                    {guide.user.name}
                  </Link>
                </p>
                <p className="text-sm text-[var(--color-text-secondary)]">
                  Publicado el: {new Date(guide.created_at || '').toLocaleDateString()}
                  {typeof guide.views === 'number' && (
                    <> • {guide.views} {guide.views === 1 ? 'vista' : 'vistas'}</>
                  )}
                </p>
              </div>
            </div>
          )}

          <div className="mb-6">
            <h3 className="text-lg font-medium text-[var(--color-text-primary)] mb-2">Valoración</h3>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
              <StarRating
                rating={guide.average_rating || 0}
                count={guide.rating_count || 0}
              />
            </div>

            {currentUser && guide.status !== 'draft' && (
              <div className="mt-4">
                <p className="text-sm text-[var(--color-text-secondary)] mb-1">Tu valoración:</p>
                <StarInput
                  guideId={guide.id}
                  initialValue={guide.user_rating || 0}
                  onRatingSubmitted={handleRatingSubmitted}
                />
              </div>
            )}
          </div>

          <div className="guide-content-sections space-y-4">
            {guide.sections && guide.sections.length > 0 ? (
              guide.sections.map(section => (
                <GuideSectionRenderer key={section.id} section={section} />
              ))
            ) : (
              <p className="text-[var(--color-text-secondary)]">
                Esta guía aún no tiene contenido.
              </p>
            )}
          </div>
        </article>

        <section className="mt-8">
          <CommentList comments={comments} />

          {currentUser && guide.status !== 'draft' && (
            <CommentInput
              guideId={guide.id}
              onCommentPosted={handleCommentPosted}
            />
          )}
        </section>

        <ConfirmModal
          open={showDeleteModal}
          title="Eliminar guía"
          message={`¿Estás seguro de que quieres eliminar "${guide.title}"? Esta acción no se puede deshacer.`}
          confirmLabel="Eliminar"
          isLoading={isDeleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setShowDeleteModal(false)}
        />
      </main>
  );
};

export default GuideDetailPage;
