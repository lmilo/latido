from rest_framework import generics

from .models import Profile
from .serializers import ProfileSerializer


class ProfileView(generics.RetrieveUpdateAPIView):
    """Perfil del usuario autenticado. GET lo devuelve (creándolo vacío si
    no existe); PATCH/PUT lo actualiza durante el onboarding."""

    serializer_class = ProfileSerializer

    def get_object(self):
        profile, _ = Profile.objects.get_or_create(user=self.request.user)
        return profile
