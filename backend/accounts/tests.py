from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APITestCase

User = get_user_model()


class AuthFlowTests(APITestCase):
    def setUp(self):
        self.register_url = reverse("register")
        self.login_url = reverse("login")
        self.me_url = reverse("me")
        self.valid_payload = {
            "email": "camilo@saludable.co",
            "full_name": "Camilo Rincón",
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
