from decimal import Decimal

from django.conf import settings
from django.db import models

from profiles import limits


class FoodSource(models.TextChoices):
    OFF = "off", "Open Food Facts"
    LOCAL = "local", "Curado local"


class MealType(models.TextChoices):
    BREAKFAST = "desayuno", "Desayuno"
    LUNCH = "almuerzo", "Almuerzo"
    DINNER = "cena", "Cena"
    SNACK = "snack", "Snack"


class Food(models.Model):
    """Alimento o plato. Valores nutricionales por 100 g.

    `source=off` viene cacheado de Open Food Facts; `source=local` es
    curaduría manual (el moat de comida latina), editable vía admin.
    """

    name = models.CharField("nombre", max_length=200)
    brand = models.CharField("marca", max_length=120, blank=True)
    source = models.CharField(max_length=8, choices=FoodSource.choices, default=FoodSource.LOCAL)
    off_id = models.CharField("código OFF", max_length=50, blank=True, db_index=True)

    energy_kcal_100g = models.DecimalField("kcal /100g", max_digits=7, decimal_places=2)
    protein_100g = models.DecimalField("proteína /100g", max_digits=6, decimal_places=2, default=0)
    carbs_100g = models.DecimalField("carbos /100g", max_digits=6, decimal_places=2, default=0)
    fat_100g = models.DecimalField("grasa /100g", max_digits=6, decimal_places=2, default=0)

    serving_g = models.PositiveIntegerField("porción sugerida (g)", null=True, blank=True)
    is_curated = models.BooleanField("curado", default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "alimento"
        verbose_name_plural = "alimentos"
        constraints = [
            models.UniqueConstraint(
                fields=["off_id"],
                condition=~models.Q(off_id=""),
                name="uniq_off_id",
            )
        ]

    def __str__(self):
        return f"{self.name}{f' · {self.brand}' if self.brand else ''}"


class MealEntry(models.Model):
    """Registro de una comida. Guarda un snapshot de los macros al momento
    de registrar, para que editar el `Food` no altere el historial."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="meal_entries"
    )
    date = models.DateField()
    meal_type = models.CharField(max_length=10, choices=MealType.choices)
    food = models.ForeignKey(Food, on_delete=models.PROTECT, related_name="entries")
    quantity_g = models.DecimalField(
        "cantidad (g)",
        max_digits=7,
        decimal_places=1,
        validators=limits.between(limits.MEAL_QUANTITY_G),
    )

    kcal = models.DecimalField(max_digits=7, decimal_places=1, default=0)
    protein_g = models.DecimalField(max_digits=6, decimal_places=1, default=0)
    carbs_g = models.DecimalField(max_digits=6, decimal_places=1, default=0)
    fat_g = models.DecimalField(max_digits=6, decimal_places=1, default=0)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "registro de comida"
        verbose_name_plural = "registros de comida"
        ordering = ("-date", "created_at")
        indexes = [models.Index(fields=["user", "date"])]

    def recalc(self):
        # Coerciona a Decimal: los valores del Food pueden venir como int/float
        # en memoria (recién creados) o Decimal (leídos de la BD).
        def d(value):
            return Decimal(str(value))

        factor = d(self.quantity_g) / Decimal(100)
        self.kcal = (d(self.food.energy_kcal_100g) * factor).quantize(Decimal("0.1"))
        self.protein_g = (d(self.food.protein_100g) * factor).quantize(Decimal("0.1"))
        self.carbs_g = (d(self.food.carbs_100g) * factor).quantize(Decimal("0.1"))
        self.fat_g = (d(self.food.fat_100g) * factor).quantize(Decimal("0.1"))

    def save(self, *args, **kwargs):
        self.recalc()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.food.name} ({self.quantity_g} g) · {self.date}"
