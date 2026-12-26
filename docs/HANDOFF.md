# HANDOFF.md — Estado Actual y Guía de Continuación en Remoto

Este documento permite retomar el desarrollo de **TGuias** desde **cualquier otro ordenador, entorno remoto (WSL, Linux, macOS, Codespaces, VPS) o sesión de Agente de IA** con el mismo contexto exacto que en la sesión local original.

---

## 1. Resumen ejecutivo del estado actual (`2026-12-26`)

- **Rama principal (`master`):** Estable, limpia y sincronizada con `origin/master`.
- **Progreso por fases (`TASKS.md`):**
  - **Fase 1 (Seguridad, limpieza y bugs críticos):** **100% completada** (`ISS-001` a `ISS-011`; `ISS-019` GitHub Actions se retiró expresamente en `ADR-006` para evitar costes/bloqueos de facturación en GitHub).
  - **Fase 2 (Arquitectura profesional, `FormRequest`, `Policy`, `JsonResource`, tipos estrictos, modales y Feature tests PHPUnit):** **Completada salvo 2 tareas que requieren `npm install`** (`ISS-020` Vitest e `ISS-021` TanStack Query).
  - **Fase 3 (Producto, Editor v2, filtros URL, slugs/SEO, recuperación de contraseña y verificación de email, analíticas, WCAG AA, Docker Compose + Mailpit, lazy loading y borradores):** **Completada salvo 1 tarea que requiere `npm install`** (`ISS-029` i18n `ES/EN`).
  - **Backlog autónomo `[IA]`:** Completadas `ISS-034` (blindaje de privacidad de borradores en comentarios/ratings/reportes/listas) e `ISS-035` (actualización en memoria en `GuideDetailPage`, botón eliminar con `ConfirmModal` y limpieza final de código Breeze/`console.error`). Quedan abiertas `ISS-033` (`typescript-eslint`) e `ISS-036` (`SyncGuideSectionsAction`).

---

## 2. Nota importante sobre verificación pendiente al abrir en remoto

Las últimas entregas se realizaron desde una estación Windows sin binarios locales de `php`, `composer`, `node`, `npm`, `wsl` ni `docker`. Por disciplina de ingeniería:

1. **No se modificaron `frontend/package.json` ni `backend/composer.json`** para no desincronizar `package-lock.json` / `composer.lock` ni romper `npm ci`.
2. Se ejecutó auditoría estática automatizada (resolución de todos los imports `@/` y relativos, orden PSR-12 de `use` para Pint, ausencia total de `any`, `console.*`, `alert()`, `confirm()` y `dd()`).
3. **Primer paso obligatorio al abrir el repositorio en una máquina remota con Docker o PHP + Node:** ejecutar la batería completa de validación descrita abajo antes de iniciar nuevas features.

### Opción A — Verificación rápida con Docker Compose

```bash
docker compose up -d --build

# Backend: tests de integración + estilo Pint
docker compose exec backend php artisan test
docker compose exec backend ./vendor/bin/pint --test

# Frontend: TypeScript estricto + ESLint + build de producción
docker compose exec frontend npx tsc --noEmit
docker compose exec frontend npm run lint
docker compose exec frontend npm run build
```

*(Con Docker levantado tienes la app en `http://localhost:5173`, la API en `http://localhost:8000/api` y la bandeja de correos **Mailpit** en `http://localhost:8025` para probar visualmente recuperación de contraseña y verificación de email.)*

### Opción B — Verificación con PHP 8.2+ y Node 20+ instalados en la máquina remota

```bash
# 1. Backend
cd backend
composer install
cp -n .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate
php artisan test
./vendor/bin/pint --test

# 2. Frontend
cd ../frontend
npm ci
cp -n .env.example .env
npx tsc --noEmit
npm run lint
npm run build
```

---

## 3. Hoja de ruta recomendada para la siguiente sesión en remoto

Una vez validada la batería anterior en verde, quedan **5 issues bien acotadas** en `TASKS.md`. El orden óptimo para atacarlas en un entorno con `npm` y `php` disponibles es:

1. **`ISS-033` (`P2`, Testing/CI):** Instalar `typescript-eslint`, actualizar `frontend/eslint.config.js` para cubrir `**/*.{ts,tsx}` y confirmar `npm run lint` al 100%.
2. **`ISS-020` (`P2`, Testing/CI):** Instalar `vitest`, `@testing-library/react`, `@testing-library/jest-dom` y `jsdom`; añadir tests unitarios (`buildStorageUrl`, `parseVideoEmbedUrl`, `useDebounce`) y de componentes (`ProtectedRoute`, `AdminProtectedRoute`, `ReporteModal`, `GuideListActions`).
3. **`ISS-036` (`P3`, Backend):** Extraer `App\Actions\SyncGuideSectionsAction` desde `GuideController` para dejar el controlador completamente delgado.
4. **`ISS-021` (`P2`, Frontend):** Introducir `@tanstack/react-query` (`ADR-004`) para caché, invalidación selectiva y mutaciones.
5. **`ISS-029` (`P3`, Frontend):** Internacionalización `ES/EN` con `i18next` y `react-i18next`.

### Prompt listo para copiar y pegar en tu Agente de IA en remoto

> ```text
> Lee AGENTS.md, TASKS.md, docs/HANDOFF.md, docs/DECISIONS.md, docs/ARCHITECTURE.md y docs/AI_WORKFLOW.md.
> Primero ejecuta la verificación completa de backend (php artisan test y pint) y frontend (tsc, lint y build) para validar el estado actual de master y corrige cualquier detalle si apareciera.
> Después continúa con el backlog siguiendo el orden recomendado en docs/HANDOFF.md empezando por ISS-033 e ISS-020.
> ```

---

## 4. Checklist de despliegue a Producción (`https://tguias.seligmann.es` — Hostinger)

Cuando quieras llevar los cambios actuales de `master` a producción en Hostinger:

1. **Variables de entorno en `backend/.env` de producción:**
   - `APP_ENV=production` y `APP_DEBUG=false`
   - `APP_URL=https://tguias.seligmann.es` *(o el subdominio/ruta donde resida la API)*
   - `FRONTEND_URL=https://tguias.seligmann.es`
   - `CORS_ALLOWED_ORIGINS=https://tguias.seligmann.es`
   - `SANCTUM_TOKEN_EXPIRATION=10080`
   - Configurar `MAIL_MAILER=smtp`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_ENCRYPTION` y `MAIL_FROM_ADDRESS` con el buzón SMTP de Hostinger para que los correos reales de recuperación de contraseña y verificación salgan firmados desde tu dominio.
2. **Comandos de actualización en el servidor Backend:**
   ```bash
   composer install --no-dev --optimize-autoloader
   php artisan migrate --force
   php artisan storage:link
   php artisan config:cache
   php artisan route:cache
   ```
3. **Build del Frontend:**
   - Compilar con `VITE_API_BASE_URL` apuntando al endpoint de producción (`/api`) mediante `npm ci && npm run build` y publicar el contenido de `frontend/dist/`.
