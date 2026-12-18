from rest_framework.permissions import BasePermission

from .serializers import has_current_consent


class HasCurrentConsent(BasePermission):
    """Sin autorización vigente (Ley 1581) la API no trata datos de salud.
    Las rutas de cuenta (me, consent, export, logout) no lo exigen, para que
    la persona pueda aceptar, descargar o borrar sus datos."""

    message = "Necesitamos tu autorización para tratar tus datos de salud."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and has_current_consent(user))
