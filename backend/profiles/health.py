"""Cálculos de salud como funciones puras (sin dependencias de Django).

Fórmulas de referencia:
- IMC = peso(kg) / altura(m)^2
- BMR: Mifflin-St Jeor
- TDEE = BMR * factor de actividad
- Objetivo calórico: TDEE - déficit (con piso en el BMR) o TDEE (mantener)

⚠️ Orientativo. No reemplaza consejo médico o nutricional profesional.
"""
from __future__ import annotations

from datetime import date

# 1 kg de grasa corporal ≈ 7700 kcal.
KCAL_PER_KG_FAT = 7700

# Multiplicadores de actividad (Mifflin-St Jeor / Katch).
ACTIVITY_FACTORS: dict[str, float] = {
    "sedentary": 1.2,
    "light": 1.375,
    "moderate": 1.55,
    "active": 1.725,
    "very_active": 1.9,
}

# Proteína priorizada según objetivo (g por kg de peso corporal).
PROTEIN_PER_KG: dict[str, float] = {
    "lose": 1.8,
    "maintain": 1.6,
}


def age_from_birthdate(birth_date: date, today: date | None = None) -> int:
    today = today or date.today()
    return (
        today.year
        - birth_date.year
        - ((today.month, today.day) < (birth_date.month, birth_date.day))
    )


def _require_positive(**values: float) -> None:
    for name, value in values.items():
        if value is None or value <= 0:
            raise ValueError(f"{name} debe ser mayor que 0 (recibido: {value})")


def bmi(weight_kg: float, height_cm: float) -> float:
    _require_positive(weight_kg=weight_kg, height_cm=height_cm)
    height_m = height_cm / 100
    return round(weight_kg / (height_m**2), 1)


def bmi_category(value: float) -> str:
    if value < 18.5:
        return "bajo_peso"
    if value < 25:
        return "normal"
    if value < 30:
        return "sobrepeso"
    return "obesidad"


def bmr_mifflin(weight_kg: float, height_cm: float, age: int, sex: str) -> float:
    """Metabolismo basal (Mifflin-St Jeor). sex: 'M' o 'F'."""
    _require_positive(weight_kg=weight_kg, height_cm=height_cm, age=age)
    base = 10 * weight_kg + 6.25 * height_cm - 5 * age
    return base + 5 if sex == "M" else base - 161


def tdee(bmr: float, activity_level: str) -> float:
    return bmr * ACTIVITY_FACTORS[activity_level]


def daily_calorie_target(
    tdee_value: float,
    bmr_value: float,
    goal: str,
    weekly_pace_kg: float = 0.0,
) -> int:
    """Objetivo calórico diario.

    - maintain: ≈ TDEE
    - lose: TDEE - déficit (según ritmo), con piso de seguridad en el BMR.
    """
    if goal == "maintain":
        return round(tdee_value)

    daily_deficit = (weekly_pace_kg * KCAL_PER_KG_FAT) / 7
    target = tdee_value - daily_deficit
    # No bajar del metabolismo basal.
    return round(max(target, bmr_value))


def suggested_water_ml(weight_kg: float) -> int:
    """Meta de agua sugerida (~35 ml por kg), redondeada a 50 ml."""
    return round((weight_kg * 35) / 50) * 50


def macro_split(calories: int, weight_kg: float, goal: str) -> dict[str, int]:
    """Reparte calorías en macros priorizando proteína.

    Proteína por peso corporal, grasa ~25% de las calorías, resto carbohidratos.
    """
    protein_g = round(PROTEIN_PER_KG.get(goal, 1.6) * weight_kg)
    fat_g = round((0.25 * calories) / 9)

    remaining = calories - (protein_g * 4) - (fat_g * 9)
    carbs_g = max(round(remaining / 4), 0)

    return {"protein_g": protein_g, "fat_g": fat_g, "carbs_g": carbs_g}


def compute_metrics(
    *,
    weight_kg: float,
    height_cm: float,
    age: int,
    sex: str,
    activity_level: str,
    goal: str,
    weekly_pace_kg: float = 0.0,
) -> dict:
    """Agrega todas las métricas derivadas del perfil."""
    imc = bmi(weight_kg, height_cm)
    bmr_value = bmr_mifflin(weight_kg, height_cm, age, sex)
    tdee_value = tdee(bmr_value, activity_level)
    target = daily_calorie_target(tdee_value, bmr_value, goal, weekly_pace_kg)

    return {
        "bmi": imc,
        "bmi_category": bmi_category(imc),
        "bmr": round(bmr_value),
        "tdee": round(tdee_value),
        "daily_calorie_target": target,
        "macros": macro_split(target, weight_kg, goal),
        "suggested_water_ml": suggested_water_ml(weight_kg),
    }
