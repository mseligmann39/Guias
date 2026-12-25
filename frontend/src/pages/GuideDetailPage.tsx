import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '@/context/api';
import { useAuth } from '@/context/AuthContext';
import { buildStorageUrl } from '@/config';
import { getApiErrorMessage } from '@/lib/errors';
import type { Guide, Comment as CommentType } from '@/types';
import Header from '../components/layout/Header';
import CommentList from '../components/CommentList';
import CommentInput from '../components/CommentInput';
import StarRating from '../components/StarRating';
import StarInput from '@/components/StarInput';
import GuideListActions from '@/components/GuideListActions';
import GuideSectionRenderer from '@/components/GuideSectionRenderer';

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
  const { user: currentUser, loading: userLoading } = useAuth();

  const [guide, setGuide] = useState<Guide | null>(null);
  const [comments, setComments] = useState<CommentType[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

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
      <>
        <Header />
        <main className="text-center p-12 text-[var(--color-text-secondary)]">
          Cargando guía...
        </main>
      </>
    );
  }

  if (error) {
    return (
      <>
        <Header />
        <main className="text-center p-12 text-red-400">Error: {error}</main>
      </>
    );
  }

  if (!guide) {
    return (
      <>
        <Header />
        <main className="text-center p-12 text-[var(--color-text-secondary)]">
          Guía no encontrada.
        </main>
      </>
    );
  }

  const isAuthor = Boolean(currentUser && guide.user && currentUser.id === guide.user.id);
  const authorAvatar = guide.user ? resolveUserAvatar(guide.user.profileIcon) : null;

  return (
    <>
      <Header />
      <main className="max-w-xl md:max-w-3xl lg:max-w-5xl xl:max-w-7xl mx-auto p-6">
        <article className="bg-[#2a2a2a] border border-[var(--color-accent)] rounded-lg p-8 shadow-lg">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-6 pb-4 border-b border-[var(--color-accent)]">
            <div>
              <h1 className="text-3xl font-bold text-[var(--color-text-primary)]">
                {guide.title}
              </h1>
              {guide.game && (
                <p className="text-lg text-[var(--color-text-secondary)] mt-2">
                  Para:
                  <Link
                    to={`/games/${guide.game.id}`}
                    className="text-[var(--color-primary)] hover:underline ml-1"
                  >
                    {guide.game.title}
                  </Link>
                </p>
              )}
            </div>
            {isAuthor && (
              <Link
                to={`/guides/edit/${guide.id}`}
                className="mt-4 sm:mt-0 px-5 py-2 bg-blue-600 text-white font-medium rounded hover:bg-blue-700 transition-colors"
              >
                Editar Guía
              </Link>
            )}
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
              <span className="text-sm text-[var(--color-text-secondary)]">
                ({guide.rating_count || 0} valoraciones)
              </span>
            </div>

            {currentUser && (
              <div className="mt-4">
                <p className="text-sm text-[var(--color-text-secondary)] mb-1">Tu valoración:</p>
                <StarInput
                  guideId={guide.id}
                  initialValue={guide.user_rating || 0}
                  onRatingSubmitted={() => { void fetchGuideData(); }}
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

        <GuideListActions guideId={guide.id} initialStatus={guide.list_status} />

        <section className="mt-8">
          <h2 className="text-2xl font-semibold text-[var(--color-text-primary)] mb-4">
            Comentarios
          </h2>

          <CommentList comments={comments} />

          {currentUser && (
            <CommentInput
              guideId={guide.id}
              onCommentPosted={() => { void fetchGuideData(); }}
            />
          )}
        </section>
      </main>
    </>
  );
};

export default GuideDetailPage;
