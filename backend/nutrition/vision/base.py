"""Contrato de los proveedores que leen una foto de comida.

La app no depende de un proveedor concreto: Gemini hoy, otro mañana, y uno
falso para tests y desarrollo. Ninguno guarda la foto.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol

from profiles import limits

MAX_ITEMS = 8


@dataclass(frozen=True)
class DetectedItem:
    """Un alimento visto en la foto, con su porción estimada en gramos."""

    name: str
    grams: int
    grams_low: int
    grams_high: int


class VisionError(Exception):
    """El proveedor falló o respondió algo que no se puede usar."""


class AIProvider(Protocol):
    name: str

    def detect_foods(self, image: bytes, mime_type: str) -> list[DetectedItem]: ...


def clean_items(raw: list[dict]) -> list[DetectedItem]:
    """Normaliza lo que devuelve un modelo: nombres vacíos fuera, gramos dentro
    del rango que acepta una comida y low ≤ grams ≤ high."""
    lo_g, hi_g = limits.MEAL_QUANTITY_G
    items: list[DetectedItem] = []
    for row in raw[:MAX_ITEMS]:
        name = str(row.get("name", "")).strip()[:80]
        try:
            grams = int(round(float(row.get("grams", 0))))
            low = int(round(float(row.get("grams_low", grams))))
            high = int(round(float(row.get("grams_high", grams))))
        except (TypeError, ValueError):
            continue
        if not name or grams <= 0:
            continue
        grams = min(max(grams, lo_g), hi_g)
        low = min(max(low, lo_g), grams)
        high = max(min(high, hi_g), grams)
        items.append(DetectedItem(name=name, grams=grams, grams_low=low, grams_high=high))
    return items
