# AGENTS.md — Reglas de Ingeniería para Agentes de IA

Este documento define las normas, convenciones, límites de autonomía y criterios de calidad que **todo agente de IA** debe leer y cumplir antes de planificar, modificar código o realizar commits en este repositorio (**Plataforma de Guías de Videojuegos — TGuias**).

> **Lectura obligatoria al iniciar cualquier sesión:**
> 1. `AGENTS.md` (este archivo — reglas y estándares)
> 2. `TASKS.md` (estado actual del backlog, issues activas y prioridades)
> 3. `docs/HANDOFF.md` (estado de la última sesión, verificación pendiente y guía de continuación en remoto)
> 4. `docs/DECISIONS.md` (ADRs — decisiones técnicas vigentes y pendientes)
> 5. `docs/ARCHITECTURE.md` (arquitectura actual y objetivo)
> 6. `docs/AI_WORKFLOW.md` (flujo operativo paso a paso)

---

## 1. Visión del proyecto

**TGuias** nació como proyecto final de Grado Superior (TSDAW) y su objetivo actual es evolucionar hacia una **plataforma Full Stack de calidad de producción y portfolio profesional** para descubrir videojuegos, crear y consultar guías modulares, gestionar listas personales y moderar contenido comunitario.

- **Backend:** Laravel 12, PHP 8.2+, Laravel Sanctum, SQLite (local) / MySQL (producción).
- **Frontend:** React 19, TypeScript (`strict: true`), Vite 7, React Router 7, Axios, Tailwind CSS 4.
- **Demo en producción:** `https://tguias.seligmann.es` (Hostinger).

---

## 2. Principios fundamentales de trabajo

1. **Calidad sobre velocidad:** No parches síntomas; corrige la causa raíz.
2. **Una issue, un objetivo, una rama, commits limpios:** Nunca mezcles refactors masivos no relacionados con un bugfix puntual.
3. **Código limpio, sin "restos de chat":**
   - Prohibido dejar comentarios tipo `// <-- ¡ASEGÚRATE DE TENER ESTA!`, `// Paso 1`, `// Arregla el Error 3`, `// Tu lógica es perfecta`.
   - Prohibido dejar código comentado muerto, `dd()`, `console.log()` de depuración o `\Log::info()` temporales.
   - Los comentarios solo explican el **por qué** de decisiones no obvias, nunca el **qué** obvio.
4. **Cero secretos en el repositorio:** Jamás hacer commit de `.env`, `.env.production`, `cookies.txt`, volcados de BD (`*.sql`, `*.sqlite`), claves API (`RAWG_API_KEY`) ni archivos empaquetados (`*.zip`).
5. **Documentación viva:** Si cambias arquitectura, endpoints, variables de entorno o decisiones técnicas, actualiza `TASKS.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` y/o `Readme.md` en la misma rama.
6. **Mejora continua proactiva:** Si durante una tarea descubres un bug, deuda técnica o mejora valiosa fuera del alcance actual, **no la metas de contrabando** en el cambio actual; regístrala como nueva issue en `TASKS.md` siguiendo el formato estándar.

---

## 3. Autonomía del agente vs. consulta al propietario

El propietario (**Maximiliano Seligmann**) otorga **vía libre** para llevar el proyecto adelante de forma iterativa, respetando estas fronteras:

### Vía libre (el agente puede ejecutar directamente)
- Leer, auditar y planificar issues de `TASKS.md` en orden de prioridad (`Fase 1 → Fase 2 → Fase 3`).
- Crear ramas de trabajo (`fix/...`, `feat/...`, `refactor/...`, `chore/...`, `docs/...`).
- Corregir bugs verificados, vulnerabilidades de seguridad, deuda técnica, estilos, accesibilidad y tests.
- Proponer y añadir nuevas issues en `TASKS.md` (marcándolas con origen `[IA]` si son propuestas nuevas).
- Crear commits siguiendo **Conventional Commits** y subir ramas de trabajo a GitHub cuando el usuario lo haya autorizado o al cerrar bloques coherentes.
- Actualizar documentación técnica y `TASKS.md` a medida que se completan issues.

### Consultar primero al propietario (marcar `[?]` o preguntar antes)
- **Decisiones arquitectónicas irreversibles o de impacto en producción** (ej. cambiar estrategia de auth en producción entre Cookies SPA y Bearer Tokens si requiere cambios en DNS/Hostinger).
- **Cambios destructivos en base de datos de producción** o borrado de datos reales.
- **Reescritura del historial de Git** (`git push --force`, `git filter-repo` para purgar archivos antiguos de `origin/master`).
- **Cambios grandes de identidad visual / UX** o nuevas dependencias de pago/servicios externos (SMTP, S3/R2, analytics).
- **Merge directo a `master`** cuando el cambio afecte al despliegue en producción sin haber pasado validación del propietario o CI en verde.

---

## 4. Estándares técnicos obligatorios

### 4.1 Idioma y nomenclatura
- **UI (textos visibles al usuario):** Español (preparado para i18n en Fase 3).
- **Código fuente, modelos, controladores, migraciones, tipos TS, variables y rutas API nuevas:** Inglés (`GuideReport`, `/api/v1/guides/{guide}/reports`).
- **Compatibilidad:** Al migrar rutas antiguas en español (`/guias/{guide}/reporte`, `/admin/reportes`), mantener alias o actualizar frontend y tests en sincronía (ver `ADR-002`).
- **Documentación del repo (`AGENTS.md`, `TASKS.md`, `docs/*`, `Readme.md`):** Español claro y conciso.

