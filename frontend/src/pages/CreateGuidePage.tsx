import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import axios from 'axios';
import toast from 'react-hot-toast';
import api from '@/context/api';
import { useAuth } from '@/context/AuthContext';
import { buildStorageUrl } from '@/config';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getApiErrorMessage } from '@/lib/errors';
import { getVideoEmbedUrl } from '@/lib/videoEmbed';
import type { Game, Guide, GuideSection } from '@/types';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

interface GuideSectionState {
  id?: number;
  tempId: string;
  order: number;
  type: 'text' | 'image' | 'video';
  content: string;
  imageFile?: File | null;
  image_path?: string | null;
  previewUrl?: string | null;
}

interface StoredDraft {
  title: string;
  gameId: string;
  sections: Array<{
    order: number;
    type: 'text' | 'image' | 'video';
    content: string;
    image_path?: string | null;
  }>;
  savedAt: string;
}

const CreateGuidePage: React.FC = () => {
  const { guideId } = useParams<{ guideId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading: userLoading } = useAuth();
  const isEditMode = Boolean(guideId);
  const draftStorageKey = `tguias:guide-draft:${isEditMode && guideId ? `edit-${guideId}` : 'new'}`;

  useDocumentTitle(isEditMode ? 'Editar Guía' : 'Crear Nueva Guía');

  const [title, setTitle] = useState<string>('');
  const [gameId, setGameId] = useState<string>(() => (isEditMode ? '' : searchParams.get('gameId') || ''));
  const [guideStatus, setGuideStatus] = useState<'draft' | 'published'>('published');
  const [sections, setSections] = useState<GuideSectionState[]>([]);
  const [previewTabs, setPreviewTabs] = useState<Record<string, boolean>>({});
  const [availableDraft, setAvailableDraft] = useState<StoredDraft | null>(null);
  const [isReadyForAutosave, setIsReadyForAutosave] = useState<boolean>(false);

  const [videoGames, setVideoGames] = useState<Game[]>([]);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const previewUrlsRef = useRef<Set<string>>(new Set());

  const revokePreviewUrl = (url?: string | null) => {
    if (url && previewUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      previewUrlsRef.current.delete(url);
    }
  };

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach(url => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        setIsReadyForAutosave(false);
        setErrors({});
        setAvailableDraft(null);

        const gamesRes = await api.get('/games?all=true');
        const gamesData = gamesRes.data;
        if (Array.isArray(gamesData)) {
          setVideoGames(gamesData as Game[]);
        } else if (gamesData && Array.isArray(gamesData.data)) {
          setVideoGames(gamesData.data as Game[]);
        } else {
          setVideoGames([]);
        }

        if (isEditMode && guideId) {
          const guideRes = await api.get(`/guides/${guideId}`);
          const guide: Guide = guideRes.data;

          if (user && guide.user_id && guide.user_id !== user.id && !user.is_admin) {
            toast.error('No tienes permisos para editar esta guía.');
            navigate(`/guides/${guide.slug || guideId}`, { replace: true });
            return;
          }

          setTitle(guide.title);
          setGameId(String(guide.game_id ?? ''));
          setGuideStatus(guide.status === 'draft' ? 'draft' : 'published');

          if (guide.sections) {
            const loadedSections = guide.sections.map((sec: GuideSection) => ({
              id: sec.id,
              tempId: `sec-${sec.id}`,
              order: sec.order,
              type: sec.type,
              content: sec.content || '',
              imageFile: null,
              image_path: sec.image_path,
              previewUrl: null,
            }));
            setSections(loadedSections);
          } else {
            setSections([]);
          }
        } else {
          setTitle('');
          setGameId(searchParams.get('gameId') || '');
          setGuideStatus('published');
          setSections([]);
        }

        try {
          const rawDraft = localStorage.getItem(draftStorageKey);
          if (rawDraft) {
            const parsed = JSON.parse(rawDraft) as StoredDraft;
            if (parsed && (parsed.title || parsed.sections.length > 0)) {
              setAvailableDraft(parsed);
            }
          }
        } catch {
          localStorage.removeItem(draftStorageKey);
        }
      } catch (err: unknown) {
        toast.error(getApiErrorMessage(err, 'Error al cargar los datos necesarios'));
      } finally {
        setIsLoading(false);
        setIsReadyForAutosave(true);
      }
    };

    void loadData();
  }, [isEditMode, guideId, searchParams, user, navigate, draftStorageKey]);

  useEffect(() => {
    if (!isReadyForAutosave || availableDraft) return;

    if (!title.trim() && sections.length === 0) return;

    const timer = setTimeout(() => {
      const payload: StoredDraft = {
        title,
        gameId,
        sections: sections.map(sec => ({
          order: sec.order,
          type: sec.type,
          content: sec.content,
          image_path: sec.image_path ?? null,
        })),
        savedAt: new Date().toISOString(),
      };
      try {
        localStorage.setItem(draftStorageKey, JSON.stringify(payload));
      } catch {
        // Ignore storage quota errors cleanly.
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [title, gameId, sections, isReadyForAutosave, availableDraft, draftStorageKey]);

  const handleRestoreDraft = () => {
    if (!availableDraft) return;

    setTitle(availableDraft.title);
    setGameId(availableDraft.gameId);
    setSections(
      availableDraft.sections.map((sec, index) => ({
        tempId: `draft-${Date.now()}-${index}`,
        order: index,
        type: sec.type,
        content: sec.content,
        imageFile: null,
        image_path: sec.image_path ?? null,
        previewUrl: null,
      }))
    );
    setAvailableDraft(null);
    toast.success('Borrador local restaurado');
  };

  const handleDiscardDraft = () => {
    localStorage.removeItem(draftStorageKey);
    setAvailableDraft(null);
  };

  const handleAddSection = (type: 'text' | 'image' | 'video') => {
    const newSection: GuideSectionState = {
      tempId: `new-${Date.now()}-${sections.length}`,
      order: sections.length,
      type,
      content: '',
      imageFile: null,
      previewUrl: null,
    };
    setSections(prev => [...prev, newSection]);
  };

  const handleMoveSection = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sections.length) return;

    setSections(prev => {
      const copy = [...prev];
      const current = copy[index];
      const target = copy[targetIndex];
      if (!current || !target) return prev;
      copy[index] = target;
      copy[targetIndex] = current;
      return copy.map((sec, idx) => ({ ...sec, order: idx }));
    });
  };

  const handleDeleteSection = (tempId: string) => {
    if (confirmDeleteId === tempId) {
      setSections(prev => {
        const toRemove = prev.find(sec => sec.tempId === tempId);
        revokePreviewUrl(toRemove?.previewUrl);
        return prev
          .filter(sec => sec.tempId !== tempId)
          .map((sec, index) => ({ ...sec, order: index }));
      });
      setConfirmDeleteId(null);
      toast.success('Sección eliminada');
    } else {
      setConfirmDeleteId(tempId);
      setTimeout(() => setConfirmDeleteId(null), 3000);
    }
  };

  const handleSectionChange = (
    tempId: string,
    field: 'content' | 'imageFile',
    value: string | File | null
  ) => {
    if (field === 'imageFile' && value instanceof File && value.size > MAX_IMAGE_BYTES) {
      toast.error('La imagen no puede superar los 2 MB.');
      return;
    }

    setSections(prev =>
      prev.map(sec => {
        if (sec.tempId !== tempId) return sec;

        if (field === 'content') {
          return { ...sec, content: value as string };
        }

        revokePreviewUrl(sec.previewUrl);
        let nextPreview: string | null = null;
        if (value instanceof File) {
          nextPreview = URL.createObjectURL(value);
          previewUrlsRef.current.add(nextPreview);
        }

        return {
          ...sec,
          imageFile: value as File | null,
          previewUrl: nextPreview,
        };
      })
    );
  };

  const toggleMarkdownPreview = (tempId: string) => {
    setPreviewTabs(prev => ({
      ...prev,
      [tempId]: !prev[tempId],
    }));
  };

  const validateSections = (): Record<string, string[]> => {
    const validationErrors: Record<string, string[]> = {};

    sections.forEach((section, index) => {
      if (section.type === 'text' && !section.content.trim()) {
        validationErrors[`sections.${index}.content`] = ['La sección de texto no puede estar vacía.'];
      } else if (section.type === 'video' && !getVideoEmbedUrl(section.content)) {
        validationErrors[`sections.${index}.content`] = [
          'Introduce una URL válida de YouTube, YouTube Shorts o Vimeo.',
        ];
      } else if (section.type === 'image' && !section.imageFile && !section.image_path) {
        validationErrors[`sections.${index}.image`] = ['Debes seleccionar una imagen para esta sección.'];
      }
    });

    return validationErrors;
  };

  const submitGuide = async (targetStatus: 'draft' | 'published') => {
    setErrors({});

    if (!user) {
      toast.error('Error: Debes estar autenticado.');
      navigate('/login');
      return;
    }

    if (!title.trim() || !gameId) {
      toast.error('Completa el título y selecciona un videojuego.');
      return;
    }

    const clientErrors = validateSections();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      toast.error('Revisa las secciones antes de guardar.');
      return;
    }

    setIsLoading(true);

    const formData = new FormData();
    formData.append('title', title);
    formData.append('game_id', gameId);
    formData.append('status', targetStatus);

    sections.forEach((section, index) => {
      formData.append(`sections[${index}][order]`, String(section.order));
      formData.append(`sections[${index}][type]`, section.type);

      if (section.type === 'image') {
        if (section.imageFile) {
          formData.append(`sections[${index}][image]`, section.imageFile);
        } else if (section.image_path) {
          formData.append(`sections[${index}][image_path]`, section.image_path);
        }
      } else {
        formData.append(`sections[${index}][content]`, section.content);
      }
    });

    if (isEditMode) {
      formData.append('_method', 'PUT');
    }

    try {
      const requestUrl = isEditMode ? `/guides/${guideId}` : '/guides';
      const response = await api.post<Guide>(requestUrl, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      localStorage.removeItem(draftStorageKey);
      toast.success(
        targetStatus === 'draft'
          ? 'Borrador guardado correctamente'
          : isEditMode
            ? 'Guía actualizada exitosamente'
            : 'Guía publicada exitosamente'
      );
      navigate(`/guides/${response.data.slug || response.data.id}`);
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        toast.error('Tu sesión ha expirado. Por favor, inicia sesión nuevamente.');
        navigate('/login', { state: { from: 'session-expired' } });
      } else if (
        axios.isAxiosError(error) &&
        error.response?.status === 422 &&
        (error.response.data as { errors?: Record<string, string[]> } | undefined)?.errors
      ) {
        setErrors((error.response.data as { errors: Record<string, string[]> }).errors);
        toast.error('Por favor, corrige los errores en el formulario.');
      } else {
        toast.error(`Error al ${isEditMode ? 'actualizar' : 'crear'} la guía: ${getApiErrorMessage(error)}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit: React.FormEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault();
    await submitGuide('published');
  };

  if (userLoading || (isEditMode && isLoading && !title)) {
    return (
      <main className="max-w-4xl mx-auto p-6">
        <div className="text-center text-[var(--color-text-primary)] p-8">
          {isEditMode ? 'Cargando datos de la guía...' : 'Cargando...'}
        </div>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <main className="max-w-4xl mx-auto p-4 sm:p-6">
      <form onSubmit={handleSubmit} className="bg-[#2a2a2a] border border-[var(--color-accent)] rounded-lg p-6 sm:p-8 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-[var(--color-accent)]">
          <h1 className="text-3xl font-bold text-[var(--color-text-primary)]">
            {isEditMode ? 'Editar Guía' : 'Crear Nueva Guía'}
          </h1>
          {isEditMode && guideStatus === 'draft' && (
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded bg-amber-900/50 border border-amber-600 text-amber-200">
              Borrador
            </span>
          )}
        </div>

        {availableDraft && (
          <div className="mb-6 p-4 rounded-lg bg-amber-900/30 border border-amber-600 text-amber-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm">
              Tienes un borrador autoguardado localmente ({new Date(availableDraft.savedAt).toLocaleString()}).
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleRestoreDraft}
                className="px-3 py-1.5 text-xs font-semibold rounded bg-amber-600 text-white hover:bg-amber-700"
              >
                Restaurar
              </button>
              <button
                type="button"
                onClick={handleDiscardDraft}
                className="px-3 py-1.5 text-xs rounded border border-amber-500 text-amber-100 hover:bg-amber-800/50"
              >
                Descartar
              </button>
            </div>
          </div>
        )}

        <div className="mb-6">
          <label htmlFor="title" className="block text-lg font-medium text-[var(--color-text-primary)] mb-2">
            Título de la guía:
          </label>
          <input
            type="text"
            id="title"
            name="title"
            value={title}
            onChange={e => setTitle(e.target.value)}
            required
            className="w-full p-3 border border-[var(--color-accent)] rounded bg-[#1e1e1e] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
            placeholder="Ej: Guía completa de The Witcher 3"
            disabled={isLoading}
          />
          {errors.title && (
            <span className="text-red-400 text-sm mt-1 block">{errors.title[0]}</span>
          )}
        </div>

        <div className="mb-6">
          <label htmlFor="game_id" className="block text-lg font-medium text-[var(--color-text-primary)] mb-2">
            Videojuego:
          </label>
          <select
            id="game_id"
            name="game_id"
            value={gameId}
            onChange={e => setGameId(e.target.value)}
            required
            disabled={isLoading}
            className="w-full p-3 border border-[var(--color-accent)] rounded bg-[#1e1e1e] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent appearance-none disabled:opacity-70 disabled:bg-gray-800"
          >
            <option value="" className="text-gray-500">Selecciona un videojuego</option>
            {videoGames.map(game => (
              <option key={game.id} value={String(game.id)} className="bg-[#2a2a2a] text-white">
                {game.title}
              </option>
            ))}
          </select>
          {errors.game_id && (
            <span className="text-red-400 text-sm mt-1 block">{errors.game_id[0]}</span>
          )}
        </div>

        <div className="mb-8">
          <span className="block text-lg font-medium text-[var(--color-text-primary)] mb-2">
            Contenido de la Guía:
          </span>

          <div className="space-y-6">
            {sections.map((section, index) => {
              const isPreview = Boolean(previewTabs[section.tempId]);
              const videoEmbed = section.type === 'video' ? getVideoEmbedUrl(section.content) : null;
              const existingImageUrl = isEditMode && section.image_path ? buildStorageUrl(section.image_path) : null;
              const displayedPreviewUrl = section.previewUrl || existingImageUrl;

              return (
                <div
                  key={section.tempId}
                  className="bg-[#1e1e1e] border border-[var(--color-accent)] rounded-lg p-4"
                >
                  <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
                    <span className="font-semibold text-[var(--color-text-secondary)] uppercase text-sm">
                      Sección {index + 1}: {section.type}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleMoveSection(index, 'up')}
                        disabled={index === 0}
                        aria-label={`Subir sección ${index + 1}`}
                        className="px-2 py-1 text-xs rounded border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[#2a2a2a] disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        ↑ Subir
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveSection(index, 'down')}
                        disabled={index === sections.length - 1}
                        aria-label={`Bajar sección ${index + 1}`}
                        className="px-2 py-1 text-xs rounded border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[#2a2a2a] disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        ↓ Bajar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSection(section.tempId)}
                        className={`px-2 py-1 text-xs text-white rounded transition-colors ${confirmDeleteId === section.tempId
                          ? 'bg-red-800 hover:bg-red-900 font-bold'
                          : 'bg-red-600 hover:bg-red-700'
                        }`}
                      >
                        {confirmDeleteId === section.tempId ? '¿Seguro?' : 'Eliminar'}
                      </button>
                    </div>
                  </div>

                  {section.type === 'text' && (
                    <div>
                      <div className="flex gap-2 mb-2" role="tablist" aria-label={`Modo de sección ${index + 1}`}>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={!isPreview}
                          onClick={() => {
                            if (isPreview) toggleMarkdownPreview(section.tempId);
                          }}
                          className={`px-3 py-1 text-xs font-medium rounded ${
                            !isPreview
                              ? 'bg-[var(--color-primary)] text-white'
                              : 'bg-[#2a2a2a] text-[var(--color-text-secondary)] border border-[var(--color-border)]'
                          }`}
                        >
                          Escribir
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={isPreview}
                          onClick={() => {
                            if (!isPreview) toggleMarkdownPreview(section.tempId);
                          }}
                          className={`px-3 py-1 text-xs font-medium rounded ${
                            isPreview
                              ? 'bg-[var(--color-primary)] text-white'
                              : 'bg-[#2a2a2a] text-[var(--color-text-secondary)] border border-[var(--color-border)]'
                          }`}
                        >
                          Vista previa
                        </button>
                      </div>

                      {!isPreview ? (
                        <textarea
                          aria-label={`Texto Markdown de la sección ${index + 1}`}
                          value={section.content}
                          onChange={e => handleSectionChange(section.tempId, 'content', e.target.value)}
                          rows={8}
                          className="w-full p-3 border border-[#3a3a3a] rounded bg-[#2a2a2a] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] font-mono text-sm"
                          placeholder="Escribe tu texto aquí (soporta Markdown)..."
                        />
                      ) : (
                        <div className="prose-guide min-h-[160px] p-4 border border-[#3a3a3a] rounded bg-[#2a2a2a]">
                          {section.content.trim() ? (
                            <ReactMarkdown>{section.content}</ReactMarkdown>
                          ) : (
                            <p className="text-sm text-[var(--color-text-secondary)] italic">
                              Nada que previsualizar aún.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {section.type === 'image' && (
                    <div>
                      <input
                        type="file"
                        aria-label={`Imagen de la sección ${index + 1}`}
                        accept="image/png, image/jpeg, image/gif, image/webp"
                        onChange={e =>
                          handleSectionChange(
                            section.tempId,
                            'imageFile',
                            e.target.files && e.target.files[0] ? e.target.files[0] : null
                          )
                        }
                        className="w-full text-sm text-[var(--color-text-secondary)] file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-[var(--color-primary)] file:text-[var(--color-text-primary)] hover:file:opacity-90"
                      />
                      <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                        Formatos permitidos: PNG, JPG, GIF, WebP. Máximo 2 MB.
                      </p>
                      {displayedPreviewUrl && (
                        <div className="mt-3">
                          <p className="text-xs text-gray-300 mb-1">
                            {section.previewUrl ? 'Vista previa seleccionada:' : 'Imagen actual:'}
                          </p>
                          <img
                            src={displayedPreviewUrl}
                            alt={`Vista previa sección ${index + 1}`}
                            loading="lazy"
                            className="max-w-xs max-h-64 object-contain rounded border border-[var(--color-border)]"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {section.type === 'video' && (
                    <div>
                      <input
                        type="text"
                        aria-label={`URL de video de la sección ${index + 1}`}
                        value={section.content}
                        onChange={e => handleSectionChange(section.tempId, 'content', e.target.value)}
                        className="w-full p-3 border border-[#3a3a3a] rounded bg-[#2a2a2a] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                        placeholder="Pega la URL del video (YouTube, YouTube Shorts o Vimeo)"
                      />
                      {videoEmbed && (
                        <div className="mt-3 max-w-md aspect-video">
                          <iframe
                            className="w-full h-full rounded border border-[var(--color-accent)]"
                            src={videoEmbed}
                            title={`Vista previa video sección ${index + 1}`}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {errors[`sections.${index}.content`]?.[0] && (
                    <span className="text-red-400 text-sm mt-1 block">
                      {String(errors[`sections.${index}.content`]?.[0] || '')}
                    </span>
                  )}
                  {errors[`sections.${index}.image`]?.[0] && (
                    <span className="text-red-400 text-sm mt-1 block">
                      {String(errors[`sections.${index}.image`]?.[0] || '')}
                    </span>
                  )}
                  {errors[`sections.${index}.image_path`]?.[0] && (
                    <span className="text-red-400 text-sm mt-1 block">
                      {String(errors[`sections.${index}.image_path`]?.[0] || '')}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-4 mt-6 pt-4 border-t border-[var(--color-accent)]">
            <span className="text-sm font-medium text-[var(--color-text-primary)] self-center">Añadir sección:</span>
            <button
              type="button"
              onClick={() => handleAddSection('text')}
              className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              + Texto
            </button>
            <button
              type="button"
              onClick={() => handleAddSection('image')}
              className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700"
            >
              + Imagen
            </button>
            <button
              type="button"
              onClick={() => handleAddSection('video')}
              className="px-3 py-1 text-sm bg-purple-600 text-white rounded hover:bg-purple-700"
            >
              + Video
            </button>
          </div>
          {errors.sections && (
            <span className="text-red-400 text-sm mt-1 block">{errors.sections[0]}</span>
          )}
        </div>

        <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-[var(--color-accent)]">
          <button
            type="button"
            onClick={() => navigate(isEditMode ? `/guides/${guideId}` : '/profile')}
            disabled={isLoading}
            className="px-5 py-2 border border-[var(--color-accent)] text-[var(--color-text-primary)] rounded hover:bg-[#3a3a3a] transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => { void submitGuide('draft'); }}
            disabled={isLoading || sections.length === 0}
            className="px-5 py-2 border border-amber-500 text-amber-200 font-semibold rounded hover:bg-amber-900/40 transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Guardando...' : 'Guardar borrador'}
          </button>
          <button
            type="submit"
            disabled={isLoading || sections.length === 0}
            className="px-6 py-2 bg-[var(--color-primary)] text-[var(--color-text-primary)] font-bold rounded hover:opacity-90 transition-all hover:shadow-[0_0_15px_rgba(231,0,0,0.3)] disabled:opacity-50"
          >
            {isLoading
              ? 'Guardando...'
              : isEditMode ? 'Publicar cambios' : 'Publicar guía'}
          </button>
        </div>
      </form>
    </main>
  );
};

export default CreateGuidePage;
