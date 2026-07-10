# Plan — App de Salud (*Latido*)

> **Documento vivo.** Lo construimos por capas, paso a paso: **Idea de negocio → Producto → Definiciones técnicas → Roadmap de construcción**. Cada sección se "congela" cuando la validamos y avanzamos a la siguiente.
>
> Estado actual: ✅ Idea de negocio · ✅ Producto · ✅ Técnico · ✅ Roadmap

---

## Contexto

El objetivo es construir una aplicación con enfoque en salud que, como mínimo, recoja del usuario **peso, edad, altura y peso objetivo**, y que gire alrededor del concepto de **"razones de uso"**: el motivo por el que la persona usa la app personaliza toda la experiencia, en lugar de asumir que todos quieren adelgazar.

El mercado de apps de salud/peso está saturado (MyFitnessPal, Yazio, Lifesum, Noom, FatSecret). Entrar como **negocio real** a un público **general** exige un diferenciador afilado; de lo contrario el proyecto muere por falta de cuña de entrada, no por falta de features. La decisión estratégica de este plan es atacar un hueco real de los gigantes: **la localización latinoamericana** combinada con la **adaptación por razón de uso**.

---

## 1. Idea de Negocio  ✅

### 1.1 Visión / Propuesta de valor
> **La app de salud hecha para latinos: registra la comida que *de verdad* comes, con un plan que se adapta a *tu* razón para estar aquí.**

No es "otra app de contar calorías". Es una app que (a) entiende la comida real de la región (arepa, bandeja paisa, sancocho, arroz con pollo, porciones y nombres locales) y (b) reconfigura objetivos, métricas y mensajes según la *razón de uso* declarada por la persona.

### 1.2 Problema y oportunidad
- **Problema del usuario:** las apps líderes son malas con la comida latinoamericana (bases de datos en inglés, traducciones automáticas, porciones y platos que no existen en la región), y asumen un único objetivo (adelgazar), frustrando a quien busca otra cosa.
- **Oportunidad / hueco de mercado:** no hay un jugador fuerte **nativo LATAM** con buen ajuste cultural de comida + español real + experiencia adaptativa por objetivo. Ahí se puede construir un producto defendible.

### 1.3 Público objetivo
- **Primario:** adultos hispanohablantes en LATAM (arranque Colombia) interesados en su salud/hábitos, con distintos motivos (no solo pérdida de peso).
- **Perfil:** usa el celular para todo, ha probado apps de salud y las abandonó por fricción o por no encontrar su comida/objetivo.

### 1.4 Diferenciador (wedge)
**Doble cuña: Localización LATAM + Adaptación por razón de uso.**
1. **Localización:** comida latina/colombiana real, español nativo (no traducido), unidades y porciones locales.
2. **Razón de uso como eje:** la app se configura según el motivo (perder grasa, ganar masa, mantener hábitos, salud, etc.), cambiando objetivos calóricos, métricas mostradas y tono de acompañamiento.

Estos dos ejes juntos son difíciles de copiar rápido por los gigantes (no van a rehacer su base de datos para LATAM) y por clones locales (la curaduría de comida + la lógica adaptativa son trabajo real).

### 1.5 Modelo de negocio
**Freemium + suscripción (B2C).**
- **Gratis:** núcleo funcional que enganche (perfil, objetivo, métricas base, registro básico, progreso).
- **Premium (mensual/anual):** funciones de valor (planes/recomendaciones personalizadas, analítica avanzada, sin anuncios, funciones por razón de uso).
- *La frontera exacta gratis/premium se define en la sección de Producto.*

### 1.6 Estrategia de datos de alimentos
**Híbrido:** apoyarse en base de datos abierta existente (**Open Food Facts**, con presencia de productos latinoamericanos; USDA como respaldo de valores nutricionales) **+ curaduría manual** de los alimentos y platos locales que falten. Esto evita el suicidio de construir una base desde cero y, a la vez, la curaduría local se convierte en **moat** (ventaja acumulable).

