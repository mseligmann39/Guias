import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { getGuidesByUserId, getPublicUser } from '../context/api';
import { buildStorageUrl } from '@/config';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getApiErrorMessage } from '@/lib/errors';
import CreatorStatsBar from '@/components/CreatorStatsBar';
import GuideList from '../components/GuideList';
import type { Guide, PublicUser } from '@/types';

const resolveAvatar = (icon?: string | null) => {
  if (!icon) {
    return { type: 'emoji' as const, value: '👤' };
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

function UserPublicProfile() {
  const { userId } = useParams<{ userId: string }>();
  const [profileUser, setProfileUser] = useState<PublicUser | null>(null);
  const [guides, setGuides] = useState<Guide[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useDocumentTitle(profileUser ? `Perfil de ${profileUser.name}` : 'Perfil de usuario');

  useEffect(() => {
    if (!userId) return;

    const fetchProfileData = async () => {
      setLoading(true);
      setProfileUser(null);
      setGuides([]);
      setNotFound(false);
      setError(null);

      try {
        const [userRes, guidesRes] = await Promise.all([
          getPublicUser(userId),
          getGuidesByUserId(userId),
        ]);
        setProfileUser(userRes.data as PublicUser);
        setGuides((guidesRes.data as Guide[]) || []);
      } catch (err: unknown) {
        if (axios.isAxiosError(err) && err.response?.status === 404) {
          setNotFound(true);
        } else {
          setError(getApiErrorMessage(err, 'No se pudo cargar el perfil público.'));
        }
      } finally {
        setLoading(false);
      }
    };

    void fetchProfileData();
  }, [userId]);

  if (loading) {
    return (
      <p className="text-center p-8 text-[var(--color-text-secondary)]">Cargando perfil...</p>
    );
  }

  if (notFound) {
    return (
      <main className="max-w-4xl mx-auto p-6 text-center">
        <h1 className="text-3xl font-bold text-[var(--color-primary)] mb-4">Usuario no encontrado</h1>
        <p className="text-[var(--color-text-secondary)] mb-6">
          El perfil que buscas no existe o fue eliminado.
        </p>
        <Link
          to="/"
          className="inline-block px-5 py-2 bg-[var(--color-primary)] text-white rounded font-medium hover:opacity-90 transition-opacity"
        >
          Volver al inicio
        </Link>
      </main>
    );
  }

  if (error) {
    return (
      <main className="max-w-4xl mx-auto p-6">
        <div className="p-4 bg-red-900/30 border border-red-700 text-red-200 rounded text-center">
          {error}
        </div>
      </main>
    );
  }

  const avatar = resolveAvatar(profileUser?.profileIcon);
  const displayName = profileUser?.name || 'Usuario';

  return (
    <main className="max-w-4xl mx-auto p-6">
      <div className="flex flex-col items-center mb-8">
        {avatar.type === 'image' ? (
          <img
            src={avatar.src}
            alt={displayName}
            className="w-16 h-16 rounded-full bg-gray-700 object-cover mb-3 border border-[var(--color-accent)]"
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.src = '/favicon.png';
            }}
          />
        ) : (
          <div className="w-16 h-16 rounded-full bg-[#2a2a2a] border border-[var(--color-accent)] flex items-center justify-center text-3xl mb-3">
            {avatar.value}
          </div>
        )}
        <h1 className="text-3xl font-bold text-center text-[var(--color-primary)]">
          Perfil de {displayName}
        </h1>
      </div>

      {profileUser && <CreatorStatsBar userId={profileUser.id} />}

      <section className="mt-8">
        <h2 className="text-2xl font-semibold text-[var(--color-primary)] mb-6 pb-2 border-b border-[var(--color-accent)]">
          Guías creadas por {displayName}
        </h2>

        <GuideList guides={guides} />

        {guides.length === 0 && (
          <p className="text-[var(--color-text-secondary)] italic">
            Este usuario aún no ha creado ninguna guía.
          </p>
        )}
      </section>
    </main>
  );
}

export default UserPublicProfile;

