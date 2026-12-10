from datetime import date

from django.contrib.auth import get_user_model
from django.test import SimpleTestCase
from django.urls import reverse
from rest_framework.test import APITestCase

from . import health

User = get_user_model()


class HealthCalcTests(SimpleTestCase):
    """Valores verificados a mano contra las fórmulas de referencia."""

    def test_bmi(self):
        # 80 kg, 180 cm -> 80 / 1.8^2 = 24.69 -> 24.7
        self.assertEqual(health.bmi(80, 180), 24.7)

    def test_bmi_category(self):
        self.assertEqual(health.bmi_category(17.0), "bajo_peso")
        self.assertEqual(health.bmi_category(22.0), "normal")
        self.assertEqual(health.bmi_category(27.0), "sobrepeso")
        self.assertEqual(health.bmi_category(31.0), "obesidad")

    def test_bmr_hombre(self):
        # 10*80 + 6.25*180 - 5*30 + 5 = 1780
        self.assertEqual(health.bmr_mifflin(80, 180, 30, "M"), 1780)

    def test_bmr_mujer(self):
        # 10*65 + 6.25*165 - 5*30 - 161 = 1370.25
        self.assertAlmostEqual(health.bmr_mifflin(65, 165, 30, "F"), 1370.25)

    def test_tdee(self):
        # 1780 * 1.55 (moderado) = 2759
        self.assertAlmostEqual(health.tdee(1780, "moderate"), 2759.0)

    def test_objetivo_mantener_es_tdee(self):
        self.assertEqual(health.daily_calorie_target(2759, 1780, "maintain"), 2759)

    def test_objetivo_bajar_aplica_deficit(self):
        # deficit = 0.5 * 7700 / 7 = 550 ; 2759 - 550 = 2209
        self.assertEqual(
            health.daily_calorie_target(2759, 1780, "lose", weekly_pace_kg=0.5), 2209
        )

    def test_objetivo_bajar_tiene_piso_en_bmr(self):
        # Ritmo agresivo: el objetivo no debe bajar del BMR.
        self.assertEqual(
            health.daily_calorie_target(2759, 1780, "lose", weekly_pace_kg=5), 1780
        )

    def test_macros_priorizan_proteina(self):
        macros = health.macro_split(2209, weight_kg=80, goal="lose")
        # proteína = 1.8 * 80 = 144 g
        self.assertEqual(macros["protein_g"], 144)
        # Las calorías de los macros deben aproximar el objetivo.
        total = macros["protein_g"] * 4 + macros["carbs_g"] * 4 + macros["fat_g"] * 9
        self.assertAlmostEqual(total, 2209, delta=10)

    def test_agua_sugerida(self):
        # 80 kg * 35 ml = 2800 ml, redondeado a 50
        self.assertEqual(health.suggested_water_ml(80), 2800)
        # 62 kg * 35 = 2170 -> 2150 (múltiplo de 50 más cercano)
        self.assertEqual(health.suggested_water_ml(62), 2150)

    def test_edad_derivada(self):
        nacimiento = date(1990, 7, 10)
        self.assertEqual(health.age_from_birthdate(nacimiento, date(2026, 7, 9)), 35)
        self.assertEqual(health.age_from_birthdate(nacimiento, date(2026, 7, 10)), 36)


class ProfileApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="ana@example.com", password="SaludableSegura123"
        )
        self.client.force_authenticate(self.user)
        self.url = reverse("profile")

    def test_get_crea_perfil_vacio_incompleto(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data["is_complete"])
        self.assertIsNone(response.data["metrics"])

    def test_patch_completa_perfil_y_calcula_metricas(self):
        payload = {
            "sex": "M",
            "birth_date": "1994-05-01",
            "height_cm": 180,
            "current_weight_kg": "80.0",
            "target_weight_kg": "74.0",
            "activity_level": "moderate",
            "goal": "lose",
            "weekly_pace_kg": "0.5",
        }
        response = self.client.patch(self.url, payload)
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["is_complete"])
        metrics = response.data["metrics"]
        self.assertIn("daily_calorie_target", metrics)
        self.assertIn("macros", metrics)
        # BMR debe coincidir con el cálculo puro para la edad derivada de hoy.
        edad = health.age_from_birthdate(date(1994, 5, 1))
        self.assertEqual(metrics["bmr"], round(health.bmr_mifflin(80, 180, edad, "M")))

    def test_bajar_de_peso_exige_peso_objetivo(self):
        payload = {
            "sex": "M",
            "birth_date": "1994-05-01",
            "height_cm": 180,
            "current_weight_kg": "80.0",
            "activity_level": "moderate",
            "goal": "lose",
        }
        response = self.client.patch(self.url, payload)
        self.assertEqual(response.status_code, 400)
        self.assertIn("target_weight_kg", response.data)

    def test_patch_guarda_campos_de_habitos_opcionales(self):
        payload = {
            "sex": "M",
            "birth_date": "1994-05-01",
            "height_cm": 180,
            "current_weight_kg": "80.0",
            "activity_level": "moderate",
            "goal": "maintain",
            "weight_unit": "lb",
            "water_goal_ml": 2800,
            "diet": "vegetarian",
            "meals_per_day": 4,
            "sleep_goal_hours": "7.5",
            "has_sleep_tracker": True,
        }
        response = self.client.patch(self.url, payload)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["weight_unit"], "lb")
        self.assertEqual(response.data["water_goal_ml"], 2800)
        self.assertEqual(response.data["diet"], "vegetarian")
        self.assertEqual(response.data["meals_per_day"], 4)
        self.assertTrue(response.data["has_sleep_tracker"])
        # Los extras no son obligatorios para completar el perfil.
        self.assertTrue(response.data["is_complete"])

    def test_perfil_requiere_autenticacion(self):
        self.client.force_authenticate(user=None)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 401)


class PerfilAislamientoTests(APITestCase):
    def test_cada_usuario_ve_solo_su_perfil(self):
        a = User.objects.create_user(email="ana@example.com", password="ClaveSegura123")
        b = User.objects.create_user(email="beto@example.com", password="ClaveSegura123")
        self.client.force_authenticate(a)
        self.client.patch(reverse("profile"), {"sex": "F", "height_cm": 165}, format="json")
        self.client.force_authenticate(b)
        response = self.client.get(reverse("profile"))
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data["is_complete"])
        self.assertNotEqual(response.data.get("sex"), "F")
