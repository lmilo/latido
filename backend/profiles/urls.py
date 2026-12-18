from django.urls import path

from .plan_views import PlanView
from .views import ProfileView

urlpatterns = [
    path("", ProfileView.as_view(), name="profile"),
    path("plan/", PlanView.as_view(), name="profile-plan"),
]