### 4.2 Backend (Laravel 12)
- **Validación:** Usar siempre `FormRequest` dedicados para endpoints de escritura (`StoreGuideRequest`, `UpdateGuideRequest`, etc.). No saturar controladores con reglas largas.
- **Autorización:** Usar `Policy` (`GuidePolicy`, `CommentPolicy`, etc.) y middleware `admin` / `auth:sanctum`. Nunca confiar en datos del cliente como `user_id` o `image_path` sin validar propiedad.
- **Respuestas JSON:** Usar `JsonResource` (`GuideResource`, `GameResource`, `UserPublicResource`) para controlar el contrato de salida y nunca exponer campos privados (como `email`) en endpoints públicos.
- **Lógica compleja:** Extraer a clases `Action` o `Service` (por ejemplo, guardado de secciones e imágenes de guías en `GuideSectionService` o similar) dentro de `DB::transaction`.
- **Seguridad mínima obligatoria:**
  - `throttle` en auth (`login`, `register`) y endpoints públicos de escritura (reportes).
  - Limitar siempre `per_page` y `limit` (ej. `min(max((int) $perPage, 1), 100)`).
  - Validar propiedad de archivos existentes antes de conservarlos o eliminarlos del disco `public`.
  - CORS y orígenes permitidos configurados vía `.env`, nunca hardcodeados solo a `localhost`.
  - Al cambiar contraseña o email del usuario autenticado, validar `current_password`.
- **Migraciones:** Siempre reversibles (`down()` debe reflejar exactamente `up()`).
- **Estilo:** Formatear con Laravel Pint (`./vendor/bin/pint`).

### 4.3 Frontend (React 19 + TypeScript + Tailwind 4)
- **Cliente HTTP único:** Todas las llamadas HTTP deben pasar por `frontend/src/context/api.ts` (o módulos `frontend/src/services/*` que importen esa instancia). Prohibido usar `axios.get(...)` directo con concatenación manual de `import.meta.env.VITE_API_BASE_URL`.
- **Tipado estricto:**
  - Fuente única de verdad en `frontend/src/types/`. Prohibido redeclarar `interface Game`, `interface Guide` o `interface User` dentro de páginas.
  - Prohibido usar `any` (usar `unknown` + narrowing o helpers de error tipados como `isAxiosError`).
- **Componentes y reutilización:**
  - Extraer lógica repetida a componentes/hooks (`GuideSectionRenderer`, `ProtectedRoute`, `ConfirmModal`, `useDebounce`).
  - Prohibido usar `window.alert()` o `window.confirm()`: usar `react-hot-toast` y modales accesibles.
- **Estilos y Tailwind CSS 4:**
  - Todas las variables CSS usadas deben estar declaradas en `frontend/src/index.css` (y expuestas vía `@theme` si se usan como utilidades Tailwind).
  - Usar `@tailwindcss/typography` para contenido Markdown (`prose prose-invert`).
  - Respetar accesibilidad básica: etiquetas `<label htmlFor>`, `aria-label` en botones de icono, foco visible y cierre con `Escape` en modales.
- **Seguridad en frontend:**
  - Nunca loguear tokens, contraseñas ni `document.cookie`.
  - Validar y sanitizar URLs de embeds de vídeo (solo proveedores permitidos con parsing seguro de URL).

---

## 5. Entorno y verificación (Definition of Done)

### Entorno conocido
- En desarrollo el proyecto soporta **WSL (Ubuntu)**, Linux/macOS o Windows con PHP 8.2+, Composer y Node.js 18+.
- **Nota importante:** Si en la máquina actual no están instalados `php`, `composer` o `node` en el PATH de Windows, el agente debe:
  1. Comprobar si están en WSL, Laragon/XAMPP/Herd o Docker antes de asumir que no existen.
  2. Si el entorno local no puede ejecutar tests/build, **indicarlo explícitamente** en el resumen de la tarea y apoyarse en **GitHub Actions CI** (una vez implementado `ISS-019`) para validar cada PR/push.

### Checklist obligatorio antes de dar una issue por completada (`DoD`)
- [ ] Todos los criterios de aceptación de la issue en `TASKS.md` se cumplen.
- [ ] **Backend:** `php artisan test` pasa al 100% (incluyendo tests nuevos/de regresión para el cambio) y Pint sin errores.
- [ ] **Frontend:** `npx tsc --noEmit`, `npm run lint` y `npm run build` pasan sin errores.
- [ ] No hay secretos, archivos temporales ni `console.log`/`dd()` en `git diff`.
- [ ] `TASKS.md` actualizado (issue marcada `[x]` y fecha/commit anotados).
- [ ] Documentación (`docs/*` o `Readme.md`) actualizada si cambió algún contrato, arquitectura o configuración.

---

## 6. Convenciones de Git

### Ramas
- `master`: rama principal estable (despliegue).
- Ramas de trabajo:
  - `fix/<iss-id>-descripcion-corta` (ej. `fix/iss-002-guide-image-path-security`)
  - `feat/<iss-id>-descripcion-corta` (ej. `feat/iss-023-guide-section-reorder`)
  - `refactor/<iss-id>-descripcion-corta`
  - `chore/<iss-id>-descripcion-corta`
  - `docs/<descripcion-corta>`

### Mensajes de commit (Conventional Commits)
Formato: `<tipo>(<alcance>): <resumen imperativo en minúsculas>`

Tipos permitidos: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `style`, `perf`, `ci`, `security`.

Ejemplos:
- `security(backend): validate existing image_path ownership on guide update`
- `fix(frontend): point empty game guides CTA to /guides/create`
- `test(backend): add regression tests for admin report deletion flow`
- `docs(repo): add AGENTS.md, TASKS.md and architecture decision records`
