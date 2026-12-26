import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Gamepad2, FileText, Flag } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getAdminStats } from '@/context/api';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import HeaderAdmin from './HeaderAdmin';
import type { AdminStats } from '@/types';

const AdminDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);

  useDocumentTitle('Panel de Administración');

  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      try {
        const res = await getAdminStats();
        if (active) {
          setStats(res.data as AdminStats);
        }
      } catch {
        if (active) {
          setStats(null);
        }
      }
    };
    void loadStats();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <HeaderAdmin />
      <div className="max-w-7xl mx-auto p-6 text-[var(--color-text-primary)]">
        <h1 className="text-3xl font-bold mb-4">Panel de Administración</h1>
        <p className="text-lg text-[var(--color-text-secondary)] mb-8">
          Bienvenido, <span className="font-bold text-[var(--color-primary)]">{user?.name}</span>.
        </p>

        {stats && (
          <section aria-label="Resumen de métricas" className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
            <div className="bg-[#2a2a2a] border border-[var(--color-border)] rounded-lg p-4">
              <p className="text-sm text-[var(--color-text-secondary)]">Usuarios</p>
              <p className="text-2xl font-bold mt-1">{stats.total_users}</p>
            </div>
            <div className="bg-[#2a2a2a] border border-[var(--color-border)] rounded-lg p-4">
              <p className="text-sm text-[var(--color-text-secondary)]">Juegos</p>
              <p className="text-2xl font-bold mt-1">{stats.total_games}</p>
            </div>
            <div className="bg-[#2a2a2a] border border-[var(--color-border)] rounded-lg p-4">
              <p className="text-sm text-[var(--color-text-secondary)]">Guías</p>
              <p className="text-2xl font-bold mt-1">{stats.total_guides}</p>
              <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                {stats.published_guides} pub. · {stats.draft_guides} borr.
              </p>
            </div>
            <div className="bg-[#2a2a2a] border border-[var(--color-border)] rounded-lg p-4">
              <p className="text-sm text-[var(--color-text-secondary)]">Reportes pendientes</p>
              <p className={`text-2xl font-bold mt-1 ${stats.pending_reports > 0 ? 'text-red-400' : 'text-green-400'}`}>
                {stats.pending_reports}
              </p>
            </div>
            <div className="bg-[#2a2a2a] border border-[var(--color-border)] rounded-lg p-4 col-span-2 lg:col-span-1">
              <p className="text-sm text-[var(--color-text-secondary)]">Vistas totales</p>
              <p className="text-2xl font-bold mt-1">{stats.total_views}</p>
            </div>
          </section>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Link to="/admin/games" className="block p-6 bg-[#2a2a2a] border border-[var(--color-accent)] rounded-lg hover:bg-[#3a3a3a] transition-colors">
            <Gamepad2 size={24} className="mb-3 text-[var(--color-primary)]" aria-hidden="true" />
            <h2 className="text-xl font-semibold mb-2">Gestionar Juegos</h2>
            <p className="text-[var(--color-text-secondary)]">
              Editar descripciones, añadir o eliminar juegos de la base de datos.
            </p>
          </Link>

          <Link to="/admin/users" className="block p-6 bg-[#2a2a2a] border border-[var(--color-accent)] rounded-lg hover:bg-[#3a3a3a] transition-colors">
            <Users size={24} className="mb-3 text-[var(--color-primary)]" aria-hidden="true" />
            <h2 className="text-xl font-semibold mb-2">Gestionar Usuarios</h2>
            <p className="text-[var(--color-text-secondary)]">
              Ver la lista de usuarios, eliminar cuentas spam o problemáticas.
            </p>
          </Link>

          <Link to="/admin/guides" className="block p-6 bg-[#2a2a2a] border border-[var(--color-accent)] rounded-lg hover:bg-[#3a3a3a] transition-colors">
            <FileText size={24} className="mb-3 text-[var(--color-primary)]" aria-hidden="true" />
            <h2 className="text-xl font-semibold mb-2">Gestionar Guías</h2>
            <p className="text-[var(--color-text-secondary)]">
              Moderar y eliminar guías que violen las normas de la comunidad.
            </p>
          </Link>

          <Link to="/admin/reports" className="relative block p-6 bg-[#2a2a2a] border border-[var(--color-accent)] rounded-lg hover:bg-[#3a3a3a] transition-colors">
            <div className="flex items-center justify-between mb-3">
              <Flag size={24} className="text-[var(--color-primary)]" aria-hidden="true" />
              {stats && stats.pending_reports > 0 && (
                <span className="px-2.5 py-0.5 text-xs font-bold bg-red-600 text-white rounded-full">
                  {stats.pending_reports}
                </span>
              )}
            </div>
            <h2 className="text-xl font-semibold mb-2">Ver Reportes</h2>
            <p className="text-[var(--color-text-secondary)]">
              Revisar los reportes enviados por usuarios y tomar acciones.
            </p>
          </Link>
        </div>
      </div>
    </>
  );
};

export default AdminDashboardPage;
