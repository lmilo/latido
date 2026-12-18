# Plan de producto — Latido

> **El mejor aplicativo posible, tomando lo mejor de cada competidor.**
> Derivado de la investigación competitiva (ver hallazgos abajo). Documento vivo.
> Estado: base técnica construida (Fases 0-3 + hidratación + ajustes). Este plan
> define hacia dónde y en qué orden crecemos.

---

## 0. Dónde estamos (base ya construida)

| Área | Estado |
|------|--------|
| Auth email + contraseña (JWT) | ✅ |
| Onboarding por razón de uso (bajar / mantener) | ✅ (superficial: solo cambia kcal y tono) |
| Métricas IMC / BMR / TDEE / objetivo / macros | ✅ (TDEE **estático** Mifflin-St Jeor) |
| Registro de comidas (Open Food Facts + curaduría local + admin) | ✅ |
| Peso con gráfica de tendencia · Ejercicio (MET) · Hidratación | ✅ |
| Ajustes (perfil editable, unidades kg/lb, hábitos) | ✅ |
| PWA + rebrand a Latido | ✅ |

La base es sólida. El salto ahora **no es más features de registro** (eso es commodity), sino **diferenciación defendible + retención**.

---

## 1. Tesis y posicionamiento

El mercado está saturado y nuestra cuña original ("comida latina + español") **ya la ocupan** Fitia, ComiAI, COfit y Nutrola. Competir en "quién entiende mejor la bandeja paisa" es una guerra perdida.

**Latido gana en lo que el mercado hace mal:**
1. **Se adapta de verdad a tu razón de uso** (no asume que quieres adelgazar).
2. **Es honesto con el dato** (números confiables y con rango, no falsa precisión).
3. **Te acompaña sin culpa y te hace volver** (retención + anti-dieta).

> Frase norte: *"Tu bienestar, a tu ritmo."* No es un contador de calorías; es un acompañante que se configura para **tu** objetivo.

---

## 2. "Lo mejor de cada una" (qué tomamos y cómo lo hacemos mejor)

| App | Lo mejor que tiene | Qué tomamos para Latido | Cómo lo hacemos **mejor** |
|-----|--------------------|--------------------------|----------------------------|
| **MacroFactor** | TDEE adaptativo, transparencia metodológica, macros sin moralizar | Motor de gasto adaptativo (recalcula desde peso + ingesta) | En **freemium** y en español; ellos no tienen tier gratis |
| **Noom** | Cambio conductual (micro-lecciones) | Micro-lecciones cortas y culturalmente locales | **Sin culpa** ni "comida mala"; sin coaching scripted; barato |
| **Fitia** | Comida local + planificación | Curaduría regional profunda + planes | Arreglamos sus quejas: ingreso de caseros fácil, datos estables, cancelación en 2 taps |
| **Cal AI / SnapCalorie** | Registro por IA (foto/lenguaje natural) | Registro conversacional "comí una bandeja paisa" | **IA honesta**: ancla a base real + rango de confianza, no adivina |
| **Simple** | Coach conversacional ("Avo") | Coach en español con memoria de contexto | **Proactivo** (te escribe si dejas de registrar), conoce tu razón de uso |
| **Duolingo** | Rachas + aversión a la pérdida | Racha de registro y recordatorios | Aplicado al hábito de salud, medido desde el día 1 |
| **Cronometer** | Precisión y credibilidad del dato | Anclaje a **TCAC (ICBF)** + OFF | Credibilidad oficial que los bots LLM no tienen, con UX cálida (no clínica) |
| **WeightWatchers** *(lección de fracaso)* | — | — | No dependemos de un método rígido ni de puntos arbitrarios |
| **Yuka / MyRealFood** | Calidad del alimento | (Opcional) señal de calidad "comida real" | Como contexto, nunca como juicio moral |

---

## 3. Pilares de producto

