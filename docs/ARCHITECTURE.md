# ARCHITECTURE.md — Arquitectura Actual y Objetivo de TGuias

Este documento describe cómo está construido el proyecto hoy, qué problemas estructurales existen y hacia qué arquitectura evolucionaremos a lo largo de las fases de `TASKS.md`.

---

## 1. Visión general del sistema

```mermaid
flowchart LR
    Browser["Usuario / Admin (SPA React 19 + Vite)"]
    API["Backend API REST (Laravel 12 + Sanctum)"]
    DB[("SQLite (local) / MySQL (prod)")]
    Storage["Storage public/ (guides_images)"]
    RAWG["API Externa RAWG.io"]

    Browser -- "HTTPS JSON / Multipart" --> API
    API --> DB
    API --> Storage
    API -- "Artisan import:games" --> RAWG
```

- **Repositorio monorepo ligero:**
  - `/backend` — API REST en Laravel 12 (PHP 8.2+).
  - `/frontend` — SPA en React 19 + TypeScript + Vite 7 + Tailwind CSS 4.
  - `/docs` — Documentación técnica, ADRs y flujo de trabajo agéntico.

---

## 2. Arquitectura del Backend (`/backend`)

### 2.1 Modelo de datos actual

```mermaid
erDiagram
    USERS ||--o{ GUIDES : "crea"
    USERS ||--o{ COMMENTS : "escribe"
    USERS ||--o{ RATINGS : "valora"
    USERS ||--o{ REPORTES_GUIAS : "reporta (nullable)"
    USERS }o--o{ GUIDES : "guarda en listas (guide_user)"

    GAMES ||--o{ GUIDES : "tiene (nullable on delete set null)"
    GAMES }o--o{ CATEGORIES : "pertenece (category_game)"

    GUIDES ||--o{ GUIDE_SECTIONS : "contiene (order, type)"
    GUIDES ||--o{ COMMENTS : "recibe"
    GUIDES ||--o{ RATINGS : "recibe (unique user+guide)"
    GUIDES ||--o{ REPORTES_GUIAS : "recibe (cascade)"
```

- **`users`**: `id`, `name`, `email`, `password`, `profileIcon`, `is_admin`.
- **`games`**: `id`, `title`, `slug`, `description`, `cover_image_url`, `release_date`.
- **`categories`** + pivote **`category_game`**.
- **`guides`**: `id`, `game_id` (nullable, `set null`), `user_id` (`cascade`), `title`, `slug`, `views` (`unsignedBigInteger`, default `0`), `status` (`draft` | `published`, default `published`, indexado). *(Nota: la columna histórica `content` y la tabla `achievements` fueron eliminadas.)*
- **`guide_sections`**: `id`, `guide_id` (`cascade`), `order`, `type` (`text` | `image` | `video`), `content`, `image_path`.
- **`guide_user`**: tabla pivote con `is_favorite` (bool) y `progress_status` (`todo` | `completed` | `null`), unique `(user_id, guide_id)`.
- **`comments`**: `user_id`, `guide_id`, `body`.
- **`ratings`**: `user_id`, `guide_id`, `rating` (1..5), unique `(user_id, guide_id)`.
- **`reportes_guias`**: `guide_id` (`cascade`), `usuario_id` (nullable, `set null`), `razon`, `detalle_opcional`, `estado` (`pendiente` | `revisado` | `ignorado`).

### 2.2 Superficie API actual (`backend/routes/api.php`)

- **Públicas:**
  - `POST /api/register`, `POST /api/login` *(rate-limited `throttle:10,1`)*
  - `POST /api/forgot-password`, `POST /api/reset-password` *(rate-limited `throttle:6,1`; reset revoca tokens activos)*
  - `GET /api/email/verify/{id}/{hash}` *(URL firmada `signed` + `throttle:6,1`; redirige a `/login?verified=1` o devuelve JSON)*
  - `GET /api/games`, `GET /api/games/{game}` *(acepta ID o slug; `index` soporta `search`, `category_id`, `sort` y devuelve `guides_count`)*
  - `GET /api/categories`, `GET /api/categories/{category}`
  - `GET /api/guides`, `GET /api/guides/popular`, `GET /api/guides/user/{userId}`, `GET /api/guides/{guide}` *(acepta ID o slug; borradores privados salvo autor/admin; vistas deduplicadas)*
  - `GET /api/users/{user}`, `GET /api/users/{user}/stats` *(perfil público y estadísticas de creador sin email)*
  - `GET /api/search?q=...` *(rate-limited `throttle:30,1`, `min:3`, `max:100`, solo guías publicadas)*
  - `POST /api/guides/{guide}/reports` *(alias legado: `/api/guias/{guide}/reporte`; solo guías publicadas, anónimo o autenticado, `throttle:10,1`)*
- **Autenticadas (`auth:sanctum`):**
  - `POST /api/logout`, `GET /api/me`
  - `POST /api/email/verification-notification` *(reenvío de enlace de verificación, `throttle:6,1`)*
  - `GET /api/user`, `PUT /api/user/profile`, `GET /api/user/my-lists` *(oculta borradores ajenos)*
  - `POST /api/guides`, `PUT /api/guides/{guide}`, `DELETE /api/guides/{guide}`
  - `POST /api/guides/{guide}/list-status`
  - `POST /api/guides/{guide}/comments`, `DELETE /api/comments/{comment}`
  - `POST /api/guides/{guide}/ratings` *(devuelve `rating`, `average_rating` y `rating_count`)*
