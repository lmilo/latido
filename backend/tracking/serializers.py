from rest_framework import serializers

from profiles import limits
from profiles.models import Profile

from .activities import estimate_calories
from .models import ExerciseEntry, WaterLog, WeightLog


def _profile_weight(user) -> float:
    profile = Profile.objects.filter(user=user).first()
    if profile and profile.current_weight_kg:
        return float(profile.current_weight_kg)
    return 70.0


class WeightLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = WeightLog
        fields = ("id", "date", "weight_kg", "created_at")
        read_only_fields = ("created_at",)

    def validate_date(self, value):
        return limits.validate_log_date(value)

    def create(self, validated_data):
        user = self.context["request"].user
        entry, _ = WeightLog.objects.update_or_create(
            user=user,
            date=validated_data["date"],
            defaults={"weight_kg": validated_data["weight_kg"]},
        )
        self._sync_profile_weight(user)
        return entry

    @staticmethod
    def _sync_profile_weight(user):
        """El peso 'actual' del perfil sigue al registro más reciente."""
        latest = WeightLog.objects.filter(user=user).order_by("-date").first()
        if not latest:
            return
        profile = Profile.objects.filter(user=user).first()
        if profile:
            profile.current_weight_kg = latest.weight_kg
            profile.save(update_fields=["current_weight_kg", "updated_at"])


class WaterLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = WaterLog
        fields = ("id", "date", "amount_ml", "created_at")
        read_only_fields = ("created_at",)

    def validate_date(self, value):
        return limits.validate_log_date(value)

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        return super().create(validated_data)


class ExerciseEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = ExerciseEntry
        fields = ("id", "date", "activity_type", "duration_min", "calories_kcal", "created_at")
        read_only_fields = ("calories_kcal", "created_at")

    def validate_date(self, value):
        return limits.validate_log_date(value)

    def create(self, validated_data):
        user = self.context["request"].user
        validated_data["user"] = user
        validated_data["calories_kcal"] = estimate_calories(
            validated_data["activity_type"],
            validated_data["duration_min"],
            _profile_weight(user),
        )
        return super().create(validated_data)
