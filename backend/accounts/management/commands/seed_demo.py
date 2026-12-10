from datetime import date
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from profiles.models import Profile

DEMO_EMAIL = "demo@example.com"
DEMO_PASSWORD = "LatidoDemo2026"


class Command(BaseCommand):
    help = "Crea (o actualiza) la cuenta demo con un perfil ficticio completo."

    def handle(self, *args, **options):
        user, _ = get_user_model().objects.get_or_create(
            email=DEMO_EMAIL, defaults={"full_name": "Ana Demo"}
        )
        user.set_password(DEMO_PASSWORD)
        user.save()
        Profile.objects.update_or_create(
            user=user,
            defaults={
                "sex": "F",
                "birth_date": date(1992, 3, 4),
                "height_cm": Decimal("165"),
                "current_weight_kg": Decimal("72"),
                "target_weight_kg": Decimal("66"),
                "activity_level": "light",
                "goal": "lose",
                "weekly_pace_kg": Decimal("0.5"),
                "diet": "omnivore",
                "meals_per_day": 3,
            },
        )
        self.stdout.write(self.style.SUCCESS(f"Cuenta demo lista: {DEMO_EMAIL}"))
