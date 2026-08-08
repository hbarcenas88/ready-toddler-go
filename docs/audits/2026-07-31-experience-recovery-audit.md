# Auditoría de recuperación de experiencia — 2026-07-31

**Método:** lectura de contratos y source, recorrido visual publicado previo, inventario de assets y baseline automatizado.  
**Estado:** recuperación de diseño aprobada; código y assets de producto todavía sin cambios en esta rama.

## Hechos observados

| Área | Evidencia actual | Impacto para una familia usuaria |
|---|---|---|
| Actividades | Las ocho actividades iniciales declaran `assetId: "activity-placeholder"` y el render usa `activity.emoji`. | Las rutinas se ven intercambiables y no cuentan qué se hace. |
| Inicio | Home anida la cuenta rápida y favoritos en tarjetas genéricas. | La app se lee como panel de opciones, no como una experiencia infantil continua. |
| Quick Countdown | El render ofrece `Viaje`, `Calma con león`, `Semáforo` y `Círculo`. | Se mezcló una actividad de regulación con un modo de timer y se añadió un visual sin mundo narrativo. |
| Semáforo y círculo | Son spans decorativos CSS; el fallback de journey conserva bandera emoji. | El contenido final usa exactamente los sustitutos que el gate visual prohíbe. |
| Viajes | Solo algunas escenas son por capas; varios journeys siguen siendo fallback SVG/emoji. | La promesa de viaje premium no es consistente en todo el catálogo. |
| Audio | `tools/generate-journey-audio.mjs` sintetiza osciladores y tonos simples. | Los WAV funcionan técnicamente pero no son una identidad sonora final agradable. |
| Evidencia de dispositivo | La suite local pasó, pero no hay aceptación actual observada en teléfono para audio, PWA, upgrade u offline. | No se debe afirmar que la experiencia móvil final está validada. |

## Lo que sí se conserva

- Timer único derivado de timestamps y `runtime.progress`.
- Storage con namespace propio y las invariantes de `rtg:app:v1`/data version 2.
- Registry central de assets, perfiles de sonido y contratos de precache.
- Modo para mostrar, recuperación de timer y pruebas de regresión ya existentes.

## Prioridades de recuperación

1. Separar responsabilidades de Actividades, Quick Countdown y Viajes antes de dibujar nuevas tarjetas.
2. Establecer el lienzo, las zonas seguras y la jerarquía de toda la aplicación antes de sustituir assets individuales.
3. Producir como lote las ocho escenas de actividad y plantillas de expansión, con ficha de procedencia.
4. Corregir Viajes como sistema completo: escala, destino, contacto al cero y journeys restantes.
5. Reemplazar el audio prototipo únicamente tras aprobar una matriz de cues y sus fuentes/licencias.

## Límites de esta auditoría

- No inspecciona ni modifica datos del navegador de una persona usuaria.
- El remoto no pudo verificarse directamente por `SEC_E_NO_CREDENTIALS`; la rama de recuperación parte del worktree local que contiene el estado visual que se debe corregir.
- El baseline automatizado local es 88/88. Eso no sustituye inspección de composición ni validación humana en teléfono.

## Criterio para salir de recuperación

No bastará con que desaparezcan los emojis. La recuperación termina solo cuando cada pantalla tenga rol, arte y controles congruentes; las actividades actuales tengan escenas propias; Quick Countdown tenga solo Viajes y Semáforo; y la revisión en pantallas reales no encuentre superposiciones, miniaturas narrativas o recursos de relleno.
