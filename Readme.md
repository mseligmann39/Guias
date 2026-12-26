# TGuias — Plataforma Full Stack de Guías de Videojuegos

Aplicación web Full Stack para descubrir videojuegos, crear y consultar guías modulares, gestionar listas personales y moderar contenido comunitario. Nació como Proyecto Final de Grado Superior en **Desarrollo de Aplicaciones Web (TSDAW)** y continúa evolucionando como proyecto profesional de portfolio.

🔗 **Demo Online:** [tguias.seligmann.es](https://tguias.seligmann.es)

---

## ✨ Características Principales

### Backend (API REST con Laravel 12)
- **API RESTful estructurada:** Endpoints para `Games`, `Categories`, `Guides` (con secciones dinámicas), `Comments`, `Ratings`, `UserLists`, `Search`, `GuideReports` y panel `Admin`.
- **Arquitectura limpia:** Validación mediante `FormRequest`, autorización con `Policy` (`GuidePolicy`, `CommentPolicy`) + middleware `admin`, y contratos JSON controlados con `JsonResource` (sin exposición de datos privados en rutas públicas).
- **Autenticación segura:** Laravel Sanctum (Bearer Tokens stateless multi-dispositivo con expiración configurable vía `.env`, rate limiting `throttle`, recuperación de contraseña con revocación de sesiones previas y verificación de correo por URL firmada).
- **Importación de catálogo real:** Comando Artisan (`php artisan import:games`) conectado a la API de **RAWG.io**, con fallback automático a factories en local si no hay API key.
- **Gestión segura de imágenes:** Subida de imágenes por sección de guía con validación de propiedad al actualizar y limpieza automática en disco al eliminar.

### Frontend (SPA con React 19 + TypeScript)
- **Catálogo, filtros y SEO:** Galería paginada de videojuegos filtrable por categoría, búsqueda y ordenación (sincronizada con la URL), URLs amigables por `slug` con fallback por ID y metadatos dinámicos (`document.title` y `meta[name="description"]`).
- **Editor de guías v2 y borradores:** Creación y edición de guías por bloques (**Markdown** con vista previa en vivo, imágenes con preview instantáneo y límite de 2 MB, vídeos de YouTube/Shorts/Vimeo con vista previa), reordenación de secciones, estado `draft`/`published` y autoguardado local.
- **Analíticas y comunidad:** Estadísticas de creador en perfiles, vistas deduplicadas por guía, valoraciones con estrellas, comentarios, listas personales con actualización optimista (*Favoritos*, *Por Hacer*, *Completadas*) y sistema de reportes.
- **Panel de Administración:** KPIs globales en tiempo real, badge de reportes pendientes, gestión de videojuegos, usuarios, guías y cola de reportes con modales de confirmación accesibles (`react-hot-toast`).

---

## 🚀 Stack Tecnológico

| Backend | Frontend | Calidad y Entorno |
| :---: | :---: | :---: |
| **PHP 8.2+** | **React 19** + **TypeScript (`strict`)** | **PHPUnit 11** |
| **Laravel 12** | **Vite 7** | **Laravel Pint** |
| **Laravel Sanctum 4** | **React Router 7** | **ESLint 9** |
| **SQLite** (local) / **MySQL** (prod) | **Axios** + **Tailwind CSS 4** | **Docker Compose** (local) |

---

## ⚙️ Instalación y Puesta en Marcha

### Opción rápida con Docker Compose (`docker-compose.yml`)

```bash
git clone https://github.com/mseligmann39/Guias.git
cd Guias
docker compose up --build
```

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:8000/api`
- **Mailpit (bandeja de correos local):** `http://localhost:8025`

### Instalación manual

#### Prerrequisitos
- PHP >= 8.2 y Composer
- Node.js >= 18 y npm

### 1. Backend (`/backend`)

```bash
git clone https://github.com/mseligmann39/Guias.git
cd Guias/backend

composer install
cp .env.example .env
php artisan key:generate

# (Opcional) Añade tu API Key gratuita de https://rawg.io/apidocs en .env:
# RAWG_API_KEY=TU_API_KEY

touch database/database.sqlite
php artisan migrate:fresh --seed
php artisan storage:link

php artisan serve
```

La API quedará disponible en `http://127.0.0.1:8000/api`.

### 2. Frontend (`/frontend`)

```bash
cd Guias/frontend

npm install
cp .env.example .env
# Verifica VITE_API_BASE_URL=http://localhost:8000/api

npm run dev
```

La aplicación estará disponible en `http://localhost:5173`.

---

## 🧪 Tests y Validación

```bash
# Backend
cd backend
php artisan test
./vendor/bin/pint --test

# Frontend
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```

Estas comprobaciones se ejecutan en local o mediante Docker Compose antes de hacer merge a `master`.

---

## 📚 Documentación de Ingeniería y Roadmap

Todo el plan evolutivo, arquitectura y normas de desarrollo (incluyendo trabajo autónomo asistido por Agentes de IA) está documentado en el repositorio:

- **[`AGENTS.md`](AGENTS.md)** — Estándares de código, seguridad, Git y Definition of Done.
- **[`TASKS.md`](TASKS.md)** — Backlog completo de issues organizadas por fases (`Fase 1 → Fase 2 → Fase 3`).
- **[`docs/HANDOFF.md`](docs/HANDOFF.md)** — Estado actual, validación pendiente y guía paso a paso para continuar en remoto.
- **[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)** — Diagramas de arquitectura, modelo ER y estructura objetivo.
- **[`docs/DECISIONS.md`](docs/DECISIONS.md)** — Architecture Decision Records (ADRs).
- **[`docs/AI_WORKFLOW.md`](docs/AI_WORKFLOW.md)** — Flujo de desarrollo iterativo y mejora continua.

---

## 👨‍💻 Autor

**Maximiliano Seligmann** — [LinkedIn](https://www.linkedin.com/in/maximiliano-seligmann/)
