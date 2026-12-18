from .base import DetectedItem


class FakeProvider:
    """Respuesta fija, sin red. Para tests y para probar la interfaz en local
    sin clave (AI_PROVIDER=fake). No mira la imagen."""

    name = "fake"

    def detect_foods(self, image: bytes, mime_type: str) -> list[DetectedItem]:
        return [
            DetectedItem(name="Arroz blanco", grams=150, grams_low=120, grams_high=180),
            DetectedItem(name="Pechuga de pollo", grams=120, grams_low=100, grams_high=150),
            DetectedItem(name="Aguacate", grams=50, grams_low=30, grams_high=70),
        ]
