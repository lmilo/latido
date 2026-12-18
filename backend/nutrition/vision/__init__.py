from django.conf import settings

from .base import AIProvider, DetectedItem, VisionError

__all__ = ["AIProvider", "DetectedItem", "VisionError", "get_provider"]


def get_provider() -> AIProvider | None:
    """El proveedor configurado en AI_PROVIDER, o None si la función está apagada."""
    kind = settings.AI_PROVIDER
    if kind == "gemini":
        from .gemini import GeminiProvider

        return GeminiProvider(settings.GEMINI_API_KEY, settings.GEMINI_MODEL)
    if kind == "fake":
        from .fake import FakeProvider

        return FakeProvider()
    return None
