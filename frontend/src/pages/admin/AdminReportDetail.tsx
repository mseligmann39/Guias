import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { getAdminReport, updateAdminReport } from '@/context/api';
import { getApiErrorMessage } from '@/lib/errors';
import GuideSectionRenderer from '@/components/GuideSectionRenderer';
import HeaderAdmin from './HeaderAdmin';
import type { GuideReport, ReporteEstado } from '@/types';

const AdminReportDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [reporte, setReporte] = useState<GuideReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const res = await getAdminReport(id);
        setReporte(res.data);
      } catch (err: unknown) {
        toast.error(getApiErrorMessage(err, 'Error al cargar el reporte'));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id]);

  const handleUpdateEstado = async (nuevoEstado: ReporteEstado) => {
    if (!reporte) return;
    try {
      const res = await updateAdminReport(reporte.id, { estado: nuevoEstado });
      setReporte(prev => (prev ? { ...prev, estado: res.data.estado } : res.data));
      toast.success(`Reporte marcado como ${nuevoEstado}`);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Error al actualizar el estado del reporte'));
    }
  };

  const handleDeleteGuide = async () => {
    if (!reporte) return;

    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }

    try {
      await api.delete(`/admin/guides/${reporte.guide_id}`);
      toast.success('Guía eliminada correctamente');
      navigate('/admin/reportes');
    } catch (err: unknown) {
      toast.error(`Error al eliminar la guía: ${getApiErrorMessage(err)}`);
      setConfirmDelete(false);
    }
  };

  if (loading) return <div className="p-6">Cargando...</div>;
  if (!reporte) return <div className="p-6">Reporte no encontrado</div>;

  return (
    <div>
      <HeaderAdmin />
      <div className="max-w-5xl mx-auto p-6 text-[var(--color-text-primary)]">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <h1 className="text-2xl font-bold">Reporte #{reporte.id}</h1>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => handleUpdateEstado('revisado')} className="px-3 py-2 bg-green-600 hover:bg-green-700 rounded text-white font-medium">
              Marcar revisado
            </button>
            <button onClick={() => handleUpdateEstado('ignorado')} className="px-3 py-2 bg-gray-600 hover:bg-gray-700 rounded text-white font-medium">
              Ignorar
            </button>
            <button
              onClick={handleDeleteGuide}
              onMouseLeave={() => setConfirmDelete(false)}
              className={`px-3 py-2 rounded text-white font-medium ${confirmDelete ? 'bg-red-800 hover:bg-red-900' : 'bg-red-600 hover:bg-red-700'}`}
            >
              {confirmDelete ? 'Confirmar eliminación irreversible' : 'Eliminar guía'}
            </button>
          </div>
        </div>

        <div className="bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded p-4">
          <div className="mb-3">
            <strong>Guía:</strong> {reporte.guia ? reporte.guia.title : `#${reporte.guide_id}`}
          </div>
          <div className="mb-3"><strong>Razón:</strong> {reporte.razon}</div>
          <div className="mb-3"><strong>Detalle:</strong> {reporte.detalle_opcional || '-'}</div>
          <div className="mb-3"><strong>Reportado por:</strong> {reporte.usuario?.name || 'Anónimo'}</div>
          <div className="mb-3"><strong>Fecha:</strong> {new Date(reporte.created_at).toLocaleString()}</div>
          <div className="mb-3"><strong>Estado:</strong> <span className="ml-2">{reporte.estado}</span></div>
        </div>

        {reporte.guia && (
          <div className="mt-8 bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded p-6">
            <h2 className="text-xl font-bold mb-4 border-b border-[var(--color-border)] pb-2">
              Contenido de la Guía: {reporte.guia.title}
            </h2>

            <div className="mb-4 text-sm text-[var(--color-text-secondary)]">
              {reporte.guia.game && <span className="mr-4">Juego: {reporte.guia.game.title}</span>}
              {reporte.guia.user && <span>Autor: {reporte.guia.user.name}</span>}
            </div>

            <div className="guide-content-sections space-y-4">
              {reporte.guia.sections && reporte.guia.sections.length > 0 ? (
                reporte.guia.sections.map(section => (
                  <GuideSectionRenderer key={section.id} section={section} />
                ))
              ) : (
                <p className="text-[var(--color-text-secondary)]">Esta guía no tiene contenido visible.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminReportDetail;
