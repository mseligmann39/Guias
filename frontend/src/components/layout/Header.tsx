import { Link, useNavigate } from 'react-router-dom';
import MainLogo from './MainLogo';
import { useAuth } from '../../context/AuthContext';
import SearchBar from '../ui/SearchBar';

function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch {
      navigate('/');
    }
  };

  return (
    <header className="flex flex-wrap justify-between items-center gap-4 py-4 px-4 sm:px-8 bg-[var(--color-background)] border-b border-[var(--color-accent)] w-full box-border">
      <MainLogo />

      <div className="flex-grow min-w-[220px] max-w-full md:max-w-[500px] order-3 md:order-2 w-full md:w-auto">
        <SearchBar />
      </div>

      <nav className="flex flex-wrap items-center gap-3 sm:gap-6 order-2 md:order-3">
        {user ? (
          <>
            {!!user.is_admin && (
              <Link
                to="/admin"
                className="px-3 py-2 bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-text-primary)] rounded transition-colors"
              >
                Admin
              </Link>
            )}
            <span className="hidden lg:inline text-[var(--color-text-secondary)]">
              Bienvenido, {user.name}!
            </span>
            <Link
              to="/profile"
              aria-label="Ir a mi perfil"
              className="flex items-center justify-center w-10 h-10 text-2xl bg-[var(--color-accent)] rounded-full transition-transform duration-200 hover:scale-110"
            >
              {user.profileIcon || '👤'}
            </Link>
            <button
              type="button"
              onClick={() => { void handleLogout(); }}
              className="bg-transparent text-[var(--color-text-primary)] border border-[var(--color-primary)] py-2 px-4 rounded cursor-pointer font-body transition-all duration-200 hover:bg-[var(--color-primary)] hover:text-[var(--color-text-primary)]"
            >
              Cerrar sesión
            </button>
          </>
        ) : (
          <Link
            to="/login"
            className="text-[var(--color-text-secondary)] no-underline text-base transition-colors duration-200 hover:text-[var(--color-primary)]"
          >
            Iniciar Sesión
          </Link>
        )}
      </nav>
    </header>
  );
}

export default Header;


