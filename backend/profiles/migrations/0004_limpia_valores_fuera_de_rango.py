"""Pone en NULL los datos físicos imposibles guardados antes de validar
rangos (por ejemplo altura 0, que hacía fallar el cálculo del IMC). El perfil
queda incompleto y la app vuelve a pedirlos en el onboarding."""
from decimal import Decimal

from django.db import migrations

RANGES = {
    "height_cm": (100, 250),
    "current_weight_kg": (Decimal("30"), Decimal("400")),
    "target_weight_kg": (Decimal("30"), Decimal("400")),
    "water_goal_ml": (500, 8000),
    "meals_per_day": (1, 8),
    "sleep_goal_hours": (Decimal("3"), Decimal("14")),
}


def clean(apps, schema_editor):
    Profile = apps.get_model("profiles", "Profile")
    for field, (low, high) in RANGES.items():
        out = Profile.objects.filter(**{f"{field}__lt": low}) | Profile.objects.filter(
            **{f"{field}__gt": high}
        )
        out.update(**{field: None})
    Profile.objects.filter(weekly_pace_kg__gt=Decimal("1")).update(weekly_pace_kg=Decimal("1"))


class Migration(migrations.Migration):
    dependencies = [("profiles", "0003_alter_profile_current_weight_kg_and_more")]

    # Irreversible en los datos (no se puede recuperar un valor imposible), pero
    # el esquema no cambia: revertir es un no-op.
    operations = [migrations.RunPython(clean, migrations.RunPython.noop)]
