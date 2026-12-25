import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getAdminReports, updateAdminReport } from '@/context/api';
import { getApiErrorMessage } from '@/lib/errors';
import HeaderAdmin from './HeaderAdmin';
import { REPORT_REASON_LABELS, type GuideReport, type ReporteEstado } from '@/types';

const AdminReportsPage: React.FC = () => {
  const [reportes, setReportes] = useState<GuideReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [estadoFilter, setEstadoFilter] = useState<ReporteEstado>('pendiente');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchReportes = useCallback(async (p = 1, estado: ReporteEstado = 'pendiente') => {
    setLoading(true);
    try {
      const res = await getAdminReports({ page: p, estado, per_page: 20 });
      setReportes(res.data.data || []);
      setTotalPages(Math.max(res.data.last_page || 1, 1));
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Error al cargar los reportes'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchReportes(page, estadoFilter);
  }, [page, estadoFilter, fetchReportes]);

  const handleChangeEstado = async (reporte: GuideReport, nuevoEstado: ReporteEstado) => {
    try {
      await updateAdminReport(reporte.id, { estado: nuevoEstado });
      toast.success(`Reporte marcado como ${nuevoEstado}`);
      await fetchReportes(page, estadoFilter);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Error al actualizar el estado'));
    }
  };

  return (
    <div>
      <HeaderAdmin />
      <div className="max-w-7xl mx-auto p-6 text-[var(--color-text-primary)]">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6">
          <h1 className="text-3xl font-bold">Reportes de Guías</h1>
          <select
            aria-label="Filtrar reportes por estado"
            value={estadoFilter}
            onChange={(e) => {
              setEstadoFilter(e.target.value as ReporteEstado);
              setPage(1);
            }}
            className="p-2 border border-[var(--color-border)] rounded bg-[#1e1e1e] text-white w-full sm:w-52"
          >
            <option value="pendiente">Pendientes</option>
            <option value="revisado">Revisados</option>
            <option value="ignorado">Ignorados</option>
          </select>
        </div>

        {loading && <div>Cargando reportes...</div>}

        {!loading && reportes.length === 0 && (
          <div className="text-[var(--color-text-secondary)]">No hay reportes en estado &ldquo;{estadoFilter}&rdquo;.</div>
        )}

        {!loading && reportes.length > 0 && (
          <div className="bg-[var(--color-bg-secondary)] border border-[var(--color-accent)] rounded-lg overflow-x-auto">
            <table className="w-full min-w-[700px] divide-y divide-[#3a3a3a]">
              <thead className="bg-[var(--color-bg)]">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Guía</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Razón</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Detalle</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Reportado por</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Fecha</th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3a3a3a]">
                {reportes.map(r => (
                  <tr key={r.id} className="bg-[var(--color-bg-secondary)]">
                    <td className="px-6 py-4 font-medium">
                      <Link to={`/admin/reports/${r.id}`} className="text-[var(--color-primary)] hover:underline">
                        {r.guia?.title || `#${r.guide_id}`}
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-sm text-[var(--color-text-secondary)]">
                      {REPORT_REASON_LABELS[r.razon] ?? r.razon}
                    </td>
                    <td className="px-6 py-4 text-sm text-[var(--color-text-secondary)]">{r.detalle_opcional || '-'}</td>
                    <td className="px-6 py-4 text-sm text-[var(--color-text-secondary)]">{r.usuario?.name || 'Anónimo'}</td>
                    <td className="px-6 py-4 text-sm text-[var(--color-text-secondary)]">{new Date(r.created_at).toLocaleString()}</td>
                    <td className="px-6 py-4 text-right text-sm font-medium whitespace-nowrap">
                      {r.estado !== 'revisado' && (
                        <button
                          type="button"
                          onClick={() => { void handleChangeEstado(r, 'revisado'); }}
                          className="text-green-400 hover:text-green-300 mr-4"
                        >
                          Marcar revisado
                        </button>
                      )}
                      {r.estado !== 'ignorado' && (
                        <button
                          type="button"
                          onClick={() => { void handleChangeEstado(r, 'ignorado'); }}
                          className="text-gray-400 hover:text-gray-300"
                        >
                          Ignorar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex justify-between items-center mt-4">
          <button
            type="button"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="px-4 py-2 border border-[var(--color-accent)] rounded disabled:opacity-50"
          >
            Anterior
          </button>
          <span className="text-sm">Página {page} de {totalPages}</span>
          <button
            type="button"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="px-4 py-2 border border-[var(--color-accent)] rounded disabled:opacity-50"
          >
            Siguiente
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminReportsPage;