**P1 — Motor de razón de uso (nuestro mayor diferencial).**
La razón elegida reconfigura **toda** la app, no solo la meta calórica:
- *Bajar grasa:* objetivo adaptativo, tendencia de peso, adherencia.
- *Mantener / hábitos:* **oculta el peso y el número**; muestra rachas, consistencia y variedad.
- *Salud general:* prioriza señales relevantes (agua, movimiento, sueño) sobre calorías.
- *Deportivo / recomposición:* prioriza **proteína** y timing, no déficit.
Cada uno = home, métricas norte, copy, notificaciones y celebraciones distintas.

**P2 — Datos en los que se confía.**
Base curada local + **TCAC (ICBF)** + Open Food Facts. La IA de registro **descompone y sugiere**, pero cada componente se ancla a la base y se muestra con **rango de confianza** + confirmación. Nunca "falsa precisión".

**P3 — Métricas que se adaptan.**
TDEE adaptativo: recálculo semanal del gasto real desde peso + ingesta. Rompe con el estático que "deja de ser cierto a las semanas".

**P4 — Retención sin culpa.**
Rachas + aversión a la pérdida; feedback contextual (nunca "comida mala"); salvaguardas para trastornos alimentarios (ocultar números, detectar sub-registro); micro-lecciones locales.

**P5 — Acompañamiento (premium).**
Coach conversacional en español, proactivo, con memoria de tu objetivo y tu día. Capa de proteína/músculo (objetivo prominente + recetas latinas accesibles).

**P6 — Confianza de marca.**
Transparencia radical de precio (sin quiz que esconde el costo, cancelación en 2 taps, **precio por país**), privacidad (Ley 1581, consentimiento explícito), disclaimers visibles.

---

## 4. Roadmap por fases

Cada fase deja algo funcional y verificable. Ordenado por **retorno/impacto**, no por dificultad.

### Fase 4 — Retención + razón de uso profunda ⭐ (arrancar aquí)
*Por qué primero: ataca el problema #1 del sector (abandono) y activa nuestro diferencial #1, sobre lo que ya existe.*
- Racha de registro visible + "no rompas tu racha" + recordatorios.
- Instrumentar activación (frecuencia en las 2 primeras semanas = señal de churn).
- Home y métricas que cambian por razón de uso (empezar por "mantener" = ocultar peso/número).
- Feedback anti-culpa (quitar cualquier connotación de "malo"; sugerencias en contexto).
- Ampliar razones de uso: + "salud general", + "deportivo".

### Fase 5 — IA honesta de registro (el "aha")
- Capa de IA **agnóstica del proveedor** (interfaz `AIProvider`); en dev un proveedor **gratis** (Gemini free tier u Ollama local), en producción Claude.
- "Describe lo que comiste" → descompone → **ancla** a base local + OFF + TCAC → rango + confirmación.
- (Fast-follow) foto → comida; registro por **WhatsApp** como canal de activación LATAM.

### Fase 6 — Métricas adaptativas + proteína
- Motor de TDEE adaptativo (recálculo semanal).
- Proteína como objetivo de primera clase + recetas latinas altas en proteína.

### Fase 7 — Acompañamiento + monetización
- Coach conversacional proactivo (premium).
- Micro-lecciones conductuales localizadas (premium).
- Freemium con muro de pago **honesto**, precio por país, pasarelas locales (PayU/PSE).

### Fase 8 — Escala de datos y comunidad
- Curaduría regional a escala (crowdsourcing verificado + IA para pre-poblar; anclado a TCAC).
- Modo familiar/compartido (recetas, lista de mercado, retos) — rasgo cultural LATAM.

### Transversal (en paralelo)
- Instalabilidad PWA (Android), offline del shell, push.
- Consentimiento/privacidad (Ley 1581), disclaimers.
- Analítica de activación y retención desde el día 1.

---

## 5. Arquitectura técnica clave

