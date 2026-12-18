"""Ayudas para tests: usuarios con la autorización vigente ya aceptada."""
from django.conf import settings
from django.contrib.auth import get_user_model

from .models import Consent


def make_user(**kwargs):
    user = get_user_model().objects.create_user(**kwargs)
    Consent.objects.create(user=user, policy_version=settings.PRIVACY_POLICY_VERSION)
    return user
