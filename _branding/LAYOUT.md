# Latido: layout y componentes

## Retícula
- **Móvil primero.** Una sola columna de `max-w-2xl` (672 px) en el panel y de `max-w-xl` en las pantallas secundarias, centrada, con `px-4` de margen lateral.
- Espaciado vertical entre bloques del panel: `mt-6` (24 px). Dentro de una tarjeta, `p-4` o `p-5`, con `gap-2` o `gap-3` entre elementos.
- Fichas de métricas en una rejilla de 3 columnas (`grid-cols-3 gap-3`) incluso a 390 px. Si el contenido no cabe, se apila; no se recorta.
- El botón flotante (FAB) es fijo, `bottom-6 right-6`, de 56 px. Cualquier pantalla que lo muestre deja un `padding-bottom` de al menos 96 px, para que no tape contenido. En escritorio se alinea con la columna, no con el borde de la ventana.
- Objetivos táctiles de al menos 44 × 44 px. Las acciones destructivas van separadas del borde de la fila y tienen deshacer.

## Estructura de una pantalla
```
<header>   volver (icono) · h1 en Fraunces text-2xl · acciones de icono a la derecha
<main>     contenido
<footer?>  aviso «orientativas…» (solo en el panel)
```
Cada ruta tiene exactamente un `h1` y un `<main>`.

## Componentes existentes

| Componente | Dónde | Notas |
|---|---|---|
| Logo | `components/Logo.tsx` | Monograma del pulso y nombre |
| ThemeToggle | `components/ThemeToggle.tsx` | Botón de icono de 40 px, con `aria-label` que cambia |
| AuthShell, Field, SubmitButton | `features/auth/AuthShell.tsx` | Formularios de acceso con etiquetas asociadas |
| StepFrame, OptionCard, NumberField, UnitToggle, ContinueButton | `features/onboarding/OnboardingUI.tsx` | Una pregunta por pantalla, contador `n/total` y volver |
| Hero de objetivo (TargetCard) | `pages/DashboardPage.tsx` | Tarjeta verde con degradado, `shadow-plate` y la cifra principal en Fraunces |
| StatTile | `pages/DashboardPage.tsx` | Icono, cifra y etiqueta |
| HydrationCard | `features/tracking/HydrationCard.tsx` | Barra de progreso y botones − / + |
| PortionSheet | `features/nutrition/PortionSheet.tsx` | Hoja inferior; debe ser un `<dialog>` modal (paquete C) |
| WeightChart | `features/tracking/WeightChart.tsx` | SVG propio con `role="img"` |
| Row, Segmented, Select (ajustes) | `features/settings/SettingsUI.tsx` | Fila de etiqueta y control. **Cada control se asocia a su etiqueta con `id`/`htmlFor`** |

## Estados obligatorios en cada vista con datos
1. **Cargando:** esqueleto o spinner, con un límite.
2. **Error:** mensaje en tú y botón «Reintentar».
3. **Sin conexión:** aviso fijo. Lo ya cargado sigue visible.
4. **Vacío:** qué hacer, con la acción a un toque («Registra tu primera comida»).
5. **Éxito:** confirmación breve; en lo destructivo, con «Deshacer».

## Formularios
- Etiqueta visible y asociada; nunca el placeholder como única etiqueta.
- Validación en el cliente con los mismos rangos que el servidor (el servidor manda).
- Errores debajo del campo, en `terracotta` con icono y texto que diga cómo corregir.
- Teclado numérico (`inputMode="decimal"`) en cifras.
