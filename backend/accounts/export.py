"""Exportación de todos los datos de una persona (Ley 1581, art. 8)."""
from __future__ import annotations

from django.utils import timezone

from nutrition.models import MealEntry
from profiles.models import Profile
from tracking.models import ExerciseEntry, WaterLog, WeightLog

PROFILE_FIELDS = (
    "sex",
    "birth_date",
    "height_cm",
    "current_weight_kg",
    "target_weight_kg",
    "activity_level",
    "goal",
    "weekly_pace_kg",
    "weight_unit",
    "water_goal_ml",
    "diet",
    "meals_per_day",
    "sleep_goal_hours",
    "has_sleep_tracker",
    "created_at",
    "updated_at",
)


def _rows(qs, *fields):
    return [{f: _plain(getattr(obj, f)) for f in fields} for obj in qs]


def _plain(value):
    # JSON sin pérdidas: Decimal y fechas como texto.
    if value is None or isinstance(value, (bool, int, str)):
        return value
    return str(value) if not hasattr(value, "isoformat") else value.isoformat()


def build_export(user) -> dict:
    profile = Profile.objects.filter(user=user).first()
    meals = MealEntry.objects.filter(user=user).select_related("food").order_by("date", "created_at")
    return {
        "exportado_el": timezone.now().isoformat(),
        "cuenta": {
            "email": user.email,
            "full_name": user.full_name,
            "date_joined": user.date_joined.isoformat(),
        },
        "autorizaciones": _rows(
            user.consents.order_by("accepted_at"), "scope", "policy_version", "accepted_at", "revoked_at"
        ),
        "perfil": {f: _plain(getattr(profile, f)) for f in PROFILE_FIELDS} if profile else None,
        "pesos": _rows(WeightLog.objects.filter(user=user).order_by("date"), "date", "weight_kg"),
        "comidas": [
            {
                "date": m.date.isoformat(),
                "meal_type": m.meal_type,
                "food": m.food.name,
                "brand": m.food.brand,
                "quantity_g": str(m.quantity_g),
                "kcal": str(m.kcal),
                "protein_g": str(m.protein_g),
                "carbs_g": str(m.carbs_g),
                "fat_g": str(m.fat_g),
            }
            for m in meals
        ],
        "agua": _rows(WaterLog.objects.filter(user=user).order_by("date", "created_at"), "date", "amount_ml"),
        "ejercicio": _rows(
            ExerciseEntry.objects.filter(user=user).order_by("date", "created_at"),
            "date",
            "activity_type",
            "duration_min",
            "calories_kcal",
        ),
    }
