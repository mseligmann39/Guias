# DECISIONS.md — Registro de Decisiones Técnicas (ADRs)

Este documento registra las decisiones arquitectónicas relevantes de **TGuias** (qué se decidió, por qué y qué consecuencias tiene).

> **Estados posibles:**
> - `Propuesta (Default IA)` — Recomendación técnica lista para usar si el propietario no indica preferencia en contra; marcada para revisión rápida del propietario.
> - `Aceptada` — Confirmada por el propietario y vigente.
> - `Sustituida` — Reemplazada por un ADR posterior.

---

## ADR-001 — Estrategia única de autenticación (Sanctum)
- **Estado:** `Propuesta (Default IA)` *(Revisar antes de desplegar cambios en producción)*
- **Contexto:** Actualmente coexisten rutas de Laravel Breeze basadas en cookies/sesión (`routes/auth.php`), un `AuthController` raíz sin uso y `Api/AuthController` basado en Bearer tokens. En frontend, `AuthProvider.tsx` pide `/sanctum/csrf-cookie` pero luego autentica con Bearer token en `localStorage`. Esta mezcla genera bugs de CSRF (`419`), duplicación y riesgos de seguridad.
- **Opciones evaluadas:**
  1. **Sanctum SPA con cookies `HttpOnly` (Stateful):** Más seguro frente a XSS (el token nunca toca JS ni `localStorage`). Requiere que frontend y backend compartan dominio raíz (ej. `tguias.seligmann.es` y `api.tguias.seligmann.es` con `SESSION_DOMAIN=.seligmann.es`).
  2. **Sanctum Bearer Tokens puro (Stateless API):** Más simple si frontend y backend viven en dominios distintos o sin configurar `SESSION_DOMAIN`; no necesita `/sanctum/csrf-cookie` ni `routes/auth.php`. Requiere protección XSS estricta y expiración de tokens (`sanctum.expiration`).
- **Decisión recomendada:**
  - Si en Hostinger frontend y backend comparten dominio `*.seligmann.es` → **Opción 1 (Sanctum SPA Cookies `HttpOnly`)** es la mejor práctica para una SPA web.
  - Si en Hostinger están en dominios separados o se quiere cero fricción de despliegue inmediato → **Opción 2 (Bearer Tokens puro sin CSRF/cookies + expiración configurada en `config/sanctum.php`)**, eliminando por completo `getCsrfCookie()`, `withCredentials` innecesario, `routes/auth.php` y el `AuthController` huérfano.
- **Acción requerida:** Confirmar cómo está desplegada la API en Hostinger (mismo dominio/subdominio o dominio distinto) antes de ejecutar `ISS-003`.

---

## ADR-002 — Idioma de código, endpoints API e interfaz de usuario
- **Estado:** `Propuesta (Default IA)`
- **Contexto:** La mayoría de rutas y modelos están en inglés (`games`, `guides`, `comments`, `ratings`), pero el módulo de reportes está en español (`ReporteGuia`, `reportes_guias`, `/guias/{guide}/reporte`, `/admin/reportes`).
- **Decisión:**
  - **Código, modelos, rutas nuevas y tipos TypeScript:** siempre en **inglés**.
  - **Interfaz de usuario (UI):** en **español** (preparada para i18n en `ISS-029`).
  - **Migración de reportes:** En Fase 2 (`ISS-014`), añadir rutas en inglés (`/guides/{guide}/reports`, `/admin/reports`) y migrar el frontend a ellas. No renombrar la tabla física `reportes_guias` hasta que haya una ventana de despliegue controlada en producción (para evitar downtime).

---

## ADR-003 — Contratos JSON explícitos con Laravel `JsonResource` y `FormRequest` + `Policy`
- **Estado:** `Propuesta (Default IA)`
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
- **Estado:** `Propuesta (Default IA)`
- **Contexto:** `index.css` define solo 5 variables CSS (`--color-primary`, `--color-background`, `--color-text-primary`, `--color-text-secondary`, `--color-accent`), pero múltiples componentes referencian variables inexistentes (`--color-bg`, `--color-bg-secondary`, `--color-border`) y clases inexistentes (`primary-500`). Además falta `@tailwindcss/typography` para el Markdown de las guías.
- **Decisión:**
  - Definir la paleta completa mediante `@theme` de Tailwind CSS 4 y variables CSS consistentes en `frontend/src/index.css`.
  - Instalar `@tailwindcss/typography` para el renderizado correcto de Markdown (`prose prose-invert`).
  - Centralizar feedback de usuario con `react-hot-toast` y modales propios (`ConfirmModal`), eliminando por completo `window.alert()` y `window.confirm()`.

---

## ADR-006 — Estrategia de Testing y CI/CD
- **Estado:** `Propuesta (Default IA)`
- **Contexto:** Solo existen tests de autenticación por defecto de Breeze. No hay tests de lógica de negocio ni pipeline automático. Además, no todos los entornos locales Windows tienen PHP/Node instalados nativamente.
- **Decisión:**
  - Cada bugfix de Fase 1 debe incluir al menos un **test de regresión** en PHPUnit (backend) o Vitest (frontend).
  - Implementar GitHub Actions (`.github/workflows/ci.yml` en `ISS-019`) como red de seguridad obligatoria que ejecute `php artisan test`, `pint --test`, `tsc --noEmit`, `eslint` y `vite build` en cada push/PR.
  - Ofrecer `docker-compose.yml` (`ISS-030`) para desarrollo/testing reproducible en cualquier sistema operativo.

---

## ADR-007 — Flujo de Git y autonomía de Agentes de IA
- **Estado:** `Propuesta (Default IA)`
- **Contexto:** El propietario desea delegar el avance iterativo del proyecto a agentes de IA manteniendo trazabilidad, historial limpio en GitHub y control sobre decisiones sensibles.
- **Decisión:**
  - Usar ramas temáticas por issue o grupo cohesivo de Fase (`fix/...`, `feat/...`, `refactor/...`) y commits con **Conventional Commits**.
  - Actualizar `TASKS.md` en cada entrega y añadir nuevas issues descubiertas marcadas con `[IA]`.
  - Nunca subir secretos ni reescribir historial remoto (`--force`) sin confirmación explícita del propietario.
