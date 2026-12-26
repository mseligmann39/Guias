export interface PublicUser {
  id: number;
  name: string;
  profileIcon?: string | null;
}

export interface User extends PublicUser {
  email?: string;
  email_verified_at?: string | null;
  is_admin?: boolean;
  created_at?: string;
}

export interface Category {
  id: number;
  name: string;
  slug?: string;
}

export interface Game {
  id: number;
  title: string;
  slug?: string;
  description?: string;
  cover_image_url?: string | null;
  release_date?: string | null;
  guides_count?: number;
  categories?: Category[];
  guides?: Guide[];
}

export interface Comment {
  id: number;
  body: string;
  user_id: number;
  guide_id: number;
  created_at: string;
  user?: PublicUser | null;
}

export interface GuideSection {
  id: number;
  guide_id: number;
  order: number;
  type: 'text' | 'image' | 'video';
  content: string | null;
  image_path: string | null;
}

export interface GuideListStatus {
  is_favorite: boolean;
  progress_status: 'todo' | 'completed' | null;
}

export interface Guide {
  id: number;
  title: string;
  slug?: string;
  views?: number;
  status?: 'draft' | 'published';
  game_id?: number | null;
  user_id?: number;
  created_at?: string;
  updated_at?: string;
  game?: Game | null;
  user?: PublicUser | null;
  sections?: GuideSection[];
  comments?: Comment[];
  ratings_avg_rating?: number | string | null;
  ratings_count?: number;
  average_rating?: number | null;
  rating_count?: number;
  user_rating?: number | null;
  list_status?: GuideListStatus;
  reportes_pendientes_count?: number;
}

export interface PaginationLink {
  url: string | null;
  label: string;
  active: boolean;
}

export type ApiResponse<T> = T;

export type ReporteRazon = 'contenido_inapropiado' | 'guia_falsa' | 'juego_equivocado' | 'otro';
export type ReporteEstado = 'pendiente' | 'revisado' | 'ignorado';

export interface ReportePayload {
  razon: ReporteRazon;
  detalle_opcional?: string;
}

export const REPORT_REASON_LABELS: Record<string, string> = {
  contenido_inapropiado: 'Contenido inapropiado',
  guia_falsa: 'Guía falsa',
  juego_equivocado: 'Juego equivocado',
  otro: 'Otro',
};

export interface GuideReport {
  id: number;
  guide_id: number;
  usuario_id?: number | null;
  guia?: Guide | null;
  usuario?: PublicUser | null;
  razon: ReporteRazon | string;
  detalle_opcional?: string | null;
  estado: ReporteEstado;
  created_at: string;
}

export interface CreatorStats {
  guides_count: number;
  average_rating: number | null;
  favorites_received: number;
  total_views: number;
}

export interface AdminStats {
  total_users: number;
  total_games: number;
  total_guides: number;
  published_guides: number;
  draft_guides: number;
  pending_reports: number;
  total_comments: number;
  total_ratings: number;
  total_views: number;
}

export interface SearchResults {
  games: Array<Pick<Game, 'id' | 'title' | 'slug' | 'cover_image_url'>>;
  guides: Array<Pick<Guide, 'id' | 'title' | 'slug' | 'game_id'>>;
  users: PublicUser[];
}
