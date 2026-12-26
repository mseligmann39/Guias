# TASKS.md — Backlog Maestro e Issues del Proyecto

Este archivo es la **fuente única de verdad de trabajo pendiente, en curso y completado** para **TGuias**. Tanto el propietario como los agentes de IA deben consultarlo y mantenerlo actualizado al empezar y terminar cada tarea.

> **Leyenda de estados:**
> - `[ ]` Pendiente (lista para tomar)
> - `[~]` En progreso (indicar rama/agente)
> - `[?]` Bloqueada / requiere decisión del propietario (ver `docs/DECISIONS.md`)
> - `[x]` Completada (añadir fecha y hash de commit)
>
> **Prioridades:** `P0` Crítica (seguridad / bug bloqueante) · `P1` Alta (bugs reales / estabilidad) · `P2` Media (arquitectura / calidad) · `P3` Mejora / Producto

---

## Resumen de Fases

| Fase | Objetivo | Estado |
| :--- | :--- | :--- |
| **Fase 1** | Estabilización, seguridad, higiene del repo y bugs críticos (`ISS-001` a `ISS-011` + `ISS-019`) | Auditada, corregida y fusionada en `master` (`ISS-019` GitHub Actions desactivada a petición del propietario) |
| **Fase 2** | Arquitectura profesional, diseño consistente y tests (`ISS-012` a `ISS-022`) | Auditada, corregida y fusionada en `master` (`ISS-020` y `ISS-021` pendientes de `npm` local/Docker) |
| **Fase 3** | Evolución de producto, UX avanzada y diferenciadores de portfolio (`ISS-023` a `ISS-032`) | Prácticamente completada y fusionada en `master` (`ISS-023..028` e `ISS-030..032` completadas; solo `ISS-029` i18n pendiente de `npm`) |
| **Backlog IA** | Propuestas autónomas detectadas por agentes durante auditorías y desarrollo | Vivo (`ISS-034` e `ISS-035` completadas; `ISS-033` pendiente de `npm`; `ISS-036` lista para tomar) |

---

## Fase 1 — Estabilización, Seguridad y Bugs Críticos

> **Meta:** Eliminar riesgos de seguridad, limpiar archivos basura/sensibles y dejar la aplicación funcionando sin bugs rotos tanto en local como en producción.

### [x] `ISS-001` — Limpieza de archivos sensibles y basura del repositorio
- **Prioridad:** `P0` | **Área:** `Repo/Infra` | **Origen:** Auditoría inicial
- **Archivos afectados:**
  - `backend/backend.zip` (~8.2 MB)
  - `backend/cookies.txt` (contiene cookies de sesión/XSRF)
  - `backend/u514741126_TGuide`
  - `backend/database.dot`, `backend/database.png`, `backend/graph.png` (evaluar mover a `docs/assets/` o eliminar si están obsoletos)
- **Problema:** Existen artefactos temporales y un archivo de cookies versionados en Git, además de un zip de 8 MB que infla el repo.
- **Criterios de aceptación:**
  - Eliminar `backend/backend.zip`, `backend/cookies.txt` y `backend/u514741126_TGuide` del árbol de trabajo y del índice Git.
  - Verificar que `.gitignore` raíz y `backend/.gitignore` cubren estos patrones.
  - Documentar en un comentario/nota al propietario si conviene rotar `APP_KEY` / sesiones y opcionalmente purgar historial (no hacer force-push sin autorización).

### [x] `ISS-002` — Corregir vulnerabilidad de `image_path` arbitrario en `GuideController::update`
- **Prioridad:** `P0` | **Área:** `Backend` | **Origen:** Auditoría inicial
- **Archivos afectados:**
  - `backend/app/Http/Controllers/Api/V1/GuideController.php` (líneas 186-234)
- **Problema:** Al editar una guía, el cliente puede enviar cualquier cadena en `sections.*.image_path` sin comprobar que dicha ruta pertenezca ya a la propia guía. Esto permite referenciar imágenes de otras guías y provocar su borrado en disco al eliminar o re-editar la guía atacante.
- **Criterios de aceptación:**
  - Obtener previamente la lista blanca de `image_path` existentes en `$guide->sections`.
  - Validar que cualquier `image_path` conservado en el request esté estrictamente dentro de esa lista blanca (rechazar o ignorar cualquier otra ruta).
  - Añadir test de regresión en PHPUnit demostrando que un usuario no puede apropiarse ni borrar la imagen de otra guía.

### [x] `ISS-003` — Unificar la estrategia de autenticación y eliminar código/logs inseguros
- **Prioridad:** `P0` | **Área:** `Fullstack` | **Dependencia:** Confirmar `ADR-001` (tiene opción recomendada por defecto)
- **Archivos afectados:**
  - `backend/app/Http/Controllers/AuthController.php` (eliminar — sin uso)
  - `backend/app/Http/Controllers/Api/AuthController.php`
  - `backend/routes/auth.php`, `backend/bootstrap/app.php`
  - `frontend/src/context/AuthProvider.tsx`
  - `frontend/src/context/api.ts`
  - `frontend/src/context/auth.ts` y `frontend/src/context/AuthContext.ts` (duplicación de `useAuth`)
