from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import (
    TokenBlacklistView,
    TokenObtainPairView,
    TokenRefreshView,
)

from .export import build_export
from .models import Consent
from .serializers import (
    AiPhotoConsentSerializer,
    ConsentSerializer,
    DeleteAccountSerializer,
    EmailTokenObtainPairSerializer,
    RegisterSerializer,
    UserSerializer,
    has_ai_photo_consent,
)
from .throttles import LoginEmailThrottle


class RegisterView(generics.CreateAPIView):
    """Registro con email + contraseña. Devuelve el usuario y sus tokens."""

    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "register"

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            },
            status=201,
        )


class LoginView(TokenObtainPairView):
    """Login con email + contraseña (JWT)."""

    serializer_class = EmailTokenObtainPairSerializer
    throttle_classes = [ScopedRateThrottle, LoginEmailThrottle]
    throttle_scope = "login"


class RefreshView(TokenRefreshView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "refresh"


class LogoutView(TokenBlacklistView):
    """Revoca el refresh token: tras cerrar sesión ya no sirve para pedir otro
    access, aunque alguien lo haya copiado del dispositivo."""

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "refresh"


class MeView(generics.RetrieveAPIView):
    """Datos del usuario autenticado. DELETE borra la cuenta y todos sus
    datos (derecho de supresión, Ley 1581 art. 8), con la contraseña como
    confirmación."""

    permission_classes = [permissions.IsAuthenticated]

    serializer_class = UserSerializer

    def get_throttles(self):
        # Pedir la contraseña al borrar no debe servir para adivinarla.
        if self.request.method == "DELETE":
            self.throttle_scope = "login"
            return [ScopedRateThrottle()]
        return super().get_throttles()

    def get_object(self):
        return self.request.user

    @transaction.atomic
    def delete(self, request):
        serializer = DeleteAccountSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = request.user
        for token in OutstandingToken.objects.filter(user=user):
            BlacklistedToken.objects.get_or_create(token=token)
        # CASCADE borra perfil, comidas, pesos, agua, ejercicio y autorizaciones.
        user.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ConsentView(generics.GenericAPIView):
    """Registra la autorización de la versión vigente de la política (cuentas
    anteriores a ella o tras un cambio de política)."""

    permission_classes = [permissions.IsAuthenticated]

    serializer_class = ConsentSerializer

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        Consent.objects.get_or_create(
            user=request.user, policy_version=settings.PRIVACY_POLICY_VERSION
        )
        return Response(UserSerializer(request.user).data)


class AiPhotoConsentView(generics.GenericAPIView):
    """POST autoriza enviar fotos de comida al proveedor de IA; DELETE revoca.
    Es una finalidad aparte y opcional: sin ella se registra igual, a mano."""

    serializer_class = AiPhotoConsentSerializer

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not has_ai_photo_consent(request.user):
            Consent.objects.create(
                user=request.user,
                scope=Consent.Scope.AI_PHOTOS,
                policy_version=settings.AI_PHOTO_CONSENT_VERSION,
            )
        return Response(UserSerializer(request.user).data)

    def delete(self, request):
        Consent.objects.filter(
            user=request.user, scope=Consent.Scope.AI_PHOTOS, revoked_at__isnull=True
        ).update(revoked_at=timezone.now())
        return Response(UserSerializer(request.user).data)


class ExportView(generics.GenericAPIView):
    """Todos los datos de la persona en JSON (derecho a conocer, art. 8)."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        data = build_export(request.user)
        response = Response(data)
        filename = f"latido-mis-datos-{timezone.localdate().isoformat()}.json"
        response["Content-Disposition"] = f'attachment; filename="{filename}"'
        return response
