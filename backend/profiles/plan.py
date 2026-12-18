"""Micro plan: cuántas kcal comer al día, cómo repartirlas y cuándo se
llegaría a la meta. Funciones puras, sin Django, como `health`.

⚠️ Orientativo. No reemplaza consejo médico o nutricional profesional.
"""
from __future__ import annotations

import math
from datetime import date, timedelta

from . import health

# El objetivo diario se muestra como rango: comer 100 kcal más o menos no
# cambia el resultado de la semana, y un número exacto invita a obsesionarse.
RANGE_HALF_WIDTH_KCAL = 100

# Tope de la proyección: más de 10 años no es un plan, es otra conversación.
MAX_WEEKS = 520

# Porcentaje de las kcal de ejercicio registradas que se suma al objetivo del
# día. Por defecto la mitad: las estimaciones por MET suelen quedarse largas.
EXERCISE_CREDIT_CHOICES = (0, 50, 100)
DEFAULT_EXERCISE_CREDIT_PCT = 50


def _round10(value: float) -> int:
    # Mitad hacia arriba; round() de Python redondea al par (2225 → 2220).
    return int(math.floor(value / 10 + 0.5) * 10)


def calorie_range(target_kcal: int, floor_kcal: float) -> dict[str, int]:
    """Rango alrededor del objetivo. El mínimo nunca baja del piso (el BMR)."""
    low = max(_round10(target_kcal - RANGE_HALF_WIDTH_KCAL), math.ceil(floor_kcal / 10) * 10)
    # Si el objetivo ya está en el piso, el rango empieza en el objetivo.
    low = min(low, target_kcal)
    return {"low": low, "high": _round10(target_kcal + RANGE_HALF_WIDTH_KCAL)}


def meal_shares(meals_per_day: int | None) -> list[tuple[str, float, int]]:
    """Reparto del día por comida: (tipo, fracción, cuántas comidas de ese tipo).

    Los snacks se agrupan: con 5 comidas son 2 snacks que comparten su parte.
    """
    n = meals_per_day or 3
    if n <= 1:
        return [("almuerzo", 1.0, 1)]
    if n == 2:
        return [("desayuno", 0.4, 1), ("almuerzo", 0.6, 1)]
    if n == 3:
        return [("desayuno", 0.3, 1), ("almuerzo", 0.4, 1), ("cena", 0.3, 1)]
    if n == 4:
        return [("desayuno", 0.25, 1), ("almuerzo", 0.35, 1), ("cena", 0.3, 1), ("snack", 0.1, 1)]
    return [
        ("desayuno", 0.25, 1),
        ("almuerzo", 0.35, 1),
        ("cena", 0.25, 1),
        ("snack", 0.15, n - 3),
    ]


def meal_split(kcal_range: dict[str, int], meals_per_day: int | None) -> list[dict]:
    return [
        {
            "meal_type": meal_type,
            "share_pct": round(share * 100),
            "count": count,
            "kcal_low": _round10(kcal_range["low"] * share),
            "kcal_high": _round10(kcal_range["high"] * share),
        }
        for meal_type, share, count in meal_shares(meals_per_day)
    ]


def exercise_credit_kcal(exercise_kcal: float, credit_pct: int) -> int:
    """Kcal de ejercicio que se suman al objetivo del día.

    El nivel de actividad describe el día sin entrenar; el entrenamiento se
    registra aparte y suma solo esta parte, para no contarlo dos veces.
    """
    if credit_pct not in EXERCISE_CREDIT_CHOICES:
        raise ValueError(f"credit_pct debe ser uno de {EXERCISE_CREDIT_CHOICES}")
    return round(max(exercise_kcal, 0) * credit_pct / 100)


def project_goal(
    *,
    weight_kg: float,
    target_weight_kg: float | None,
    height_cm: float,
    age: int,
    sex: str,
    activity_level: str,
    weekly_pace_kg: float,
    today: date,
) -> dict | None:
    """Semanas hasta la meta, simulando semana a semana.

    Cada semana se recalcula el gasto con el peso de esa semana, como hace la
    app al registrar un peso nuevo. Mientras el déficit cabe sobre el BMR, el
    ritmo es el elegido; cuando el piso del BMR lo recorta, el ritmo real
    baja y la fecha se aleja (`limited_by_floor`).
    """
    if target_weight_kg is None or target_weight_kg >= weight_kg:
        return None

    base = {
        "kg_to_go": round(weight_kg - target_weight_kg, 1),
        "weeks": None,
        "eta": None,
        "first_week_loss_kg": 0.0,
        "limited_by_floor": False,
        "status": "ok",
    }
    if weekly_pace_kg <= 0:
        return {**base, "status": "sin_ritmo"}

    daily_deficit = weekly_pace_kg * health.KCAL_PER_KG_FAT / 7
    weight = weight_kg
    weeks = 0
    while weight > target_weight_kg and weeks < MAX_WEEKS:
        bmr = health.bmr_mifflin(weight, height_cm, age, sex)
        tdee = health.tdee(bmr, activity_level)
        intake = health.daily_calorie_target(tdee, bmr, "lose", weekly_pace_kg)
        if tdee - daily_deficit < bmr:
            base["limited_by_floor"] = True
        loss = (tdee - intake) * 7 / health.KCAL_PER_KG_FAT
        if loss <= 0:
            return {**base, "status": "sin_deficit"}
        if weeks == 0:
            base["first_week_loss_kg"] = round(loss, 2)
        weight -= loss
        weeks += 1

    if weight > target_weight_kg:
        return {**base, "status": "muy_lejos"}
    return {**base, "weeks": weeks, "eta": today + timedelta(weeks=weeks)}
