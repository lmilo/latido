from rest_framework import generics, status
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from accounts.serializers import has_ai_photo_consent

from profiles.limits import parse_date_param

from . import off, photo
from .vision import VisionError, get_provider
from .models import Food, MealEntry
from .serializers import FoodSerializer, MealEntrySerializer


class FoodSearchView(generics.GenericAPIView):
    """Busca alimentos: primero lo local (curado + cacheado) y luego Open
    Food Facts, cacheando los resultados. Degrada a solo local si OFF falla."""

    serializer_class = FoodSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "food_search"

    def get(self, request):
        query = request.query_params.get("q", "").strip()
        if len(query) < 2:
            return Response([])

        # Local siempre es instantáneo. OFF (lento y a veces caído) solo se
        # consulta con ?off=1, en una segunda petición que no bloquea la UI.
        local = list(Food.objects.filter(name__icontains=query).order_by("-is_curated")[:12])
        include_off = request.query_params.get("off") in ("1", "true", "yes")
        if not include_off:
            return Response(FoodSerializer(local[:25], many=True).data)

        seen = {f.id for f in local}
        merged = [*local, *(f for f in off.search_and_cache(query) if f.id not in seen)]
        return Response(FoodSerializer(merged[:25], many=True).data)


class MealEntryListCreateView(generics.ListCreateAPIView):
    serializer_class = MealEntrySerializer

    def get_queryset(self):
        qs = MealEntry.objects.filter(user=self.request.user).select_related("food")
        date = parse_date_param(self.request.query_params.get("date"))
        if date:
            qs = qs.filter(date=date)
        return qs


class MealEntryDestroyView(generics.DestroyAPIView):
    serializer_class = MealEntrySerializer

    def get_queryset(self):
        return MealEntry.objects.filter(user=self.request.user)


class MealPhotoView(APIView):
    """Lee una foto de comida y sugiere alimentos y porciones. No guarda nada:
    la foto vive en memoria durante la petición y la persona confirma después
    cada alimento con POST /meals/."""

    parser_classes = [MultiPartParser]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "meal_photo"

    def post(self, request):
        if not has_ai_photo_consent(request.user):
            return Response(
                {
                    "detail": "Autoriza el envío de fotos para usar esta función.",
                    "code": "ai_photo_consent_required",
                },
                status=status.HTTP_403_FORBIDDEN,
            )
        provider = get_provider()
        if provider is None:
            return Response(
                {"detail": "La lectura de fotos no está disponible por ahora. Registra a mano."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        upload = request.FILES.get("photo")
        if upload is None:
            return Response({"photo": ["Adjunta una foto."]}, status=400)
        if upload.size > photo.MAX_BYTES:
            return Response({"photo": ["La foto pesa más de 4 MB."]}, status=400)
        data = upload.read()
        mime = photo.sniff_image(data[:16])
        if mime is None:
            return Response({"photo": ["Usa una foto JPG, PNG o WebP."]}, status=400)

        try:
            items = provider.detect_foods(data, mime)
        except VisionError:
            return Response(
                {"detail": "No pudimos leer la foto. Intenta otra vez o registra a mano."},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        finally:
            del data

        suggestions = []
        for item in items:
            foods = photo.match_foods(item.name)
            suggestions.append(
                photo.suggestion(item, FoodSerializer(foods, many=True).data, foods)
            )
        return Response({"provider": provider.name, "items": suggestions})
