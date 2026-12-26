import axios from 'axios';

import { API_URL } from '../config';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  error => Promise.reject(error)
);

api.interceptors.response.use(
  response => response,
  error => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      localStorage.removeItem('token');
      delete api.defaults.headers.common['Authorization'];
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('auth:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);



/**
 * Publica un nuevo comentario para una guía.
 * @param {string|number} guideId - El ID de la guía
 * @param {string} body - El contenido del comentario
 * @returns {Promise} La respuesta de la API
 */
export const postComment = (guideId: string | number, body: string) => {
  return api.post(`/guides/${guideId}/comments`, { body });
};

/**
 * Publica o actualiza la valoración de un usuario para una guía.
 * @param {string|number} guideId - El ID de la guía
 * @param {number} rating - La calificación (generalmente de 1 a 5)
 * @returns {Promise} La respuesta de la API
 */
export const postRating = (guideId: string | number, rating: number) => {
  return api.post(`/guides/${guideId}/ratings`, { rating });
};

/**
 * Elimina un comentario de una guía.
 * @param {string|number} commentId - El ID del comentario a eliminar
 * @returns {Promise} La respuesta de la API
 */
export const deleteComment = (commentId: string | number) => {
  return api.delete(`/comments/${commentId}`);
};

/**
 * Updates the status of a guide in the user's lists.
 * @param {string | number} guideId - The ID of the guide
 * @param {object} status - The status to update
 * @param {boolean} status.is_favorite - Whether the guide is marked as favorite
 * @param {'todo'|'completed'|null} status.progress_status - The progress status of the guide
 * @returns {Promise} The API response
 */
export const postGuideListStatus = (guideId: string | number, status: { is_favorite: boolean, progress_status: 'todo' | 'completed' | null }) => {
  return api.post(`/guides/${guideId}/list-status`, status);
};

/**
 * Gets all guide lists for the authenticated user.
 * @returns {Promise} The API response containing the user's lists
 */
export const getUserLists = () => {
  return api.get('/user/my-lists');
};

// --- Tipos para los nuevos filtros ---
interface GuideFilterParams {
  page?: number;
  game_id?: string | number;
  category_id?: string | number;
  sort?: 'newest' | 'rating_desc';
}

/**
 * Obtiene una lista paginada de guías, con filtros y ordenación.
 * @param {GuideFilterParams} params - Parámetros de filtrado y paginación
 * @returns {Promise} La respuesta de la API con las guías
 */
export const getGuides = (params: GuideFilterParams) => {
  return api.get('/guides', { params });
};

/**
 * Realiza una búsqueda global.
 * @param {string} query - El término de búsqueda
 * @returns {Promise} La respuesta de la API con los resultados de búsqueda
 */
export const searchGlobal = (query: string) => {
  return api.get('/search', { params: { q: query } });
};

export const getGuidesByUserId = (userId: string | number) => {
  return api.get(`/guides/user/${userId}`);
};

export const getPublicUser = (userId: string | number) => {
  return api.get(`/users/${userId}`);
};

export const getUserStats = (userId: string | number) => {
  return api.get(`/users/${userId}/stats`);
};

export const getCategories = () => {
  return api.get('/categories');
};

export const getAdminStats = () => {
  return api.get('/admin/stats');
};

export default api;

export const postGuideReport = (
  guideId: number | string,
  payload: { razon: string; detalle_opcional?: string }
) => {
  return api.post(`/guides/${guideId}/reports`, payload);
};

export const getAdminReports = (params?: { page?: number; estado?: string; per_page?: number }) => {
  return api.get('/admin/reports', { params });
};

export const getAdminReport = (reporteId: number | string) => {
  return api.get(`/admin/reports/${reporteId}`);
};

export const updateAdminReport = (reporteId: number | string, data: { estado: 'pendiente' | 'revisado' | 'ignorado' }) => {
  return api.put(`/admin/reports/${reporteId}`, data);
};

export const requestPasswordReset = (email: string) => {
  return api.post<{ message: string }>('/forgot-password', { email });
};

export const resetPassword = (payload: {
  token: string;
  email: string;
  password: string;
  password_confirmation: string;
}) => {
  return api.post<{ message: string }>('/reset-password', payload);
};

export const resendVerificationEmail = () => {
  return api.post<{ message: string; already_verified?: boolean }>('/email/verification-notification');
};
