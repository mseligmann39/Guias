import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { getAdminReport, updateAdminReport } from '@/context/api';
import { getApiErrorMessage } from '@/lib/errors';
import GuideSectionRenderer from '@/components/GuideSectionRenderer';
import ConfirmModal from '@/components/ui/ConfirmModal';
import HeaderAdmin from './HeaderAdmin';
import { REPORT_REASON_LABELS, type GuideReport, type ReporteEstado } from '@/types';

const AdminReportDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [reporte, setReporte] = useState<GuideReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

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

  const handleConfirmDeleteGuide = async () => {
    if (!reporte) return;
    setIsDeleting(true);
    try {
      await api.delete(`/admin/guides/${reporte.guide_id}`);
      toast.success('Guía eliminada correctamente');
      setShowDeleteModal(false);
      navigate('/admin/reports');
    } catch (err: unknown) {
      toast.error(`Error al eliminar la guía: ${getApiErrorMessage(err)}`);
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div>
        <HeaderAdmin />
        <div className="p-6 text-center text-[var(--color-text-secondary)]">Cargando...</div>
      </div>
    );
  }

  if (!reporte) {
    return (
      <div>
        <HeaderAdmin />
        <div className="p-6 text-center text-[var(--color-text-secondary)]">Reporte no encontrado.</div>
      </div>
    );
  }

  return (
    <div>
      <HeaderAdmin />
      <div className="max-w-5xl mx-auto p-6 text-[var(--color-text-primary)]">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <h1 className="text-2xl font-bold">Reporte #{reporte.id}</h1>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => { void handleUpdateEstado('revisado'); }}
              className="px-3 py-2 bg-green-600 hover:bg-green-700 rounded text-white font-medium"
            >
              Marcar revisado
            </button>
            <button
              type="button"
              onClick={() => { void handleUpdateEstado('ignorado'); }}
              className="px-3 py-2 bg-gray-600 hover:bg-gray-700 rounded text-white font-medium"
            >
              Ignorar
            </button>
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="px-3 py-2 rounded text-white font-medium bg-red-600 hover:bg-red-700"
            >
              Eliminar guía
            </button>
          </div>
        </div>

        <div className="bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded p-4">
          <div className="mb-3">
            <strong>Guía:</strong> {reporte.guia ? reporte.guia.title : `#${reporte.guide_id}`}
          </div>
          <div className="mb-3"><strong>Razón:</strong> {REPORT_REASON_LABELS[reporte.razon] ?? reporte.razon}</div>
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

        <ConfirmModal
          open={showDeleteModal}
          title="Eliminar guía reportada"
          message={`¿Seguro que quieres eliminar la guía "${reporte.guia?.title ?? `#${reporte.guide_id}`}"? Esta acción es irreversible y eliminará también sus reportes asociados.`}
          confirmLabel="Eliminar guía"
          isLoading={isDeleting}
          onConfirm={handleConfirmDeleteGuide}
          onCancel={() => setShowDeleteModal(false)}
        />
      </div>
    </div>
  );
};

export default AdminReportDetail;

