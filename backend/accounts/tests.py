from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from rest_framework.test import APITestCase

from nutrition.models import Food, MealEntry
from profiles.models import Profile
from tracking.models import WeightLog

from .models import Consent
from .testing import make_user

User = get_user_model()


class AuthFlowTests(APITestCase):
    def setUp(self):
        cache.clear()  # los límites de intentos viven en la caché
        self.register_url = reverse("register")
        self.login_url = reverse("login")
        self.me_url = reverse("me")
        self.valid_payload = {
            "email": "ana@example.com",
            "full_name": "Ana Pérez",
            "password": "SaludableSegura123",
            "accepts_health_data": True,
        }

    def test_registro_crea_usuario_y_devuelve_tokens(self):
        response = self.client.post(self.register_url, self.valid_payload)
        self.assertEqual(response.status_code, 201)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["email"], self.valid_payload["email"])
        self.assertTrue(User.objects.filter(email=self.valid_payload["email"]).exists())

    def test_registro_rechaza_email_duplicado(self):
        self.client.post(self.register_url, self.valid_payload)
        response = self.client.post(self.register_url, self.valid_payload)
        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data)

    def test_registro_rechaza_contrasena_debil(self):
        payload = {**self.valid_payload, "password": "123"}
        response = self.client.post(self.register_url, payload)
        self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.data)

    def test_login_devuelve_tokens_y_usuario(self):
        User.objects.create_user(
            email=self.valid_payload["email"],
            password=self.valid_payload["password"],
        )
        response = self.client.post(
            self.login_url,
            {"email": self.valid_payload["email"], "password": self.valid_payload["password"]},
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertEqual(response.data["user"]["email"], self.valid_payload["email"])

    def test_login_falla_con_credenciales_invalidas(self):
        User.objects.create_user(
            email=self.valid_payload["email"],
            password=self.valid_payload["password"],
        )
        response = self.client.post(
            self.login_url,
            {"email": self.valid_payload["email"], "password": "incorrecta"},
        )
        self.assertEqual(response.status_code, 401)

    def test_me_requiere_autenticacion(self):
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, 401)

    def test_me_devuelve_usuario_autenticado(self):
        register = self.client.post(self.register_url, self.valid_payload)
        token = register.data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["email"], self.valid_payload["email"])


class LimiteDeIntentosTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        User.objects.create_user(email="ana@example.com", password="SaludableSegura123")

    def login(self, email="ana@example.com", password="mala", ip="10.0.0.1"):
        return self.client.post(
            reverse("login"), {"email": email, "password": password}, REMOTE_ADDR=ip
        )

    def test_bloquea_tras_10_intentos_por_ip(self):
        for i in range(10):
            self.assertEqual(self.login(email=f"x{i}@example.com").status_code, 401)
        self.assertEqual(self.login().status_code, 429)

    def test_bloquea_una_cuenta_aunque_cambie_la_ip(self):
        # 20 intentos contra la misma cuenta desde IP distintas.
        for i in range(20):
            self.assertEqual(self.login(ip=f"10.0.1.{i}").status_code, 401)
        response = self.login(password="SaludableSegura123", ip="10.0.2.1")
        self.assertEqual(response.status_code, 429)

    def test_el_correo_cuenta_sin_importar_mayusculas(self):
        for i in range(20):
            self.login(email="ANA@example.com" if i % 2 else "ana@example.com", ip=f"10.0.3.{i}")
        self.assertEqual(self.login(ip="10.0.4.1").status_code, 429)


class CerrarSesionTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        make_user(email="ana@example.com", password="SaludableSegura123")
        tokens = self.client.post(
            reverse("login"), {"email": "ana@example.com", "password": "SaludableSegura123"}
        ).data
        self.refresh = tokens["refresh"]

    def test_logout_revoca_el_refresh(self):
        response = self.client.post(reverse("logout"), {"refresh": self.refresh})
        self.assertEqual(response.status_code, 200)
        reuso = self.client.post(reverse("token_refresh"), {"refresh": self.refresh})
        self.assertEqual(reuso.status_code, 401)

    def test_un_refresh_rotado_no_se_puede_reusar(self):
        primero = self.client.post(reverse("token_refresh"), {"refresh": self.refresh})
        self.assertEqual(primero.status_code, 200)
        self.assertIn("refresh", primero.data)  # rota
        reuso = self.client.post(reverse("token_refresh"), {"refresh": self.refresh})
        self.assertEqual(reuso.status_code, 401)


class ConsentimientoTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)

    def test_registro_sin_autorizacion_se_rechaza(self):
        for valor in (False, None):
            with self.subTest(valor=valor):
                payload = {"email": f"x{valor}@example.com", "password": "SaludableSegura123"}
                if valor is not None:
                    payload["accepts_health_data"] = valor
                response = self.client.post(reverse("register"), payload, format="json")
                self.assertEqual(response.status_code, 400)
                self.assertIn("accepts_health_data", response.data)
        self.assertFalse(User.objects.exists())

    def test_registro_guarda_la_version_aceptada(self):
        response = self.client.post(
            reverse("register"),
            {"email": "ana@example.com", "password": "SaludableSegura123", "accepts_health_data": True},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.data["user"]["consent_current"])
        consent = Consent.objects.get(user__email="ana@example.com")
        self.assertEqual(consent.policy_version, settings.PRIVACY_POLICY_VERSION)

    def test_sin_autorizacion_vigente_no_hay_datos_de_salud(self):
        user = User.objects.create_user(email="vieja@example.com", password="SaludableSegura123")
        self.client.force_authenticate(user)
        self.assertEqual(self.client.get(reverse("profile")).status_code, 403)
        self.assertEqual(self.client.get(reverse("weight-list")).status_code, 403)
        # La cuenta sí: puede ver que le falta aceptar y hacerlo.
        me = self.client.get(reverse("me"))
        self.assertEqual(me.status_code, 200)
        self.assertFalse(me.data["consent_current"])
        aceptar = self.client.post(reverse("consent"), {"accepts_health_data": True}, format="json")
        self.assertTrue(aceptar.data["consent_current"])
        self.assertEqual(self.client.get(reverse("profile")).status_code, 200)

    def test_cambio_de_politica_pide_aceptar_de_nuevo(self):
        user = make_user(email="ana@example.com", password="SaludableSegura123")
        self.client.force_authenticate(user)
        with self.settings(PRIVACY_POLICY_VERSION="2099-01-01"):
            self.assertEqual(self.client.get(reverse("profile")).status_code, 403)


class ExportarYBorrarTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        self.user = make_user(email="ana@example.com", password="SaludableSegura123")
        self.otro = make_user(email="otro@example.com", password="SaludableSegura123")
        Profile.objects.create(user=self.user, height_cm=163, current_weight_kg="72.0")
        food = Food.objects.create(name="Arepa", energy_kcal_100g=220)
        MealEntry.objects.create(user=self.user, date="2026-12-01", meal_type="cena", food=food, quantity_g=80)
        WeightLog.objects.create(user=self.user, date="2026-12-01", weight_kg="72.0")
        WeightLog.objects.create(user=self.otro, date="2026-12-01", weight_kg="90.0")
        self.client.force_authenticate(self.user)

    def test_exporta_solo_sus_datos(self):
        response = self.client.get(reverse("me-export"))
        self.assertEqual(response.status_code, 200)
        self.assertIn("attachment", response["Content-Disposition"])
        data = response.data
        self.assertEqual(data["cuenta"]["email"], "ana@example.com")
        self.assertEqual(data["perfil"]["height_cm"], 163)
        self.assertEqual([p["weight_kg"] for p in data["pesos"]], ["72.0"])
        self.assertEqual(data["comidas"][0]["food"], "Arepa")
        self.assertEqual(len(data["autorizaciones"]), 1)

    def test_borrar_exige_la_contrasena(self):
        response = self.client.delete(reverse("me"), {"password": "otra"}, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertTrue(User.objects.filter(pk=self.user.pk).exists())

    def test_borrar_elimina_la_cuenta_y_sus_datos_y_nada_mas(self):
        response = self.client.delete(reverse("me"), {"password": "SaludableSegura123"}, format="json")
        self.assertEqual(response.status_code, 204)
        self.assertFalse(User.objects.filter(pk=self.user.pk).exists())
        self.assertFalse(WeightLog.objects.filter(user_id=self.user.pk).exists())
        self.assertFalse(MealEntry.objects.filter(user_id=self.user.pk).exists())
        self.assertFalse(Consent.objects.filter(user_id=self.user.pk).exists())
        self.assertEqual(WeightLog.objects.filter(user=self.otro).count(), 1)
        self.assertTrue(Food.objects.filter(name="Arepa").exists())

    def test_tras_borrar_el_refresh_ya_no_sirve(self):
        self.client.force_authenticate(None)
        tokens = self.client.post(
            reverse("login"), {"email": "ana@example.com", "password": "SaludableSegura123"}
        ).data
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
        self.client.delete(reverse("me"), {"password": "SaludableSegura123"}, format="json")
        self.client.credentials()
        reuso = self.client.post(reverse("token_refresh"), {"refresh": tokens["refresh"]})
        self.assertEqual(reuso.status_code, 401)
