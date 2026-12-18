from django.urls import path

from .views import FoodSearchView, MealEntryDestroyView, MealEntryListCreateView, MealPhotoView

urlpatterns = [
    path("foods/search/", FoodSearchView.as_view(), name="food-search"),
    path("meals/", MealEntryListCreateView.as_view(), name="meal-list"),
    path("meals/photo/", MealPhotoView.as_view(), name="meal-photo"),
    path("meals/<int:pk>/", MealEntryDestroyView.as_view(), name="meal-detail"),
]
