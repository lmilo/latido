"""Siembra un set inicial de alimentos y platos latinos curados.

Estos valores son aproximados (por 100 g) y sirven como base del moat de
comida LATAM. Idempotente: se puede correr varias veces sin duplicar.
"""
from django.core.management.base import BaseCommand

from nutrition.models import Food, FoodSource

# (nombre, kcal, proteína, carbos, grasa, porción_g)
FOODS = [
    ("Arepa de maíz asada", 220, 5.0, 45.0, 3.0, 80),
    ("Bandeja paisa (plato)", 185, 9.0, 15.0, 9.5, 400),
    ("Sancocho de gallina", 60, 4.5, 6.0, 2.0, 350),
    ("Arroz con pollo", 150, 8.0, 20.0, 4.0, 300),
    ("Frijoles rojos cocidos", 127, 9.0, 22.0, 0.5, 150),
    ("Arroz blanco cocido", 130, 2.7, 28.0, 0.3, 150),
    ("Patacón (plátano frito)", 230, 1.5, 38.0, 8.0, 100),
    ("Empanada de carne frita", 280, 8.0, 28.0, 15.0, 90),
    ("Huevo entero", 155, 13.0, 1.1, 11.0, 50),
    ("Aguacate Hass", 160, 2.0, 9.0, 15.0, 100),
    ("Pan blanco", 265, 9.0, 49.0, 3.2, 40),
    ("Arequipe", 315, 6.5, 55.0, 7.5, 30),
    ("Jugo de lulo sin azúcar", 25, 0.6, 5.5, 0.1, 250),
    ("Café con leche", 40, 2.0, 4.5, 1.5, 200),
    ("Chocolate de mesa (bebida)", 90, 2.5, 12.0, 3.5, 200),
]


class Command(BaseCommand):
    help = "Crea alimentos latinos curados de referencia (idempotente)."

    def handle(self, *args, **options):
        creados = 0
        for name, kcal, prot, carbs, fat, serving in FOODS:
            _, created = Food.objects.get_or_create(
                name=name,
                source=FoodSource.LOCAL,
                defaults={
                    "energy_kcal_100g": kcal,
                    "protein_100g": prot,
                    "carbs_100g": carbs,
                    "fat_100g": fat,
                    "serving_g": serving,
                    "is_curated": True,
                },
            )
            creados += int(created)
        self.stdout.write(
            self.style.SUCCESS(f"Listo: {creados} nuevos, {len(FOODS) - creados} ya existían.")
        )