### 1.7 Panorama competitivo (resumen)
| App | Fortaleza | Debilidad que explotamos |
|-----|-----------|--------------------------|
| MyFitnessPal | Base de datos enorme | Débil en comida LATAM, inglés-first, UX recargada, premium caro |
| Yazio / Lifesum | UX limpia | Genéricas, europeas, comida local pobre |
| Noom | Coaching/psicología | Cara, US-céntrica, en inglés |
| FatSecret | Gratis, comunidad | UX anticuada, sin foco LATAM |
| **Vacío** | — | **Nativo LATAM + adaptativo por objetivo** ← aquí entramos |

### 1.8 Riesgos de negocio (a vigilar)
- **Mercado saturado:** mitigado por el wedge, pero exige ejecución fina de la localización.
- **Costo de curaduría de comida:** empezar acotado (top de alimentos/platos más consumidos) y crecer con uso.
- **Retención:** las apps de salud sufren abandono altísimo; el eje "razón de uso" debe traducirse en enganche real, no solo en el onboarding.

---

## 2. Definición de Producto  ✅

### 2.1 Razones de uso soportadas (MVP)
Dos razones en la primera versión. Ambas comparten la mecánica de cálculo, lo que mantiene el MVP acotado:

| Razón de uso | Dirección calórica | Métricas que resalta | Tono |
|--------------|--------------------|-----------------------|------|
| **Bajar de peso / grasa** | Déficit (objetivo bajo el mantenimiento) | Tendencia de peso, adherencia al objetivo diario | Motivación + progreso |
| **Mantener / hábitos** | Mantenimiento (~TDEE) | Consistencia, rachas de registro, calidad de hábitos | Sostenibilidad, sin obsesión calórica |

*Fuera del MVP (fases siguientes): ganar masa (superávit) y enfoque médico (implica datos sensibles/regulación).*

La razón de uso se elige en el onboarding y **reconfigura**: el objetivo calórico diario, qué tarjetas de métrica se muestran primero, y el tono de los mensajes de acompañamiento.

### 2.2 Onboarding (datos que pedimos y por qué)
El mínimo pedido (peso, edad, altura, peso objetivo) **no basta** para calcular un objetivo calórico correcto. Se necesita también:

- **Peso actual, altura, edad** → base del cálculo (IMC, BMR).
- **Sexo biológico** → requerido por la fórmula de metabolismo basal (Mifflin-St Jeor). *(Asunción; ver §3 técnico.)*
- **Nivel de actividad** → multiplicador para el gasto energético total (TDEE). *(Asunción.)*
- **Peso objetivo** → define la meta y, con el ritmo deseado, el tamaño del déficit.
- **Razón de uso** → configura toda la experiencia.

> Diseño del onboarding: corto y por pasos (una pregunta por pantalla), no un formulario largo. Es el momento de mayor abandono.

### 2.3 Funcionalidades del MVP
1. **Onboarding personalizado** (§2.2) con selección de razón de uso.
2. **Dashboard de inicio**: objetivo calórico del día, consumido/restante, progreso hacia el peso objetivo.
3. **Registro de comidas**: búsqueda contra base de alimentos híbrida (Open Food Facts + curaduría local), por comida (desayuno/almuerzo/cena/snacks), con cálculo de calorías y macros.
4. **Registro de ejercicio/actividad** (básico en MVP).
5. **Seguimiento de peso**: registro periódico + gráfica de tendencia.
6. **Cálculo de métricas de salud**: IMC, BMR, TDEE, objetivo calórico diario. *(Con disclaimer: la app orienta, no reemplaza consejo médico.)*
7. **Cuenta / autenticación** y persistencia de datos.

