from django.urls import path

from .views import (
    ActivityTypesView,
    ExerciseDestroyView,
    ExerciseListCreateView,
    WaterDestroyView,
    WaterListCreateView,
    WeightLogDestroyView,
    WeightLogListCreateView,
)

urlpatterns = [
    path("weights/", WeightLogListCreateView.as_view(), name="weight-list"),
    path("weights/<int:pk>/", WeightLogDestroyView.as_view(), name="weight-detail"),
    path("exercises/", ExerciseListCreateView.as_view(), name="exercise-list"),
    path("exercises/<int:pk>/", ExerciseDestroyView.as_view(), name="exercise-detail"),
    path("exercise-types/", ActivityTypesView.as_view(), name="exercise-types"),
    path("water/", WaterListCreateView.as_view(), name="water-list"),
    path("water/<int:pk>/", WaterDestroyView.as_view(), name="water-detail"),
]
