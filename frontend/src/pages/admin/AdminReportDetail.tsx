import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import ReactMarkdown from 'react-markdown';
import api, { getAdminReport, updateAdminReport } from '@/context/api';
import HeaderAdmin from './HeaderAdmin';
import { API_ORIGIN, buildStorageUrl } from '@/config';
import type { GuideSection } from '@/types';

interface UserSummary {
  id: number;
  name: string;
}

interface GuideSummary {
  id: number;
  title: string;
  slug?: string;
  sections?: GuideSection[];
  game?: { title: string };
  user?: { name: string };
}

interface Reporte {
  id: number;
  guide_id: number;
  guia?: GuideSummary;
  usuario?: UserSummary | null;
  razon: string;
  detalle_opcional?: string | null;
  estado: 'pendiente' | 'revisado' | 'ignorado';
  created_at: string;
}

const getYoutubeEmbedUrl = (url: string): string | null => {
  let videoId: string | null = null;
  try {
    const urlObj = new URL(url);
    if (urlObj.hostname === 'www.youtube.com' || urlObj.hostname === 'youtube.com') {
      videoId = urlObj.searchParams.get('v');
    } else if (urlObj.hostname === 'youtu.be') {
      videoId = urlObj.pathname.substring(1);
    }
  } catch {
    return null;
  }
  return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
};

const AdminReportDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [reporte, setReporte] = useState<Reporte | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const res = await getAdminReport(id);
        setReporte(res.data);
      } catch {
        toast.error('Error al cargar el reporte');
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id]);

  const handleUpdateEstado = async (nuevoEstado: Reporte['estado']) => {
    if (!reporte) return;
    try {
      const res = await updateAdminReport(reporte.id, { estado: nuevoEstado });
      setReporte(prev => (prev ? { ...prev, estado: res.data.estado } : res.data));
      toast.success(`Reporte marcado como ${nuevoEstado}`);
    } catch {
      toast.error('Error al actualizar el estado del reporte');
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
      const msg = axios.isAxiosError(err)
        ? (err.response?.data as { message?: string } | undefined)?.message || err.message
        : 'Error desconocido';
      toast.error(`Error al eliminar la guía: ${msg}`);
      setConfirmDelete(false);
    }
  };

  if (loading) return <div className="p-6">Cargando...</div>;
  if (!reporte) return <div className="p-6">Reporte no encontrado</div>;

  const renderSection = (section: GuideSection) => {
    switch (section.type) {
      case 'text':
        return (
          <div key={section.id} className="prose prose-invert prose-guide max-w-none text-[var(--color-text-primary)] mb-4">
            <ReactMarkdown>{section.content || ''}</ReactMarkdown>
          </div>
        );
      case 'image': {
        const imageSrc = section.image_path ? buildStorageUrl(section.image_path) : null;
        return (
          <div key={section.id} className="my-4 flex justify-center">
            {imageSrc ? (
              <img
                src={imageSrc}
                alt="Sección de la guía"
                className="max-w-full h-auto rounded-lg border border-[var(--color-accent)] md:max-w-xl lg:max-w-2xl"
                onError={(event) => {
                  if (!section.image_path) return;
                  const fallback = `${API_ORIGIN}/storage/${section.image_path.replace(/^\/+/, '')}`;
                  if (event.currentTarget.src !== fallback) {
                    event.currentTarget.src = fallback;
                  } else {
                    event.currentTarget.onerror = null;
                    event.currentTarget.style.display = 'none';
                  }
                }}
              />
            ) : (
              <div className="text-sm text-[var(--color-text-secondary)] italic">Imagen no disponible</div>
            )}
          </div>
        );
      }
      case 'video': {
        const embedUrl = section.content ? getYoutubeEmbedUrl(section.content) : null;
        return embedUrl ? (
          <div key={section.id} className="my-4 aspect-video">
            <iframe
              className="w-full h-full rounded-lg border border-[var(--color-accent)]"
              src={embedUrl}
              title="Video de la guía"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            ></iframe>
          </div>
        ) : (
          <p key={section.id} className="text-red-400">Video no válido: {section.content}</p>
        );
      }
      default:
        return <p key={section.id}>Tipo de sección desconocido</p>;
    }
  };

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
                reporte.guia.sections.map(renderSection)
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
