from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin
from django.db import models
from django.utils import timezone

from .managers import UserManager


class User(AbstractBaseUser, PermissionsMixin):
    """Usuario que se autentica con email + contraseña (sin username)."""

    email = models.EmailField("correo electrónico", unique=True)
    full_name = models.CharField("nombre completo", max_length=150, blank=True)

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(default=timezone.now)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []  # email y password ya son obligatorios

    class Meta:
        verbose_name = "usuario"
        verbose_name_plural = "usuarios"

    def __str__(self):
        return self.email


class Consent(models.Model):
    """Autorización expresa para tratar datos de salud (Ley 1581 de 2012,
    arts. 6 y 9). Se guarda una fila por versión aceptada de la política,
    para poder probar qué aceptó cada persona y cuándo."""

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="consents")
    policy_version = models.CharField("versión de la política", max_length=20)
    accepted_at = models.DateTimeField("aceptada el", default=timezone.now)

    class Meta:
        verbose_name = "autorización de datos"
        verbose_name_plural = "autorizaciones de datos"
        constraints = [
            models.UniqueConstraint(fields=["user", "policy_version"], name="uniq_consent_version")
        ]

    def __str__(self):
        return f"{self.user.email} · política {self.policy_version}"
