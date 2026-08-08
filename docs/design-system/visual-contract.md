# Contrato visual y de assets

**Estado:** obligatorio para canvas, mockups, generación de imágenes y cambios visuales.  
**Fecha:** 2026-07-31.

## Norte estético

Ready, Toddler, Go! usa ilustración infantil editorial tipo cuento: pincelada suave, volumen amable, profundidad, escenarios reconocibles y color rico sin estridencia. Dinosaurio, avioncito, leoncito y la referencia aprobada son antecedentes para comparar el tono, no plantillas que se deban conservar o copiar literalmente. No se sustituyen por clipart, emojis o arte plano monocromático.

La unidad visual se crea con un mismo mundo, no haciendo que todas las pantallas tengan el mismo color. Cada rutina tiene su lugar, luz y pequeños objetos narrativos; la tipografía y los controles los unen.

## Personajes durante la transición de identidad

- Ningún personaje heredado se inserta por obligación en una escena nueva: primero se revisa la pantalla compuesta y luego se decide conservarlo, recomponerlo o reemplazarlo.
- El leoncito actual queda como candidato válido para `Calmarse`; no debe aparecer fuera de esa rutina ni se debe generar un león genérico para rellenar otras pantallas.
- Dinosaurio y avioncito se evalúan cuando exista la galería y el timer de Viajes en esta identidad. La decisión se toma personaje por personaje con la persona usuaria, no antes ni mediante un parche de CSS.
- Mantener una identidad nueva no autoriza a mezclar estilos: mientras una decisión está abierta, el canvas muestra una escena coherente propia y marca los assets de producción como pendientes.

## Continuidad de personajes y movimiento

- Un personaje que cambie de estado debe conservar cara, melena/pelo, ropa, escala, perspectiva y punto de apoyo. Si los exports no lo garantizan, se elige una sola imagen canónica y la progresión se comunica con entorno, luz o motion del mismo asset.
- En `Calmarse`, el leoncito canónico permanece reconocible durante toda la experiencia. No se alternan poses de Stitch que se lean como personajes distintos.
- El movimiento ambiental y de respiración se deriva de `runtime.progress`; `prefers-reduced-motion` ofrece el mismo significado como cambio de estado estático.
- Un asset con texto, etiqueta, firma, marca de agua, tablero falso o UI horneada se excluye aunque el resto de su export sea atractivo.
- Cuando una pantalla compuesta ya tiene dirección aprobada, una corrección puede pedir solo el asset individual defectuoso o faltante. Eso evita regenerar toda la pantalla, pero la composición funcional vuelve a revisarse antes de aprobar el producto.

## Sistema de capas de una pantalla narrativa

1. **Lienzo:** fondo que se extiende visualmente por la pantalla y contiene la atmósfera.
2. **Historia:** protagonista, acción, ruta o destino; es la jerarquía dominante.
3. **Lectura del tiempo:** bloque legible separado de la historia, nunca flotando sobre ojos, personaje, meta o acción importante.
4. **Controles:** dock o superficie suave con contraste y tamaño táctil; pertenecen a la paleta de la escena sin parecer una tarjeta ajena.
5. **Acciones adultas:** secundarias y ocultables mediante el modo existente, sin tapar el contenido infantil.

Las zonas se definen por composición y por ancho real, no por coordenadas mágicas repetidas en CSS. Los datos específicos de un journey —escala, anchors, contacto y trayectoria— viven en el registry de assets.

## Reglas de composición

- Una pantalla tiene una jerarquía dominante y una acción principal clara.
- El fondo no termina en un rectángulo que haga que la escena parezca una postal pegada dentro de otra tarjeta.
- La hora, frase y progreso conservan contraste sobre una zona reservada; el diseño no soluciona contraste con una caja opaca gigante.
- En un viaje, personaje y meta son inequívocos a 360 px. Su contacto visual sucede solo cuando el timer llega a cero.
- En Actividades, cada tarjeta muestra una escena de la rutina; la duración es información secundaria y favorita/editar no compiten con iniciar.
- En pantallas administrativas se usa una hoja clara y divisores suaves. “Premium” no significa decorar Settings con escenas infantiles aleatorias.
- Movimiento reducido conserva significado con cambios de estado, sin animación continua obligatoria.

## Paleta, controles e iconografía

- La paleta puede evolucionar cuando exista una dirección editorial aprobada. Mantiene una marca reconocible, pero no queda limitada a los colores heredados ni a pasteles lavados: debe poder usar tinta profunda, azul de cuento, verde bosque, miel, coral, terracota y crema de papel con contraste suficiente.
- Botones, chips y superficies usan un sistema editorial consistente: línea de tinta suave, sombra corta y respuesta táctil contenida. El color de una escena no reduce legibilidad ni accesibilidad.
- Los iconos solo sirven para utilidad reconocible —volver, ajustes, pausa— y deben ser coherentes entre sí. Nunca sustituyen la ilustración principal de una actividad.
- Emojis, CSS decorativo, clipart, gradientes genéricos de producto y placeholders no pueden presentarse como arte final.

## Procedencia y registro de assets

### Producción por piezas, composición por pantalla

Toda pantalla narrativa se revisa en dos niveles inseparables:

1. **Pantalla compuesta:** demuestra jerarquía, relación entre historia, tiempo, controles y navegación.
2. **Assets individuales:** cada ilustración interior se genera y exporta como una pieza separada, con nombre legible y sin UI horneada. Permite detectar y reemplazar un fallo localizado sin regenerar una composición que ya funciona.

Un asset individual no aprueba por sí solo la pantalla; la pantalla compuesta no permite ocultar defectos dentro de un asset. Ambos se revisan juntos. Todo prompt futuro que incluya ilustración debe pedir explícitamente: la composición final, un asset independiente por cada escena o portal ilustrado, y cero texto, marcas, firmas, nombres de usuario o caracteres accidentales dentro de esos assets. Si se detecta un defecto, se corrige la pieza afectada y luego se vuelve a verificar la composición.

Cada asset de exploración o final requiere una ficha con:

1. nombre, pantalla y estado de timer que acompaña;
2. propósito narrativo y familia visual;
3. referencia aprobada o asset existente con el que debe ser coherente;
4. tipo: wireframe neutro, exploración o final;
5. dimensiones/capas y zona segura para texto y controles;
6. origen, licencia o confirmación de creación propia;
7. anchos revisados: 360, 390 y 430 px;
8. para asset final: registry, precache, versión y evidencia offline.

Un mockup puede usar assets existentes o wireframes neutros marcados como tales. Nunca simula una ilustración final con un recurso genérico.

## Revisión visual humana

Antes de aprobar una pantalla, responder con evidencia visual:

- ¿La historia se entiende sin leer los segundos?
- ¿El mundo parece pertenecer a la misma app que dinosaurio, avioncito y leoncito?
- ¿La pantalla fluye como un solo lienzo?
- ¿El tiempo y controles están fuera de la zona protagonista?
- ¿A 360, 390 y 430 px se ve completa, respira y conserva targets táctiles?
- ¿El asset pertenece a la actividad correcta, sin reciclar personajes por conveniencia?

Un “no” devuelve el trabajo al canvas. Las pruebas automáticas verifican rutas, assets y límites; no pueden declarar que una pantalla sea bonita, infantil o comprensible.
