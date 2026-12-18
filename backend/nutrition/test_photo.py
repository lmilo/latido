import io
import json
from unittest import mock

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import SimpleTestCase, override_settings
from django.urls import reverse
from rest_framework.test import APITestCase

from accounts.models import Consent
from accounts.testing import make_user

from . import photo
from .models import Food
from .vision import VisionError
from .vision.base import DetectedItem, clean_items
from .vision.gemini import GeminiProvider, parse_response

JPEG = b"\xff\xd8\xff\xe0" + b"\x00" * 64
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
WEBP = b"RIFF\x00\x00\x00\x00WEBPVP8 " + b"\x00" * 64


def gemini_payload(items, fenced=False):
    text = json.dumps({"items": items})
    if fenced:
        text = f"```json\n{text}\n```"
    return {"candidates": [{"content": {"parts": [{"text": text}]}}]}


class LecturaDeFotoTests(SimpleTestCase):
    def test_reconoce_el_tipo_por_los_bytes(self):
        self.assertEqual(photo.sniff_image(JPEG[:16]), "image/jpeg")
        self.assertEqual(photo.sniff_image(PNG[:16]), "image/png")
        self.assertEqual(photo.sniff_image(WEBP[:16]), "image/webp")
        self.assertIsNone(photo.sniff_image(b"%PDF-1.7 fake"))
        self.assertIsNone(photo.sniff_image(b"GIF89a"))

    def test_normaliza_lo_que_responde_el_modelo(self):
        items = clean_items(
            [
                {"name": "  Arroz blanco ", "grams": 150.4, "grams_low": 200, "grams_high": 100},
                {"name": "", "grams": 100},
                {"name": "Sopa", "grams": "mucho"},
                {"name": "Olla", "grams": 99999, "grams_low": 0, "grams_high": 99999},
                {"name": "Nada", "grams": 0},
            ]
        )
        self.assertEqual(
            items,
            [
                # low no puede pasar de grams ni high quedar por debajo.
                DetectedItem("Arroz blanco", 150, 150, 150),
                DetectedItem("Olla", 5000, 1, 5000),
            ],
        )

    def test_no_pasa_de_8_alimentos(self):
        raw = [{"name": f"Cosa {i}", "grams": 10} for i in range(20)]
        self.assertEqual(len(clean_items(raw)), 8)

    def test_lee_la_respuesta_de_gemini_con_o_sin_bloque_de_codigo(self):
        items = [{"name": "Patacón", "grams": 80, "grams_low": 60, "grams_high": 100}]
        for fenced in (False, True):
            with self.subTest(fenced=fenced):
                self.assertEqual(parse_response(gemini_payload(items, fenced))[0].name, "Patacón")

    def test_respuesta_bloqueada_o_rota_es_error(self):
        for payload in ({}, {"candidates": []}, gemini_payload([])["candidates"][0]):
            with self.subTest(payload=payload), self.assertRaises(VisionError):
                parse_response(payload)
        roto = {"candidates": [{"content": {"parts": [{"text": "no es json"}]}}]}
        with self.assertRaises(VisionError):
            parse_response(roto)

    def test_gemini_manda_la_clave_en_cabecera_y_solo_la_imagen(self):
        capturado = {}

        def fake_urlopen(req, timeout):
            capturado["url"] = req.full_url
            capturado["headers"] = dict(req.header_items())
            capturado["body"] = json.loads(req.data)
            return io.BytesIO(json.dumps(gemini_payload([{"name": "Arepa", "grams": 80, "grams_low": 70, "grams_high": 90}])).encode())

        provider = GeminiProvider("clave-de-prueba", "gemini-x")
        with mock.patch("urllib.request.urlopen", fake_urlopen):
            items = provider.detect_foods(JPEG, "image/jpeg")

        self.assertEqual(items[0].name, "Arepa")
        self.assertNotIn("clave-de-prueba", capturado["url"])
        self.assertIn("gemini-x:generateContent", capturado["url"])
        self.assertEqual(capturado["headers"]["X-goog-api-key"], "clave-de-prueba")
        partes = capturado["body"]["contents"][0]["parts"]
        self.assertEqual(partes[0]["inline_data"]["mime_type"], "image/jpeg")
        self.assertEqual(capturado["body"]["generationConfig"]["responseMimeType"], "application/json")

    def test_gemini_sin_clave_no_arranca(self):
        with self.assertRaises(VisionError):
            GeminiProvider("", "gemini-x")