- **Fórmulas de salud como funciones puras** (ya lo son) → fácil sumar el motor adaptativo y testearlo.
- **Motor de razón de uso** como configuración declarativa (qué métricas/tarjetas/copys por objetivo), no `if` regados por la UI.
- **Capa de IA agnóstica del proveedor** (interfaz + adaptadores) → swap dev↔prod por variable de entorno; nunca el LLM como fuente de verdad.
- **Modelo de eventos/rachas**: un registro diario (comida/agua/peso/ejercicio) alimenta la racha; instrumentar eventos de activación.
- **Datos anclados**: `Food.source` ya distingue local/OFF; añadir `tcac` como fuente curada oficial.
- **Precio por país** desde el inicio del diseño de monetización (no `USD * TRM`).

---

## 6. Métricas de éxito

- **Activación:** % que completa onboarding **y** registra algo el día 1.
- **Retención D7 / D30:** el KPI que decide la vida del producto.
- **Racha media** y **frecuencia de registro** en las 2 primeras semanas (predictor de churn).
- **Conversión a premium** (cuando exista el muro) y retención de suscripción anual vs mensual.

---

## 7. Riesgos y mitigaciones

| Riesgo | Mitigación |
|--------|-----------|
| Diferenciador "comida latina" ya ocupado | Reposicionar en razón de uso + confianza + retención (este plan) |
| IA sobrepromete precisión (40% error kcal, 42-110% macros) | IA solo descompone/sugiere; anclar a base + rango + confirmación |
| Abandono del sector (30% al mes 1) | Racha + activación medida + valor gratis fuerte |
| Willingness-to-pay baja en LATAM | Freemium generoso + precio por país + anual |
| Curaduría manual no escala | Crowdsourcing verificado + IA para pre-poblar + top platos primero |
| Datos de salud sensibles | Ley 1581, consentimiento, cifrado, disclaimers |

---

## 8. Decisiones abiertas

1. **Por dónde arrancar la Fase 4:** racha (más barato) vs razón de uso profunda (más diferencial).
2. **Proveedor de IA gratis en dev:** Gemini free tier (multimodal, nube) vs Ollama local (privado/offline).
3. **Alcance de razones de uso** en el MVP (¿sumar "salud" y "deportivo" ya, o después?).
4. **Modelo premium:** qué queda gratis vs pago (recomendación: registro y métricas gratis; coach, adaptativo avanzado y micro-lecciones en premium).

### Resueltas en el checkpoint del 2026-12-17

- **8.1** Cuando entre la Fase 4, se arranca por racha + modo «mantener».
- **8.2** Gemini en su capa gratuita, detrás de la interfaz `AIProvider` (`backend/nutrition/vision/`), para poder cambiar de proveedor sin tocar el resto. Ya está en uso para registrar con foto: la IA sugiere alimentos y gramos, las kcal salen de la base y la persona confirma. Condiciones verificadas en los términos de Gemini (vigentes desde el 23-mar-2026):
  - En la capa gratuita, Google usa lo enviado para mejorar sus productos y personas pueden revisarlo, por eso hay una autorización aparte y opcional.
  - Exige 18 años o más, que Latido ya pide.
  - En el EEE, Suiza y el Reino Unido solo se permite la capa de pago.
  - Antes de lanzar al público conviene activar la facturación: con ella Google no usa las fotos para entrenar.
- **8.3** Solo 2 razones de uso en el MVP: bajar y mantener.
- **Nuevo, micro plan:** rango diario de kcal, fecha estimada (simulada semana a semana con piso en el BMR), reparto por comida, resumen de 7 días y ajuste por ejercicio. El nivel de actividad describe el día sin entrenar y el ejercicio registrado suma el 50 % por defecto (configurable: 0, 50 o 100 %).

---

## 9. Recomendación de arranque

**Fase 4, empezando por la racha + el modo "mantener" que oculta el peso.** Es el mayor retorno por esfuerzo: usa lo que ya tenemos, ataca el abandono (problema #1) y activa el diferencial de razón de uso — todo antes de gastar en IA. La IA honesta (Fase 5) es el golpe de efecto, pero rinde más cuando ya hay usuarios que vuelven.
