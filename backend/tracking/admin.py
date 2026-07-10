from django.contrib import admin

from .models import ExerciseEntry, WaterLog, WeightLog


@admin.register(WeightLog)
class WeightLogAdmin(admin.ModelAdmin):
    list_display = ("user", "date", "weight_kg")
    list_filter = ("date",)
    search_fields = ("user__email",)


@admin.register(ExerciseEntry)
class ExerciseEntryAdmin(admin.ModelAdmin):
    list_display = ("user", "date", "activity_type", "duration_min", "calories_kcal")
    list_filter = ("activity_type", "date")
    search_fields = ("user__email",)
    readonly_fields = ("calories_kcal",)


@admin.register(WaterLog)
class WaterLogAdmin(admin.ModelAdmin):
    list_display = ("user", "date", "amount_ml")
    list_filter = ("date",)
    search_fields = ("user__email",)
