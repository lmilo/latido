# Latido: tokens

Fuente: `frontend/src/index.css` (variables RGB por canal) y `frontend/tailwind.config.js` (nombres de Tailwind). Si cambias un valor aquí, cámbialo también allá.

## Color

| Token (Tailwind) | Variable | Claro | Oscuro | Uso |
|---|---|---|---|---|
| `bg` | `--c-bg` | `#f6f4ec` crema cálido | `#121815` verde carbón | Fondo de la app |
| `surface` | `--c-surface` | `#fffdf7` | `#1b2420` | Tarjetas, hojas |
| `surface-2` | `--c-surface-2` | `#eeeadd` | `#26312b` | Campos, segmentos inactivos |
| `ink` | `--c-ink` | `#1f2a22` verde tinta | `#eceae0` | Texto principal |
| `muted` | `--c-muted` | `#55655a` | `#9da99e` | Texto secundario |
| `line` | `--c-border` | `#e2dbca` | `#2e3a33` | Bordes y divisores |
| `brand` | `--c-brand` | `#1f9257` verde bosque | `#56ce8a` menta | Rellenos, iconos, progreso |
| `brand-strong` | `--c-brand-strong` | `#15703f` | `#56ce8a` | Texto de marca y botón primario |
| `brand-soft` | `--c-brand-soft` | `#e0eee3` | `#1e3328` | Chips y fondos suaves |
| `on-brand` | `--c-on-brand` | `#ffffff` | `#0e1512` | Texto sobre `brand` o `brand-strong` |
| `terracotta` | `--c-terracotta` | `#c4694a` | `#e08a6b` | Proteína y acciones de salida |
| `olive` | `--c-olive` | `#7e8b4f` | `#a6b374` | Grasa |
| `honey` | `--c-honey` | `#d6963c` | `#e2aa5a` | Carbohidratos |
| `danger` | `--c-danger` | `#a4472b` | `#e08a6b` | Acciones destructivas (borrar cuenta) |
| `on-danger` | `--c-on-danger` | `#ffffff` | `#0e1512` | Texto sobre `danger` |

El agua usa hoy `sky-500` y `sky-600` de Tailwind, fuera de la paleta. En el paquete C pasa a un token `water` propio.

### Contraste medido (WCAG 2.2 AA: 4,5:1 para texto normal, 3:1 para texto grande e iconos)

| Par | Ratio | Veredicto |
|---|---|---|
| `ink` / `bg` | 13,5 | Texto OK |
| `muted` / `surface` | 6,08 | Texto OK |
| blanco / `brand-strong` | 6,14 | Texto OK |
| blanco / `brand` | 3,96 | **Solo texto grande o iconos.** Para texto normal sobre verde, usa `brand-strong` |
| `brand` / `surface` | 3,89 | **Solo iconos o texto ≥ 18,66 px en negrita.** Para texto de marca, usa `brand-strong` (6,03) |
| `terracotta` / `surface` | 3,78 | **Solo iconos o texto grande** |
| `sky-600` / `surface` | 4,03 | No pasa como texto. Usa `#0369a1` (5,83) |
| `on-brand` / `brand` (oscuro) | 9,33 | OK |
| `on-danger` / `danger` | 5,97 (claro) · 7,07 (oscuro) | Texto OK |
| `danger` / `surface` | 5,87 (claro) · 6,07 (oscuro) | Texto OK |

## Tipografía

| Rol | Familia | Notas |
|---|---|---|
| Cifras y títulos (`.display`, `font-display`) | Fraunces Variable | `opsz 40`, `SOFT 40`, `wght 500`, tracking −0,015em |
| Texto e interfaz (`font-sans`) | Hanken Grotesk Variable | `ss01` activo en `body` |

Escala en uso: `text-xs` (12) · `text-sm` (14, el más usado) · `text-base` (16) · `text-lg` (18) · `text-2xl` (24, h1 de pantalla) · `text-4xl`/`text-6xl` (cifras protagonistas).

Formato de números: siempre `Intl.NumberFormat('es-CO')`, es decir coma decimal y punto de miles: «1.632 kcal», «72,4 kg», «2,5 L».

## Forma, sombra y movimiento

- **Radios:** `rounded-full` en botones de icono, chips y FAB; `rounded-2xl` y `rounded-3xl` en tarjetas y campos; `rounded-4xl` (2rem) en el hero.
- **Sombras:** `shadow-soft` (tarjetas), `shadow-lift` (elementos flotantes), `shadow-plate` (hero verde).
- **Textura:** grano SVG fijo, con opacidad 0,035 en claro y 0,05 en oscuro.
- **Curva de movimiento:** `ease-out-expo` = `cubic-bezier(0.16, 1, 0.3, 1)`.
- **Animaciones:** `animate-step` (0,32 s, paso del onboarding), `animate-rise` (0,4 s, listas), `animate-fade` (0,2 s), `animate-sheet` (0,32 s, hoja inferior).
- **Movimiento reducido:** con `prefers-reduced-motion: reduce` se apagan todas las animaciones. Es obligatorio en toda animación nueva.
