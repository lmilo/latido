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
    """Autorización expresa (Ley 1581 de 2012, arts. 6 y 9). Una fila por
    finalidad y versión aceptada, para poder probar qué aceptó cada persona y
    cuándo. Revocar no borra la fila: le pone fecha a `revoked_at`."""

    class Scope(models.TextChoices):
        HEALTH_DATA = "health_data", "Datos de salud"
        AI_PHOTOS = "ai_photos", "Fotos de comida a un proveedor de IA"

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="consents")
    scope = models.CharField(
        "finalidad", max_length=20, choices=Scope.choices, default=Scope.HEALTH_DATA
    )
    policy_version = models.CharField("versión de la política", max_length=20)
    accepted_at = models.DateTimeField("aceptada el", default=timezone.now)
    revoked_at = models.DateTimeField("revocada el", null=True, blank=True)

    class Meta:
        verbose_name = "autorización de datos"
        verbose_name_plural = "autorizaciones de datos"
        constraints = [
            models.UniqueConstraint(
                fields=["user", "scope", "policy_version"],
                condition=models.Q(revoked_at__isnull=True),
                name="uniq_consent_vigente",
            )
        ]

    def __str__(self):
        return f"{self.user.email} · política {self.policy_version}"