- **Problema:** Coexisten tres sistemas de auth (Breeze web cookies, `Api\AuthController` con tokens y un `AuthController` huérfano). Además, `AuthProvider.tsx` imprime cookies y tokens de acceso en `console.log` y no limpia el token de `localStorage` cuando el backend responde `401`.
- **Criterios de aceptación:**
  - Aplicar la estrategia aprobada en `ADR-001`.
  - Eliminar `backend/app/Http/Controllers/AuthController.php` y los `console.log` de `AuthProvider.tsx`.
  - Consolidar `useAuth` en un único archivo.
  - Añadir interceptor de respuesta Axios para manejar `401` limpiando sesión local de forma segura.
  - Añadir tests backend de login, registro, `/me` y logout coherentes con la estrategia elegida.

### [x] `ISS-004` — Hardening de API: rate limiting, límites de paginación, CORS por `.env` y cambio de contraseña seguro
- **Prioridad:** `P0` | **Área:** `Backend` | **Origen:** Auditoría inicial
- **Archivos afectados:**
  - `backend/routes/api.php`
  - `backend/config/cors.php`
  - `backend/.env.example`
  - `backend/app/Http/Controllers/Api/V1/GameController.php`
  - `backend/app/Http/Controllers/Api/V1/GuideController.php`
  - `backend/app/Http/Controllers/Api/V1/UserController.php`
  - `backend/app/Http/Controllers/Api/Admin/*.php`
- **Problema:**
  - `/login`, `/register` y `/guias/{guide}/reporte` no tienen `throttle`.
  - `per_page` y `limit` no tienen máximo (riesgo de abuso/DoS).
  - `config/cors.php` hardcodea orígenes `localhost` en lugar de leer `CORS_ALLOWED_ORIGINS` / `FRONTEND_URL`.
  - `UserController::update` permite cambiar `password` y `email` sin verificar `current_password`, y tiene `myGuides()` muerto con `\Log::info`.
- **Criterios de aceptación:**
  - Aplicar `throttle` a `login`, `register` y creación de reportes.
  - Acotar `per_page` (`1..50`) y `limit` (`1..20`) en todos los endpoints paginados o limitados.
  - Configurar `allowed_origins` en `config/cors.php` mediante variable de entorno (con defaults seguros de desarrollo) y documentarlo en `backend/.env.example`.
  - Requerir `current_password` cuando se cambie contraseña (o email) en `UserController::update`; eliminar `\Log::info` y código muerto en `UserController`.
  - Eliminar rutas duplicadas de `PUT`/`DELETE` `/guides/{guide}` en `routes/api.php`.

### [x] `ISS-005` — Corregir error 404 al eliminar una guía desde el detalle de un reporte
- **Prioridad:** `P1` | **Área:** `Fullstack` | **Origen:** Auditoría inicial
- **Archivos afectados:**
  - `frontend/src/pages/admin/AdminReportDetail.tsx` (líneas 64-76)
  - `backend/database/migrations/2025_11_14_120000_create_reportes_guias_table.php` (evaluar si el reporte debe eliminarse en cascada o conservar historial con `guide_id` nullable; ver nota)
- **Problema:** `handleDeleteGuide()` borra primero la guía (`DELETE /admin/guides/:id`), lo cual dispara `ON DELETE CASCADE` sobre `reportes_guias`, y acto seguido llama a `PUT /admin/reportes/:id` obteniendo siempre `404`.
- **Criterios de aceptación:**
  - Si se mantiene `onDelete('cascade')`, eliminar la llamada posterior a `updateAdminReport` tras borrar la guía (o bien, si se prefiere auditoría histórica, hacer `guide_id` nullable con `set null` y marcar `revisado` en backend en la misma operación).
  - Reemplazar `alert()`/`confirm()` en `AdminReportDetail.tsx` por `react-hot-toast` y confirmación limpia.
  - Eliminar la declaración duplicada `interface UserSummary` en líneas 10-11.
  - Cubrir el flujo con test de regresión en backend.

### [x] `ISS-006` — Corregir bugs de configuración de `VITE_API_BASE_URL` y uso de `axios` directo
- **Prioridad:** `P1` | **Área:** `Frontend` | **Origen:** Auditoría inicial
- **Archivos afectados:**
  - `frontend/src/config.ts`
  - `frontend/src/pages/HomePage.tsx`
  - `frontend/src/pages/GameDetailPage.tsx`
  - `frontend/.env.example` (crear)
- **Problema:** `config.ts` usa fallback `http://localhost:8000` (sin `/api`) y elimina barras finales, mientras `HomePage.tsx` y `GameDetailPage.tsx` usan `axios.get` crudo concatenando `${import.meta.env.VITE_API_BASE_URL}games` sin `/`. En local recién clonado la app falla con 404.
- **Criterios de aceptación:**
  - Fallback por defecto en `config.ts`: `http://localhost:8000/api`.
  - Migrar `HomePage.tsx`, `GameDetailPage.tsx` y cualquier otra llamada suelta al cliente centralizado `api` de `frontend/src/context/api.ts`.
  - Crear `frontend/.env.example` documentando `VITE_API_BASE_URL=http://localhost:8000/api`.

