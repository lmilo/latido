# Latido

> **Aviso:** Latido no es una herramienta médica. Las cifras (IMC, metabolismo, calorías) son orientativas y no reemplazan el consejo de un profesional de la salud o nutrición.

App de bienestar integral enfocada en LATAM: comida, peso, ejercicio e hidratación, con una experiencia que se adapta a *tu* razón para estar aquí.

> Ver el plan completo (idea de negocio, producto, técnico, roadmap) en [`docs/plan.md`](docs/plan.md).

## Capturas

<p>
  <img src="docs/img/panel.png" alt="Panel diario" width="280">
  <img src="docs/img/peso.png" alt="Peso con gráfica de tendencia" width="280">
  <img src="docs/img/movil.png" alt="Vista móvil" width="200">
</p>

Todos los datos de las capturas son ficticios.

## Estado

- **Fase 0 — Fundaciones** ✅ Monorepo, Docker Compose (Django + Postgres), PWA React + Vite, auth email + contraseña con JWT, CI básico.
- **Fase 1 — Onboarding + métricas** ✅ Perfil por razón de uso, cálculo IMC/BMR/TDEE/objetivo (Mifflin-St Jeor), dashboard.
- **Fase 2 — Registro de comidas** ✅ Búsqueda local + Open Food Facts, curaduría en Django admin, consumido/restante en vivo.
- **Fase 3 — Peso + ejercicio** ✅ Registro de peso con gráfica de tendencia, ejercicio con kcal por MET.
- **Hidratación** ✅ Registro diario de agua.
- **Ajustes** ✅ Perfil editable (objetivo, datos, unidades kg/lb, hábitos).

Pendiente: registro por lenguaje natural con IA, premium, y pulido PWA.

## Stack

| Capa | Tecnología |
|------|-----------|
| Frontend | React + Vite + TypeScript, PWA (`vite-plugin-pwa`), Tailwind, React Router, TanStack Query, Zustand, axios |
| Backend | Django + DRF, `djangorestframework-simplejwt` |
| BD | PostgreSQL 16 |
| Infra | Docker + Docker Compose v2 |

## Estructura

```
latido/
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
# API en http://localhost:8140  ·  admin en http://localhost:8140/admin/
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
npm run dev                          # http://localhost:5184
```

## API de autenticación

| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/api/auth/register/` | Registro (email, full_name, password) → usuario + tokens |
| `POST` | `/api/auth/login/`    | Login (email, password) → access + refresh + usuario |
| `POST` | `/api/auth/refresh/`  | Refresca el access token |
| `GET`  | `/api/auth/me/`       | Perfil del usuario autenticado (requiere `Bearer`) |
| `GET`  | `/api/health/`        | Healthcheck |

Cuenta demo ficticia: `python manage.py seed_demo` crea `demo@example.com` / `LatidoDemo2026`.

## Pruebas

```bash
# Backend
docker compose run --rm backend python manage.py test

# Frontend (Vitest + typecheck + build)
cd frontend && npm test && npm run build
```

## Notas técnicas

- **User custom** con `email` como identificador (sin `username`). Definido desde el inicio porque migrar el modelo de usuario después es costoso.
- **JWT en `localStorage`** (vía Zustand persist) por simplicidad de PWA; el `access` se refresca solo ante un 401. El refresh rota y el anterior va a lista negra; cerrar sesión lo revoca (`POST /api/auth/logout/`). Pasar a cookies `httpOnly` queda para cuando haya despliegue.
- **Límite de intentos** en login (por IP y por correo), registro y refresh; el 429 trae `Retry-After`.
- **Micro plan** (`GET /api/profile/plan/`): rango diario de kcal, reparto por comida, fecha estimada para la meta y resumen de 7 días. El ejercicio registrado suma al objetivo del día según `exercise_credit_pct` (50 % por defecto).
- **Registro con foto** (`POST /api/meals/photo/`): un proveedor de IA (`AI_PROVIDER=gemini|fake`) sugiere alimentos y gramos; las kcal salen de la base y la persona confirma antes de guardar. La foto no se guarda y requiere una autorización aparte. Ver `.env.example`.
- **Ley 1581 (Colombia):** autorización expresa y versionada para datos de salud (`Consent`), política de privacidad en `/privacidad` (borrador pendiente de revisión legal), exportar los datos en JSON y borrar la cuenta desde Ajustes. Solo mayores de 18 años.

<details>
<summary>English summary</summary>

**Latido** is a wellness PWA for Latin America: meal logging (local Latin foods + Open Food Facts), weight trend, exercise (kcal by MET), and hydration, personalised by the user's reason for using it. Stack: React + Vite + TypeScript (frontend, Vitest), Django REST + JWT (backend), PostgreSQL 16, Docker Compose. Local ports: API 8140, web 5184. Phases 0-3 are done; AI natural-language logging, premium and PWA polish are pending. It is **not** a medical tool. All demo data is fictitious.

</details>
