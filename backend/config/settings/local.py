"""
Local convenience settings — run the full app WITHOUT PostgreSQL or Docker.

Uses a file-based SQLite database so seeded data persists across the
migrate / seed / runserver steps. Dev and prod still use PostgreSQL.

    DJANGO_SETTINGS_MODULE=config.settings.local python manage.py migrate
    DJANGO_SETTINGS_MODULE=config.settings.local python manage.py seed_data
    DJANGO_SETTINGS_MODULE=config.settings.local python manage.py runserver
"""
from .base import *  # noqa: F401,F403

DEBUG = True
ALLOWED_HOSTS = ["*"]
CORS_ALLOW_ALL_ORIGINS = True

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db.sqlite3",
    }
}
