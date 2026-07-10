"""Tipos de actividad física y sus MET (equivalente metabólico) para estimar
las calorías quemadas: kcal ≈ MET × peso(kg) × horas."""
from django.db import models


class ActivityType(models.TextChoices):
    WALK = "caminar", "Caminar"
    RUN = "correr", "Correr"
    CYCLE = "ciclismo", "Ciclismo"
    SWIM = "natacion", "Natación"
    WEIGHTS = "pesas", "Pesas"
    FOOTBALL = "futbol", "Fútbol"
    DANCE = "baile", "Baile"
    YOGA = "yoga", "Yoga"
    HIIT = "hiit", "HIIT"
    OTHER = "otro", "Otro"


ACTIVITY_MET: dict[str, float] = {
    "caminar": 3.5,
    "correr": 9.8,
    "ciclismo": 7.5,
    "natacion": 8.0,
    "pesas": 5.0,
    "futbol": 7.0,
    "baile": 5.0,
    "yoga": 3.0,
    "hiit": 8.0,
    "otro": 4.0,
}


def estimate_calories(activity_type: str, duration_min: int, weight_kg: float) -> int:
    met = ACTIVITY_MET.get(activity_type, ACTIVITY_MET["otro"])
    return round(met * weight_kg * (duration_min / 60))