### 2.4 Frontera freemium
- **Gratis (generoso, para enganchar):** onboarding completo, dashboard, registro de comidas y ejercicio, seguimiento de peso, métricas base (IMC/BMR/TDEE/objetivo), historial completo.
- **Premium (monetiza el diferenciador):** plan y recomendaciones personalizadas según razón de uso, analítica avanzada (tendencias, adherencia, macros en el tiempo), sin anuncios.
- *El plan personalizado premium puede lanzarse poco después del núcleo gratuito; el núcleo valida primero uso y retención.*

### 2.5 Flujos clave
- **Primer uso:** descarga/instala → onboarding por pasos → ve su objetivo calculado → registra primera comida (momento "aha").
- **Uso diario:** abre → dashboard → registra comidas/actividad → ve cuánto le queda del día.
- **Uso semanal:** registra peso → ve tendencia → (premium) recibe ajuste/recomendación.

### 2.6 Métricas de éxito
- **Activación:** % que completa onboarding **y** registra ≥1 comida el día 1.
- **Retención D7 / D30:** el KPI que decide la vida del producto (las apps de salud mueren por abandono).
- **Frecuencia:** días activos de registro por semana.
- **Conversión a premium** (cuando exista el muro de pago).

## 3. Definiciones Técnicas  ✅

### 3.1 Stack
| Capa | Elección | Razón |
|------|----------|-------|
| **Frontend** | **React + Vite**, instalable como **PWA** | Ecosistema PWA/móvil rico, bundle liviano (importa en gama media LATAM), stack que ya manejas. |
| **Backend** | **Django + Django REST Framework (DRF)** | Admin gratis para la curaduría de alimentos (moat), auth/ORM listos, Python para futura analítica/IA. |
| **BD** | **PostgreSQL** | Relacional encaja con el dominio (usuarios, alimentos, registros, relaciones). Tu default. |
| **Datos de alimentos** | **Open Food Facts** (API) + tabla local curada | Híbrido: datos abiertos + curaduría LATAM vía Django admin. |
| **Contenedores** | Docker + Docker Compose v2 | Consistencia local/despliegue. |

**Detalles frontend:** React Router, TanStack Query (estado servidor), Zustand (estado cliente ligero), Tailwind CSS + componentes headless (Radix), gráficas con Recharts, PWA con `vite-plugin-pwa` (service worker + manifest + instalable).

### 3.2 Arquitectura
- **API REST** con DRF; la SPA React la consume. Django sirve además el **panel admin** (curaduría de alimentos y soporte).
- **Auth:** JWT (`djangorestframework-simplejwt`) para la PWA. *Decisión abierta: añadir login con Google desde el MVP para reducir fricción de onboarding (recomendado, dado que el abandono en onboarding es riesgo). Default: email+contraseña, Google fast-follow.*
- **Despliegue (propuesta):** backend + Postgres en Railway/Render/Fly; PWA en Vercel/Netlify/Cloudflare Pages. *Decisión de hosting abierta, no bloquea el MVP.*

### 3.3 Modelo de datos (entidades principales)
- **User** (auth de Django) + **Profile**: sexo biológico, fecha de nacimiento (edad derivada), altura, peso objetivo, razón de uso, nivel de actividad, ritmo objetivo (kg/semana).
- **WeightLog**: user, fecha, peso.
- **Food**: nombre, marca, `source` (`off` | `local`), barcode, y por 100 g / porción: calorías, proteína, carbos, grasa; `is_curated` (marca la curaduría local).
- **MealEntry**: user, fecha, tipo (`desayuno`/`almuerzo`/`cena`/`snack`), food, cantidad, calorías/macros calculados.
- **ExerciseEntry**: user, fecha, tipo, duración, calorías estimadas.
- *(Fase premium)* **Plan / Recommendation** por razón de uso.

### 3.4 Cálculos de salud (fórmulas — funciones puras, testeables)
- **IMC** = peso(kg) / altura(m)²
- **BMR (Mifflin-St Jeor)** — más precisa que Harris-Benedict:
  - Hombres: `10·peso(kg) + 6.25·altura(cm) − 5·edad + 5`
  - Mujeres: `10·peso(kg) + 6.25·altura(cm) − 5·edad − 161`
