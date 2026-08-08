# Integración de biblioteca visual Storybook

**Estado:** dirección y biblioteca fuente aprobadas; integración de producto pendiente.
**Fecha:** 2026-08-02.
**Propósito:** convertir los exports aprobados de Stitch en una sola biblioteca de producción sin volver a inventar arte durante la implementación.

## Resultado que se busca

La aplicación final reproducirá fielmente el mundo editorial aprobado pantalla por pantalla: escenarios infantiles de gouache, color con profundidad, lienzo continuo y controles que pertenecen a cada escena. Los exports de Stitch son la fuente visual de referencia; no son código de producto ni se copian directamente como HTML, CDN o temporizador simulado.

## Alcance de esta decisión

- Cerrar la biblioteca fuente para las ocho Actividades y los seis Viajes ya exportados.
- Registrar qué export es utilizable, qué pieza queda excluida y cuál es el asset canónico de `Calmarse`.
- Definir la transición de calma sin intercambiar leoncitos visualmente distintos.
- Preparar la siguiente ola de integración sin modificar aún código, storage, timer, service worker, versión o assets runtime.

No se importa todavía ningún PNG a `assets/`, no se modifica UI y no hay bump de versión/cache en este paso documental.

## Inventario aprobado de fuente

| Área | Fuente Stitch | Uso futuro aprobado | Observaciones |
|---|---|---|---|
| Inicio, índice de Actividades y Cuenta Rápida | `stitch_ready_toddler_go_storybook_pantalla_inicial`, `..._actividades`, `..._quick_countdown` | Referencia de composición y gateways ilustrados. | Cuenta Rápida conserva solo Viajes y Semáforo. |
| Dientes, Vestirse y Recoger juguetes | `..._actividad` + `..._activ_adicionales` | Fondos y objetos individuales corregidos. | Las pantallas compuestas defectuosas no se importan. |
| Lavarse las manos | `..._manos` | Referencia del timer de actividad y escena de baño. | El marco fino mostrado por Stitch no se vuelve una regla global. |
| Comer, Ir al baño y Salir de casa | `..._casa_bano_comer` | Tres fondos verticales y objetos individuales. | Se excluye `environmental_1/screen.png`: contiene el texto horneado `detalles-vapor`. |
| Calmarse | `..._leon` + `..._leoncito2` | Habitación serena, cojín/manta y un leoncito canónico. | Las poses alternativas quedan como exploración, no como frames runtime. |
| Viajes | `..._galeria_viajes`, `..._viaje_dinosaurio`, `..._avioncito`, `..._perrito_tren_cohete_carro`, `..._storybook` | Galería, fondos, protagonistas y destinos por viaje. | La composición activa se hará dentro del runtime; no se usan pantallas Stitch con bloques blancos ni temporizadores falsos. |

Los directorios anteriores viven fuera del repositorio, bajo `Downloads`, y son material fuente no publicable. Antes de una ola de código se copiarán solamente los derivados optimizados que pasen la ficha de asset, el registry y el precache.

## Regla cerrada para Calmarse

El archivo canónico de personaje es:

```text
stitch_ready_toddler_go_storybook_leoncito2/
premium_children_s_storybook_illustration_in_gouache_style_the_exact_same_cute_2/screen.png
```

La habitación procede del export previo de `..._leon`; la historia no cambia de personaje para comunicar regulación. La sensación de avanzar hacia la calma se implementará con el mismo leoncito y un cambio ambiental gradual: respiración mínima, luz más cálida y motitas lentas. El movimiento usa el `runtime.progress` existente y una única animación CSS reversible; nunca temporizadores paralelos.

Con `prefers-reduced-motion`, el leoncito permanece estático y los cambios de luz/estado conservan el significado. Las otras poses exportadas no se incorporan como estados del timer porque difieren en ropa, melena, escala y encuadre; mezclarlas se vería como un salto de personaje, no como respiración.

## Integración técnica posterior

1. Preparar derivados locales optimizados, con fondos opacos y capas de personaje/objeto correctamente recortadas. Un export RGB blanco no se despliega directamente ni se finge transparente.
2. Registrar cada derivado en `src/assets.js` con su función, dimensiones, zona segura y, para journeys, anchors/contacto.
3. Usar `runtime.progress` para ruta, luz, estado ambiental y llegada; contacto personaje/meta solo en progreso `1`.
4. Integrar assets, registry, pruebas de paridad, service worker y bump de versión/cache en el mismo release. Mantener `APP_STORAGE_PREFIX = "rtg:"`, `STORAGE_KEY = "rtg:app:v1"` y `dataVersion: 2`.
5. Validar flujos completos, no imágenes sueltas: 360/390/430 px, ES/EN, teclado, `prefers-reduced-motion`, storage scoped, online/offline y upgrade.

## Criterios de aceptación visual

- Cada actividad comunica su rutina sin emoji ni placeholder.
- `Calmarse` muestra un solo leoncito reconocible durante toda la sesión.
- Ninguna imagen con texto accidental, marca, tablero falso o UI horneada llega al registry.
- Timer, texto y controles respetan la zona protagonista de cada escena.
- El niño no percibe llegada antes de cero en ningún viaje.

## Inventario local aceptado para Activities

La preparación reproducible vive en `tools/storybook-asset-jobs.json`.

| Escena | Archivos aceptados |
|---|---|
| Activity generic | `assets/illustrations/activities/activity-generic/background.webp` |
| Cepillarse los dientes | `assets/illustrations/activities/brush-teeth/{background,subject}.webp` |
| Lavarse las manos | `assets/illustrations/activities/wash-hands/{background,subject}.webp` |
| Vestirse | `assets/illustrations/activities/get-dressed/{background,subject}.webp` |
| Recoger juguetes | `assets/illustrations/activities/clean-toys/{background,subject}.webp` (fondo corregido: `..._actividad/...a_full_screen_1/screen.png`; sujeto: `..._activ_adicionales/...a_small_wooden_shelf/screen.png`) |
| Comer | `assets/illustrations/activities/eat/{background,subject}.webp` |
| Ir al baño | `assets/illustrations/activities/potty/{background,subject}.webp` |
| Calmarse | `assets/illustrations/activities/calm-down/{background,subject}.webp` |
| Salir de casa | `assets/illustrations/activities/leave-home/{background,subject}.webp` |

`calm-down/subject.webp` deriva exclusivamente de `...storybook_leoncito2/...the_exact_same_cute_2/screen.png`. El export `environmental_1/screen.png` queda rechazado por manifiesto, preparación y verificación.

## Pendiente de Stitch

`activity-generic` solo cubre datos legacy con su fondo actual, no aparece en `ACTIVITY_VISUAL_FAMILIES` ni se ofrece a actividades nuevas; antes de habilitarlo debe generarse en Stitch una escena completa fondo+sujeto, sin texto/UI/watermark/checkerboard, y pasar el pipeline/registry/precache/revisiÃ³n visual.

## Riesgos controlados

- Stitch exporta PNG RGB con fondo blanco; la preparación de capas se valida contra objetos claros antes de automatizar cualquier recorte.
- Las composiciones HTML de Stitch usan imágenes remotas y un timer simulado; solo inspiran layout, nunca se copian.
- La belleza de un asset aislado no aprueba una pantalla: la revisión final se hace con composición funcional y recorrido real.
