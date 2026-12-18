from rest_framework import generics
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from profiles.limits import parse_date_param

from . import off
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
