from datetime import date

from django.contrib.auth import get_user_model
from django.test import SimpleTestCase
from django.urls import reverse
from rest_framework.test import APITestCase

from . import health
from .models import Profile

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


class HealthLimitsTests(SimpleTestCase):
    """Límites y casos conocidos de las fórmulas."""

    def test_categorias_imc_en_los_cortes_exactos(self):
        self.assertEqual(health.bmi_category(18.4), "bajo_peso")
        self.assertEqual(health.bmi_category(18.5), "normal")
        self.assertEqual(health.bmi_category(24.9), "normal")
        self.assertEqual(health.bmi_category(25.0), "sobrepeso")
        self.assertEqual(health.bmi_category(29.9), "sobrepeso")
        self.assertEqual(health.bmi_category(30.0), "obesidad")

    def test_los_cinco_factores_de_actividad(self):
        esperados = {
            "sedentary": 1200.0,
            "light": 1375.0,
            "moderate": 1550.0,
            "active": 1725.0,
            "very_active": 1900.0,
        }
        for nivel, kcal in esperados.items():
            with self.subTest(nivel=nivel):
                self.assertAlmostEqual(health.tdee(1000, nivel), kcal)

    def test_bajar_con_ritmo_cero_es_mantener(self):
        self.assertEqual(health.daily_calorie_target(2200, 1500, "lose", 0), 2200)

    def test_macros_sin_carbohidratos_negativos(self):
        # 130 kg con objetivo de 1200 kcal: proteína 234 g (936 kcal) + grasa
        # 33 g (297 kcal) = 1233 kcal, ya por encima del objetivo; los
        # carbohidratos quedan en 0, nunca negativos.
        macros = health.macro_split(1200, weight_kg=130, goal="lose")
        self.assertEqual(macros["protein_g"], 234)
        self.assertEqual(macros["carbs_g"], 0)

    def test_bmr_en_las_edades_limite(self):
        # 10*60 + 6.25*165 - 5*18 - 161 = 1380.25
        self.assertAlmostEqual(health.bmr_mifflin(60, 165, 18, "F"), 1380.25)
        # 10*60 + 6.25*165 - 5*100 + 5 = 1136.25
        self.assertAlmostEqual(health.bmr_mifflin(60, 165, 100, "M"), 1136.25)

    def test_entradas_imposibles_lanzan_error(self):
        with self.assertRaises(ValueError):
            health.bmi(70, 0)
        with self.assertRaises(ValueError):
            health.bmi(0, 170)
        with self.assertRaises(ValueError):
            health.bmr_mifflin(70, 170, 0, "M")
        with self.assertRaises(ValueError):
            health.bmr_mifflin(-5, 170, 30, "F")

    def test_caso_completo_verificado_a_mano(self):
        # Mujer, 34 años, 163 cm, 72 kg, moderada, bajar 0.5 kg/semana.
        m = health.compute_metrics(
            weight_kg=72, height_cm=163, age=34, sex="F",
            activity_level="moderate", goal="lose", weekly_pace_kg=0.5,
        )
        self.assertEqual(m["bmi"], 27.1)
        self.assertEqual(m["bmr"], 1408)  # 720 + 1018.75 - 170 - 161
        self.assertEqual(m["tdee"], 2182)  # 1407.75 * 1.55
        self.assertEqual(m["daily_calorie_target"], 1632)  # 2182 - 550
        self.assertEqual(m["macros"], {"protein_g": 130, "fat_g": 45, "carbs_g": 177})
        self.assertEqual(m["suggested_water_ml"], 2500)


class ProfileValidationTests(APITestCase):
    """Rangos que el servidor exige aunque el cliente no los respete."""

    BASE = {
        "sex": "F",
        "birth_date": "1990-01-01",
        "height_cm": 165,
        "current_weight_kg": "60",
        "activity_level": "light",
        "goal": "maintain",
    }

    def setUp(self):
        self.user = User.objects.create_user(email="val@example.com", password="ClaveSegura123")
        self.client.force_authenticate(self.user)
        self.url = reverse("profile")

    def patch(self, **cambios):
        return self.client.patch(self.url, {**self.BASE, **cambios}, format="json")

    def test_rechaza_valores_fuera_de_rango(self):
        casos = {
            "height_cm": [0, 99, 251],
            "current_weight_kg": ["0", "3", "29.9", "400.1"],
            "weekly_pace_kg": ["1.01", "9.99"],
            "water_goal_ml": [100, 9000],
            "meals_per_day": [0, 9],
            "sleep_goal_hours": ["2", "15"],
        }
        for campo, valores in casos.items():
            for valor in valores:
                with self.subTest(campo=campo, valor=valor):
                    self.assertEqual(self.patch(**{campo: valor}).status_code, 400)

    def test_acepta_los_bordes_del_rango(self):
        response = self.patch(height_cm=250, current_weight_kg="30", water_goal_ml=8000)
        self.assertEqual(response.status_code, 200)
        self.assertIsNotNone(response.data["metrics"])

    def test_meta_de_peso_fuera_de_rango(self):
        response = self.patch(goal="lose", target_weight_kg="2", weekly_pace_kg="0.5")
        self.assertEqual(response.status_code, 400)
        self.assertIn("target_weight_kg", response.data)

    def test_edad_minima_18_y_maxima_100(self):
        hoy = date.today()
        # Día 28 como tope para que el test no falle un 29 de febrero.
        menor = date(hoy.year - 17, hoy.month, min(hoy.day, 28)).isoformat()
        justo_18 = date(hoy.year - 18, hoy.month, min(hoy.day, 28)).isoformat()
        self.assertEqual(self.patch(birth_date=menor).status_code, 400)
        self.assertEqual(self.patch(birth_date="2030-01-01").status_code, 400)
        self.assertEqual(self.patch(birth_date="1900-01-01").status_code, 400)
        self.assertEqual(self.patch(birth_date=justo_18).status_code, 200)

    def test_perfil_heredado_con_altura_cero_no_rompe(self):
        # Datos guardados antes de la validación: el GET responde sin métricas
        # en vez de un 500 permanente.
        self.patch()
        Profile.objects.filter(user=self.user).update(height_cm=0)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.data["metrics"])
