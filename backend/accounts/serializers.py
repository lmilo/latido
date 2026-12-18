from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import Consent

User = get_user_model()


def has_current_consent(user) -> bool:
    return Consent.objects.filter(
        user=user, policy_version=settings.PRIVACY_POLICY_VERSION
    ).exists()


class UserSerializer(serializers.ModelSerializer):
    # False si la persona no ha aceptado la versión vigente de la política:
    # el cliente le pide la autorización antes de mostrar sus datos.
    consent_current = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ("id", "email", "full_name", "date_joined", "consent_current")
        read_only_fields = fields

    def get_consent_current(self, user) -> bool:
        return has_current_consent(user)


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        style={"input_type": "password"},
        trim_whitespace=False,
    )
    accepts_health_data = serializers.BooleanField(write_only=True)

    class Meta:
        model = User
        fields = ("id", "email", "full_name", "password", "accepts_health_data")

    def validate_password(self, value):
        validate_password(value)
        return value

    def validate_accepts_health_data(self, value):
        if value is not True:
            raise serializers.ValidationError(
                "Para usar Latido necesitamos tu autorización para tratar tus datos de salud."
            )
        return value

    @transaction.atomic
    def create(self, validated_data):
        user = User.objects.create_user(
            email=validated_data["email"],
            password=validated_data["password"],
            full_name=validated_data.get("full_name", ""),
        )
        Consent.objects.create(user=user, policy_version=settings.PRIVACY_POLICY_VERSION)
        return user


class ConsentSerializer(serializers.Serializer):
    accepts_health_data = serializers.BooleanField()

    def validate_accepts_health_data(self, value):
        return RegisterSerializer().validate_accepts_health_data(value)


class DeleteAccountSerializer(serializers.Serializer):
    password = serializers.CharField(trim_whitespace=False)

    def validate_password(self, value):
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("La contraseña no coincide.")
        return value


class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Añade los datos del usuario a la respuesta del login."""

    default_error_messages = {
        "no_active_account": "No encontramos una cuenta con esas credenciales.",
    }

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data
