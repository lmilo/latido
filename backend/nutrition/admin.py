from django.contrib import admin

from .models import Food, MealEntry


@admin.register(Food)
class FoodAdmin(admin.ModelAdmin):
    list_display = ("name", "brand", "source", "is_curated", "energy_kcal_100g")
    list_filter = ("source", "is_curated")
    search_fields = ("name", "brand", "off_id")
    list_editable = ("is_curated",)
    fieldsets = (
        (None, {"fields": ("name", "brand", "source", "is_curated")}),
        ("Open Food Facts", {"fields": ("off_id",)}),
        (
            "Nutrición por 100 g",
            {"fields": ("energy_kcal_100g", "protein_100g", "carbs_100g", "fat_100g", "serving_g")},
        ),
    )


@admin.register(MealEntry)
class MealEntryAdmin(admin.ModelAdmin):
    list_display = ("user", "date", "meal_type", "food", "quantity_g", "kcal")
    list_filter = ("meal_type", "date")
    search_fields = ("user__email", "food__name")
    autocomplete_fields = ("food",)
    readonly_fields = ("kcal", "protein_g", "carbs_g", "fat_g", "created_at")
