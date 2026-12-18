from datetime import date, timedelta
from decimal import Decimal
from unittest import mock

from django.contrib.auth import get_user_model
from django.test import SimpleTestCase
from django.urls import reverse
from rest_framework.test import APITestCase

from . import off
from .models import Food, FoodSource, MealEntry

User = get_user_model()

# Fechas relativas a hoy: la API solo acepta registros de los últimos dos años.
BASE = date.today() - timedelta(days=30)


def dia(delta: int = 0) -> str:
    return (BASE + timedelta(days=delta)).isoformat()

SAMPLE_OFF_PRODUCT = {
    "code": "7702011000012",
    "product_name": "Arequipe",
    "product_name_es": "Arequipe",
    "brands": "Alpina",
    "nutriments": {
        "energy-kcal_100g": 315,
        "proteins_100g": 6.5,
        "carbohydrates_100g": 55,
        "fat_100g": 7.5,
    },
}


class OffNormalizeTests(SimpleTestCase):
    def test_normaliza_producto_valido(self):
        data = off.normalize(SAMPLE_OFF_PRODUCT)
        self.assertEqual(data["off_id"], "7702011000012")
        self.assertEqual(data["name"], "Arequipe")
        self.assertEqual(data["brand"], "Alpina")
        self.assertEqual(data["energy_kcal_100g"], 315)

    def test_descarta_sin_energia_o_nombre(self):
        self.assertIsNone(off.normalize({"code": "1", "product_name": "X", "nutriments": {}}))
        self.assertIsNone(off.normalize({"code": "1", "nutriments": {"energy-kcal_100g": 100}}))


class FoodModelTests(APITestCase):
    def test_snapshot_de_macros_al_registrar(self):
        user = User.objects.create_user(email="a@b.co", password="ClaveSegura123")
        food = Food.objects.create(
            name="Arroz blanco cocido",
            source=FoodSource.LOCAL,
            energy_kcal_100g=130,
            protein_100g=2.7,
            carbs_100g=28,
            fat_100g=0.3,
        )
        entry = MealEntry.objects.create(
            user=user, date=dia(), meal_type="almuerzo", food=food, quantity_g=Decimal("150")
        )
        # 130 * 1.5 = 195 kcal ; 28 * 1.5 = 42 g carbos
        self.assertEqual(entry.kcal, Decimal("195.0"))
        self.assertEqual(entry.carbs_g, Decimal("42.0"))


class SearchAndCacheTests(APITestCase):
    def test_cachea_resultados_de_off(self):
        with mock.patch.object(off, "_raw_search", return_value=[SAMPLE_OFF_PRODUCT]):
            foods = off.search_and_cache("arequipe")
        self.assertEqual(len(foods), 1)
        self.assertEqual(foods[0].source, FoodSource.OFF)
        self.assertEqual(Food.objects.filter(off_id="7702011000012").count(), 1)
        # Segunda búsqueda no duplica (update_or_create por off_id).
        with mock.patch.object(off, "_raw_search", return_value=[SAMPLE_OFF_PRODUCT]):
            off.search_and_cache("arequipe")
        self.assertEqual(Food.objects.filter(off_id="7702011000012").count(), 1)

    def test_degrada_si_off_falla(self):
        with mock.patch.object(off, "_raw_search", side_effect=OSError("sin red")):
            foods = off.search_and_cache("lo que sea")
        self.assertEqual(foods, [])


class MealApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="ana@example.com", password="ClaveSegura123")
        self.other = User.objects.create_user(email="otro@example.com", password="ClaveSegura123")
        self.client.force_authenticate(self.user)
        self.food = Food.objects.create(
            name="Bandeja paisa", source=FoodSource.LOCAL, is_curated=True,
            energy_kcal_100g=180, protein_100g=9, carbs_100g=15, fat_100g=9,
        )

    def test_busqueda_por_defecto_es_local_y_no_llama_a_off(self):
        with mock.patch.object(off, "search_and_cache", return_value=[]) as m:
            response = self.client.get(reverse("food-search"), {"q": "bandeja"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data[0]["name"], "Bandeja paisa")
        m.assert_not_called()  # local-first: OFF no bloquea la búsqueda base

    def test_busqueda_con_off_si_llama_a_off(self):
        with mock.patch.object(off, "search_and_cache", return_value=[]) as m:
            response = self.client.get(reverse("food-search"), {"q": "bandeja", "off": "1"})
        self.assertEqual(response.status_code, 200)
        m.assert_called_once()

    def test_registrar_y_listar_comida(self):
        payload = {"date": dia(), "meal_type": "almuerzo", "food_id": self.food.id, "quantity_g": "200"}
        create = self.client.post(reverse("meal-list"), payload)
        self.assertEqual(create.status_code, 201)
        self.assertEqual(create.data["kcal"], "360.0")  # 180 * 2

        listado = self.client.get(reverse("meal-list"), {"date": dia()})
        self.assertEqual(len(listado.data), 1)

    def test_no_ve_comidas_de_otro_usuario(self):
        MealEntry.objects.create(
            user=self.other, date=dia(), meal_type="cena", food=self.food, quantity_g=Decimal("100")
        )
        listado = self.client.get(reverse("meal-list"))
        self.assertEqual(len(listado.data), 0)


class MealRangosTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="rango@example.com", password="ClaveSegura123")
        self.client.force_authenticate(self.user)
        self.food = Food.objects.create(name="Arepa", energy_kcal_100g=220)

    def test_rechaza_cantidades_imposibles(self):
        for cantidad in ("-500", "0", "5000.1"):
            with self.subTest(cantidad=cantidad):
                payload = {"date": dia(), "meal_type": "cena", "food_id": self.food.id, "quantity_g": cantidad}
                self.assertEqual(self.client.post(reverse("meal-list"), payload).status_code, 400)

    def test_filtro_de_fecha_invalido_es_400(self):
        self.assertEqual(self.client.get(reverse("meal-list"), {"date": "hola"}).status_code, 400)
