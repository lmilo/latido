"""Rangos plausibles de los datos de salud. Una sola fuente para modelos,
serializers y cálculos; el frontend usa los mismos (src/lib/limits.ts)."""
from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal

from django.core.validators import MaxValueValidator, MinValueValidator
from rest_framework import serializers

HEIGHT_CM = (100, 250)
WEIGHT_KG = (Decimal("30"), Decimal("400"))
WEEKLY_PACE_KG = (Decimal("0"), Decimal("1"))
WATER_GOAL_ML = (500, 8000)
MEALS_PER_DAY = (1, 8)
SLEEP_GOAL_HOURS = (Decimal("3"), Decimal("14"))
AGE_YEARS = (18, 100)

MEAL_QUANTITY_G = (Decimal("1"), Decimal("5000"))
WATER_PER_LOG_ML = (1, 5000)
EXERCISE_MIN = (1, 600)
# Registros de días pasados: hasta dos años atrás. Se tolera un día hacia
# adelante porque la fecha la pone el dispositivo (otra zona horaria).
LOG_PAST_DAYS = 730
LOG_FUTURE_DAYS = 1


def between(bounds):
    low, high = bounds
    return [MinValueValidator(low), MaxValueValidator(high)]


def validate_log_date(value: date, today: date | None = None) -> date:
    today = today or date.today()
    if value > today + timedelta(days=LOG_FUTURE_DAYS):
        raise serializers.ValidationError("La fecha no puede ser futura.")
    if value < today - timedelta(days=LOG_PAST_DAYS):
        raise serializers.ValidationError("Solo puedes registrar hasta dos años atrás.")
    return value


def parse_date_param(raw: str | None) -> date | None:
    """Convierte ?date=YYYY-MM-DD; un valor inválido es error del cliente (400)."""
    if not raw:
        return None
    try:
        return date.fromisoformat(raw)
    except ValueError:
        raise serializers.ValidationError({"date": "Usa el formato AAAA-MM-DD."})
