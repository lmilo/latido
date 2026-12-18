# Diagnóstico de Latido (2026-12-17)

Revisión de punta a punta del estado real de la app: qué hace hoy, cómo está construida, qué tan bien está hecha y qué conviene mejorar. Se levantó en local (Django en 8140, Vite en 5184, Postgres en 5434) y se usó con Playwright en escritorio (1280 px) y en móvil (390 px) con cuentas ficticias (`@example.com`). Todos los datos de las capturas son inventados.

Commit evaluado: `d685997`. Herramientas: Django test runner, Vitest, axe-core 4.11 (WCAG 2.2 AA), Lighthouse 13 (móvil, red simulada), `manage.py check --deploy`, `npm audit`, `npm outdated`, el detector de impeccable y sondas a la API con `curl`.

## Índice

1. [Qué tiene](#1-qué-tiene)
2. [Cómo está construida](#2-cómo-está-construida)
3. [Calidad: hallazgos priorizados](#3-calidad-hallazgos-priorizados)
4. [Plan contra realidad](#4-plan-contra-realidad)
5. [Propuesta de mejora](#5-propuesta-de-mejora)

---

## 1. Qué tiene

Inventario de lo que la app hace hoy, probado en el navegador, no copiado del README.

| Función | Cómo se comporta hoy | Captura |
|---|---|---|
| Registro | Nombre, correo y contraseña (validadores de Django). Entra directo al onboarding con sesión abierta. No pide consentimiento ni enlaza una política de privacidad. | `01-registro`, `m02-login` |
| Onboarding | Una pregunta por pantalla, 13 pasos con «bajar de peso» y 11 con «mantener». Los pasos de opción única avanzan solos. El núcleo del cálculo se guarda al terminar «actividad»; agua, dieta, comidas, sueño y reloj son opcionales. Acaba en el panel, sin resumen del objetivo calculado. | `02`, `03`, `04`, `m01` |
| Panel | Solo muestra **hoy**: kcal restantes, macros consumidos contra objetivo, comidas del día, IMC, basal, gasto total, agua, progreso hacia la meta (bajar) o tarjeta de peso (mantener), actividad y hábitos. Aviso «orientativas, no reemplazan…» al pie. Botón flotante para registrar comida. | `05-panel-vacio`, `13-panel-con-registros`, `m03-panel` |
| Comida | Búsqueda con retardo: primero lo local (instantáneo) y luego Open Food Facts en una segunda petición (unos 4,5 s en la prueba). Hoja de porción en gramos con tipo de comida preseleccionado por la hora y kcal en vivo. Se puede borrar, no editar. | `06`, `07`, `08`, `09`, `m04`, `m08` |
| Ejercicio | 10 actividades con MET fijo; duración con botones ± y kcal estimadas con el peso del perfil. Las kcal quemadas **no** cambian el objetivo del día. | `10`, `m06` |
| Peso | Un registro por día, **solo para hoy** (no hay campo de fecha). Gráfica de tendencia SVG con línea de meta e historial con borrado. El peso del onboarding no entra al historial: la primera visita dice «Registra tu peso para ver tu tendencia». | `11-peso-inicial`, `12-peso-tendencia`, `m05` |
| Agua | Vasos de 250 ml con + y −, meta sugerida de 35 ml/kg o la que pongas. | `13`, `m03` |
| Ajustes | Todo el perfil editable (razón, meta, ritmo, datos físicos, unidad kg/lb, actividad, hábitos). La cuenta solo muestra el correo y «Cerrar sesión»: no hay cambio de contraseña, exportación ni borrado. | `14-ajustes`, `m07` |
| Tema | Claro y oscuro, aplicado antes del primer pintado. | — |
| PWA | Instalable (manifest y service worker de Workbox). Sin red, el shell carga y se queda en un spinner infinito. | `m09-offline` |
| Historial | No existe. No hay forma de ver ni registrar comidas, agua o ejercicio de otro día. | — |

Cifras verificadas a mano con el usuario de prueba (mujer, 34 años, 163 cm, 72 kg, moderada, 0,5 kg/semana): BMR 1408, TDEE 2182, objetivo 1632 kcal, IMC 27,1, macros 130 g / 177 g / 45 g, agua 2,5 L. Coinciden con las fórmulas.

Las capturas están en [`img/diagnostico/`](img/diagnostico/): `NN-*` a 1280 px y `mNN-*` a 390 px.

<p>
  <img src="img/diagnostico/m03-panel.webp" alt="Panel en móvil con comidas, agua y actividad" width="200">
  <img src="img/diagnostico/m08-porcion.webp" alt="Hoja de porción de una arepa" width="200">
  <img src="img/diagnostico/m05-peso.webp" alt="Peso con tendencia en móvil" width="200">
  <img src="img/diagnostico/m09-offline.webp" alt="Sin conexión: spinner infinito" width="200">
</p>
<p>
  <img src="img/diagnostico/13-panel-con-registros.webp" alt="Panel en escritorio" width="420">
  <img src="img/diagnostico/15-cache-otro-usuario.webp" alt="Panel de Carla mostrando datos de Ana tras cambiar de cuenta" width="420">
</p>

---

## 2. Cómo está construida

### 2.1 Mapa

```
backend/ (Django 5.2.20, DRF 3.18.3, SimpleJWT 5.5.1, ~1900 líneas)
  config/      settings por variables de entorno (django-environ), urls
  accounts/    User propio con email como identificador, registro, login, me
  profiles/    Profile 1:1 con User + health.py (fórmulas puras)
  nutrition/   Food (local u OFF) + MealEntry (copia los macros al registrar) + off.py
  tracking/    WeightLog (único por día), WaterLog, ExerciseEntry + MET
frontend/ (React 18.3, Vite 6.4, Tailwind 3.4, React Router 6.30, TanStack Query 5, zustand 5)
  src/pages/DashboardPage.tsx      panel
  src/features/{auth,onboarding,nutrition,tracking,settings,profile}
  src/lib/api.ts                    axios con refresco del token ante 401
  src/stores/auth.ts                sesión en zustand + persist (localStorage)
```

### 2.2 Modelos y relaciones

- `User` (email único) 1:1 `Profile`; 1:N `MealEntry`, `WeightLog`, `WaterLog`, `ExerciseEntry`, todos con `on_delete=CASCADE`.
- `MealEntry` N:1 `Food` con `PROTECT`. Guarda kcal y macros calculados al momento (`nutrition/models.py:84`), así que editar un alimento no reescribe el historial.
- `WeightLog` único por `(user, date)`; al crear, copia el último peso al perfil (`tracking/serializers.py:32`).
- Índices `(user, date)` en comidas, agua y ejercicio.

### 2.3 Endpoints

| Método | Ruta | Qué hace |
|---|---|---|
| POST | `/api/auth/register/` | Crea usuario y devuelve tokens |
| POST | `/api/auth/login/` | Tokens y usuario |
| POST | `/api/auth/refresh/` | Nuevo access (rota el refresh) |
| GET | `/api/auth/me/` | Usuario actual |
| GET, PATCH | `/api/profile/` | Perfil (lo crea vacío si no existe) con `metrics` calculadas |
| GET | `/api/foods/search/?q=&off=1` | Local y, con `off=1`, Open Food Facts cacheado en `Food` |
| GET, POST | `/api/meals/?date=` · DELETE `/api/meals/<id>/` | Comidas |
| GET, POST | `/api/weights/` · DELETE `/api/weights/<id>/` | Peso (sin paginar) |
| GET, POST | `/api/water/?date=` · DELETE `/api/water/<id>/` | Agua |
| GET, POST | `/api/exercises/?date=` · DELETE `/api/exercises/<id>/` | Ejercicio |
| GET | `/api/exercise-types/` | Catálogo de actividades |
| GET | `/api/health/` | Healthcheck |

No hay endpoints de cierre de sesión, cambio de contraseña, exportación, borrado de cuenta ni consentimiento. Todas las vistas de datos filtran por `request.user` (IDOR probado en la sesión anterior y vuelto a revisar en el código).

### 2.4 Autenticación

- JWT de SimpleJWT: access de 30 min y refresh de 7 días, con `ROTATE_REFRESH_TOKENS=True` y `BLACKLIST_AFTER_ROTATION=False` (`backend/config/settings.py:107-111`). Sin la app `token_blacklist`, un refresh robado sigue sirviendo hasta que vence aunque se rote.
- El frontend guarda access, refresh y usuario en `localStorage` bajo la clave `latido-auth` (`frontend/src/stores/auth.ts:42`).
- `frontend/src/lib/api.ts` añade el `Bearer` y, ante un 401, hace un único refresco compartido por las peticiones concurrentes y reintenta. Si el refresco falla, cierra la sesión.
- «Cerrar sesión» solo borra el estado local: no revoca nada en el servidor y no vacía la caché de TanStack Query (ver C1).

### 2.5 Estado en el cliente

- Datos del servidor en TanStack Query (`retry: 1`, sin refetch al enfocar). Claves sin el id del usuario: `['profile']`, `['meals', fecha]`, `['weights']`…
- zustand solo para la sesión. El tema va aparte en `localStorage.theme`.
- No hay estado de error en ninguna consulta: el panel muestra el spinner mientras `!profile` (`DashboardPage.tsx:56`), así que un fallo de red o del servidor lo deja cargando para siempre.

### 2.6 PWA

- `vite-plugin-pwa` 0.21 con `generateSW` y `registerType: 'autoUpdate'`. Precachea 8 entradas (384 KiB): HTML, JS, CSS e iconos. Las 6 fuentes `woff2` no están en el precache.
- No hay `runtimeCaching` para la API ni pantalla sin conexión. **Offline real: no.** El shell abre, pero el panel se queda en el spinner (`m09-offline`), y registrar algo sin red falla en silencio.
- El manifest dice `theme_color #16a34a` y `background_color #ffffff` (`frontend/vite.config.ts:16-17`), mientras que el HTML usa `#f6f4ec` y `#121815`. La pantalla de arranque sale blanca y la barra de estado verde, ninguna de las dos es la paleta de la app.

### 2.7 Cálculos

Todos en `backend/profiles/health.py` y `backend/tracking/activities.py`, como funciones puras.

| Cálculo | Fórmula | Test |
|---|---|---|
| Edad | años cumplidos a la fecha | sí (cumpleaños el día antes y el mismo día) |
| IMC | kg / m², 1 decimal; categorías OMS (18,5 / 25 / 30) | valor sí; los límites exactos 18,5, 25 y 30 no |
| BMR | Mifflin-St Jeor: 10·kg + 6,25·cm − 5·edad + 5 (H) o − 161 (M) | sí, H y M |
| TDEE | BMR × factor (1,2 / 1,375 / 1,55 / 1,725 / 1,9) | solo «moderado» |
| Objetivo | mantener = TDEE; bajar = TDEE − ritmo·7700/7, con piso en el BMR | sí, incluido el piso |
| Macros | proteína 1,8 g/kg (bajar) o 1,6 (mantener); grasa 25 % de kcal; resto carbohidratos, mínimo 0 | un caso; no el caso en que proteína y grasa superan el objetivo (los macros suman más kcal que el objetivo) |
| Agua | 35 ml/kg redondeado a 50 | sí |
| Ejercicio | MET × kg × horas; 70 kg si no hay perfil | sí |
| Kcal de comida | por 100 g × cantidad, con `Decimal` | sí |

Lo que falta en todos: **validación de entradas**. Ningún modelo ni serializer pone límites, y las fórmulas reciben lo que llegue (ver C2 e I4).

---

## 3. Calidad: hallazgos priorizados

Leyenda: **C** crítico (rompe, expone datos o bloquea), **I** importante (deuda que degrada de forma medible), **M** menor. «Verificado» significa reproducido en esta sesión.

### Críticos

**C1. Al cambiar de cuenta en el mismo dispositivo se ven los datos de salud de la anterior.** Verificado.
- Evidencia: «Cerrar sesión» (`frontend/src/features/settings/SettingsPage.tsx:261`) llama a `logout()` (`frontend/src/stores/auth.ts:39`), que limpia zustand pero no la caché de TanStack Query, cuyas claves no llevan el id del usuario. Con Ana logueada, cerré sesión y registré a Carla sin recargar: el panel de Carla mostró las comidas, el IMC, el basal y el peso de Ana hasta que llegó la respuesta del servidor (`15-cache-otro-usuario`, con la API retrasada 4 s para que se vea). Con la red normal dura unos 100 ms. Con red móvil lenta o sin red dura mucho más.
- Impacto: exposición de datos sensibles (Ley 1581, art. 5) en el caso más común de una PWA de salud: un teléfono compartido en la familia.
- Fix:
  ```ts
  // stores/auth.ts: un solo punto de salida
  logout: () => {
    queryClient.clear()              // exportar queryClient desde lib/queryClient.ts
    set({ access: null, refresh: null, user: null, isAuthenticated: false })
  }
  ```
  Además, `queryClient.clear()` en `setSession` cuando cambie `user.id`, y un test de Vitest que cierre sesión y verifique que la caché queda vacía.

**C2. Una altura de 0 deja la cuenta inservible.** Verificado.
- Evidencia: `PATCH /api/profile/` con `height_cm: 0` responde 500 (`ZeroDivisionError` en `backend/profiles/health.py:44`) y desde ese momento **todo** `GET /api/profile/` también responde 500, así que el panel queda en el spinner para siempre. La UI limita la altura a 100–250, pero el servidor acepta cualquier valor (`backend/profiles/models.py:45`).
- Impacto: cualquier cliente con un error (o un usuario curioso con la API) rompe su propia cuenta sin salida. Es el síntoma más grave de I4.
- Fix: validadores en el modelo y el serializer (`MinValueValidator(100)`, `MaxValueValidator(250)`), guarda en `compute_metrics` que devuelva `None` si los datos están fuera de rango, y una migración de datos que limpie valores imposibles.

**C3. Sin consentimiento, exportación ni borrado de cuenta para datos sensibles.** Verificado.
- Evidencia: el registro (`01-registro`) no pide autorización para tratar datos de salud ni enlaza una política. `DELETE /api/auth/me/` devuelve 405 y no hay otra ruta de borrado ni de exportación. Ajustes no ofrece ninguna de las dos (`14-ajustes`). El servidor acepta fechas de nacimiento de hace 8 años y del futuro (sonda `perfil 8 anios` → 200).
- Impacto: la Ley 1581 de 2012 trata los datos de salud como sensibles (art. 5). Su tratamiento exige autorización explícita e informada (art. 6), y los titulares tienen derecho a conocer, actualizar y suprimir sus datos (art. 8). Los datos de menores tienen un régimen propio (art. 7). Hoy la app no podría salir a producción en Colombia. El README ya lo reconoce como pendiente.
- Fix:
  - Casilla obligatoria de autorización en el registro, con la versión de la política y la fecha guardadas en un modelo `Consent`.
  - `GET /api/me/export/` (JSON con perfil y registros).
  - `DELETE /api/auth/me/` con confirmación por contraseña (CASCADE ya borra todo lo del usuario).
  - Edad mínima de 18 años validada en el servidor.
  - Página de privacidad.

### Importantes

**I1. Login sin límite de intentos.** Verificado: 30 intentos fallidos seguidos contra la misma cuenta dieron 30 × 401 y el siguiente con la clave correcta entró. No hay `DEFAULT_THROTTLE_CLASSES` en `backend/config/settings.py:97`. Fix: `ScopedRateThrottle` en login, registro y refresh (por ejemplo `login: 5/min`, `register: 10/h`), más un `AnonRateThrottle` general. Con varios workers, la caché debe ser compartida (Redis o base de datos), no la de memoria local.

**I2. JWT en `localStorage` sin revocación.** `frontend/src/stores/auth.ts:42` y `settings.py:111`. Cualquier XSS lee el refresh, que dura 7 días y no se puede revocar: no hay `token_blacklist` ni endpoint de logout (`POST /api/auth/logout/` → 404). Fix por etapas: (1) activar `rest_framework_simplejwt.token_blacklist`, `BLACKLIST_AFTER_ROTATION=True` y un logout que ponga el refresh en la lista negra; (2) mover el refresh a una cookie `HttpOnly; Secure; SameSite=Strict` con ruta `/api/auth/refresh/` y dejar el access solo en memoria. Ese segundo paso requiere CSRF en el refresh y que front y API compartan sitio.

**I3. Borrar el último peso deja el perfil con el valor borrado.** Verificado: con registros de 70 kg (10-dic) y 99 kg (17-dic), al borrar el de 99 el perfil siguió en 99 y las métricas también. `WeightLogDestroyView` (`backend/tracking/views.py:21`) no llama a `_sync_profile_weight`. Es justo el caso de quien corrige un error de digitación. Fix: `perform_destroy` que borre y resincronice, más un test.

**I4. La API no valida rangos en ningún dato de salud.** Verificado con sondas, todas aceptadas: peso de 0 kg y de 3 kg, ritmo de 9,99 kg/semana con meta de 2 kg, 900 000 000 ml de agua, 100 000 min de carrera (980 000 kcal), cantidad de comida de −500 g (resta calorías), fecha del año 1. Además, `?date=hola` en comidas, agua o ejercicio responde 500 (`nutrition/views.py:39`, `tracking/views.py:35,53`). Fix: validadores por campo (peso 20–400 kg, altura 100–250 cm, ritmo ≤ 1 kg/semana, cantidad 1–5000 g, agua 1–5000 ml por registro, duración 1–600 min, fecha entre hoy − 2 años y hoy) y parseo de `date` con `DateField().to_python` que devuelva 400. Son los «límites» que pide la base de tests.

**I5. Sin estados de error ni modo sin conexión.** `DashboardPage.tsx:56` y las demás pantallas no leen `isError`. Las mutaciones de borrar comida, ejercicio, agua o peso no tienen `onError`: si fallan, no pasa nada visible. Sin red, spinner infinito (`m09-offline`). Fix: un componente `QueryState` (cargando / error con «Reintentar» / vacío), `onError` con aviso, `networkMode: 'offlineFirst'` y un aviso «sin conexión» que lea `navigator.onLine`. La cola offline de escrituras (Workbox Background Sync) es aparte y más grande.

**I6. Accesibilidad: 7 tipos de violación WCAG AA (axe) y una hoja que no es diálogo.**
- Campos sin nombre accesible: fecha de nacimiento en el onboarding y peso de hoy en `/peso` (1 cada uno); en Ajustes 5 `input` y 7 `select`, porque la etiqueta visible no está asociada con `htmlFor`/`id` (`label`, `select-name`, impacto crítico según axe).
- Contraste insuficiente: «+ Vaso (250 ml)» con 4,02:1 (`#0284c7` sobre `#fffdf7`) y el segmento activo de Ajustes con 3,95:1 (blanco sobre `#1f9257`). AA pide 4,5:1.
- La hoja de porción (`frontend/src/features/nutrition/PortionSheet.tsx:35`) no tiene `role="dialog"` ni `aria-modal`, no mueve el foco al abrir, no lo atrapa y no cierra con Escape (verificado con teclado).
- No hay `<main>` ni `h1` en el panel. Lighthouse pide `landmark-one-main` en todas las pantallas.
- Lo que está bien: foco visible en todos los controles recorridos, `aria-label` en los botones de icono y `prefers-reduced-motion` respetado (`index.css:132`).
- Fix: asociar etiquetas, oscurecer `--c-brand` a ~`#17804b` para el texto blanco y el azul del agua a ~`#0369a1`, convertir la hoja en un `<dialog>` nativo (`showModal()` da foco, trampa y Escape) y envolver las rutas en `<main>`.

**I7. Dependencias con avisos de seguridad que exigen major.** `npm audit`: 9 avisos (2 críticos, 1 alto, 6 moderados).
- `react-router` < 7.18.3 tiene un ReDoS en `matchPath` (alto) y dos redirecciones abiertas. Ninguna versión 6.x lo corrige. El riesgo práctico es bajo (SPA sin SSR; `from` viene del `state` de la navegación, no de la URL), pero solo se cierra migrando a la 7.
- `vitest` 3 arrastra `tinypool` con RCE por contaminación de prototipo (crítico, solo en desarrollo y CI).
- `workbox-build` vía `vite-plugin-pwa` 0.21 (moderado, solo en build).
- Dependabot está limitado a minor y patch (`d685997`), así que no las va a proponer solo.

**I8. Datos de Open Food Facts con duplicados y ruido.** Buscar «yogurt alpina» devuelve 4 veces «Yogurt Griego · Alpina · 77 kcal», y «arepa» trae «Arepas · Petroleum Products Distributor» (`07`, `08`). Se cachea todo lo que llega (`nutrition/off.py:96`) y lo cacheado aparece después en la búsqueda local junto a lo curado. Fix: deduplicar por `(nombre normalizado, marca, kcal)`, descartar productos sin macros completos y ordenar lo curado primero de forma visible (ya hay `is_curated`).

**I9. El peso del onboarding no inicia el historial y no hay historial de nada más.** `/peso` dice «Registra tu peso para ver tu tendencia» justo después del onboarding (`11-peso-inicial`): el peso que diste no es un `WeightLog`. Comidas, agua y ejercicio solo existen para hoy; el plan promete «historial completo» gratis (`docs/plan.md` §2.4). Fix: crear el `WeightLog` del día al guardar el núcleo del onboarding, y un selector de día en el panel, que ya admite `?date=`.

**I10. UX: la tesis del producto no llega al panel y el ciclo diario es lento.** Crítica con las skills `auditoria-externa` (heurísticas de Nielsen, WCAG 2.2) e `impeccable critique`: revisión de diseño en un subagente aislado, más el detector determinista. Sin cambios aplicados.
- **Puntaje de Nielsen: 20/40** («aceptable», en el límite con «pobre»). Lo más bajo: flexibilidad y eficiencia (1) y recuperación de errores (1). Lo más alto: reconocer antes que recordar (3) y estética minimalista (3).
- **Especificidad:** la piel tiene autor (crema, verde bosque, cifras en Fraunces, grano), pero el esqueleto es el de cualquier contador de calorías: cuenta regresiva de kcal, 3 fichas de macros, lista de comidas, agua. El detector marca Fraunces como fuente sobreusada (`index.css:73`, 1 hallazgo, el único).
- **Tesis sin aplicar:** el plan dice que «mantener» oculta el peso y el número (`plan-latido.md` §3, P1). Hoy ese usuario ve «1.385 kcal restantes» en grande, «Sobrepeso» todos los días en la ficha de IMC (`DashboardPage.tsx:106`) y, si se pasa, «kcal de más» (`DashboardPage.tsx:172`): justo la culpa que el pilar P4 promete evitar. «Vas bien, un paso a la vez» (`:277`) aparece desde el primer día, sin datos que lo respalden.
- **Ciclo diario:**
  - Sin recientes, favoritos, «copiar ayer» ni registro rápido de kcal: hay que reescribir «arepa» cada día.
  - Al agregar, vuelve al panel sin confirmación.
  - Los borrados (comida, actividad, peso) son inmediatos y sin deshacer, con papeleras de 32 px pegadas a cada fila.
  - La porción se pide en gramos; nadie pesa una arepa.
- **No se sabe si el ejercicio suma.** Las 126 kcal de «Caminar» no cambian el objetivo, y nada lo explica.
- **Móvil:** el botón flotante tapa la ficha «Gasto total» (`m03-panel`) y, con `pb-16`, también el aviso del pie. En escritorio flota a ~270 px de la columna de 640 px (`13`).
- **Detalles:**
  - Los chips de hábitos parecen botones, pero no lo son.
  - La insignia «Latino» usa un icono de destellos, que hoy se lee como «IA».
  - El contador del onboarding salta de «1/11» a «2/13» al elegir «bajar».
  - El login dice «Bienvenido de vuelta» (masculino) y no tiene «¿Olvidaste tu contraseña?».
  - El gradiente del hero está escrito en hex fijo, fuera de los tokens.
- **Lo que funciona:**
  - Registrar una comida son 3 toques (buscar, tocar, agregar), con el tipo de comida elegido por la hora y las kcal en vivo.
  - Lo curado sale primero.
  - El copy en tú es cálido y los estados vacíos dicen qué hacer.
  - Los tokens de color, claro y oscuro, están bien organizados (`index.css:6-40`).
- **Fix:** se reparte entre los paquetes B, C y D de la sección 5.

### Menores

- **M1. Formato numérico mixto.** «1.385 kcal» usa el separador de miles de es-CO, pero «1412», «2188», «27.2», «0.8/2.5 L» y «72.4 kg» usan punto decimal, y Ajustes dice «0,25 kg» (`m03-panel`, `m07-ajustes`). Fix: un `formatNumber` con `Intl.NumberFormat('es-CO')` en todas las cifras.
- **M2. Manifest y `theme-color` no coinciden** (ver 2.6). Fix: `theme_color` y `background_color` iguales a `--c-bg`.
- **M3. `todayLocal` duplicado** en `lib/date.ts` y `features/nutrition/api.ts:7`; el panel importa el de nutrición.
- **M4. Botones «Eliminar» sin contexto** en ejercicio (`TodayActivity.tsx:60`) y en el historial de peso. En comidas sí dicen qué borran.
- **M5. `SECRET_KEY` con valor por defecto inseguro** (`settings.py:15`) y `check --deploy` con 4 avisos (HSTS, SSL redirect, cookies `Secure`). Hoy no hay despliegue, pero conviene fallar al arrancar si `DEBUG=False` y falta la clave.
- **M6. Registro revela si un correo existe** («Ya existe un/a usuario con este/a correo electrónico.»). Es habitual y su arreglo cuesta fricción (verificación por correo), así que basta con anotarlo.
- **M7. Un solo bundle de 361 KB (112 KB gzip)** sin división por rutas. Lighthouse móvil igual da 97–100, así que no urge: `React.lazy` en onboarding y ajustes cuando crezca.
- **M8. `.env` locales desfasados.** El `frontend/.env` de esta máquina apuntaba a `:8000` y el CORS del `.env` raíz a `:5173`, así que el registro fallaba con «No pudimos conectar». Las plantillas sí están bien: hay que recrear los `.env` desde `.env.example`.

### Rendimiento (Lighthouse 13, móvil, build de producción)

| Pantalla | Rendimiento | Accesibilidad | Buenas prácticas | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| Primera carga (`/login` → panel con sesión) | 97 | 93 | 100 | 82 | 2,6 s | 0 ms | 0,001 |
| Panel, con service worker | 100 | 93 | 100 | 82 | 0,7 s | 60 ms | 0,001 |
| Peso | 99 | 92 | 100 | 82 | 0,6 s | 30 ms | 0,069 |

Lo que resta puntos: CSS de fuentes que bloquea el render (~300 ms), falta de `<main>`, contraste, `meta description` y `robots.txt` (el servidor de vista previa devuelve el HTML de la SPA). El rendimiento no es un problema hoy.

### Deuda de dependencias (majors pendientes)

| Paquete | Hoy → última | Qué rompe | Costo |
|---|---|---|---|
| React + react-dom | 18.3 → 19.3 | Tipos de `@types/react` 19 (`useRef` exige argumento, `JSX` global). El código no usa `forwardRef`, `defaultProps` ni `propTypes` (0 apariciones). TanStack Query 5, zustand 5, lucide y Testing Library 16 ya son compatibles. | S |
| React Router | 6.30 → 7.18 | Los flags `v7_startTransition` y `v7_relativeSplatPath` ya están activos (`main.tsx`), así que es casi directo; el paquete pasa a `react-router` (el viejo sigue reexportando). Cierra los avisos de I7. | S |
| Tailwind | 3.4 → 4.3 | La configuración pasa de `tailwind.config.js` a `@theme` en CSS (el patrón `rgb(var(--c-x) / <alpha-value>)` se reescribe); PostCSS cambia a `@tailwindcss/postcss` o `@tailwindcss/vite`; renombres: `outline-none` → `outline-hidden` (8 usos), `shadow-sm` → `shadow-xs` (1), `rounded` → `rounded-sm` (1), y `ring` pasa de 3 px a 1 px. Necesita Safari 16.4+ o Chrome 111+, que puede dejar fuera Android viejos (relevante en LATAM). Hay herramienta oficial (`npx @tailwindcss/upgrade`, Node 20+). | M |
| vite-plugin-pwa | 0.21 → 2.0 (la 1.x es el paso intermedio) | La 2.0 pide Node ≥ 20.19 (CI usa 22) y declara `workbox-build`/`workbox-window` 7.4 como peer. Las opciones que usa Latido no cambian. Cierra el aviso de `workbox-build`. | S |
| Vitest | 3.2 → 5.1 | Solo desarrollo. Cierra los 2 críticos de `tinypool`. | S |
| Vite | 6.4 → 8.4 | Fuera del brief. Va después de Tailwind 4 y del plugin PWA. | M |

### Tests

| Zona | Cubierto | No cubierto |
|---|---|---|
| Fórmulas (`health.py`, MET) | 13 tests con valores calculados a mano | Límites del IMC (18,5 / 25 / 30), los 5 factores de actividad, macros cuando proteína y grasa superan el objetivo, BMR de edades extremas, entradas imposibles (0, negativas) |
| API | Registro, login, me, perfil, CRUD de cada registro, aislamiento entre usuarios (45 en total) | Validación de rangos (no la hay), `?date=` inválido, borrado de peso con resincronización, límite de intentos |
| Frontend | 5 tests (rutas protegidas, login correcto y fallido, registro) | Panel, onboarding, unidades kg/lb (`lib/units.ts`), refresco del token, cierre de sesión y caché, hoja de porción |
| E2E | Ninguno en el repo; los recorridos de Playwright son manuales | Flujo registro → onboarding → comida → peso |

---

## 4. Plan contra realidad

`docs/plan-latido.md` §0 (lo que se da por construido) y §4 (roadmap).

| Promesa | Dónde | Realidad hoy |
|---|---|---|
| Auth email + contraseña (JWT) | §0 ✅ | Sí. Sin límite de intentos, logout en el servidor ni borrado de cuenta. |
| Onboarding por razón de uso (bajar / mantener) | §0 ✅ | Sí, 2 razones. «Mantener» solo cambia las kcal, el chip y una tarjeta: el IMC, las kcal y el peso se siguen mostrando (`DashboardPage.tsx`). |
| Métricas IMC / BMR / TDEE / objetivo / macros | §0 ✅ | Sí, estáticas y con tests; sin validación de entradas (C2, I4). |
| Comidas (OFF + curaduría local + admin) | §0 ✅ | Sí. OFF con duplicados (I8); solo el día de hoy; no se puede editar una comida. |
| Peso con tendencia · Ejercicio (MET) · Hidratación | §0 ✅ | Sí. El peso solo se registra para hoy; el peso inicial no entra al historial (I9); borrar no resincroniza (I3). |
| Ajustes (perfil, kg/lb, hábitos) | §0 ✅ | Sí. La cuenta no tiene contraseña, exportación ni borrado. |
| PWA + rebrand a Latido | §0 ✅ | Instalable y con nombre Latido; sin modo sin conexión; colores del manifest desalineados. |
| Fase 4: racha + recordatorios | §4 | No existe. No hay modelo de eventos ni de racha. |
| Fase 4: instrumentar activación | §4 | No existe. No hay analítica. |
| Fase 4: home por razón de uso («mantener» oculta peso y número) | §4 | No existe (ver la fila de onboarding). |
| Fase 4: feedback anti-culpa | §4 | Parcial: el copy es amable («Vas bien, un paso a la vez»), pero el IMC sale con la etiqueta «Sobrepeso» sin contexto. |
| Fase 4: razones «salud general» y «deportivo» | §4 | No existen (`Goal` tiene 2 valores). |
| Fase 5: IA de registro | §4 | No existe (fuera de alcance sin pedido de Camilo). |
| Fase 6: TDEE adaptativo, proteína de primera clase | §4 | No existe; la proteína se calcula, pero no tiene protagonismo. |
| Fase 7: coach, micro-lecciones, freemium | §4 | No existe (fuera de alcance). |
| Fase 8: curaduría a escala, modo familiar | §4 | No existe. |
| Transversal: offline del shell y push | §4 | El shell se precachea, pero la app no funciona sin red; no hay push. |
| Transversal: consentimiento y Ley 1581 | §4 | No existe (C3). |
| Transversal: analítica de activación y retención | §4 | No existe. |

---

## 5. Propuesta de mejora

Ordenada por impacto sobre esfuerzo. A–E no incluyen IA ni pagos; F se agregó en el checkpoint, a pedido de Camilo.

| # | Paquete | Cierra | Tamaño |
|---|---|---|---|
| A | Base: seguridad, Ley 1581 y tests de cálculos | C1, C2, C3, I1, I2 (etapa 1), I3, I4, M5 | L |
| B | Dependencias con avisos | I7 y la tabla de majors | S (sin Tailwind) / M (con Tailwind) |
| C | Resiliencia y accesibilidad | I5, I6, M1, M2, M4, parte de I10 | M |
| D | Producto, Fase 4: racha y modo «mantener» | I9, parte de I10, §4 Fase 4 | M |
| E | Registro diario rápido | I8, parte de I10 | M |
| F | Foto → kcal y micro plan (agregado en el checkpoint) | §4 Fase 4 (IA), §8.2 | L |

### A. Base: seguridad, Ley 1581 y tests de cálculos (L)
- **Objetivo:** que un dato de salud no se filtre, no se corrompa y se pueda borrar.
- **Alcance:**
  1. `queryClient.clear()` al cerrar sesión y al cambiar de usuario (C1).
  2. Validadores de rango en modelos y serializers, más una migración de datos que limpie valores imposibles; `?date=` inválido devuelve 400 (C2, I4).
  3. Resincronizar el perfil al borrar un peso (I3).
  4. Límite de intentos en login, registro y refresh (I1).
  5. `token_blacklist`, rotación con lista negra y `POST /api/auth/logout/` (I2, etapa 1; la cookie `HttpOnly` queda para cuando haya despliegue).
  6. Ley 1581:
     - Autorización explícita en el registro, con el modelo `Consent` (versión y fecha).
     - Página de política de privacidad (borrador para que la revise un abogado; Latido no da asesoría legal).
     - Exportar en JSON.
     - Borrar la cuenta con confirmación por contraseña.
     - Edad mínima de 18 años.
  7. Tests de cálculos: límites del IMC, los 5 factores de actividad, macros cuando proteína y grasa superan el objetivo, edades extremas, entradas imposibles rechazadas.
  8. `SECRET_KEY` obligatoria con `DEBUG=False` (M5).
- **Riesgos:**
  - Cuentas locales con datos fuera de rango: la migración de datos debe ser reversible.
  - El texto legal es un borrador, no asesoría.
  - El borrado es irreversible: exige contraseña y confirmación.
- **Cómo se verifica:**
  - Tests nuevos en backend (cada sonda de este diagnóstico pasa a ser un test que espera 400) y en Vitest (cierre de sesión con caché vacía).
  - Repetir el recorrido de `15-cache-otro-usuario` sin fuga.
  - 6 intentos de login → 429.
  - Exportar y borrar una cuenta de prueba en el navegador.

### B. Dependencias con avisos (S o M)
- **Objetivo:** `npm audit` en 0 y el stack al día.
- **Alcance, un commit por major, con build, tests y recorrido completo después de cada uno:**
  1. React Router 7 (cierra el aviso alto).
  2. Vitest 5 (cierra los 2 críticos).
  3. vite-plugin-pwa 1.x y luego 2.0.
  4. React 19.
  5. Opcional, Tailwind 4 con `@tailwindcss/upgrade`.
  6. Quitar el límite de Dependabot a minor y patch, o dejar una regla aparte para majors de seguridad.
- **Riesgos:**
  - Tailwind 4 sube el navegador mínimo (Safari 16.4 / Chrome 111) y cambia el ancho de `ring`, así que hay que revisar todas las pantallas.
  - Lo demás es de bajo riesgo.
- **Cómo se verifica:** `npm audit` sin avisos, los tests en verde, Lighthouse y axe sin retroceder, y el recorrido en escritorio y 390 px con 0 errores de consola.

### C. Resiliencia y accesibilidad (M)
- **Objetivo:** que la app nunca se quede muda, nunca quede en un spinner eterno y cumpla AA.
- **Alcance:**
  1. Estados de cargando, error con «Reintentar» y sin conexión en todas las consultas; `onError` con aviso en las mutaciones.
  2. Aviso de deshacer en los borrados.
  3. Etiquetas asociadas en Ajustes, onboarding y peso.
  4. Contraste: `--c-brand` para texto blanco y el azul del agua.
  5. La hoja de porción como `<dialog>`.
  6. `<main>` y `h1` en el panel.
  7. Botones «Eliminar …» con contexto.
  8. Formato numérico es-CO en todas las cifras.
  9. Colores del manifest.
  10. El botón flotante sin tapar contenido.
- **Riesgos:** toca UI, así que antes hace falta `_branding/`. Este paquete conserva la identidad actual; no la rediseña.
- **Cómo se verifica:**
  - axe con 0 violaciones en las 9 pantallas.
  - Lighthouse de accesibilidad ≥ 98.
  - Recorrido con teclado, incluida la hoja.
  - Prueba sin red con mensaje en vez de spinner.
  - Capturas nuevas del README.

### D. Producto, Fase 4: racha y modo «mantener» (M)
- **Objetivo:** activar el diferencial número 1 del plan (§9) con lo que ya existe.
- **Alcance:**
  1. Racha de días con al menos un registro (comida, agua, peso o ejercicio), calculada en el servidor desde los registros que ya hay, sin modelo nuevo de eventos al principio; se muestra en el panel.
  2. Inicio por razón de uso, como configuración declarativa (`plan-latido.md` §5):
     - «Mantener» oculta kcal, IMC y peso y muestra racha, consistencia y variedad.
     - «Bajar» conserva el objetivo, con texto neutro al pasarse («hoy llevas X», no «de más»).
  3. El peso del onboarding entra al historial (I9).
  4. Selector de día para ver y registrar días pasados.
- **Riesgos:**
  - Definir qué cuenta para la racha. Ver §8.1 y §8.3.
  - Ocultar datos no debe borrar nada: es solo presentación.
- **Cómo se verifica:**
  - Tests de la racha (días seguidos, corte, zona horaria America/Bogota).
  - Test de que «mantener» no recibe ni pinta kcal ni peso.
  - Recorrido con un usuario de cada razón en escritorio y 390 px.

### E. Registro diario rápido (M)
- **Objetivo:** bajar la fricción del uso diario, el predictor de abandono (`plan-latido.md` §6).
- **Alcance:**
  1. Recientes y frecuentes al abrir la búsqueda.
  2. «Copiar comidas de ayer».
  3. Confirmación al agregar, con deshacer.
  4. Medidas caseras en los alimentos curados (`1 arepa mediana = 80 g`), con un campo nuevo en `Food`.
  5. Deduplicar y filtrar Open Food Facts y marcar la fuente (I8).
  6. Editar la cantidad de una comida ya registrada.
- **Riesgos:** las medidas caseras exigen curaduría de datos; se empieza por los alimentos semilla.
- **Cómo se verifica:**
  - Registrar la misma comida que ayer en ≤ 2 toques.
  - Búsqueda de «yogurt alpina» sin duplicados.
  - Tests del endpoint de recientes y de la deduplicación.

### F. Foto de la comida → kcal, y micro plan (L)
Agregado en el checkpoint del 2026-12-17, a pedido de Camilo.
- **Objetivo:** que registrar una comida cueste una foto, y que la persona sepa cuántas kcal comer al día para llegar a su peso meta.
- **Alcance:**
  1. Foto → sugerencia. Gemini en su capa gratuita, detrás de una interfaz `AIProvider` para poder cambiar de proveedor. La IA identifica platos y porciones; cada uno se ancla a la base local u Open Food Facts y muestra un rango de kcal. La persona ajusta y confirma antes de guardar. La foto no se guarda.
  2. Micro plan, sin IA: kcal diarias en rango, fecha estimada para llegar a la meta, reparto por comida y avance semanal.
  3. Deporte: el nivel de actividad describe el día sin entrenar. El objetivo del día suma una parte de las kcal de ejercicio registradas (por defecto la mitad), mostrada aparte, para no contarlas dos veces.
  4. Nueva versión de la política: la autorización debe cubrir el envío de fotos al proveedor de IA.
- **Riesgos:**
  - La capa gratuita de Gemini puede usar los datos para mejorar el modelo; hay que confirmarlo y decirlo en la política.
  - Las estimaciones por foto tienen error alto, por eso se muestran como rango y la persona confirma.
  - La clave `GEMINI_API_KEY` la pone Camilo en `.env`.
- **Cómo se verifica:** tests del cálculo del plan (casos conocidos y límites), del ajuste por deporte y del flujo con un `AIProvider` falso; recorrido en el navegador con una foto real.

**Orden decidido en el checkpoint: A → F → B → C.** D y E quedan para otra sesión.

**Orden sugerido originalmente: A → B → C → D → E.** A cierra lo que hoy impide producción. B es barato y cierra avisos. C hace que lo que existe no falle en silencio. D y E son producto y rinden más sobre una base estable. D puede ir antes que C si se prefiere mostrar avance de producto, pero la fuga C1 va primero en cualquier orden.
