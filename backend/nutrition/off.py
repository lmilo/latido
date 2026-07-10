"""Integración con Open Food Facts: búsqueda por texto, normalización y
cacheo en la tabla local `Food`."""
from __future__ import annotations

import json
import logging
import time
import urllib.error
import urllib.parse
import urllib.request

from .models import Food, FoodSource

logger = logging.getLogger(__name__)

OFF_SEARCH_URL = "https://world.openfoodfacts.org/cgi/search.pl"
# OFF pide identificar la app en el User-Agent.
HEADERS = {"User-Agent": "Saludable/0.1 (https://saludable.app; dev)"}
FIELDS = "code,product_name,product_name_es,brands,nutriments"

# Errores de red / parseo que deben degradar a "solo local".
NETWORK_ERRORS = (urllib.error.URLError, TimeoutError, OSError, ValueError)


def _raw_search(query: str, page_size: int = 15) -> list[dict]:
    """Llama a la API de OFF con la stdlib (sin dependencias externas).

    El endpoint legacy de OFF devuelve 503 de forma intermitente cuando está
    cargado, así que reintentamos ante 5xx / errores de red."""
    params = urllib.parse.urlencode(
        {
            "search_terms": query,
            "search_simple": 1,
            "action": "process",
            "json": 1,
            "page_size": page_size,
            "fields": FIELDS,
        }
    )
    url = f"{OFF_SEARCH_URL}?{params}"

    last_exc: Exception | None = None
    for attempt in range(2):  # 1 reintento; el endpoint de OFF puede tardar
        try:
            request = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(request, timeout=4) as resp:
                return json.loads(resp.read().decode("utf-8")).get("products", [])
        except urllib.error.HTTPError as exc:
            last_exc = exc
            if exc.code < 500:
                raise  # 4xx: no tiene sentido reintentar
        except urllib.error.URLError as exc:
            last_exc = exc
        if attempt < 1:
            time.sleep(0.3)

    raise last_exc  # type: ignore[misc]


def normalize(product: dict) -> dict | None:
    """Convierte un producto de OFF a los campos de `Food`. Devuelve None si
    falta lo esencial (nombre o energía)."""
    nutriments = product.get("nutriments") or {}
    kcal = nutriments.get("energy-kcal_100g")
    name = product.get("product_name_es") or product.get("product_name")
    code = str(product.get("code") or "").strip()

    if not name or kcal is None or not code:
        return None

    def num(key: str) -> float:
        value = nutriments.get(key)
        try:
            return round(float(value), 2)
        except (TypeError, ValueError):
            return 0.0

    return {
        "off_id": code,
        "name": name.strip()[:200],
        "brand": (product.get("brands") or "").strip()[:120],
        "energy_kcal_100g": num("energy-kcal_100g"),
        "protein_100g": num("proteins_100g"),
        "carbs_100g": num("carbohydrates_100g"),
        "fat_100g": num("fat_100g"),
    }


def search_and_cache(query: str) -> list[Food]:
    """Busca en OFF y persiste/actualiza los resultados en `Food`.

    Ante un fallo de red devuelve lista vacía (degradación elegante: la
    vista siempre puede caer de vuelta a lo local)."""
    try:
        products = _raw_search(query)
    except NETWORK_ERRORS as exc:
        logger.warning("Fallo consultando Open Food Facts: %s", exc)
        return []

    foods: list[Food] = []
    for product in products:
        data = normalize(product)
        if not data:
            continue
        off_id = data.pop("off_id")
        food, _ = Food.objects.update_or_create(
            off_id=off_id,
            defaults={**data, "source": FoodSource.OFF},
        )
        foods.append(food)
    return foods
