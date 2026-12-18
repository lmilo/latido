"""Lectura de fotos con la API de Gemini (REST, sin SDK).

La clave va en la cabecera `x-goog-api-key`, nunca en la URL, para que no
quede en logs de proxies. Solo se envían la imagen y las instrucciones: ni
nombre, ni correo, ni ningún identificador de la persona.
"""
from __future__ import annotations

import base64
import json
import logging
import urllib.error
import urllib.request

from .base import DetectedItem, VisionError, clean_items

log = logging.getLogger(__name__)

ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
TIMEOUT_S = 25

PROMPT = """Eres un asistente que estima porciones de comida a partir de una foto.
Lista cada alimento distinto que se ve en el plato o la mesa.
- name: nombre genérico en español, como se dice en Colombia (por ejemplo
  "arroz blanco", "frijoles", "patacón", "arepa de maíz", "pechuga de pollo
  asada"). Sin marcas. Separa los componentes de un plato mixto.
- grams: tu mejor estimación del peso comestible de esa porción, en gramos.
- grams_low y grams_high: un rango razonable alrededor de esa estimación.
Si la foto no muestra comida, responde una lista vacía. No incluyas personas
ni objetos que no sean comida. No des consejos de salud."""

SCHEMA = {
    "type": "object",
    "properties": {
        "items": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "name": {"type": "string"},
                    "grams": {"type": "number"},
                    "grams_low": {"type": "number"},
                    "grams_high": {"type": "number"},
                },
                "required": ["name", "grams", "grams_low", "grams_high"],
            },
        }
    },
    "required": ["items"],
}


class GeminiProvider:
    name = "gemini"

    def __init__(self, api_key: str, model: str):
        if not api_key:
            raise VisionError("Falta GEMINI_API_KEY.")
        self._api_key = api_key
        self._model = model

    def _request_body(self, image: bytes, mime_type: str) -> dict:
        return {
            "contents": [
                {
                    "parts": [
                        {"inline_data": {"mime_type": mime_type, "data": base64.b64encode(image).decode()}},
                        {"text": PROMPT},
                    ]
                }
            ],
            "generationConfig": {
                "responseMimeType": "application/json",
                "responseJsonSchema": SCHEMA,
                "temperature": 0.2,
            },
        }

    def detect_foods(self, image: bytes, mime_type: str) -> list[DetectedItem]:
        req = urllib.request.Request(
            ENDPOINT.format(model=self._model),
            data=json.dumps(self._request_body(image, mime_type)).encode(),
            headers={"Content-Type": "application/json", "x-goog-api-key": self._api_key},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT_S) as resp:
                payload = json.load(resp)
        except urllib.error.HTTPError as exc:
            # Solo el código: el cuerpo puede repetir parte de la petición.
            log.warning("Gemini respondió HTTP %s", exc.code)
            raise VisionError(f"HTTP {exc.code}") from exc
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
            log.warning("Gemini no respondió: %s", type(exc).__name__)
            raise VisionError("sin respuesta") from exc
        return parse_response(payload)


def parse_response(payload: dict) -> list[DetectedItem]:
    try:
        text = payload["candidates"][0]["content"]["parts"][0]["text"]
    except (KeyError, IndexError, TypeError) as exc:
        # Sin candidatos: bloqueo de seguridad o respuesta vacía.
        raise VisionError("respuesta sin contenido") from exc
    text = text.strip()
    if text.startswith("```"):
        text = text.strip("`").removeprefix("json").strip()
    try:
        data = json.loads(text)
    except json.JSONDecodeError as exc:
        raise VisionError("respuesta que no es JSON") from exc
    items = data.get("items") if isinstance(data, dict) else data
    if not isinstance(items, list):
        raise VisionError("respuesta sin lista de alimentos")
    return clean_items([i for i in items if isinstance(i, dict)])
