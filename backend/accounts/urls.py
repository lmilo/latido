from django.urls import path

from .views import (
    AiPhotoConsentView,
    ConsentView,
    ExportView,
    LoginView,
    LogoutView,
    MeView,
    RefreshView,
    RegisterView,
)

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("login/", LoginView.as_view(), name="login"),
    path("refresh/", RefreshView.as_view(), name="token_refresh"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("me/", MeView.as_view(), name="me"),
    path("me/export/", ExportView.as_view(), name="me-export"),
    path("consent/", ConsentView.as_view(), name="consent"),
    path("consent/ai-photos/", AiPhotoConsentView.as_view(), name="consent-ai-photos"),
]
