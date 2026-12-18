from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from rest_framework.test import APITestCase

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
        User.objects.create_user(email="ana@example.com", password="SaludableSegura123")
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
