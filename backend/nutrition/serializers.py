from rest_framework import serializers

from profiles import limits

from .models import Food, MealEntry


class FoodSerializer(serializers.ModelSerializer):
    class Meta:
        model = Food
        fields = (
            "id",
            "name",
            "brand",
            "source",
            "energy_kcal_100g",
            "protein_100g",
            "carbs_100g",
            "fat_100g",
            "serving_g",
            "is_curated",
        )


class MealEntrySerializer(serializers.ModelSerializer):
    food = FoodSerializer(read_only=True)
    food_id = serializers.PrimaryKeyRelatedField(
        queryset=Food.objects.all(), source="food", write_only=True
    )

    class Meta:
        model = MealEntry
        fields = (
            "id",
            "date",
            "meal_type",
            "food",
            "food_id",
            "quantity_g",
            "kcal",
            "protein_g",
            "carbs_g",
            "fat_g",
            "created_at",
        )
        read_only_fields = ("kcal", "protein_g", "carbs_g", "fat_g", "created_at")

    def validate_date(self, value):
        return limits.validate_log_date(value)

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        return super().create(validated_data)
