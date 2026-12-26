import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import MainLogo from '../components/layout/MainLogo';
import { resetPassword } from '../context/api';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getApiErrorMessage } from '@/lib/errors';

function ResetPasswordPage() {
  useDocumentTitle('Restablecer Contraseña');
  const navigate = useNavigate();
  const { token: paramToken } = useParams<{ token?: string }>();
  const [searchParams] = useSearchParams();

  const token = paramToken || searchParams.get('token') || '';
  const [email, setEmail] = useState<string>(() => searchParams.get('email') || '');
  const [password, setPassword] = useState<string>('');
  const [passwordConfirmation, setPasswordConfirmation] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError('Falta el token de recuperación. Solicita un nuevo enlace desde "Recuperar Contraseña".');
      return;
    }

    if (password.length < 8) {
      setError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }

    if (password !== passwordConfirmation) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await resetPassword({
        token,
        email: email.trim(),
        password,
        password_confirmation: passwordConfirmation,
      });
      toast.success(response.data.message || 'Contraseña restablecida correctamente');
      navigate('/login?reset=1', { replace: true });
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'No se pudo restablecer la contraseña. Solicita un nuevo enlace.'));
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
        <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-6 text-center">
          Nueva Contraseña
        </h1>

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
            <label htmlFor="reset-email" className="text-sm font-medium text-[var(--color-text-primary)]">
              Correo electrónico
            </label>
            <input
              id="reset-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              required
              autoComplete="email"
              className="p-3 border border-[var(--color-accent)] rounded text-base bg-[var(--color-background)] text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="reset-password" className="text-sm font-medium text-[var(--color-text-primary)]">
              Nueva contraseña
            </label>
            <input
              id="reset-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              required
              minLength={8}
              autoComplete="new-password"
              className="p-3 border border-[var(--color-accent)] rounded text-base bg-[var(--color-background)] text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="reset-password-confirm" className="text-sm font-medium text-[var(--color-text-primary)]">
              Confirmar nueva contraseña
            </label>
            <input
              id="reset-password-confirm"
              type="password"
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
              placeholder="Repite la nueva contraseña"
              required
              minLength={8}
              autoComplete="new-password"
              className="p-3 border border-[var(--color-accent)] rounded text-base bg-[var(--color-background)] text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 p-3 bg-[var(--color-primary)] text-[var(--color-text-primary)] border-none rounded text-base cursor-pointer font-bold transition-all duration-200 hover:opacity-90 hover:shadow-[0_0_15px_rgba(231,0,0,0.5)] disabled:opacity-50"
          >
            {isSubmitting ? 'Actualizando...' : 'Guardar nueva contraseña'}
          </button>

          <p className="text-sm text-[var(--color-text-secondary)] text-center">
            <Link to="/forgot-password" className="text-[var(--color-primary)] hover:underline">
              Solicitar otro enlace
            </Link>
            {' · '}
            <Link to="/login" className="text-[var(--color-primary)] hover:underline">
              Iniciar sesión
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default ResetPasswordPage;
