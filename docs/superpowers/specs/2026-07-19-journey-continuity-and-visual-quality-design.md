# Continuidad visual de journeys y gate editorial

**Estado:** implementado localmente y cubierto por contratos estáticos; la decisión de release permanece bloqueada hasta observar los gates de navegador, PWA/offline, dispositivo y audio.  
**Fecha:** 2026-07-19  
**Alcance:** release correctivo visual posterior a 1.0.14. Consolida la experiencia fluida de journeys y la calidad obligatoria de sus futuras ilustraciones.

## Objetivo

Ready, Toddler, Go! debe sentirse como un cuento interactivo continuo. El niño debe poder entender el viaje sin leer los segundos: ve quién avanza, a dónde se dirige y que la llegada todavía no ocurrió hasta que el reloj llega a cero.

El producto no usará cajas dentro de cajas para contener una escena. Fondo, personaje, meta, narrativa, tiempo, progreso y controles se organizan como una única composición móvil con superficies suaves solo donde hacen falta para legibilidad y acción adulta.

## Decisiones cerradas

| Tema | Decisión |
|---|---|
| Dirección editorial | Ilustración infantil tipo cuento, cálida, detallada y con profundidad; dinosaurio, avioncito, leoncito y la referencia aprobada son el estándar. |
| Sustitutos | Prohibidos emojis, iconos aleatorios, clipart, arte CSS y gradientes planos presentados como ilustración final. |
| Journey de avión | Se reemplaza el hangar desproporcionado por una pasarela/escalera de embarque proporcionada, integrada al mundo de la pista y situada detrás del punto final del avioncito. |
| Llegada | Los límites visibles de personaje y meta conservan un gap positivo antes de 100 % de runtime.progress. El contacto exacto de esos límites coincide con cero y recibe una confirmación visual breve. |
| Dinosaurio | Conserva los WebP existentes; se corrigen escala y anchors para que el dinosaurio no parezca haber llegado al nido/huevos antes de cero. |
| León | Conserva el leoncito existente y sus cuatro estados. La tarjeta visible de Countdown no incorpora otro león ni un sustituto genérico. |
| Pantallas restantes | Home, actividad y finalización adoptan la gramática de lienzo continuo; no se inventará arte final hasta que cada escena tenga assets aprobados. |
| Mockups | Solo pueden usar assets reales aprobados o wireframes neutros marcados como tales. |

## Contrato de llegada de un journey

Cada escena por capas agrega metadatos centralizados en src/assets.js:

- characterContact: punto semántico del personaje que llega (por ejemplo, rueda/puerta del avión; patas/hocico del dinosaurio).
- goalContact y goalContactOffset: punto semántico de la meta y su offset dentro del canvas de la meta; nunca se asume que la meta está anclada por su centro.
- characterVisualRightOffset y goalVisualLeftOffset: límites visibles declarados por asset. El layout calcula ambos bordes y exige gap positivo antes de cero y contacto exacto al llegar.
- arrivalProgress: 1, el único momento permitido de contacto.
- posición, escala y zona segura de lectura, declaradas por escena y expuestas como variables CSS.

El render deriva la posición exclusivamente de runtime.progress. La implementación calcula la trayectoria para que los puntos de contacto coincidan solo a progress = 1; no se soluciona mediante un endX común ni con overrides CSS por nombre.

### Estados de aceptación

| Progreso | Lectura infantil requerida |
|---|---|
| 0 % | Inicio claro, personaje separado de la meta. |
| 50 % | Avance inequívoco, meta aún lejana. |
| Últimos 10 s | Hay un gap visible; la narrativa expresa que falta poco, nunca que ya llegó. |
| 100 % / cero | Contacto exacto y señal breve de llegada; entonces puede empezar la celebración. |

## Composición móvil de journeys

1. La escena cubre la mayor parte útil del shell, sin borde de tarjeta interno.
2. Título y narrativa usan una superficie translúcida y pequeña solo cuando el fondo lo exige.
3. Tiempo y progreso aparecen sobre una transición suave del mismo lienzo, nunca en un panel que desconecta la escena.
4. Los controles adultos viven en un dock compacto, coherente con la paleta, sin competir con el personaje.
5. Modo para mostrar conserva esta composición y solo revela controles de forma deliberada.