### [x] `ISS-007` — Corregir enlace roto `/guides/new` y estrellas ocultas en `GameDetailPage`
- **Prioridad:** `P1` | **Área:** `Fullstack` | **Origen:** Auditoría inicial
- **Archivos afectados:**
  - `frontend/src/pages/GameDetailPage.tsx` (líneas 157 y 171)
  - `backend/app/Http/Controllers/Api/V1/GuideController.php` (método `index`)
- **Problema:**
  - Cuando un juego no tiene guías, el botón apunta a `/guides/new` (ruta inexistente; debería ser `/guides/create`, idealmente preseleccionando `?gameId=...`).
  - La tarjeta lee `guide.rating`, pero el backend no devuelve `rating` (solo `ratings_avg_rating` cuando se ordena por valoración).
- **Criterios de aceptación:**
  - Corregir enlace a `/guides/create` (y soportar query param `?gameId=` en `CreateGuidePage.tsx`).
  - Incluir siempre `average_rating` y `rating_count` (con `withAvg` y `withCount`, sin N+1) en el listado de guías del backend y mostrarlo correctamente en `GameDetailPage.tsx`.

### [x] `ISS-008` — Corregir reporte anónimo forzado para usuarios autenticados en `GuideReportController`
- **Prioridad:** `P1` | **Área:** `Backend` | **Origen:** Auditoría inicial
- **Archivos afectados:**
  - `backend/app/Http/Controllers/Api/V1/GuideReportController.php` (línea 36)
- **Problema:** La ruta `POST /guias/{guide}/reporte` es pública y no usa el middleware `auth:sanctum`, por lo que `$request->user()` devuelve `null` para clientes con Bearer token, guardando siempre `usuario_id = null`.
- **Criterios de aceptación:**
  - Usar `$request->user('sanctum')?->id` (o `Auth::guard('sanctum')->id()`).
  - Añadir tests verificando tanto reporte anónimo (`usuario_id = null`) como reporte autenticado (`usuario_id = $user->id`).

### [x] `ISS-009` — Corregir acceso inseguro a claves opcionales en `Admin\GameController::store`
- **Prioridad:** `P1` | **Área:** `Backend` | **Origen:** Auditoría inicial
- **Archivos afectados:**
  - `backend/app/Http/Controllers/Api/Admin/GameController.php` (líneas 22-29)
- **Problema:** `cover_image_url` y `release_date` son `nullable`, pero si se omiten del payload JSON, `$validatedData['cover_image_url']` lanza `Undefined array key` en PHP 8.2+.
- **Criterios de aceptación:**
  - Usar `$validatedData['cover_image_url'] ?? null` y `$validatedData['release_date'] ?? null` (y lo mismo en `V1/GameController.php` si sigue en uso).
  - Añadir test creando un juego solo con `title` y `description`.

### [x] `ISS-010` — Corregir `down()` de la migración `create_guide_users_table`
- **Prioridad:** `P1` | **Área:** `Backend` | **Origen:** Auditoría inicial
- **Archivos afectados:**
  - `backend/database/migrations/2025_11_10_110558_create_guide_users_table.php`
- **Problema:** `up()` crea la tabla `guide_user` pero `down()` hace `Schema::dropIfExists('guide_users')`, rompiendo `migrate:rollback` y `migrate:refresh`.
- **Criterios de aceptación:**
  - Corregir `down()` a `Schema::dropIfExists('guide_user')`.
  - Verificar `php artisan migrate:fresh` y `php artisan migrate:rollback`.

### [x] `ISS-011` — Corregir variables CSS, `@theme` de Tailwind 4 y estilos Markdown `.prose-guide`
- **Prioridad:** `P1` | **Área:** `Frontend` | **Origen:** Auditoría inicial
- **Archivos afectados:**
  - `frontend/package.json`
  - `frontend/src/index.css`
  - `frontend/src/components/layout/Header.tsx`
  - `frontend/src/components/GuideListActions.tsx`
  - `frontend/src/pages/GameDetailPage.tsx`
  - `frontend/src/pages/admin/AdminReportDetail.tsx`
  - `frontend/src/components/ui/SearchBar.tsx`
- **Problema:** Las guías usan `prose prose-invert` sin el plugin `@tailwindcss/typography` instalado (el Markdown se renderiza sin formato visual). Además se referencian variables no definidas (`--color-bg`, `--color-bg-secondary`, `--color-border`) y utilidades inexistentes (`primary-500`, `primary-600`, `primary-700`).
- **Criterios de aceptación:**
  - Instalar `@tailwindcss/typography` y habilitar `@plugin "@tailwindcss/typography";` en `index.css`.
  - Definir todos los tokens de diseño en `index.css` (con `@theme` de Tailwind 4).
  - Sustituir referencias rotas por tokens válidos y verificar visualmente el renderizado de Markdown, header, modales y panel admin.

---

## Fase 2 — Arquitectura Profesional, Testing y CI/CD