- **TDEE** = BMR × factor de actividad (1.2 sedentario … 1.725 muy activo)
- **Objetivo calórico diario:**
  - *Bajar de peso:* TDEE − déficit (por ritmo deseado; 1 kg grasa ≈ 7700 kcal), con piso de seguridad (no bajar de BMR).
  - *Mantener:* ≈ TDEE
- **Macros:** distribución por objetivo, priorizando proteína.
- **Disclaimer obligatorio:** la app orienta, no reemplaza consejo médico/nutricional profesional.

### 3.5 Integración con Open Food Facts
- **Búsqueda por texto** contra la API de OFF; normalizar y **cachear** resultados en la tabla `Food` local.
- **Escaneo de código de barras** (cámara vía `getUserMedia` + lib JS tipo `zxing-wasm`/QuaggaJS). *Decisión abierta: MVP con búsqueda por texto; barcode como fast-follow (funciona en PWA pero añade complejidad).*
- **Curaduría local:** staff crea/edita alimentos y platos latinos vía **Django admin** → esto construye el moat de datos.

### 3.6 Privacidad y datos de salud
Aunque el MVP es "salud general" (no clínico), los datos son sensibles:
- Consentimiento explícito + política de privacidad.
- HTTPS en tránsito; cifrado en reposo para datos sensibles.
- Cumplimiento **Ley 1581 de 2012 (Colombia, habeas data)**; considerar GDPR si se expande.
- Disclaimer médico visible.

---

## 4. Roadmap de Construcción  ✅

Fases incrementales; cada una deja algo funcional y verificable.

- **Fase 0 — Fundaciones:** monorepo o dos repos, Docker Compose (Django + Postgres), scaffold React+Vite como PWA, auth (registro/login JWT), CI básico.
- **Fase 1 — Onboarding + métricas:** modelo `Profile`, onboarding por pasos (una pregunta por pantalla) con selección de razón de uso, cálculo IMC/BMR/TDEE/objetivo, dashboard con objetivo del día.
- **Fase 2 — Registro de comidas (núcleo, el "aha"):** integración Open Food Facts (búsqueda), modelos `Food`/`MealEntry`, tabla local + Django admin para curaduría, cálculo consumido/restante del día.
- **Fase 3 — Peso + ejercicio:** `WeightLog` + gráfica de tendencia, `ExerciseEntry` básico.
- **Fase 4 — Premium (fast-follow):** plan/recomendaciones por razón de uso, analítica avanzada, muro de pago (freemium).
- **Transversal:** instalabilidad PWA, push (Android primero), consentimiento/privacidad, disclaimers, escaneo de barcode.

---

## 5. Verificación (cómo probar de punta a punta)
- **Fórmulas de salud:** tests unitarios sobre las funciones puras (BMR/TDEE/objetivo) con casos conocidos (validar contra calculadoras de referencia).
- **Backend:** `docker compose up`, tests de DRF sobre endpoints de perfil, alimentos y registros; verificar que el admin permite crear/editar `Food` local.
- **Integración OFF:** probar búsqueda de un producto real y su cacheo en `Food`.
- **Flujo E2E (manual + luego automatizado):** registrarse → completar onboarding → ver objetivo calculado → buscar y registrar una comida → ver consumido/restante → registrar peso → ver tendencia.
- **PWA:** verificar instalación en Android (manifest + service worker) y carga offline básica del shell.

---

## Decisiones abiertas (a confirmar al aprobar)
1. **Login con Google en el MVP** (recomendado) vs. solo email/contraseña.
2. **Escaneo de barcode en el MVP** vs. fast-follow.
3. **Hosting** concreto (no bloquea el arranque).
4. **Nombre y marca** de la app: **Latido** (elegido; pendiente verificación formal de marca en SIC Colombia y dominio).
