from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import SimpleTestCase
from django.urls import reverse
from rest_framework.test import APITestCase

from profiles.models import Profile

from . import activities
from .models import WeightLog

User = get_user_model()


class MetEstimateTests(SimpleTestCase):
    def test_estima_calorias_por_met(self):
        # caminar MET 3.5 · 80 kg · 60 min = 3.5 * 80 * 1 = 280
        self.assertEqual(activities.estimate_calories("caminar", 60, 80), 280)
        # correr MET 9.8 · 70 kg · 30 min = 9.8 * 70 * 0.5 = 343
        self.assertEqual(activities.estimate_calories("correr", 30, 70), 343)

    def test_tipo_desconocido_usa_default(self):
        self.assertEqual(
            activities.estimate_calories("desconocido", 60, 70),
            activities.estimate_calories("otro", 60, 70),
        )


class WeightApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="a@saludable.co", password="ClaveSegura123")
        self.profile = Profile.objects.create(user=self.user, current_weight_kg=Decimal("80.0"))
        self.client.force_authenticate(self.user)

    def test_registrar_peso_actualiza_perfil(self):
        response = self.client.post(reverse("weight-list"), {"date": "2026-07-09", "weight_kg": "78.5"})
        self.assertEqual(response.status_code, 201)
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.current_weight_kg, Decimal("78.5"))

    def test_un_registro_por_dia_se_actualiza(self):
        self.client.post(reverse("weight-list"), {"date": "2026-07-09", "weight_kg": "78.5"})
        self.client.post(reverse("weight-list"), {"date": "2026-07-09", "weight_kg": "77.0"})
        self.assertEqual(WeightLog.objects.filter(user=self.user).count(), 1)
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.current_weight_kg, Decimal("77.0"))

    def test_perfil_sigue_al_registro_mas_reciente(self):
        self.client.post(reverse("weight-list"), {"date": "2026-07-01", "weight_kg": "82.0"})
        self.client.post(reverse("weight-list"), {"date": "2026-07-08", "weight_kg": "79.0"})
        # Registrar una fecha antigua no debe cambiar el peso "actual".
        self.client.post(reverse("weight-list"), {"date": "2026-06-20", "weight_kg": "85.0"})
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.current_weight_kg, Decimal("79.0"))


class WaterApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="w@saludable.co", password="ClaveSegura123")
        self.client.force_authenticate(self.user)

    def test_registrar_y_listar_agua_del_dia(self):
        for _ in range(3):
            self.client.post(reverse("water-list"), {"date": "2026-07-09", "amount_ml": 250})
        listado = self.client.get(reverse("water-list"), {"date": "2026-07-09"})
        self.assertEqual(len(listado.data), 3)
        self.assertEqual(sum(e["amount_ml"] for e in listado.data), 750)

    def test_scoping_por_usuario(self):
        self.client.post(reverse("water-list"), {"date": "2026-07-09", "amount_ml": 250})
        otro = User.objects.create_user(email="w2@saludable.co", password="ClaveSegura123")
        self.client.force_authenticate(otro)
        listado = self.client.get(reverse("water-list"))
        self.assertEqual(len(listado.data), 0)


class ExerciseApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="b@saludable.co", password="ClaveSegura123")
        Profile.objects.create(user=self.user, current_weight_kg=Decimal("80.0"))
        self.client.force_authenticate(self.user)

    def test_registrar_ejercicio_estima_kcal(self):
        response = self.client.post(
            reverse("exercise-list"),
            {"date": "2026-07-09", "activity_type": "caminar", "duration_min": 60},
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["calories_kcal"], 280)  # 3.5 * 80 * 1

    def test_scoping_por_usuario(self):
        otro = User.objects.create_user(email="c@saludable.co", password="ClaveSegura123")
        self.client.force_authenticate(otro)
        response = self.client.get(reverse("exercise-list"))
        self.assertEqual(len(response.data), 0)