> **Meta:** Elevar el código de nivel académico a nivel profesional mantenible, testeado y con verificación automática en GitHub.

### [x] `ISS-012` — Introducir `FormRequest` y `Policy` en el Backend
- **Prioridad:** `P2` | **Área:** `Backend` | **Dependencia:** Fase 1
- **Alcance:**
  - Crear `GuidePolicy` (update/delete por autor o admin), `CommentPolicy` (delete por autor o admin).
  - Crear `FormRequest` dedicados: `StoreGuideRequest`, `UpdateGuideRequest`, `StoreGameRequest`, `UpdateGameRequest`, `UpdateProfileRequest`, `StoreCommentRequest`, `StoreRatingRequest`, `StoreGuideReportRequest`.
  - Simplificar los controladores eliminando validación inline y comprobaciones manuales de permisos repetidas.

### [x] `ISS-013` — Introducir `JsonResource` (API Resources) para contratos de respuesta estables
- **Prioridad:** `P2` | **Área:** `Backend` | **Dependencia:** `ADR-003`
- **Alcance:**
  - Crear `UserPublicResource` (nunca expone `email` ni `is_admin` en respuestas públicas), `UserPrivateResource`, `GameResource`, `CategoryResource`, `GuideResource`, `GuideSectionResource`, `CommentResource`, `GuideReportResource`.
  - Asegurar que los nombres de campos coincidan exactamente con `frontend/src/types/index.ts`.

### [x] `ISS-014` — Normalizar rutas API y eliminar código muerto en Backend
- **Prioridad:** `P2` | **Área:** `Backend` | **Dependencia:** `ADR-002`
- **Alcance:**
  - Unificar nomenclatura de rutas en inglés (`/guides/{guide}/reports`, `/admin/reports`), manteniendo alias temporales o actualizando frontend en el mismo PR.
  - Revisar métodos no enrutados en `V1/GameController` (`store`, `update`, `destroy`) y `V1/CategoryController`, eliminando código muerto o exponiéndolos solo donde corresponda (admin).
  - Revisar `Guide::fillable` (quitar columna obsoleta `'content'`).

### [x] `ISS-015` — Extraer capa de servicios, tipos unificados y componentes reutilizables en Frontend
- **Prioridad:** `P2` | **Área:** `Frontend` | **Dependencia:** `ISS-006`, `ISS-011`
- **Alcance:**
  - Eliminar tipos duplicados en páginas (`HomePage`, `GameDetailPage`, `UserPublicProfile`, `CommentList`, `AdminReportDetail`, etc.) y centralizar en `frontend/src/types/`.
  - Extraer `<GuideSectionRenderer />` (reutilizado en `GuideDetailPage` y `AdminReportDetail`) y helper `parseVideoEmbedUrl()`.
  - Eliminar componentes sin uso (`GameCard.tsx`, `HeroSection.tsx`, `GuidesSection.tsx`, `Footer.tsx` si no se integra, `pages/GuideList.tsx`) o integrarlos deliberadamente (ej. `Footer` en un `<AppLayout />`).
  - Limpiar todos los comentarios residuales de chat de IA y tipar todos los `catch (err: unknown)` sin `any`.

### [x] `ISS-016` — Añadir `<ProtectedRoute />`, página `404` y `<AppLayout />` consistente
- **Prioridad:** `P2` | **Área:** `Frontend`
- **Alcance:**
  - Crear `<ProtectedRoute />` para `/guides/create`, `/guides/edit/:guideId`, `/profile`, `/edit-profile` con redirección post-login (`location.state.from`).
  - Validar en `/guides/edit/:guideId` que el usuario autenticado sea el autor antes de mostrar el formulario editable.
  - Crear página `<NotFoundPage />` para ruta `*`.
  - Crear `<AppLayout />` con `<Header />` y `<Footer />` para evitar repetir `<Header />` en cada página.

### [x] `ISS-017` — Reemplazar `alert()`/`confirm()` por `react-hot-toast` y `<ConfirmModal />`
- **Prioridad:** `P2` | **Área:** `Frontend`
- **Alcance:**
  - Crear componente reutilizable `<ConfirmModal />` accesible (cierre con `Escape`, foco, botones claros).
  - Sustituir todos los `window.alert` y `window.confirm` en `AdminGameManagement`, `AdminGuideManagement`, `AdminUserManagement`, `AdminReportDetail`, `GuideListActions`, `CommentList`, etc.

### [x] `ISS-018` — Suite de tests de integración en Backend (PHPUnit)
- **Prioridad:** `P1` | **Área:** `Testing/CI` | **Dependencia:** Fase 1
- **Alcance:**
  - Cubrir con `Feature` tests:
    - `GuideTest`: listar, filtrar por juego/categoría, ordenar, crear con secciones e imágenes (`Storage::fake('public')`), editar manteniendo/eliminando imágenes, autorización (403 a no-autor), eliminar limpiando archivos.
    - `CommentTest` y `RatingTest`: crear, actualizar media, borrar solo autor.
    - `UserListTest`: favoritos, `todo`, `completed`, limpieza cuando queda vacío.
    - `GuideReportTest`: reporte anónimo, reporte autenticado, validación de `otro`, rate limit.
    - `AdminTest`: middleware `admin` (403 a usuario normal), CRUD juegos, gestión usuarios (no auto-eliminarse), gestión guías y reportes.
    - `SearchTest`: validación `min:3`, nunca filtra `email` de usuarios.

