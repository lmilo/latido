from django.contrib import admin

from .models import Profile


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "goal", "sex", "activity_level", "is_complete")
    list_filter = ("goal", "sex", "activity_level")
    search_fields = ("user__email",)
    readonly_fields = ("created_at", "updated_at")
