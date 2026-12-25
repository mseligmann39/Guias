# TGuias — Plataforma Full Stack de Guías de Videojuegos

Aplicación web Full Stack para descubrir videojuegos, crear y consultar guías modulares, gestionar listas personales y moderar contenido comunitario. Nació como Proyecto Final de Grado Superior en **Desarrollo de Aplicaciones Web (TSDAW)** y continúa evolucionando como proyecto profesional de portfolio.

🔗 **Demo Online:** [tguias.seligmann.es](https://tguias.seligmann.es)

---

## ✨ Características Principales

### Backend (API REST con Laravel 12)
- **API RESTful estructurada:** Endpoints para `Games`, `Categories`, `Guides` (con secciones dinámicas), `Comments`, `Ratings`, `UserLists`, `Search`, `GuideReports` y panel `Admin`.
- **Arquitectura limpia:** Validación mediante `FormRequest`, autorización con `Policy` (`GuidePolicy`, `CommentPolicy`) + middleware `admin`, y contratos JSON controlados con `JsonResource` (sin exposición de datos privados en rutas públicas).
- **Autenticación segura:** Laravel Sanctum (Bearer Tokens stateless multi-dispositivo con expiración configurable vía `.env` y rate limiting `throttle`).
- **Importación de catálogo real:** Comando Artisan (`php artisan import:games`) conectado a la API de **RAWG.io**, con fallback automático a factories en local si no hay API key.
- **Gestión segura de imágenes:** Subida de imágenes por sección de guía con validación de propiedad al actualizar y limpieza automática en disco al eliminar.

### Frontend (SPA con React 19 + TypeScript)
- **Catálogo y búsqueda global:** Galería paginada de videojuegos, detalle con ordenación de guías y buscador global con debounce para juegos, guías y usuarios.
- **Editor de guías por bloques:** Creación y edición de guías combinando texto **Markdown**, imágenes y vídeos embebidos (YouTube, YouTube Shorts y Vimeo).
- **Interacción comunitaria:** Valoraciones con estrellas, comentarios, listas personales con actualización optimista (*Favoritos*, *Por Hacer*, *Completadas*) y sistema de reportes.
- **Panel de Administración:** Gestión de videojuegos, usuarios, guías y cola de reportes con modales de confirmación accesibles y notificaciones (`react-hot-toast`).

---

## 🚀 Stack Tecnológico

| Backend | Frontend | Calidad y CI |
| :---: | :---: | :---: |
| **PHP 8.2+** | **React 19** + **TypeScript (`strict`)** | **PHPUnit 11** |
| **Laravel 12** | **Vite 7** | **Laravel Pint** |
| **Laravel Sanctum 4** | **React Router 7** | **ESLint 9** |
| **SQLite** (local) / **MySQL** (prod) | **Axios** + **Tailwind CSS 4** | **GitHub Actions CI** |

---

## ⚙️ Instalación y Puesta en Marcha

### Prerrequisitos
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

Cada push y Pull Request ejecuta automáticamente estas comprobaciones en [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

---

## 📚 Documentación de Ingeniería y Roadmap

Todo el plan evolutivo, arquitectura y normas de desarrollo (incluyendo trabajo autónomo asistido por Agentes de IA) está documentado en el repositorio:

- **[`AGENTS.md`](AGENTS.md)** — Estándares de código, seguridad, Git y Definition of Done.
- **[`TASKS.md`](TASKS.md)** — Backlog completo de issues organizadas por fases (`Fase 1 → Fase 2 → Fase 3`).
- **[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)** — Diagramas de arquitectura, modelo ER y estructura objetivo.
- **[`docs/DECISIONS.md`](docs/DECISIONS.md)** — Architecture Decision Records (ADRs).
- **[`docs/AI_WORKFLOW.md`](docs/AI_WORKFLOW.md)** — Flujo de desarrollo iterativo y mejora continua.

---

## 👨‍💻 Autor

**Maximiliano Seligmann** — [LinkedIn](https://www.linkedin.com/in/maximiliano-seligmann/)
