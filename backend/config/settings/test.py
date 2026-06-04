"""
Test / CI settings.

Uses an in-memory SQLite database so the test suite and `manage.py check`
can run without a PostgreSQL server. Production and dev still use PostgreSQL.
"""
from .base import *  # noqa: F401,F403

DEBUG = True
ALLOWED_HOSTS = ["*"]

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": ":memory:",
    }
}

PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