### [x] `ISS-019` — Configurar GitHub Actions (CI) y calidad automatizada *(adelantada a Fase 1)*
- **Prioridad:** `P1` | **Área:** `Testing/CI`
- **Alcance:**
  - Crear `.github/workflows/ci.yml` que ejecute en cada push/PR:
    - **Job Backend:** PHP 8.2+, Composer install, `php artisan test`, `./vendor/bin/pint --test`.
    - **Job Frontend:** Node 20, `npm ci`, `npx tsc --noEmit`, `npm run lint`, `npm run build`.
  - Garantiza verificación real en la nube incluso cuando el entorno local de Windows no tenga PHP/Node instalados.

### [ ] `ISS-020` — Suite inicial de tests en Frontend (Vitest + React Testing Library)
- **Prioridad:** `P2` | **Área:** `Testing/CI` | **Dependencia:** `ISS-015`
- **Alcance:**
  - Configurar Vitest + Testing Library + jsdom en `frontend/`.
  - Tests unitarios para `config.ts` (`buildStorageUrl`), `parseVideoEmbedUrl`, `useDebounce`.
  - Tests de componentes clave: `ProtectedRoute`, `AdminProtectedRoute`, `ReporteModal`, `GuideListActions` (optimistic update + rollback).

### [ ] `ISS-021` — Evaluar e introducir TanStack Query para caché y estado de servidor
- **Prioridad:** `P2` | **Área:** `Frontend` | **Dependencia:** `ADR-004`, `ISS-015`
- **Alcance:**
  - Migrar peticiones de lectura/mutación (`useGames`, `useGuide`, `useUserLists`, etc.) a `@tanstack/react-query`.
  - Eliminar estados `loading`/`error` repetitivos y recargas completas innecesarias (ej. al añadir un comentario o votar en `GuideDetailPage.tsx`).

### [x] `ISS-022` — Actualizar `Readme.md` y documentación de despliegue/desarrollo
- **Prioridad:** `P2` | **Área:** `Docs` | **Dependencia:** Fase 1
- **Alcance:**
  - Eliminar referencias obsoletas a `Logros`.
  - Corregir captura de pantalla rota (añadir capturas reales en `docs/assets/`).
  - Documentar arquitectura real, panel admin, configuración de `frontend/.env`, entorno local (incluyendo Docker/WSL opcional) y comandos de test.

---

## Fase 3 — Evolución de Producto y Diferenciadores de Portfolio

> **Meta:** Convertir la app en una experiencia pulida y memorable que destaque en entrevistas técnicas.

### [x] `ISS-023` — Editor de guías v2: reordenar secciones, vista previa Markdown y soporte Vimeo/Shorts
- **Prioridad:** `P2` | **Área:** `Frontend`
- **Alcance:**
  - Botones subir/bajar (o drag & drop con `@dnd-kit`) para reordenar secciones en `CreateGuidePage.tsx`.
  - Pestaña "Escribir / Vista previa" en secciones de texto Markdown.
  - Preview instantáneo de imágenes recién seleccionadas (`URL.createObjectURL` con cleanup).
  - Soporte real para YouTube (`watch?v=`, `youtu.be/`, `shorts/`, `m.youtube.com`) y Vimeo.

### [x] `ISS-024` — Filtrado por categorías/géneros y ordenación en el catálogo principal
- **Prioridad:** `P2` | **Área:** `Fullstack`
- **Alcance:**
  - El endpoint `/api/categories` ya existe pero no se usa en la Home.
  - Permitir filtrar el catálogo de juegos en `HomePage` por categoría, búsqueda y ordenación, sincronizado con `searchParams` en la URL.
  - Mejorar `GameController::index` para aceptar `category_id` y `sort`.

### [x] `ISS-025` — Slugs amigables en URLs y SEO básico
- **Prioridad:** `P3` | **Área:** `Fullstack`
- **Alcance:**
  - Soportar navegación por slug (`/games/the-witcher-3`, `/guides/guia-completa-...`) con fallback por ID para no romper enlaces antiguos.
  - Títulos dinámicos (`document.title`) y metadatos básicos por vista.

### [x] `ISS-026` — Recuperación de contraseña y verificación de email
- **Prioridad:** `P2` | **Área:** `Fullstack` | **Dependencia:** `ADR-001` y `ADR-008`
- **Alcance:**
  - Flujo completo de `forgot-password` / `reset-password` stateless vía API (`throttle:6,1`, prevención de enumeración de emails y revocación de tokens Sanctum al restablecer) + páginas React dedicadas (`ForgotPasswordPage`, `ResetPasswordPage`).
  - Verificación de email stateless mediante URL firmada (`GET /api/email/verify/{id}/{hash}`) y reenvío desde perfil (`POST /api/email/verification-notification`), pruebas con `Notification::fake()` y contenedor **Mailpit** (`:8025`) en `docker-compose.yml`.

