"""Foto de comida → sugerencias ancladas a alimentos reales.

La IA solo dice qué ve y cuántos gramos estima. Las kcal salen de la base de
alimentos (curada local u Open Food Facts ya cacheada), nunca del modelo, y la
persona confirma o corrige antes de guardar.
"""
from __future__ import annotations

import re
from decimal import Decimal

from django.db.models import Q
from django.db.models.functions import Length

from .models import Food
from .vision import DetectedItem

MAX_BYTES = 4 * 1024 * 1024
CANDIDATES = 3

_MAGIC = (
    (b"\xff\xd8\xff", "image/jpeg"),
    (b"\x89PNG\r\n\x1a\n", "image/png"),
)


def sniff_image(head: bytes) -> str | None:
    """Tipo real por los primeros bytes; no se confía en el nombre ni en el
    Content-Type que manda el cliente."""
    for magic, mime in _MAGIC:
        if head.startswith(magic):
            return mime
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return "image/webp"
    return None


def _stems(name: str) -> list[str]:
    # Prefijo de 5 letras: «frijoles» encuentra «frijol», «arepas» encuentra «arepa».
    words = [w for w in re.findall(r"\w+", name.lower()) if len(w) >= 4]
    return [w[:5] for w in words]


def match_foods(name: str, limit: int = CANDIDATES) -> list[Food]:
    exact = list(
        Food.objects.filter(name__icontains=name).order_by("-is_curated", Length("name"))[:limit]
    )
    if exact:
        return exact
    stems = _stems(name)
    if not stems:
        return []
    query = Q()
    for stem in stems:
        query |= Q(name__icontains=stem)
    pool = Food.objects.filter(query)[:60]

    def score(food: Food) -> tuple:
        lowered = food.name.lower()
        hits = sum(stem in lowered for stem in stems)
        return (-hits, not food.is_curated, len(food.name))

    return sorted(pool, key=score)[:limit]


def kcal_for(food: Food, grams: int) -> int:
    return round(Decimal(food.energy_kcal_100g) * grams / 100)


def suggestion(item: DetectedItem, food_data: list[dict], foods: list[Food]) -> dict:
    best = foods[0] if foods else None
    return {
        "name": item.name,
        "grams": item.grams,
        "grams_low": item.grams_low,
        "grams_high": item.grams_high,
        "candidates": food_data,
        "kcal_low": kcal_for(best, item.grams_low) if best else None,
        "kcal_high": kcal_for(best, item.grams_high) if best else None,
    }
