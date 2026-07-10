# Latido

App de bienestar integral enfocada en LATAM: comida, peso, ejercicio e hidratación, con una experiencia que se adapta a *tu* razón para estar aquí.

> Ver el plan completo (idea de negocio, producto, técnico, roadmap) en [`docs/plan.md`](docs/plan.md).

## Estado

- **Fase 0 — Fundaciones** ✅ Monorepo, Docker Compose (Django + Postgres), PWA React + Vite, auth email + contraseña con JWT, CI básico.
- **Fase 1 — Onboarding + métricas** ✅ Perfil por razón de uso, cálculo IMC/BMR/TDEE/objetivo (Mifflin-St Jeor), dashboard.
- **Fase 2 — Registro de comidas** ✅ Búsqueda local + Open Food Facts, curaduría en Django admin, consumido/restante en vivo.
- **Fase 3 — Peso + ejercicio** ✅ Registro de peso con gráfica de tendencia, ejercicio con kcal por MET.
- **Hidratación** ✅ Registro diario de agua.
- **Ajustes** ✅ Perfil editable (objetivo, datos, unidades kg/lb, hábitos).

Próximo: registro por lenguaje natural con IA, premium, y pulido PWA.

## Stack

| Capa | Tecnología |
|------|-----------|
| Frontend | React + Vite + TypeScript, PWA (`vite-plugin-pwa`), Tailwind, React Router, TanStack Query, Zustand, axios |
| Backend | Django + DRF, `djangorestframework-simplejwt` |
| BD | PostgreSQL 16 |
| Infra | Docker + Docker Compose v2 |

## Estructura

```
saludable/
├── docker-compose.yml      # Postgres + backend
├── .env                    # secretos locales (NO se versiona)
├── .env.example            # plantilla de variables
├── backend/                # API Django
│   ├── config/             # proyecto (settings, urls, wsgi)
│   └── accounts/           # User custom (email) + auth JWT
└── frontend/               # PWA React + Vite
    └── src/
        ├── features/auth/  # login, registro, cliente de auth
        ├── stores/auth.ts  # sesión (Zustand + persist)
        └── lib/api.ts      # axios con refresh automático
```

## Puesta en marcha

Requisitos: Docker + Compose v2, Node 22 (vía `mise`).

### 1. Variables de entorno

```bash
cp .env.example .env
# Genera una secret key de Django:
python3 -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
# y pégala en DJANGO_SECRET_KEY dentro de .env
```

> El puerto de Postgres se expone en el host en `5433` por defecto (`POSTGRES_HOST_PORT`) para no chocar con un Postgres local en 5432.

### 2. Backend (Docker)

```bash
docker compose up -d db backend      # levanta Postgres + API con migraciones
# API en http://localhost:8000  ·  admin en http://localhost:8000/admin/
```

Crear un superusuario para el admin (curaduría de alimentos, Fase 2):

```bash
docker compose run --rm backend python manage.py createsuperuser
```

### 3. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev                          # http://localhost:5173
```

## API de autenticación

| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/api/auth/register/` | Registro (email, full_name, password) → usuario + tokens |
| `POST` | `/api/auth/login/`    | Login (email, password) → access + refresh + usuario |
| `POST` | `/api/auth/refresh/`  | Refresca el access token |
| `GET`  | `/api/auth/me/`       | Perfil del usuario autenticado (requiere `Bearer`) |
| `GET`  | `/api/health/`        | Healthcheck |

Cuenta demo sembrada en desarrollo: `demo@saludable.co` / `SaludableSegura123`.

## Pruebas

```bash
# Backend
docker compose run --rm backend python manage.py test

# Frontend (typecheck + build)
cd frontend && npm run build
```

## Notas técnicas

- **User custom** con `email` como identificador (sin `username`). Definido desde el inicio porque migrar el modelo de usuario después es costoso.
- **JWT en `localStorage`** (vía Zustand persist) por simplicidad de PWA; el `access` se refresca solo ante un 401. Endurecer a cookies `httpOnly` es un candidato para más adelante.
- Datos de salud sensibles: pendiente consentimiento explícito + Ley 1581 (Colombia) antes de producción.
