import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { resendVerificationEmail } from '../context/api';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getApiErrorMessage } from '@/lib/errors';
import CreatorStatsBar from '@/components/CreatorStatsBar';
import UserGuides from '../components/UserGuides';
import UserLists from '../components/UserList';

function ProfilePage() {
  const { user, loading: userLoading, refreshUser } = useAuth();
  const [searchParams] = useSearchParams();
  const [sendingVerification, setSendingVerification] = useState(false);

  useDocumentTitle(user ? `Perfil de ${user.name}` : 'Mi Perfil');

  useEffect(() => {
    if (searchParams.get('verified') === '1') {
      void refreshUser();
    }
  }, [searchParams, refreshUser]);

  const handleResendVerification = async () => {
    setSendingVerification(true);
    try {
      const response = await resendVerificationEmail();
      toast.success(response.data.message || 'Correo de verificación enviado');
      if (response.data.already_verified) {
        await refreshUser();
      }
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'No se pudo enviar el correo de verificación.'));
    } finally {
      setSendingVerification(false);
    }
  };

  if (userLoading) {
    return (
      <div className="max-w-4xl mx-auto p-8 text-center text-[var(--color-text-primary)]">
        Cargando perfil...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-red-900/30 border border-red-700 text-red-200 p-4 rounded text-center">
          Necesitas iniciar sesión para ver tu perfil.
        </div>
      </div>
    );
  }

  const isEmailVerified = Boolean(user.email_verified_at);

  return (
    <main className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold text-center text-[var(--color-primary)] mb-8">
        Perfil de {user.name}
      </h1>

      <section className="bg-[#2a2a2a] border border-[var(--color-accent)] rounded-lg p-6 mb-8">
        <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-4 pb-2 border-b border-[var(--color-accent)]">
          Información de la cuenta
        </h2>
        <div className="space-y-3 text-[var(--color-text-primary)]">
          <p>
            <span className="font-medium">Nombre:</span> {user.name}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <p>
              <span className="font-medium">Email:</span> {user.email}
            </p>
            {isEmailVerified ? (
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded bg-emerald-900/40 border border-emerald-700 text-emerald-200">
                Verificado
              </span>
            ) : (
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded bg-amber-900/40 border border-amber-700 text-amber-200">
                Sin verificar
              </span>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link
              to="/edit-profile"
              className="inline-block px-4 py-2 bg-[var(--color-primary)] text-[var(--color-text-primary)] font-medium rounded hover:opacity-90 transition-all hover:shadow-[0_0_15px_rgba(231,0,0,0.3)]"
            >
              Editar perfil
            </Link>
            {!isEmailVerified && (
              <button
                type="button"
                disabled={sendingVerification}
                onClick={() => {
                  void handleResendVerification();
                }}
                className="px-4 py-2 bg-transparent border border-[var(--color-border)] hover:border-[var(--color-primary)] text-[var(--color-text-primary)] text-sm font-medium rounded transition-colors disabled:opacity-50"
              >
                {sendingVerification ? 'Enviando...' : 'Enviar correo de verificación'}
              </button>
            )}
          </div>
        </div>
      </section>

      <CreatorStatsBar userId={user.id} />

      <div className="space-y-8">
        <UserLists />
        <UserGuides />
      </div>
    </main>
  );
}

export default ProfilePage;
