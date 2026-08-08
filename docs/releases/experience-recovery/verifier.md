# Verificador de experiencia — recuperación

Este documento separa lo que una persona usuaria puede evaluar de un canvas o teléfono de lo que el equipo verifica internamente. No se pedirán preguntas técnicas cuando solo exista una imagen.

## En la aprobación de canvas

Responder solo estas preguntas observables:

1. ¿La app se siente como un mismo mundo infantil y no como cuadros apilados?
2. ¿Se entiende qué es Actividades, qué es Quick Countdown y qué es Viajes?
3. ¿Cada rutina parece contar su propia acción y el leoncito aparece solo al calmarse?
4. ¿El tiempo y los controles respetan la ilustración protagonista?
5. ¿La paleta, personajes y escenarios se sienten coherentes con las referencias aprobadas?

## En el canvas sin imágenes

Responder solo estas tres preguntas, porque todavía no hay personajes ni assets finales que evaluar:

1. ¿El color, la tipografía y el tacto de los controles se sienten como un álbum ilustrado premium?
2. ¿La pantalla se siente como una página completa y no como un conjunto de tarjetas apiladas?
3. ¿Se entienden Actividades y Cuenta Rápida, con solo Viajes y Semáforo, sin contenido ajeno?

## En el candidato funcional

En `Calmarse`, además de las preguntas siguientes, la persona usuaria debe reconocer al mismo leoncito durante toda la sesión: la calma aumenta sin que parezca que cambiamos de personaje.

1. ¿Puedes iniciar una actividad y entender cuánto falta sin leer demasiado?
2. ¿En un viaje el personaje llega al destino justo cuando llega a cero?
3. ¿Algún botón o reloj tapa al personaje, destino o acción?
4. ¿En tu teléfono alguna pantalla se siente cortada, apretada o demasiado pequeña?
5. ¿Los sonidos son amables, claros y no molestos?

## En la revisión de cada ola funcional

La persona usuaria responde solamente lo que puede observar en la experiencia completa:

1. ¿Se siente como una sola experiencia ilustrada y no como una pantalla con recuadros pegados?
2. ¿La imagen principal cuenta claramente la actividad o el viaje sin iconos feos ni texto dentro de la ilustración?
3. ¿El reloj y los botones ayudan sin tapar lo importante?
4. ¿La pantalla se siente cómoda en el teléfono?

El equipo resuelve por separado anchors, cache, storage, accesibilidad y pruebas; esas verificaciones no se convierten en preguntas para una sola captura.

## Verificación interna obligatoria

- Tests de contrato, sintaxis y diff limpio.
- Flujos de actividad, countdown, viaje, pausa, reload y finalización.
- 360, 390 y 430 px; ES/EN; teclado, foco y `prefers-reduced-motion`.
- Storage scoped sin tocar claves ajenas.
- Registry/precache/version coordinados para assets; online, offline y upgrade de PWA.

## Cómo se reporta un resultado

- **Aprobado visualmente:** la persona usuaria confirmó las preguntas observables de la etapa.
- **Aprobado técnicamente:** la evidencia interna aplicable pasó.
- **Pendiente de teléfono:** no se presenta como aprobado hasta que alguien lo pruebe en un dispositivo real.

## Evidencia interna observada — 2026-08-02, Ola 1

- Origen local fresco y Browser: Inicio, favoritos, catálogo, selector, `Calmarse` y finalización recorridos. Se observaron 360, 390 y 430 px sin desborde horizontal; 390/430 fueron confirmados con viewport válido.
- `Calmarse`: una sola ruta `calm-down/subject.webp`; no hay swap de personaje. En 360, el arte, tiempo y controles quedaron visibles y el timer volvió a `scrollY=0` al iniciarse desde el catálogo.
- ES/EN: el cambio de idioma se comprobó en Ajustes. Los radios del selector mostraron las ocho familias y no ofrecieron `activity-generic`.
- Automático: 108/108 pruebas Node y patch sin whitespace errors. Estos datos no sustituyen teléfono/PWA/offline/upgrade/audio/reduced-motion de dispositivo.
- Bloqueo de producto no cerrado: Quick Countdown conserva león/Círculo. No aprobarlo visualmente ni como release hasta que Ola 2 lo reduzca a Viajes y Semáforo.

## Evidencia interna observada — 2026-08-08, Ola 2 parcial

- En origen local fresco, a 360 px se verificaron las dos opciones visibles de Cuenta Rápida, los seis viajes ilustrados, los estados inicial y terminado de dinosaurio y avión, español/inglés, persistencia al alternar Semáforo y foco real con End. No se observaron errores ni advertencias de consola.
- A 390 px inició el viaje del auto sin desborde observado. Esto no sustituye la cobertura pendiente en 430 px ni el uso en teléfono real.
- Hallazgo bloqueante: la narración visible de dos rutas no coincide con su arte. El auto tiene casa como destino, y el tren incluye UI capturada en su destino. La verificación de no-UI/no-texto debe pasar para cada asset final, además de los contratos automáticos.
## Evidencia interna observada — 2026-08-08, destinos corregidos (gate no aprobado)

- Auto y tren se iniciaron desde la galería visible en orígenes locales separados y se completaron con el control visible `Finish now`: el DOM accesible mostró `0:00` y `Done`. Las capturas mostraron meta y estación ilustradas, sin el texto/UI incrustado ni los fallbacks que originaron el bloqueo anterior; la suite también confirmó los dos exports limpios.
- No se certifican 360, 390 ni 430 px. El Browser integrado aceptó los overrides, pero lecturas en la propia página tras solicitar 360×800 devolvieron 1280×720 y una captura posterior cambió a 390×800 sin poder atribuirlo a la ruta que se estaba evaluando. Se requiere repetir las seis combinaciones con viewport estable.
- La llegada del auto mostró `Back Home` superpuesto al protagonista. Hasta verificar que ningún control tapa protagonista/destino y que el destino se renderiza detrás del personaje en cada combinación, el resultado visual sigue bloqueado. Esto no aprueba teléfono, PWA, offline, upgrade, audio real ni reduced-motion.

## Evidencia interna observada — 2026-08-08, corrección de cierre Journey

- El defecto de cierre que cubría al auto quedó corregido estructuralmente: un Journey terminado mantiene el encabezado de finalización y una sola acción de retorno dentro de la zona de lectura superior; los controles inferiores quedan vacíos.
- TDD: la prueba falló antes de mover el retorno; las suites focales pasaron después y la re-revisión verificó encabezado arriba, una sola acción y ausencia de contenido inferior. No sustituye la validación responsive ni de teléfono real.