En 360, 390 y 430 px deben quedar visibles la escena, el tiempo, la narrativa y los controles. prefers-reduced-motion mantiene los estados y la llegada sin animación continua.

## Dirección para otras pantallas

### Home

Un canvas principal reúne saludo, accesos a Countdown y actividades. Las entradas son portales narrativos grandes; las acciones pequeñas se integran como chips o controles secundarios. No se apilan tarjetas blancas independientes.

### Actividad

Una actividad recibe una escena única aprobada antes de mostrarse como producto. Tiempo y acción principal se integran en el mismo fondo; no se reutiliza un personaje ajeno ni un placeholder decorativo para fingir una escena final.

### Finalización

La escena del journey o actividad se resuelve y continúa hacia la felicitación y la siguiente acción. La celebración no cambia a una pantalla administrativa neutra ni depende solo de audio, vibración o color.

### Settings y mantenimiento

Estas áreas priorizan claridad adulta. Adoptan una sola hoja/superficie con divisores y jerarquía, no la estética narrativa de los journeys ni un mosaico de tarjetas.

## Gate editorial obligatorio

El [Gate de producción visual](../../visual-production-gate.md) aplica antes de generar, mostrar o incorporar cualquier imagen. Exige procedencia, clasificación de asset/wireframe, checklist de coherencia editorial, revisión humana y evidencia móvil.

La pasarela aprobada ya se optimizó, registró y precacheó como `ramp.webp` dentro de la versión 1.0.15. La aprobación visual en dispositivo, offline y de upgrade sigue siendo un gate de release abierto; no se infiere de los contratos estáticos.

## Arquitectura y no objetivos

- src/assets.js es la fuente única de metadatos de escena, anchors y rutas.
- src/ui.js consume el contrato sin codificar coordenadas o arte por journey.
- styles/screens.css implementa composición común y variables; no guarda excepciones de dinosaurio o avión.
- src/timerEngine.js sigue siendo el único reloj; no se agregan timers para llegada o animación.
- APP_STORAGE_PREFIX = rtg:, STORAGE_KEY = rtg:app:v1 y dataVersion: 2 no cambian.

No se rediseña incidentalmente storage, import/export, PIN, navegación, lógica de timer ni Settings. No se incorporan dependencias, fuentes externas, CDNs, APIs remotas, analytics o login.

## Validación requerida

- Completar el Gate de producción visual con evidencia de procedencia y revisión humana.
- Añadir tests de contrato para anchors internos, límites visuales, arrivalProgress, assets/precache y paridad de versión/cache.
- Verificar avión y dinosaurio a 0 %, 50 %, últimos 10 s y 100 % con runtime.progress controlado.
- Probar ES/EN, 360/390/430, prefers-reduced-motion, normal/protegido, pausa/reanudar/reload y finalización.
- Si se incorpora la pasarela o cualquier asset cacheado: registry, service worker, versión, cache, instalación limpia, upgrade y offline en el mismo release.

## Estado de ejecución y gates pendientes

La secuencia 1–4 se implementó localmente sin commit: contrato de escena, pasarela aprobada, canvas fluido y tarjetas visibles de Countdown. Los contratos cubren el gap visual real en dinosaurio y avión a 0 %, 50 % y 90 %, y el contacto exacto a 100 %.

Antes de autorizar release quedan pendientes evidencia observada de: recorridos reales a 360/390/430 px y reduced-motion; interacciones/reload; audio y dispositivo/PWA instalada; registro y scope del service worker, cache offline, requests de assets sin fallback HTML y upgrade desde 1.0.14. No se debe declarar ninguno de esos puntos como completado sin una superficie de navegador fiable.

## Secuencia de implementación ejecutada

1. Pruebas de caracterización para trayectoria/contactos, límites visuales y el gate de assets.
2. Contrato central de scene layout y recomposición del shell de journey.
3. Integración aprobada de pasarela y corrección de dinosaurio con assets/cache/version coordinados.
4. Tarjetas visibles de Countdown; Home, actividad y finalización conservan el alcance aprobado y no reciben arte nuevo sin aprobación.

Cada paso necesita plan, TDD, revisión independiente y autorización explícita antes de commit, push, PR o merge.
