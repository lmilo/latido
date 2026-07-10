from rest_framework import generics
from rest_framework.response import Response

from . import off
from .models import Food, MealEntry
from .serializers import FoodSerializer, MealEntrySerializer


class FoodSearchView(generics.GenericAPIView):
    """Busca alimentos: primero lo local (curado + cacheado) y luego Open
    Food Facts, cacheando los resultados. Degrada a solo local si OFF falla."""

    serializer_class = FoodSerializer

    def get(self, request):
        query = request.query_params.get("q", "").strip()
        if len(query) < 2:
            return Response([])

        local = list(Food.objects.filter(name__icontains=query).order_by("-is_curated")[:10])
        off_foods = off.search_and_cache(query)

        seen: set[int] = set()
        merged: list[Food] = []
        for food in [*local, *off_foods]:
            if food.id in seen:
                continue
            seen.add(food.id)
            merged.append(food)

        return Response(FoodSerializer(merged[:20], many=True).data)


class MealEntryListCreateView(generics.ListCreateAPIView):
    serializer_class = MealEntrySerializer

    def get_queryset(self):
        qs = MealEntry.objects.filter(user=self.request.user).select_related("food")
        date = self.request.query_params.get("date")
        if date:
            qs = qs.filter(date=date)
        return qs


class MealEntryDestroyView(generics.DestroyAPIView):
    serializer_class = MealEntrySerializer

    def get_queryset(self):
        return MealEntry.objects.filter(user=self.request.user)
