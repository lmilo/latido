"""Foto de comida → sugerencias ancladas a alimentos reales.

La IA solo dice qué ve y cuántos gramos estima. Las kcal salen de la base de
alimentos (curada local u Open Food Facts ya cacheada), nunca del modelo, y la
persona confirma o corrige antes de guardar.
"""
from __future__ import annotations

import re
import unicodedata
from decimal import Decimal

from django.db.models import Q
from django.db.models.functions import Length

from .models import Food
from .vision import DetectedItem

MAX_BYTES = 4 * 1024 * 1024
CANDIDATES = 3
# Por debajo de esto la persona busca el alimento: mejor nada que uno equivocado.
MIN_SIMILARITY = 0.5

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


def _fold(text: str) -> str:
    """Minúsculas y sin tildes: «Fríjol» y «frijol» son lo mismo."""
    decomposed = unicodedata.normalize("NFD", text.lower())
    return "".join(c for c in decomposed if unicodedata.category(c) != "Mn")


def _singular(word: str) -> str:
    if word.endswith("es") and len(word) > 5:
        return word[:-2]
    if word.endswith("s"):
        return word[:-1]
    return word


def _stems(name: str, fold: bool = True) -> list[str]:
    """Raíces de las palabras con 4 letras o más: singular y prefijo de 5
    letras, para que «frijoles rojos» encuentre «Fríjol rojo»."""
    text = _fold(name) if fold else name.lower()
    words = [w for w in re.findall(r"\w+", text) if len(w) >= 4]
    return [_singular(w)[:5] for w in words]


def match_foods(name: str, limit: int = CANDIDATES) -> list[Food]:
    exact = list(
        Food.objects.filter(name__icontains=name).order_by("-is_curated", Length("name"))[:limit]
    )
    if exact:
        return exact
    stems = _stems(name)
    if not stems:
        return []
    # La base guarda tildes; se busca con y sin ellas y se compara sin ellas.
    query = Q()
    for stem in {*stems, *_stems(name, fold=False)}:
        query |= Q(name__icontains=stem)
    pool = Food.objects.filter(query)[:60]

    def similarity(food: Food) -> float:
        # Palabras en común sobre todas las palabras de ambos nombres: «Arroz
        # con pollo» comparte «pollo» con «Pechuga de pollo», pero no es eso.
        theirs = set(_stems(food.name))
        ours = set(stems)
        union = theirs | ours
        return len(theirs & ours) / len(union) if union else 0.0

    scored = [(similarity(f), f) for f in pool]
    good = [(sim, f) for sim, f in scored if sim >= MIN_SIMILARITY]
    good.sort(key=lambda pair: (-pair[0], not pair[1].is_curated, len(pair[1].name)))
    return [f for _, f in good[:limit]]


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
