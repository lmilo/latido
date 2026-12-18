from django.conf import settings
from django.db import models

from profiles import limits

from .activities import ActivityType


class WeightLog(models.Model):
    """Peso registrado en una fecha. Uno por día (se actualiza si se repite)."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="weight_logs"
    )
    date = models.DateField()
    weight_kg = models.DecimalField(
        max_digits=5, decimal_places=1, validators=limits.between(limits.WEIGHT_KG)
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "registro de peso"
        verbose_name_plural = "registros de peso"
        ordering = ("date",)
        constraints = [
            models.UniqueConstraint(fields=["user", "date"], name="uniq_user_date_weight")
        ]

    def __str__(self):
        return f"{self.user.email} · {self.date} · {self.weight_kg} kg"


class WaterLog(models.Model):
    """Cada registro es un vaso/porción de agua consumida en una fecha."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="water_logs"
    )
    date = models.DateField()
    amount_ml = models.PositiveIntegerField(
        "cantidad (ml)", validators=limits.between(limits.WATER_PER_LOG_ML)
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "registro de agua"
        verbose_name_plural = "registros de agua"
        ordering = ("date", "created_at")
        indexes = [models.Index(fields=["user", "date"])]

    def __str__(self):
        return f"{self.user.email} · {self.date} · {self.amount_ml} ml"


class ExerciseEntry(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="exercise_entries"
    )
    date = models.DateField()
    activity_type = models.CharField(max_length=12, choices=ActivityType.choices)
    duration_min = models.PositiveIntegerField(
        "duración (min)", validators=limits.between(limits.EXERCISE_MIN)
    )
    calories_kcal = models.PositiveIntegerField("kcal estimadas", default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "registro de ejercicio"
        verbose_name_plural = "registros de ejercicio"
        ordering = ("-date", "created_at")
        indexes = [models.Index(fields=["user", "date"])]

    def __str__(self):
        return f"{self.user.email} · {self.get_activity_type_display()} · {self.date}"
