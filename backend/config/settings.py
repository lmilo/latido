"""Configuración de Django para el proyecto Latido."""
from datetime import timedelta
from pathlib import Path

import environ
from django.core.exceptions import ImproperlyConfigured

BASE_DIR = Path(__file__).resolve().parent.parent

env = environ.Env(
    DJANGO_DEBUG=(bool, False),
)
# Lee un .env local si existe (útil fuera de Docker).
environ.Env.read_env(BASE_DIR.parent / ".env")

DEBUG = env("DJANGO_DEBUG")
_DEV_SECRET_KEY = "insecure-dev-key-change-me"
SECRET_KEY = env("DJANGO_SECRET_KEY", default=_DEV_SECRET_KEY)
if not DEBUG and SECRET_KEY == _DEV_SECRET_KEY:
    # Sin clave propia, cualquiera podría firmar tokens válidos.
    raise ImproperlyConfigured("DJANGO_SECRET_KEY es obligatoria con DJANGO_DEBUG=False.")
ALLOWED_HOSTS = env.list("DJANGO_ALLOWED_HOSTS", default=["localhost", "127.0.0.1"])

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Terceros
    "rest_framework",
    "rest_framework_simplejwt.token_blacklist",
    "corsheaders",
    # Locales
    "accounts",
    "profiles",
    "nutrition",
    "tracking",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": env("POSTGRES_DB", default="saludable"),
        "USER": env("POSTGRES_USER", default="saludable"),
        "PASSWORD": env("POSTGRES_PASSWORD", default="saludable_dev"),
        "HOST": env("POSTGRES_HOST", default="localhost"),
        "PORT": env("POSTGRES_PORT", default="5432"),
    }
}

AUTH_USER_MODEL = "accounts.User"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "es-co"
TIME_ZONE = "America/Bogota"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# === Django REST Framework ===
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticated",
        "accounts.permissions.HasCurrentConsent",
    ),
    # Los throttles usan la caché "default" (LocMem: por proceso). Con varios
    # workers de gunicorn hace falta una caché compartida (Redis o BD). Detrás
    # de un proxy, DRF_NUM_PROXIES evita que todos compartan la IP del proxy.
    "NUM_PROXIES": env.int("DRF_NUM_PROXIES", default=None),
    "DEFAULT_THROTTLE_RATES": {
        "login": env("THROTTLE_LOGIN", default="10/min"),
        "login_email": env("THROTTLE_LOGIN_EMAIL", default="20/hour"),
        "register": env("THROTTLE_REGISTER", default="10/hour"),
        "refresh": env("THROTTLE_REFRESH", default="30/min"),
        "food_search": env("THROTTLE_FOOD_SEARCH", default="60/min"),
        # La capa gratuita de Gemini tiene cupo diario por proyecto.
        "meal_photo": env("THROTTLE_MEAL_PHOTO", default="30/day"),
    },
}

# === Simple JWT ===
SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=env.int("JWT_ACCESS_MINUTES", default=30)),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=env.int("JWT_REFRESH_DAYS", default=7)),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
}

# === Privacidad (Ley 1581) ===
# Cambiarla obliga a todas las cuentas a aceptar de nuevo la política
# (frontend/src/features/legal/PrivacyPage.tsx debe decir la misma fecha).
PRIVACY_POLICY_VERSION = "2026-12-17"
# Versión del texto que autoriza enviar fotos al proveedor de IA. Cambiarla
# vuelve a pedir esa autorización, sin tocar la de datos de salud.
AI_PHOTO_CONSENT_VERSION = "2026-12-17"

# === Lectura de fotos de comida ===
# "gemini" en producción; "fake" para desarrollo y pruebas sin clave; vacío
# apaga la función (el endpoint responde 503).
AI_PROVIDER = env("AI_PROVIDER", default="")
GEMINI_API_KEY = env("GEMINI_API_KEY", default="")
GEMINI_MODEL = env("GEMINI_MODEL", default="gemini-3.8-flash")
# Las subidas de hasta 5 MB quedan en memoria y no tocan el disco: la foto de
# comida nunca se escribe (el endpoint rechaza más de 4 MB).
FILE_UPLOAD_MAX_MEMORY_SIZE = 5 * 1024 * 1024

# === CORS ===
CORS_ALLOWED_ORIGINS = env.list(
    "CORS_ALLOWED_ORIGINS",
    default=["http://localhost:5184", "http://127.0.0.1:5184"],
)
# El frontend lee Retry-After para decir cuánto esperar tras un 429.
CORS_EXPOSE_HEADERS = ["Retry-After"]
