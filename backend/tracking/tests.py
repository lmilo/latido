from datetime import date, timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import SimpleTestCase
from django.urls import reverse
from rest_framework.test import APITestCase

from profiles.models import Profile

from . import activities
from .models import WeightLog

User = get_user_model()

# Fechas relativas a hoy: la API solo acepta registros de los últimos dos años.
BASE = date.today() - timedelta(days=30)


def dia(delta: int = 0) -> str:
    return (BASE + timedelta(days=delta)).isoformat()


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
        self.user = User.objects.create_user(email="a@example.com", password="ClaveSegura123")
        self.profile = Profile.objects.create(user=self.user, current_weight_kg=Decimal("80.0"))
        self.client.force_authenticate(self.user)

    def test_registrar_peso_actualiza_perfil(self):
        response = self.client.post(reverse("weight-list"), {"date": dia(), "weight_kg": "78.5"})
        self.assertEqual(response.status_code, 201)
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.current_weight_kg, Decimal("78.5"))

    def test_un_registro_por_dia_se_actualiza(self):
        self.client.post(reverse("weight-list"), {"date": dia(), "weight_kg": "78.5"})
        self.client.post(reverse("weight-list"), {"date": dia(), "weight_kg": "77.0"})
        self.assertEqual(WeightLog.objects.filter(user=self.user).count(), 1)
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.current_weight_kg, Decimal("77.0"))

    def test_perfil_sigue_al_registro_mas_reciente(self):
        self.client.post(reverse("weight-list"), {"date": dia(-8), "weight_kg": "82.0"})
        self.client.post(reverse("weight-list"), {"date": dia(-1), "weight_kg": "79.0"})
        # Registrar una fecha antigua no debe cambiar el peso "actual".
        self.client.post(reverse("weight-list"), {"date": dia(-19), "weight_kg": "85.0"})
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.current_weight_kg, Decimal("79.0"))


class WaterApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="w@example.com", password="ClaveSegura123")
        self.client.force_authenticate(self.user)

    def test_registrar_y_listar_agua_del_dia(self):
        for _ in range(3):
            self.client.post(reverse("water-list"), {"date": dia(), "amount_ml": 250})
        listado = self.client.get(reverse("water-list"), {"date": dia()})
        self.assertEqual(len(listado.data), 3)
        self.assertEqual(sum(e["amount_ml"] for e in listado.data), 750)

    def test_scoping_por_usuario(self):
        self.client.post(reverse("water-list"), {"date": dia(), "amount_ml": 250})
        otro = User.objects.create_user(email="w2@example.com", password="ClaveSegura123")
        self.client.force_authenticate(otro)
        listado = self.client.get(reverse("water-list"))
        self.assertEqual(len(listado.data), 0)


class ExerciseApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="b@example.com", password="ClaveSegura123")
        Profile.objects.create(user=self.user, current_weight_kg=Decimal("80.0"))
        self.client.force_authenticate(self.user)

    def test_registrar_ejercicio_estima_kcal(self):
        response = self.client.post(
            reverse("exercise-list"),
            {"date": dia(), "activity_type": "caminar", "duration_min": 60},
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["calories_kcal"], 280)  # 3.5 * 80 * 1

    def test_scoping_por_usuario(self):
        otro = User.objects.create_user(email="c@example.com", password="ClaveSegura123")
        self.client.force_authenticate(otro)
        response = self.client.get(reverse("exercise-list"))
        self.assertEqual(len(response.data), 0)


