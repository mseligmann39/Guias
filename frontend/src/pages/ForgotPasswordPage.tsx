import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import MainLogo from '../components/layout/MainLogo';
import { requestPasswordReset } from '../context/api';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getApiErrorMessage } from '@/lib/errors';

function ForgotPasswordPage() {
  useDocumentTitle('Recuperar Contraseña');
  const [email, setEmail] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);
    setIsSubmitting(true);

    try {
      const response = await requestPasswordReset(email.trim());
      setStatusMessage(
        response.data.message ||
          'Si existe una cuenta asociada a ese correo, recibirás un enlace para restablecer tu contraseña.'
      );
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'No se pudo procesar la solicitud. Inténtalo más tarde.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="py-16 px-4">
      <div className="flex justify-center mb-6">
        <MainLogo />
      </div>
      <div className="max-w-md mx-auto bg-[#2a2a2a] border border-[var(--color-accent)] rounded-lg p-8">
        <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-3 text-center">
          Recuperar Contraseña
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mb-6 text-center">
          Introduce tu correo electrónico y te enviaremos un enlace seguro para crear una nueva contraseña.
        </p>

        {statusMessage && (
          <div
            role="status"
            className="p-3 bg-emerald-900/30 border border-emerald-700 text-emerald-200 rounded mb-4 text-sm"
          >
            {statusMessage}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-3 bg-red-900/30 border border-red-700 text-red-200 rounded mb-4 text-sm"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="forgot-email" className="text-sm font-medium text-[var(--color-text-primary)]">
              Correo electrónico
            </label>
            <input
              id="forgot-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              required
              autoComplete="email"
              className="p-3 border border-[var(--color-accent)] rounded text-base bg-[var(--color-background)] text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 p-3 bg-[var(--color-primary)] text-[var(--color-text-primary)] border-none rounded text-base cursor-pointer font-bold transition-all duration-200 hover:opacity-90 hover:shadow-[0_0_15px_rgba(231,0,0,0.5)] disabled:opacity-50"
          >
            {isSubmitting ? 'Enviando enlace...' : 'Enviar enlace de recuperación'}
          </button>

          <p className="text-sm text-[var(--color-text-secondary)] text-center">
            <Link to="/login" className="text-[var(--color-primary)] hover:underline">
              Volver a iniciar sesión
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default ForgotPasswordPage;
