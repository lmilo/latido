from django.conf import settings
from django.db import models

from . import limits
from .plan import DEFAULT_EXERCISE_CREDIT_PCT, EXERCISE_CREDIT_CHOICES


class Sex(models.TextChoices):
    MALE = "M", "Hombre"
    FEMALE = "F", "Mujer"


class ActivityLevel(models.TextChoices):
    """Cómo es tu día SIN contar el entrenamiento. El ejercicio se registra
    aparte y suma al objetivo del día (ver `plan.exercise_credit_kcal`)."""

    SEDENTARY = "sedentary", "Sedentario (sentado casi todo el día)"
    LIGHT = "light", "Ligero (sentado, pero caminas a ratos)"
    MODERATE = "moderate", "Moderado (de pie o caminando buena parte del día)"
    ACTIVE = "active", "Activo (trabajo físico)"
    VERY_ACTIVE = "very_active", "Muy activo (trabajo físico pesado)"


class Goal(models.TextChoices):
    """Razón de uso: eje que reconfigura toda la experiencia."""

    LOSE = "lose", "Bajar de peso / grasa"
    MAINTAIN = "maintain", "Mantener / hábitos"


class WeightUnit(models.TextChoices):
    KG = "kg", "Kilogramos"
    LB = "lb", "Libras"


class Diet(models.TextChoices):
    OMNIVORE = "omnivore", "Como de todo"
    VEGETARIAN = "vegetarian", "Vegetariano"
    VEGAN = "vegan", "Vegano"
    PESCETARIAN = "pescetarian", "Pescetariano"


class Profile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="profile",
    )
    sex = models.CharField(max_length=1, choices=Sex.choices, blank=True)
    birth_date = models.DateField(null=True, blank=True)
    height_cm = models.PositiveSmallIntegerField(
        null=True, blank=True, validators=limits.between(limits.HEIGHT_CM)
    )
    current_weight_kg = models.DecimalField(
        max_digits=5,
        decimal_places=1,
        null=True,
        blank=True,
        validators=limits.between(limits.WEIGHT_KG),
    )
    target_weight_kg = models.DecimalField(
        max_digits=5,
        decimal_places=1,
        null=True,
        blank=True,
        validators=limits.between(limits.WEIGHT_KG),
    )
    activity_level = models.CharField(
        max_length=20, choices=ActivityLevel.choices, blank=True
    )
    goal = models.CharField(max_length=10, choices=Goal.choices, blank=True)
    # Ritmo objetivo en kg/semana (solo aplica a "bajar de peso").
    weekly_pace_kg = models.DecimalField(
        max_digits=3,
        decimal_places=2,
        default=0,
        validators=limits.between(limits.WEEKLY_PACE_KG),
    )

    # Preferencia de presentación del peso. Todo se guarda en métrico (kg).
    weight_unit = models.CharField(
        max_length=2, choices=WeightUnit.choices, default=WeightUnit.KG
    )

    # Datos opcionales de hábitos (no bloquean el cálculo ni el dashboard).
    water_goal_ml = models.PositiveIntegerField(
        null=True, blank=True, validators=limits.between(limits.WATER_GOAL_ML)
    )
    diet = models.CharField(max_length=12, choices=Diet.choices, blank=True)
    meals_per_day = models.PositiveSmallIntegerField(
        null=True, blank=True, validators=limits.between(limits.MEALS_PER_DAY)
    )
    sleep_goal_hours = models.DecimalField(
        max_digits=3,
        decimal_places=1,
        null=True,
        blank=True,
        validators=limits.between(limits.SLEEP_GOAL_HOURS),
    )
    has_sleep_tracker = models.BooleanField(null=True, blank=True)
    exercise_credit_pct = models.PositiveSmallIntegerField(
        "kcal de ejercicio que suman al objetivo (%)",
        choices=[(p, f"{p} %") for p in EXERCISE_CREDIT_CHOICES],
        default=DEFAULT_EXERCISE_CREDIT_PCT,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "perfil"
        verbose_name_plural = "perfiles"

    def __str__(self):
        return f"Perfil de {self.user.email}"

    @property
    def is_complete(self) -> bool:
        required = [
            self.sex,
            self.birth_date,
            self.height_cm,
            self.current_weight_kg,
            self.activity_level,
            self.goal,
        ]
        if any(v in (None, "") for v in required):
            return False
        # Para bajar de peso hace falta la meta.
        if self.goal == Goal.LOSE and self.target_weight_kg is None:
            return False
        return True