class AislamientoEntreUsuariosTests(APITestCase):
    """Un usuario nunca ve ni borra registros de otro (IDOR)."""

    def setUp(self):
        self.a = User.objects.create_user(email="ana@example.com", password="ClaveSegura123")
        self.b = User.objects.create_user(email="beto@example.com", password="ClaveSegura123")
        self.client.force_authenticate(self.a)
        self.client.post(reverse("weight-list"), {"date": dia(), "weight_kg": "70.0"})
        self.client.post(reverse("water-list"), {"date": dia(), "amount_ml": 250})
        self.client.force_authenticate(self.b)

    def test_listados_de_b_no_incluyen_registros_de_a(self):
        for name in ("weight-list", "water-list", "exercise-list"):
            response = self.client.get(reverse(name))
            self.assertEqual(response.status_code, 200)
            self.assertEqual(len(response.data["results"] if "results" in response.data else response.data), 0, name)

    def test_b_no_puede_borrar_registros_de_a(self):
        peso = WeightLog.objects.get(user=self.a)
        self.assertEqual(self.client.delete(reverse("weight-detail", args=[peso.pk])).status_code, 404)
        self.assertTrue(WeightLog.objects.filter(pk=peso.pk).exists())

    def test_sin_token_no_hay_acceso(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(reverse("weight-list")).status_code, 401)
        self.assertEqual(self.client.get(reverse("profile")).status_code, 401)


class RangosDeRegistroTests(APITestCase):
    """Cada sonda del diagnóstico (docs/DIAGNOSTICO.md, I4) como test."""

    def setUp(self):
        self.user = User.objects.create_user(email="rangos@example.com", password="ClaveSegura123")
        Profile.objects.create(user=self.user, current_weight_kg=Decimal("70.0"))
        self.client.force_authenticate(self.user)

    def test_rechaza_valores_imposibles(self):
        casos = [
            ("weight-list", {"date": dia(), "weight_kg": "0"}),
            ("weight-list", {"date": dia(), "weight_kg": "500"}),
            ("water-list", {"date": dia(), "amount_ml": 900000000}),
            ("water-list", {"date": dia(), "amount_ml": 0}),
            ("exercise-list", {"date": dia(), "activity_type": "correr", "duration_min": 100000}),
            ("exercise-list", {"date": dia(), "activity_type": "correr", "duration_min": 0}),
        ]
        for nombre, payload in casos:
            with self.subTest(ruta=nombre, payload=payload):
                self.assertEqual(self.client.post(reverse(nombre), payload).status_code, 400)

    def test_rechaza_fechas_fuera_de_ventana(self):
        futura = (date.today() + timedelta(days=2)).isoformat()
        antigua = (date.today() - timedelta(days=731)).isoformat()
        for fecha in ("0001-01-01", futura, antigua):
            with self.subTest(fecha=fecha):
                response = self.client.post(reverse("water-list"), {"date": fecha, "amount_ml": 250})
                self.assertEqual(response.status_code, 400)

    def test_acepta_manana_por_zona_horaria(self):
        manana = (date.today() + timedelta(days=1)).isoformat()
        response = self.client.post(reverse("water-list"), {"date": manana, "amount_ml": 250})
        self.assertEqual(response.status_code, 201)

    def test_filtro_de_fecha_invalido_es_400(self):
        for nombre in ("water-list", "exercise-list"):
            with self.subTest(ruta=nombre):
                self.assertEqual(self.client.get(reverse(nombre), {"date": "hola"}).status_code, 400)


class BorrarPesoTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="borra@example.com", password="ClaveSegura123")
        self.profile = Profile.objects.create(user=self.user, current_weight_kg=Decimal("70.0"))
        self.client.force_authenticate(self.user)

    def test_borrar_el_ultimo_peso_vuelve_al_anterior(self):
        self.client.post(reverse("weight-list"), {"date": dia(-7), "weight_kg": "70.0"})
        errado = self.client.post(reverse("weight-list"), {"date": dia(), "weight_kg": "99.0"}).data
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.current_weight_kg, Decimal("99.0"))

        self.client.delete(reverse("weight-detail", args=[errado["id"]]))

        self.profile.refresh_from_db()
        self.assertEqual(self.profile.current_weight_kg, Decimal("70.0"))

    def test_borrar_el_unico_peso_conserva_el_del_perfil(self):
        unico = self.client.post(reverse("weight-list"), {"date": dia(), "weight_kg": "71.0"}).data
        self.client.delete(reverse("weight-detail", args=[unico["id"]]))
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.current_weight_kg, Decimal("71.0"))