### [x] `ISS-027` — Analíticas y estadísticas para creadores de guías y dashboard admin
- **Prioridad:** `P3` | **Área:** `Fullstack`
- **Alcance:**
  - Contador de visitas únicas/vistas por guía (con protección básica contra inflación).
  - KPIs reales en `AdminDashboardPage` (total usuarios, juegos, guías, reportes pendientes con badge).
  - Resumen de impacto en `ProfilePage` y `UserPublicProfile` (total guías, media global, favoritos recibidos).

### [x] `ISS-028` — Auditoría y mejoras de accesibilidad (WCAG AA)
- **Prioridad:** `P3` | **Área:** `Frontend`
- **Alcance:**
  - Verificar contraste de colores (especialmente rojo `#E70000` / `#660000` sobre fondo oscuro `#1A1A1A`).
  - Navegación completa por teclado, focus trap en modales (`ReporteModal`, `GameEditModal`, `ConfirmModal`), skip-to-content y textos alternativos descriptivos.

### [ ] `ISS-029` — Internacionalización (i18n ES/EN)
- **Prioridad:** `P3` | **Área:** `Frontend`
- **Alcance:**
  - Integrar `i18next` / `react-i18next` con selector de idioma persistente y archivos de traducción `es.json` / `en.json`.

### [x] `ISS-030` — Entorno reproducible con Docker Compose (desarrollo local en 1 comando)
- **Prioridad:** `P2` | **Área:** `Repo/Infra` | **Origen:** `[IA]`
- **Alcance:**
  - Crear `docker-compose.yml` para desarrollo (PHP 8.2 + Composer, Node 20, opcional Mailpit) de modo que cualquier desarrollador o agente en Windows/Linux/macOS pueda levantar y testear el proyecto sin instalaciones manuales.

### [x] `ISS-031` — Optimización de carga de imágenes y almacenamiento
- **Prioridad:** `P3` | **Área:** `Fullstack` | **Origen:** `[IA]`
- **Alcance:**
  - Validación de tamaño/formato incluyendo `webp`, `loading="lazy"` en tarjetas y secciones de guías, fallback elegante cuando falla la portada externa de RAWG, y compresión opcional al subir imágenes.

### [x] `ISS-032` — Borradores de guías (`draft` / `published`) y autoguardado local
- **Prioridad:** `P3` | **Área:** `Fullstack` | **Origen:** `[IA]`
- **Alcance:**
  - Añadir estado `status` (`draft`, `published`) a `guides` para que los autores puedan guardar guías a medias sin publicarlas todavía, más autoguardado en `localStorage` para no perder trabajo si se cierra la pestaña.

---

## Ideas y Backlog Autónomo (Propuestas de la IA)

> **Protocolo para agentes:** Cuando detectes una oportunidad de mejora (rendimiento, seguridad, UX, DX, SEO, código duplicado) que no encaje en la issue actual, añádela aquí o en la fase correspondiente con el siguiente ID correlativo (`ISS-033`, `ISS-034`...) incluyendo: **Prioridad**, **Área**, **Origen: `[IA]`**, **Justificación breve** y **Criterios de aceptación**.

### [ ] `ISS-033` — Habilitar `typescript-eslint` sobre `.ts`/`.tsx` en `eslint.config.js`
- **Prioridad:** `P2` | **Área:** `Testing/CI` | **Origen:** `[IA]`
- **Archivos afectados:** `frontend/eslint.config.js`, `frontend/package.json`, `frontend/package-lock.json`
- **Problema / Oportunidad:** `frontend/eslint.config.js` solo analiza `files: ['**/*.{js,jsx}']` y `typescript-eslint` no está instalado, por lo que `npm run lint` omite el 100% de `frontend/src/**/*.{ts,tsx}`.
- **Criterios de aceptación:**
  - Instalar `typescript-eslint` y actualizar `package-lock.json` cuando haya entorno `npm` disponible.
  - Configurar `files: ['**/*.{ts,tsx}']` en `frontend/eslint.config.js` con las reglas recomendadas de React Hooks y TypeScript.
  - Verificar que `npm run lint` pasa sin errores sobre todo `frontend/src/`.

### [x] `ISS-034` — Blindar privacidad de borradores frente a interacciones públicas y filtración en listas
- **Prioridad:** `P1` | **Área:** `Backend` | **Origen:** `[IA]`
- **Archivos afectados:** `backend/app/Models/Guide.php`, `backend/app/Http/Controllers/Api/V1/{CommentController,RatingController,GuideReportController,UserListController}.php`, `backend/tests/Feature/PhaseThreeFeaturesTest.php`
- **Problema / Oportunidad:** Aunque `GuideController::show` ocultaba los borradores (`status = 'draft'`), los endpoints de escritura `POST /guides/{guide}/comments`, `/ratings`, `/reports` y `/list-status` aceptaban IDs de borradores privados, y `GET /user/my-lists` seguía devolviendo guías ajenas si el autor las revertía a borrador.
- **Criterios de aceptación:**
  - Rechazar con `404` comentarios, valoraciones y reportes sobre guías no publicadas, y list-status cuando la guía no sea visible para el usuario.
  - Filtrar `savedGuides()` en `UserListController::index` para ocultar borradores ajenos y precargar `user`, `game` y agregados de rating sin N+1.
  - Añadir test de regresión verificando todos los vectores anteriores.