@override_settings(AI_PROVIDER="fake")
class FotoDeComidaApiTests(APITestCase):
    def setUp(self):
        self.user = make_user(email="foto@example.com", password="ClaveSegura123")
        self.client.force_authenticate(self.user)
        Food.objects.create(name="Arroz blanco cocido", energy_kcal_100g=130, is_curated=True)
        Food.objects.create(name="Pechuga de pollo asada", energy_kcal_100g=165, is_curated=True)

    def autorizar(self):
        r = self.client.post(reverse("consent-ai-photos"), {"accepts_ai_photos": True}, format="json")
        self.assertEqual(r.status_code, 200, r.data)
        return r

    def subir(self, data=JPEG, name="plato.jpg"):
        return self.client.post(
            reverse("meal-photo"), {"photo": SimpleUploadedFile(name, data)}, format="multipart"
        )

    def test_sin_autorizacion_de_fotos_responde_403(self):
        r = self.subir()
        self.assertEqual(r.status_code, 403)
        self.assertEqual(r.data["code"], "ai_photo_consent_required")

    def test_sugiere_alimentos_anclados_a_la_base_con_rango_de_kcal(self):
        self.autorizar()
        r = self.subir()
        self.assertEqual(r.status_code, 200, r.data)
        arroz, pollo, aguacate = r.data["items"]
        self.assertEqual(arroz["candidates"][0]["name"], "Arroz blanco cocido")
        self.assertEqual((arroz["kcal_low"], arroz["kcal_high"]), (156, 234))  # 120–180 g × 1,30
        self.assertEqual(pollo["candidates"][0]["name"], "Pechuga de pollo asada")
        # Sin alimento parecido en la base no se inventan kcal: la persona busca.
        self.assertEqual(aguacate["candidates"], [])
        self.assertIsNone(aguacate["kcal_low"])

    def test_no_guarda_comidas_ni_la_foto(self):
        self.autorizar()
        self.subir()
        self.assertFalse(self.user.meal_entries.exists())

    def test_rechaza_lo_que_no_es_imagen_o_pesa_demasiado(self):
        self.autorizar()
        self.assertEqual(self.subir(b"%PDF-1.7 " + b"0" * 64, "plato.jpg").status_code, 400)
        grande = JPEG + b"0" * photo.MAX_BYTES
        self.assertEqual(self.subir(grande).status_code, 400)
        r = self.client.post(reverse("meal-photo"), {}, format="multipart")
        self.assertEqual(r.status_code, 400)

    @override_settings(AI_PROVIDER="")
    def test_sin_proveedor_responde_503(self):
        self.autorizar()
        self.assertEqual(self.subir().status_code, 503)

    def test_si_el_proveedor_falla_responde_502(self):
        self.autorizar()
        with mock.patch("nutrition.vision.fake.FakeProvider.detect_foods", side_effect=VisionError("x")):
            self.assertEqual(self.subir().status_code, 502)

    def test_revocar_deja_constancia_y_vuelve_a_pedir_autorizacion(self):
        self.assertTrue(self.autorizar().data["ai_photo_consent"])
        r = self.client.delete(reverse("consent-ai-photos"))
        self.assertFalse(r.data["ai_photo_consent"])
        self.assertEqual(self.subir().status_code, 403)
        fila = Consent.objects.get(user=self.user, scope=Consent.Scope.AI_PHOTOS)
        self.assertIsNotNone(fila.revoked_at)
        self.autorizar()
        self.assertEqual(Consent.objects.filter(user=self.user, scope=Consent.Scope.AI_PHOTOS).count(), 2)

    def test_no_ancla_a_un_plato_que_solo_comparte_una_palabra(self):
        Food.objects.create(name="Arroz con pollo", energy_kcal_100g=160, is_curated=True)
        Food.objects.create(name="Fríjol rojo cocido", energy_kcal_100g=127, is_curated=True)
        nombres = [f.name for f in photo.match_foods("Pechuga de pollo frita")]
        self.assertEqual(nombres, ["Pechuga de pollo asada"])
        self.assertEqual(photo.match_foods("Muslo de pollo"), [])
        # Plural y sin tilde: igual encuentra el alimento.
        for nombre in ("frijoles rojos", "Fríjoles rojos cocidos"):
            with self.subTest(nombre=nombre):
                self.assertEqual([f.name for f in photo.match_foods(nombre)], ["Fríjol rojo cocido"])

    def test_autorizar_exige_marcar_que_si(self):
        r = self.client.post(reverse("consent-ai-photos"), {"accepts_ai_photos": False}, format="json")
        self.assertEqual(r.status_code, 400)

    def test_la_autorizacion_de_fotos_no_reemplaza_la_de_salud(self):
        self.autorizar()
        me = self.client.get(reverse("me")).data
        self.assertTrue(me["consent_current"])
        self.assertTrue(me["ai_photo_consent"])
        datos = self.client.get(reverse("me-export")).json()
        self.assertEqual({a["scope"] for a in datos["autorizaciones"]}, {"health_data", "ai_photos"})
