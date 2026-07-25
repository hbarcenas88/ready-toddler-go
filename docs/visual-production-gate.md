# Gate de producción visual

**Estado:** obligatorio para cualquier mockup, asset o cambio visual posterior.  
**Propósito:** proteger la dirección visual de Ready, Toddler, Go! y evitar que una propuesta rápida introduzca iconos, ilustraciones genéricas o estilos que no pertenecen al producto.

## Dirección visual no negociable

Ready, Toddler, Go! usa ilustración infantil editorial tipo cuento: cálida, detallada, amable y con profundidad. Personajes expresivos, escenarios reconocibles y una paleta rica pero suave forman un mismo mundo. Dinosaurio, avioncito, leoncito y la referencia visual aprobada son el estándar de coherencia.

Las pantallas son un lienzo continuo: el fondo, la narrativa, el tiempo y los controles pertenecen a la misma experiencia. No se resuelve una pantalla con recuadros anidados que hagan parecer a la ilustración un adorno.

## Regla de procedencia para cada imagen

Antes de mostrar, generar o incorporar una imagen, se debe anotar en la propuesta:

1. qué momento de la historia comunica;
2. cuál asset existente o referencia aprobada guía la decisión;
3. si es un **asset final**, un **asset de exploración** o un **wireframe neutro**;
4. qué pantalla, ancho móvil y estado de progreso se está validando.

Un mockup solo puede usar:

- assets reales ya aprobados del repositorio; o
- wireframes neutros, identificados explícitamente como pendientes de ilustración final.

Un mockup nunca debe presentar como ilustración final una aproximación hecha con CSS, emoji, iconos genéricos o arte sin procedencia aprobada.

## Prohibiciones explícitas

- Emojis, clipart, iconos aleatorios o placeholders decorativos como sustitutos de una escena infantil final.
- Ilustración vectorial genérica, personajes inconexos o una paleta monocromática que no pertenezca al mundo existente.
- Gradientes de relleno que sustituyan una escena, un personaje o un destino narrativo.
- Reutilizar un personaje existente para una actividad distinta solo para llenar el mockup.
- Introducir assets finales sin registry, cache, versión y validación de procedencia.

## Checklist de revisión visual

La persona que propone el cambio responde sí/no antes de avanzar. Un solo «no» devuelve el trabajo a exploración visual.

### Mundo y narrativa

- ¿La escena parece pertenecer al mismo mundo que dinosaurio, avioncito y leoncito?
- ¿Personaje, paisaje y destino cuentan una acción comprensible sin leer el tiempo?
- ¿La paleta tiene variedad y profundidad, sin convertirse en bloques planos de un único tono?
- ¿La ilustración tiene el protagonismo adecuado sin tapar información o controles?

### Lienzo y componentes

- ¿La pantalla se siente como una experiencia continua, no como tarjetas dentro de tarjetas?
- ¿El tiempo, progreso y controles se integran mediante superficies suaves y la paleta de la escena?
- ¿La pantalla tiene una sola jerarquía dominante y una acción principal clara?
- ¿Las pantallas administrativas mantienen sobriedad mediante una única hoja y divisores, no un mosaico de tarjetas?

### Llegada y progreso de journeys

- ¿Existe un punto de contacto definido del personaje y otro de la meta?
- ¿A 0 %, 50 % y últimos 10 s se aprecia una separación narrativa inequívoca?
- ¿El contacto exacto ocurre solamente a 100 %/cero, con confirmación visual posterior o simultánea?
- ¿La escena no comunica «ya llegamos» antes del final?

### Entrega técnica y accesibilidad

- ¿La propuesta se revisó visualmente en 360, 390 y 430 px?
- ¿Tiempo, narrativa y controles conservan contraste, targets de 44 px y jerarquía legible?
- ¿`prefers-reduced-motion` conserva el significado sin movimiento continuo?
- Si es asset final: ¿registry, precache, PWA/cache, versión y fallback cumplen los contratos existentes?

## Evidencia requerida

Cada propuesta visual adjunta una comparación o captura, enumera los assets reales usados y registra el resultado del checklist. Los tests pueden comprobar rutas, dimensiones, precache y anchors; no certifican belleza, coherencia editorial ni comprensión infantil. Esas tres requieren revisión humana explícita.

## Stop condition

No se genera, integra ni aprueba una nueva imagen cuando falte procedencia, la revisión humana no valide el mundo visual o el mockup use sustitutos prohibidos. Se corrige primero la propuesta visual; nunca se compensa con iconos, emojis o CSS decorativo.