- **Admin (`auth:sanctum` + `admin`):**
  - `GET /api/admin/stats` *(KPIs globales: usuarios, juegos, guías publicadas/borradores, reportes pendientes, comentarios, valoraciones, vistas)*
  - `POST /api/admin/games`, `PUT /api/admin/games/{game}`, `DELETE /api/admin/games/{game}`
  - `GET /api/admin/guides`, `DELETE /api/admin/guides/{guide}`
  - `GET /api/admin/reports`, `GET /api/admin/reports/{reporte}`, `PUT /api/admin/reports/{reporte}` *(alias legados: `/api/admin/reportes`, `/api/admin/reportes/{reporte}`)*
  - `GET /api/admin/users`, `DELETE /api/admin/users/{user}`

### 2.3 Arquitectura objetivo en Backend (Fase 2)

```text
app/
├── Actions/          # Casos de uso complejos (p.ej. SyncGuideSectionsAction)
├── Console/Commands/ # ImportGames (RAWG)
├── Http/
│   ├── Controllers/Api/
│   │   ├── AuthController.php
│   │   ├── V1/...    # Controladores delgados que delegan en FormRequest/Policy/Resource
│   │   └── Admin/...
│   ├── Middleware/   # IsAdmin
│   ├── Requests/     # FormRequests de validación
│   └── Resources/    # JsonResources (contratos JSON estables y seguros)
├── Models/
└── Policies/         # GuidePolicy, CommentPolicy
```

---

## 3. Arquitectura del Frontend (`/frontend`)

### 3.1 Estructura actual

- **`src/config.ts`**: resuelve `API_URL`, `API_ORIGIN` y `buildStorageUrl()`.
- **`src/context/`**: cliente Axios centralizado (`api.ts`) + contexto único de autenticación (`AuthContext.ts`, `AuthProvider.tsx`).
- **`src/pages/`**: vistas públicas (`HomePage`, `GameDetailPage`, `GuideDetailPage`, `UserPublicProfile`, `LoginPage`, `RegisterPage`, `ForgotPasswordPage`, `ResetPasswordPage`, `NotFoundPage`), vistas privadas (`ProfilePage`, `EditProfilePage`, `CreateGuidePage`) y vistas admin (`pages/admin/*`).
- **`src/components/`**: componentes de dominio (`GuideSectionRenderer`, `CommentList`, `CommentInput`, `StarRating`, `StarInput`, `GuideListActions`, `ReporteModal`, `PopularGuides`, `CreatorStatsBar`, `UserGuides`, `UserList`), guardas (`ProtectedRoute`, `AdminProtectedRoute`), layout (`AppLayout`, `Header`, `Footer`, `MainLogo`) y UI (`Card`, `SearchBar`, `ConfirmModal`).
- **`src/hooks/` y `src/lib/`**: `useDebounce`, `useDocumentTitle`, `videoEmbed.ts` y `errors.ts`.
- **`src/types/index.ts`**: fuente única de contratos TypeScript alineados con los `JsonResource` del backend.

### 3.2 Arquitectura objetivo en Frontend (Fase 2)

```text
src/
├── components/
│   ├── layout/       # AppLayout, Header, Footer, MainLogo
│   ├── routing/      # ProtectedRoute, AdminProtectedRoute
│   ├── guides/       # GuideSectionRenderer, GuideListActions, StarRating, StarInput, ReporteModal
│   ├── comments/     # CommentList, CommentInput
│   └── ui/           # Card, SearchBar, Pagination, ConfirmModal
├── context/          # AuthContext + AuthProvider (único punto de verdad)
├── hooks/            # useDebounce, hooks de datos (TanStack Query en ISS-021)
├── lib/              # api.ts (Axios), videoEmbed.ts, errors.ts
├── pages/            # Páginas finas que componen hooks y componentes
├── services/         # Funciones tipadas por recurso (games, guides, auth, admin)
└── types/            # Contratos tipados alineados con los JsonResource del backend
```

---

## 4. Evolución pendiente (Backlog activo)

Las fases 1, 2 y 3 están prácticamente completadas en `master`. Los únicos puntos abiertos en `TASKS.md` son:

1. **Tooling y tests Frontend con `npm` (`ISS-033`, `ISS-020`):** activar `typescript-eslint` sobre `.ts/.tsx` e incorporar Vitest + React Testing Library.
2. **Caché de estado de servidor (`ISS-021`):** adoptar `@tanstack/react-query` (`ADR-004`).
3. **Internacionalización (`ISS-029`):** selector `ES/EN` con `i18next` / `react-i18next`.
4. **Refactor interno opcional (`ISS-036`):** extraer `SyncGuideSectionsAction` desde `GuideController`.

Consulta `docs/HANDOFF.md` para los pasos exactos de validación y continuación en cualquier máquina remota.

---

## 5. Entornos y despliegue

- **Local:** PHP 8.2+, Composer, Node.js 18+, SQLite. *(Nota: en la estación Windows actual puede ser necesario instalar WSL/PHP/Node o usar Docker Compose — ver `ISS-030`.)*
- **Producción:** Hostinger (`https://tguias.seligmann.es`), MySQL, almacenamiento local en `storage/app/public` expuesto vía `public/storage`.
- **Verificación local/Docker:** tests de backend (`php artisan test`), Pint, TypeScript check (`npx tsc --noEmit`), ESLint y build de producción (`npm run build`) en local o con `docker compose` (`ISS-030`). *(GitHub Actions fue eliminado a petición del propietario para evitar costes de facturación.)*