### [x] `ISS-035` — Optimizar interacciones sin recarga completa en `GuideDetailPage`, borrado directo y limpieza final
- **Prioridad:** `P2` | **Área:** `Fullstack` | **Origen:** `[IA]`
- **Archivos afectados:** `backend/app/Http/Controllers/Api/V1/RatingController.php`, `frontend/src/pages/GuideDetailPage.tsx`, `frontend/src/components/{StarInput,CommentInput,PopularGuides,UserList}.tsx`, `backend/routes/auth.php`, `backend/app/Http/Controllers/Auth/*`
- **Problema / Oportunidad:** Votar o comentar en `GuideDetailPage` disparaba una recarga completa de toda la guía; faltaba botón de eliminar guía con `ConfirmModal` en la propia vista de detalle; quedaban `console.error` residuales en tres componentes y controladores de sesión Breeze huérfanos sin enrutar.
- **Criterios de aceptación:**
  - Devolver `average_rating` y `rating_count` actualizados en `RatingController::store` y actualizar comentarios/valoraciones en memoria en `GuideDetailPage`.
  - Añadir botón `Eliminar` con `<ConfirmModal />` en `GuideDetailPage` para autor/admin y ocultar acciones públicas cuando la guía está en `draft`.
  - Eliminar los últimos `console.error` en frontend y retirar controladores/rutas Breeze huérfanos desconectados desde `ADR-001`.

### [ ] `ISS-036` — Extraer `SyncGuideSectionsAction` para adelgazar `GuideController`
- **Prioridad:** `P3` | **Área:** `Backend` | **Origen:** `[IA]`
- **Archivos afectados:** `backend/app/Actions/SyncGuideSectionsAction.php` (nuevo), `backend/app/Http/Controllers/Api/V1/GuideController.php`
- **Problema / Oportunidad:** `GuideController::store` y `GuideController::update` concentran la lógica transaccional de subida, conservación con whitelist y borrado de imágenes de secciones. Extraerla a una clase `Action` dedicada cumplirá al 100% la arquitectura objetivo de `docs/ARCHITECTURE.md` (sección 2.3) y facilitará tests unitarios aislados.
- **Criterios de aceptación:**
  - Crear `App\Actions\SyncGuideSectionsAction` encapsulando creación, actualización segura de `image_path` y limpieza en `Storage::disk('public')`.
  - Delegar desde `GuideController::store` y `GuideController::update` manteniendo todos los tests de `GuideImageSecurityTest` y `GuideCrudAndPolicyTest` en verde.

---

## Registro de Issues Completadas

