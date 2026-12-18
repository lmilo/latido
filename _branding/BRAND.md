# Latido: marca

Fuente de verdad de la identidad de Latido. Antes de tocar UI, léela junto con `TOKENS.md`, `LAYOUT.md` y `MOODBOARD.md`. Documenta la identidad que ya está en el código (decisión del 2026-12-17: conservar y documentar).

## Qué es
App de bienestar (PWA) para adultos de LATAM: comida, peso, ejercicio e hidratación. Se adapta a la razón de uso de cada persona («bajar de peso» o «mantener hábitos»). **No es una herramienta médica.**

Frase norte: *«Tu bienestar, a tu ritmo.»*

## Público
- Adultos (18+) en Colombia primero, luego el resto de LATAM. Usan el celular a diario, muchas veces con Android de gama media y datos móviles.
- Comen lo que se come aquí (arepa, bandeja, jugos) y no pesan la comida en gramos.
- Algunos tienen una relación difícil con los números y la báscula. La app no debe empujar la culpa.

## Personalidad
| Es | No es |
|---|---|
| Cálida, cercana, paciente | Clínica, fría, de gimnasio |
| Honesta con el dato (rangos y fuentes) | Falsamente precisa |
| Acompaña | Juzga o regaña |
| Local sin folclor | Caricatura «latina» |

## Voz y tono
- Tutea siempre («registra», «tu objetivo»). Nunca «usted» ni «vos».
- Frases cortas, en positivo y con la acción primero: «Registra tu primera comida».
- **Sin culpa:** nunca «comida mala», «te pasaste», «kcal de más», «fallaste». Sí: «hoy llevas 2.100 kcal», «mañana es otro día».
- Celebra la constancia (días registrados), no solo el número de la báscula.
- Los cálculos se explican en una línea, sin jerga: «Basal: lo que gastas en reposo».
- El aviso médico es visible y no se quita: «Estas cifras son orientativas y no reemplazan el consejo de un profesional de la salud o nutrición.»
- La IA nunca se presenta como verdad: «Parece arepa con queso, entre 250 y 320 kcal. ¿Lo ajustamos?».

## Nombre y logotipo
- Se escribe **Latido** (antes «Saludable»; no usar el nombre viejo en la UI).
- El logo es el monograma del pulso (`Activity` de Lucide) en un cuadro verde bosque redondeado, más el nombre en Fraunces (`frontend/src/components/Logo.tsx`).
- Pendientes fuera del código: el registro de la marca en la SIC y el dominio `latido.app`.

## Reglas duras
- Sin emojis en la UI. Los iconos son vectoriales (Lucide, trazo 2).
- Ninguna recomendación médica ni diagnóstica.
- El IMC no se presenta como juicio. Las categorías van con contexto o no van.
