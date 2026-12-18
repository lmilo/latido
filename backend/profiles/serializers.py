from rest_framework import serializers

from . import health, limits
from .models import Goal, Profile


class ProfileSerializer(serializers.ModelSerializer):
    is_complete = serializers.BooleanField(read_only=True)
    age = serializers.SerializerMethodField()
    metrics = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = (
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
            "exercise_credit_pct",
            "age",
            "is_complete",
            "metrics",
            "updated_at",
        )
        read_only_fields = ("age", "is_complete", "metrics", "updated_at")

    def get_age(self, obj: Profile):
        if obj.birth_date is None:
            return None
        return health.age_from_birthdate(obj.birth_date)

    def validate_birth_date(self, value):
        if value is None:
            return value
        age = health.age_from_birthdate(value)
        low, high = limits.AGE_YEARS
        if age < low:
            raise serializers.ValidationError(f"Latido es para personas de {low} años o más.")
        if age > high:
            raise serializers.ValidationError("Revisa la fecha de nacimiento.")
        return value

    def get_metrics(self, obj: Profile):
        if not obj.is_complete:
            return None
        try:
            return self._metrics(obj)
        except ValueError:
            # Datos fuera de rango guardados antes de existir la validación:
            # sin métricas el cliente vuelve al onboarding en vez de romperse.
            return None

    @staticmethod
    def _metrics(obj: Profile):
        return health.compute_metrics(
            weight_kg=float(obj.current_weight_kg),
            height_cm=float(obj.height_cm),
            age=health.age_from_birthdate(obj.birth_date),
            sex=obj.sex,
            activity_level=obj.activity_level,
            goal=obj.goal,
            weekly_pace_kg=float(obj.weekly_pace_kg),
        )

    def validate(self, attrs):
        # Combina datos existentes con los entrantes (soporta PATCH parcial).
        goal = attrs.get("goal", getattr(self.instance, "goal", ""))
        target = attrs.get(
            "target_weight_kg", getattr(self.instance, "target_weight_kg", None)
        )
        if goal == Goal.LOSE and target is None:
            raise serializers.ValidationError(
                {"target_weight_kg": "El peso objetivo es obligatorio para bajar de peso."}
            )
        return attrs