| ID | Título | Fase | Fecha | Commit / Rama |
| :--- | :--- | :--- | :--- | :--- |
| `INIT-001` | Auditoría completa y creación de base documental agéntica (`AGENTS.md`, `TASKS.md`, `docs/*`) | Preparación | 2026-12-25 | `master` (`fee0e85`) |
| `ISS-001` | Limpieza de archivos sensibles y temporales (`backend.zip`, `cookies.txt`, diagramas) | Fase 1 | 2026-12-25 | `fix/phase-1-stabilization` (`902624d`) |
| `ISS-002` | Validación de propiedad de `image_path` en `GuideController::update` + test de regresión | Fase 1 | 2026-12-25 | `fix/phase-1-stabilization` (`89fde13`) |
| `ISS-003` | Unificación de Sanctum Bearer Tokens puro, multi-dispositivo, expiración e interceptor 401 | Fase 1 | 2026-12-25 | `fix/phase-1-stabilization` (`ec77fbd`) |
| `ISS-004` | Hardening API (`throttle`, límites `per_page`/`limit`, CORS por ENV, `current_password`) | Fase 1 | 2026-12-25 | `fix/phase-1-stabilization` (`caba8a7`) |
| `ISS-005` | Corrección 404 al borrar guía desde reporte y migración a `react-hot-toast` | Fase 1 | 2026-12-25 | `fix/phase-1-stabilization` (`62f7384`) |
| `ISS-006` | Centralización en cliente `api.ts`, fallback `VITE_API_BASE_URL` y `frontend/.env.example` | Fase 1 | 2026-12-25 | `fix/phase-1-stabilization` (`4c3b577`) |
| `ISS-007` | Enlace `/guides/create?gameId=` y visualización de ratings en `GameDetailPage` | Fase 1 | 2026-12-25 | `fix/phase-1-stabilization` (`ecda4a1`) |
| `ISS-008` | Lectura de usuario Sanctum en `GuideReportController::store` | Fase 1 | 2026-12-25 | `fix/phase-1-stabilization` (`f776ca6`) |
| `ISS-009` | Acceso seguro (`?? null`) a campos nullable en creación/edición de juegos | Fase 1 | 2026-12-25 | `fix/phase-1-stabilization` (`7941d2e`) |
| `ISS-010` | Corrección de `down()` en migración `create_guide_users_table` (`guide_user`) | Fase 1 | 2026-12-25 | `fix/phase-1-stabilization` (`f6b23a3`) |
| `ISS-011` | Tokens CSS faltantes, `@theme` Tailwind 4, contraste de botones y estilos `.prose-guide` | Fase 1 | 2026-12-25 | `fix/phase-1-stabilization` (`0df1853`) |
| `ISS-019` | GitHub Actions CI (`ci.yml`) + suite de tests de regresión de Fase 1 | Fase 1 | 2026-12-25 | `fix/phase-1-stabilization` (`cea289f`) |
| `ISS-012` | `FormRequest` (9 clases) y `Policy` (`GuidePolicy`, `CommentPolicy`) en Backend | Fase 2 | 2026-12-25 | `refactor/phase-2-architecture` (`525c33b`) |
| `ISS-013` | `JsonResource` (8 recursos) para contratos JSON seguros sin fuga de emails | Fase 2 | 2026-12-25 | `refactor/phase-2-architecture` (`cc08be2`) |
| `ISS-014` | Rutas de reportes en inglés (con alias retrocompatibles) y limpieza de código muerto backend | Fase 2 | 2026-12-25 | `refactor/phase-2-architecture` (`d27622a`) |
| `ISS-015` | Tipos unificados, `<GuideSectionRenderer />`, `videoEmbed.ts` (YouTube/Shorts/Vimeo), `errors.ts` y limpieza de componentes muertos | Fase 2 | 2026-12-25 | `refactor/phase-2-architecture` (`e546703`) |
| `ISS-016` | `<ProtectedRoute />`, `<AppLayout />`, `<Footer />`, `<NotFoundPage />` y guard de autoría en edición | Fase 2 | 2026-12-25 | `refactor/phase-2-architecture` (`5a3f147`) |
| `ISS-017` | `<ConfirmModal />` accesible y reemplazo total de `window.alert`/`window.confirm` por `react-hot-toast` | Fase 2 | 2026-12-25 | `refactor/phase-2-architecture` (`3ca7fa9`) |
| `ISS-018` | Suite de Feature tests backend (`GuideCrudAndPolicyTest`, `CommunityFeaturesTest`, `AdminAndReportsTest`) | Fase 2 | 2026-12-25 | `refactor/phase-2-architecture` |
| `ISS-022` | Actualización completa de `Readme.md` eliminando referencias obsoletas | Fase 2 | 2026-12-25 | `refactor/phase-2-architecture` (`a8e9be0`) |
| `ISS-023` | Editor de guías v2: reordenar secciones, vista previa Markdown/vídeo/imagen | Fase 3 | 2026-12-26 | `feat/phase-3-product-evolution` (`188ad17`) |
| `ISS-024` | Filtros por categoría, búsqueda y ordenación en catálogo sincronizados con URL | Fase 3 | 2026-12-26 | `feat/phase-3-product-evolution` (`3978119`, `188ad17`) |
| `ISS-025` | Routing por slug/ID retrocompatible en juegos/guías y SEO básico (`useDocumentTitle`) | Fase 3 | 2026-12-26 | `feat/phase-3-product-evolution` (`3978119`, `188ad17`) |
| `ISS-027` | Analíticas: vistas deduplicadas por guía, KPIs de creador y dashboard admin | Fase 3 | 2026-12-26 | `feat/phase-3-product-evolution` (`3978119`, `188ad17`) |
| `ISS-028` | Accesibilidad: contraste mejorado, `:focus-visible`, skip-link, `Escape` y labels | Fase 3 | 2026-12-26 | `feat/phase-3-product-evolution` (`188ad17`) |
| `ISS-030` | Entorno de desarrollo reproducible con `docker-compose.yml` y Dockerfiles | Fase 3 | 2026-12-26 | `feat/phase-3-product-evolution` |
| `ISS-031` | Carga diferida (`loading="lazy"`), fallback de portadas y límite 2 MB en editor | Fase 3 | 2026-12-26 | `feat/phase-3-product-evolution` (`188ad17`) |
| `ISS-032` | Borradores de guías (`draft`/`published`) privados y autoguardado en `localStorage` | Fase 3 | 2026-12-26 | `feat/phase-3-product-evolution` (`3978119`, `188ad17`) |
| `ISS-034` | Blindaje de borradores privados en comentarios, ratings, reportes y listas guardadas | Backlog IA | 2026-12-26 | `feat/sprint-security-auth-handoff` (`cbe1480`) |
| `ISS-035` | Actualización en memoria en `GuideDetailPage`, borrado con modal y limpieza final Breeze/`console` | Backlog IA | 2026-12-26 | `feat/sprint-security-auth-handoff` (`35a1e8c`) |
| `ISS-026` | Recuperación de contraseña, verificación de email firmada, páginas React y Mailpit en Docker | Fase 3 | 2026-12-26 | `feat/sprint-security-auth-handoff` (`6b8910c`) |
