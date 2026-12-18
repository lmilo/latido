from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView

from profiles.limits import parse_date_param

from .activities import ActivityType
from .models import ExerciseEntry, WaterLog, WeightLog
from .serializers import (
    ExerciseEntrySerializer,
    WaterLogSerializer,
    WeightLogSerializer,
)


class WeightLogListCreateView(generics.ListCreateAPIView):
    serializer_class = WeightLogSerializer

    def get_queryset(self):
        return WeightLog.objects.filter(user=self.request.user)


class WeightLogDestroyView(generics.DestroyAPIView):
    serializer_class = WeightLogSerializer

    def get_queryset(self):
        return WeightLog.objects.filter(user=self.request.user)

    def perform_destroy(self, instance):
        # Borrar un peso mal digitado no puede dejar ese valor en el perfil.
        super().perform_destroy(instance)
        WeightLogSerializer.sync_profile_weight(self.request.user)


class ExerciseListCreateView(generics.ListCreateAPIView):
    serializer_class = ExerciseEntrySerializer

    def get_queryset(self):
        qs = ExerciseEntry.objects.filter(user=self.request.user)
        date = parse_date_param(self.request.query_params.get("date"))
        if date:
            qs = qs.filter(date=date)
        return qs


class ExerciseDestroyView(generics.DestroyAPIView):
    serializer_class = ExerciseEntrySerializer

    def get_queryset(self):
        return ExerciseEntry.objects.filter(user=self.request.user)


class WaterListCreateView(generics.ListCreateAPIView):
    serializer_class = WaterLogSerializer

    def get_queryset(self):
        qs = WaterLog.objects.filter(user=self.request.user)
        date = parse_date_param(self.request.query_params.get("date"))
        if date:
            qs = qs.filter(date=date)
        return qs


class WaterDestroyView(generics.DestroyAPIView):
    serializer_class = WaterLogSerializer

    def get_queryset(self):
        return WaterLog.objects.filter(user=self.request.user)


class ActivityTypesView(APIView):
    def get(self, _request):
        return Response([{"value": v, "label": l} for v, l in ActivityType.choices])
