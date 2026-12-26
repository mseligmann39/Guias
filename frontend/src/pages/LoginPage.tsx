import { useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation, useSearchParams, Link } from 'react-router-dom';
import MainLogo from '../components/layout/MainLogo';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getApiErrorMessage } from '@/lib/errors';

function LoginPage() {
  useDocumentTitle('Iniciar Sesión');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/';
  const isEmailVerifiedNotice = searchParams.get('verified') === '1';
  const isPasswordResetNotice = searchParams.get('reset') === '1';

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login(email, password);
      navigate(fromPath, { replace: true });
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Error al iniciar sesión.'));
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
        <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-6 text-center">Iniciar Sesión</h1>
        {isEmailVerifiedNotice && (
          <div role="status" className="p-3 bg-emerald-900/30 border border-emerald-700 text-emerald-200 rounded mb-4 text-sm">
            Tu correo electrónico ha sido verificado correctamente.
          </div>
        )}
        {isPasswordResetNotice && (
          <div role="status" className="p-3 bg-emerald-900/30 border border-emerald-700 text-emerald-200 rounded mb-4 text-sm">
            Tu contraseña se ha actualizado. Inicia sesión con tus nuevas credenciales.
          </div>
        )}
        {error && (
          <div role="alert" className="p-3 bg-red-900/30 border border-red-700 text-red-200 rounded mb-4">{error}</div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="email"
            aria-label="Correo electrónico"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="Email"
            required
            autoComplete="email"
            className="p-3 border border-[var(--color-accent)] rounded text-base bg-[var(--color-background)] text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
          />
          <input
            type="password"
            aria-label="Contraseña"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Contraseña"
            required
            autoComplete="current-password"
            className="p-3 border border-[var(--color-accent)] rounded text-base bg-[var(--color-background)] text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
          />
          <div className="flex justify-end -mt-1">
            <Link to="/forgot-password" className="text-sm text-[var(--color-primary)] hover:underline">
              ¿Olvidaste tu contraseña?
            </Link>
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 p-3 bg-[var(--color-primary)] text-[var(--color-text-primary)] border-none rounded text-base cursor-pointer font-bold transition-all duration-200 hover:opacity-90 hover:shadow-[0_0_15px_rgba(231,0,0,0.5)] disabled:opacity-50"
          >
            {isSubmitting ? 'Iniciando sesión...' : 'Iniciar sesión'}
          </button>
          <p className="text-sm text-[var(--color-text-secondary)] text-center">
            ¿No tienes una cuenta?{' '}
            <Link to="/register" className="text-[var(--color-primary)] hover:underline">Regístrate aquí</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default LoginPage;
