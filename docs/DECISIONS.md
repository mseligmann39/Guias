# DECISIONS.md — Registro de Decisiones Técnicas (ADRs)

Este documento registra las decisiones arquitectónicas relevantes de **TGuias** (qué se decidió, por qué y qué consecuencias tiene).

> **Estados posibles:**
> - `Propuesta (Default IA)` — Recomendación técnica lista para usar si el propietario no indica preferencia en contra; marcada para revisión rápida del propietario.
> - `Aceptada` — Confirmada por el propietario y vigente.
> - `Sustituida` — Reemplazada por un ADR posterior.

---

## ADR-001 — Estrategia única de autenticación (Sanctum)
- **Estado:** `Aceptada` (2026-12-25)
- **Contexto:** Actualmente coexisten rutas de Laravel Breeze basadas en cookies/sesión (`routes/auth.php`), un `AuthController` raíz sin uso y `Api/AuthController` basado en Bearer tokens. En frontend, `AuthProvider.tsx` pedía `/sanctum/csrf-cookie` pero luego autenticaba con Bearer token en `localStorage`. Además, `Api/AuthController.php` ya operaba en producción con Bearer tokens para evitar fricción con CSRF/sesiones en Hostinger.
- **Decisión:**
  - Unificar en **Sanctum Bearer Tokens puro (stateless API)**:
    - Permitir sesiones multi-dispositivo (login no revoca otros tokens; logout revoca únicamente el `PersonalAccessToken` actual).
    - Expiración de tokens configurada en `config/sanctum.php` mediante `SANCTUM_TOKEN_EXPIRATION` (default `10080` min = 7 días).
    - Eliminar `app/Http/Controllers/AuthController.php`, desconectar `routes/auth.php` de `bootstrap/app.php` y eliminar `statefulApi()`.
    - En frontend, eliminar `getCsrfCookie()`, `withCredentials` y logs de debug; inyectar `Authorization: Bearer` vía interceptor Axios y limpiar sesión automáticamente en respuestas `401`.

---

## ADR-002 — Idioma de código, endpoints API e interfaz de usuario
- **Estado:** `Aceptada` (2026-12-25)
- **Contexto:** La mayoría de rutas y modelos están en inglés (`games`, `guides`, `comments`, `ratings`), pero el módulo de reportes está en español (`ReporteGuia`, `reportes_guias`, `/guias/{guide}/reporte`, `/admin/reportes`).
- **Decisión:**
  - **Código, modelos, rutas nuevas y tipos TypeScript:** siempre en **inglés**.
  - **Interfaz de usuario (UI):** en **español** (preparada para i18n en `ISS-029`).
  - **Migración de reportes:** En Fase 2 (`ISS-014`), añadir rutas en inglés (`/guides/{guide}/reports`, `/admin/reports`) y migrar el frontend a ellas. No renombrar la tabla física `reportes_guias` hasta que haya una ventana de despliegue controlada en producción (para evitar downtime).

---

## ADR-003 — Contratos JSON explícitos con Laravel `JsonResource` y `FormRequest` + `Policy`
- **Estado:** `Aceptada` (2026-12-25)
- **Contexto:** Los controladores devuelven modelos Eloquent directamente (`return response()->json($guide)`), lo que provocó inconsistencias (`rating` vs `ratings_avg_rating` vs `average_rating`) y riesgo de filtrar campos sensibles en relaciones. Además, las reglas de validación y autorización están repetidas dentro de los controladores.
- **Decisión:**
  - Toda respuesta API de dominio pasará por un `JsonResource` explícito (sin `data` wrapper doble cuando rompa paginación, o estandarizado consistentemente en frontend y backend).
  - Toda entrada de escritura usará `FormRequest`.
  - Toda autorización de recurso usará `Policy` (`$this->authorize(...)` o `Gate::authorize(...)`).

---

## ADR-004 — Gestión de peticiones y estado de servidor en Frontend
- **Estado:** `Propuesta (Default IA)`
- **Contexto:** Varias páginas usan `axios` directo con concatenación manual de `VITE_API_BASE_URL` y gestionan estados `loading`/`error`/`refetch` manualmente con `useEffect`, provocando recargas completas innecesarias (ej. `GuideDetailPage` vuelve a pedir toda la guía tras un comentario o voto).
- **Decisión:**
  - **Fase 1 (`ISS-006`):** Prohibir `axios` directo fuera de `api.ts`; todas las peticiones pasan por el cliente centralizado.
  - **Fase 2 (`ISS-021`):** Adoptar `@tanstack/react-query` para caché, invalidación selectiva y mutaciones optimistas limpias.

---

