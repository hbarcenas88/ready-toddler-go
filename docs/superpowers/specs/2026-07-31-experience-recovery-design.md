# Diseño de recuperación integral de experiencia

> **Actualización 2026-08-02:** la dirección Storybook de Stitch y la biblioteca fuente posterior fueron revisadas por la persona usuaria. El documento vigente para preparar la integración de esas piezas es [`2026-08-02-storybook-asset-integration-design.md`](2026-08-02-storybook-asset-integration-design.md); esta especificación conserva el alcance y las decisiones de recuperación originales.

**Estado:** alcance aprobado; dirección editorial en canvas sin ilustraciones finales. Implementación pendiente de aprobación visual compuesta.  
**Fecha:** 2026-08-01.

## Problema que resuelve

El producto acumuló mejoras puntuales de journeys y countdown sin una arquitectura de experiencia común. El resultado mezcla tarjetas, selector de visuales, placeholders, emoji y escenas narrativas; una familia puede no entender si está eligiendo una actividad, un modo de timer o una historia.

## Objetivo

Convertir Ready, Toddler, Go! en una experiencia infantil editorial y fluida en toda la aplicación. Un niño debe poder reconocer la actividad, el tiempo restante y el final sin necesitar leer. Un adulto debe poder configurar, pausar y proteger sin invadir la escena.

## Decisiones de producto cerradas

1. Actividades es el catálogo de rutinas completo, no un sinónimo de higiene.
2. El primer lote cubre: dientes, manos, vestirse, juguetes, comer, baño, calmarse y salir de casa.
3. El leoncito existente representa únicamente `Calmarse`.
4. Quick Countdown contiene solo `Viajes` y `Semáforo`.
5. `Círculo` se elimina y `Calma con león` deja de ser una opción de Countdown.
6. Toda actividad y viaje final usa ilustración coherente; emoji, placeholder y CSS decorativo dejan de ser arte de producto.
7. Los sonidos generados por osciladores actuales se consideran prototipo y se sustituyen por un pack aprobado, con origen/licencia documentados.

## Entregables de canvas

Antes de código, SuperDesign producirá:

1. reproducción de la UI actual como baseline técnico, sin embellecerla;
2. dos direcciones de experiencia para el flujo Inicio → Actividades → timer → final y Quick Countdown → Viaje/Semáforo → final;
3. mapa de cobertura de todas las pantallas administrativas y estados vacíos/recuperación;
4. ficha por escena que indique propósito, procedencia, zona segura y viewport;
5. revisión de la dirección elegida en 360, 390 y 430 px.

La primera comprobación de dirección usa sólo composición, tipografía, color, textura y controles; no genera imágenes de producción. La referencia de Stitch inspira un álbum ilustrado contemporáneo, de color rico y contraste editorial. No se copiarán sus personajes, assets, HTML o iconos. La persona usuaria aportará imágenes sólo después de aprobar la composición.

No se modificarán visuales de producto hasta que la persona usuaria apruebe una dirección compuesta.

## Olas posteriores

| Ola | Resultado visible | Restricción |
|---|---|---|
| Fundación | Shell, jerarquía, navegación y superficies congruentes en toda la app. | No publicar una mezcla visual vieja/nueva. |
| Actividades | Ocho escenas de actividad, tarjetas, timer y final; plantillas para nuevas rutinas. | No autoasignar emojis ni reciclar leoncito. |
| Countdown y Viajes | Solo Viajes/Semáforo; journeys con destino, escala y llegada exacta al cero. | No tapar escena ni anticipar llegada. |
| Audio y entrega | Pack final, accesibilidad, PWA/cache y validación real. | No afirmar aceptación sin teléfono. |

## Riesgos y límites

- El usuario puede crear actividades nuevas; requieren una familia visual elegible o una producción futura, no un icono de fallback.
- PWA, storage y timer son contratos existentes: toda mejora visual debe mantenerlos.
- Un diseño premium requiere revisión humana de pantalla compuesta; no se puede inferir desde rutas correctas o tests verdes.

## Aprobaciones necesarias

- Esta especificación fija el alcance y el orden.
- La próxima aprobación será una sola elección de dirección de canvas, no aprobaciones por asset.
- La última aprobación será la publicación de un candidato probado.