## ADR-005 — Sistema de diseño y Tailwind CSS 4
- **Estado:** `Aceptada` (2026-12-25)
- **Contexto:** `index.css` definía solo 5 variables CSS (`--color-primary`, `--color-background`, `--color-text-primary`, `--color-text-secondary`, `--color-accent`), pero múltiples componentes referenciaban variables inexistentes (`--color-bg`, `--color-bg-secondary`, `--color-border`, `--color-accent-hover`) y clases inexistentes (`primary-500`, `primary-600`, `primary-700`). Además faltaba formato tipográfico para el Markdown de las guías.
- **Decisión:**
  - Definir la paleta completa mediante `@theme` de Tailwind CSS 4 y variables CSS consistentes en `frontend/src/index.css`.
  - Proveer estilos `.prose-guide` nativos en `frontend/src/index.css` para renderizar Markdown de forma profesional sin añadir dependencias ni desincronizar `package-lock.json` mientras no haya `npm` local (evaluar `@tailwindcss/typography` opcionalmente en Fase 2 cuando se ejecute `npm install`).
  - Centralizar feedback de usuario con `react-hot-toast` y modales propios (`ConfirmModal`), eliminando por completo `window.alert()` y `window.confirm()`.

---

## ADR-006 — Estrategia de Testing y verificación local/Docker
- **Estado:** `Aceptada` (actualizada 2026-12-26)
- **Contexto:** Solo existían tests de autenticación por defecto de Breeze. Inicialmente se añadió un workflow de GitHub Actions (`ISS-019`), pero la cuenta quedó bloqueada por facturación y el propietario prefiere no usar ni pagar GitHub Actions.
- **Decisión:**
  - Mantener la suite de tests en PHPUnit (`GuideImageSecurityTest`, `PhaseOneRegressionTest`, `GuideCrudAndPolicyTest`, `CommunityFeaturesTest`, `AdminAndReportsTest`, `PhaseThreeFeaturesTest`, `AuthenticationTest`, `RegistrationTest`).
  - Eliminar `.github/workflows/ci.yml` para evitar costes y alertas de facturación en GitHub.
  - Ejecutar `php artisan test`, `pint`, `tsc --noEmit`, `eslint` y `vite build` en local o mediante el entorno Docker Compose (`ISS-030`).

---

## ADR-007 — Flujo de Git y autonomía de Agentes de IA
- **Estado:** `Aceptada` (2026-12-25)
- **Contexto:** El propietario desea delegar el avance iterativo del proyecto a agentes de IA manteniendo trazabilidad, historial limpio en GitHub y control sobre decisiones sensibles.
- **Decisión:**
  - Usar **una rama por fase** (ej. `fix/phase-1-stabilization`) con **commits atómicos por issue** siguiendo Conventional Commits.
  - Actualizar `TASKS.md` en cada entrega y añadir nuevas issues descubiertas marcadas con `[IA]`.
  - Nunca subir secretos ni reescribir historial remoto (`--force`) sin confirmación explícita del propietario.

---

## ADR-008 — Recuperación de contraseña y verificación de email stateless
- **Estado:** `Aceptada` (2026-12-26)
- **Contexto:** Tras unificar la autenticación en Sanctum Bearer Tokens stateless (`ADR-001`), quedaban pendientes los flujos de recuperación de contraseña y verificación de correo (`ISS-026`) sin depender de cookies de sesión ni atar el repositorio a un proveedor SMTP externo de pago.
- **Decisión:**
  - Exponer `POST /api/forgot-password` y `POST /api/reset-password` con `throttle:6,1` y `FormRequest` dedicados:
    - `forgot-password` devuelve siempre respuesta neutra `200` para impedir enumeración de correos registrados.
    - `reset-password` invalida todos los tokens Sanctum previos del usuario (`$user->tokens()->delete()`) al cambiar la contraseña.
  - Implementar la verificación de email mediante ruta pública firmada HMAC con expiración (`GET /api/email/verify/{id}/{hash}`, middleware `signed` + `throttle:6,1`), de modo que funcione al abrir el enlace desde cualquier cliente de correo sin requerir sesión previa en el navegador, redirigiendo al frontend (`/login?verified=1`) o respondiendo JSON según `Accept`.
  - No bloquear rutas existentes con middleware `verified` para no romper cuentas ya activas en producción; mostrar estado de verificación y botón de reenvío (`POST /api/email/verification-notification`) en `ProfilePage`.
  - En desarrollo local, usar `MAIL_MAILER=log` por defecto o **Mailpit** (`http://localhost:8025`) incluido en `docker-compose.yml`; en producción (Hostinger), configurar cualquier servidor SMTP estándar únicamente mediante variables `MAIL_*` en `.env`.
