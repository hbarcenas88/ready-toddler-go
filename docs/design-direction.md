# Dirección de diseño y experiencia

Todo mockup, asset o cambio visual se rige además por el [Gate de producción visual](visual-production-gate.md). Ese gate es obligatorio: un mockup no puede sustituir arte infantil con emojis, iconos genéricos, CSS decorativo o una ilustración sin procedencia aprobada.

Estado: dirección acordada, pendiente de implementación. La referencia compartida por la usuaria es inspiracional, no una instrucción de copiar literalmente componentes, mascota o composición.

## Norte visual

Ready, Toddler, Go! debe sentirse como un cuento interactivo para acompañar una transición, no como un panel administrativo con una ilustración pequeña.

Principios:

1. **La historia domina.** En timer, la escena ocupa la mayor parte útil de la pantalla.
2. **El tiempo se entiende de un vistazo.** Número grande y contraste estable, sin competir con seis botones.
3. **Progreso espacial.** El personaje recorre una ruta curva o por hitos usando `runtime.progress`; no se crea otro reloj.
4. **Escala infantil.** Personaje, meta y elementos narrativos son reconocibles a distancia y con el teléfono en la mano.
5. **Color con sistema.** Paleta cálida, fondos suaves, acentos claros y celebraciones alegres; todos definidos en tokens.
6. **Controles adultos bajo demanda.** Durante la demostración al niño la interfaz prioriza mirar, no manipular.
7. **Consistencia antes que variedad.** Home, countdown, actividad y finalización comparten tipografía, radios, elevación, iconografía y ritmo.

## Referencia funcional por pantalla

### Home

- Saludo y acceso a Settings compactos.
- Dos entradas principales claramente ilustradas: journeys/countdown y actividades/timer.
- Favoritos accesibles sin convertir toda la pantalla en una lista interminable.
- Navegación y acciones secundarias con menor peso visual.
- Tarjetas grandes con una escena, título, frase corta y acción inequívoca.

### Journey activo

- Escena casi full-bleed dentro del shell seguro del dispositivo.
- Fondo con profundidad, ruta no estrictamente lineal, personaje grande y meta legible.
- Tiempo y frase narrativa en una zona estable.
- Progreso derivado de `runtime.progress`; la posición nunca se calcula desde intervalos de CSS independientes.
- Por defecto muestra controles adultos; “Modo para mostrar” los oculta sin tapar la escena.

### Actividad con timer

- Ilustración de la actividad como protagonista.
- Tiempo grande y una señal de progreso simple.
- Misma gramática de controles que journey; no una pantalla visualmente ajena.

### Finalización

- Celebración clara, nombre de la actividad/journey y siguiente acción principal.
- Animación breve, respetando `prefers-reduced-motion`.
- No depende solo de sonido, vibración o color para comunicar éxito.

## “Modo para mostrar” — interacción aprobada

Estado inicial en timer:

- botón/escudo discreto “Mostrar al niño”;
- controles adultos visibles mientras se configura;
- al activar, controles se retiran y la escena gana aire.

Estado protegido:

- escena y timer siguen completamente visibles;
- indicador pequeño de protección;
- pausa, `+1`, reinicio, finalizar y Home no reciben foco ni pointer events;
- una pulsación casual no cambia nada.

Revelado adulto:

- mantener 1.25 segundos el escudo; el tiempo no es un target interactivo;
- feedback visual progresivo sin destellos ni blur;
- al completar, aparece una banda compacta de controles;
- cada interacción adulta reinicia un auto-ocultado central de 8 segundos;
- “Ocultar controles” protege inmediatamente y “Salir de Modo para mostrar” vuelve al estado adulto;
- el timer continúa sin saltos y el gesto sobrevive a los ticks de UI;

No se conserva el overlay actual de pantalla completa ni el texto de “mantén para desbloquear” como modal bloqueante.

## Fundación visual antes de rediseñar pantallas

`styles/tokens.css` debe cubrir como mínimo:

- colores semánticos: canvas, surface, surface-elevated, text, text-muted, primary, success, warning, danger y sus estados;
- familias/tamaños/pesos/line-height;
- escala de espacio;
- radios de tarjeta, botón, píldora y modal;
- elevación y borde;
- tamaños mínimos de toque;
- duración y easing de motion;
- safe-area insets y ancho máximo de contenido.

Los valores del journey propios de un asset —escala, anchors y trayectoria— viven en `src/assets.js`. La UI solo consume el registry; CSS no codifica excepciones por nombre de dinosaurio o avión.

## Estrategia de journeys

### Dinosaurio

- Conservar los WebP optimizados existentes como runtime válido.
- Reescalar el stage para que la escena domine a 360/390/430 px.
- Aumentar personaje y meta sin perder transparencia ni recortar hitos.
- Revisar la ruta curva sobre la composición real.
- Tratar los SVG de fondo/personaje/meta como fuentes editables; documentar si sustituyen o regeneran los WebP.

### Avioncito

- El SVG fallback actual permite funcionar, pero no es una escena por capas.
- Antes de integrarlo se necesitan fondo, personaje y meta compatibles o una composición explícita aprobada.
- Al añadir archivos: registry + dimensiones/anchors + cache SW + bump coordinado + prueba offline.

### Resto

No se multiplican journeys completos hasta que dinosaurio y avioncito validen el sistema de composición. Después, cada journey nuevo reutiliza el mismo contrato y matriz responsive.

## Responsive y accesibilidad

Validaciones obligatorias en 360, 390 y 430 px:

- cero overflow horizontal;
- escena y tiempo visibles sin depender de zoom;
- targets interactivos de al menos 44 × 44 CSS px;
- safe areas superior/inferior respetadas;
- modal con nombre accesible, foco inicial, trampa de foco y Escape;
- contenido detrás de modal/modo protegido no es interactivo;
- contraste y estado no dependen solo del color;
- ES y EN no rompen layout;
- motion reducido conserva comprensión.

## No objetivos

- No convertir la app a framework.
- No introducir CDNs, APIs remotas, login, analytics ni fuentes externas.
- No rediseñar Settings, storage, import/export o navegación como efecto incidental.
- No copiar literalmente la imagen de referencia.
- No esconder fallos funcionales con animaciones o capas visuales.
- No usar arte improvisado para simular una ilustración final en una propuesta visual.

## Criterio de aceptación visual

Un diseño no se considera aprobado solo por una captura. Debe pasar un recorrido real: iniciar, activar Modo para mostrar, revelar controles, pausar, reanudar, añadir un minuto, completar, volver a Home, recargar en cada estado y repetir en los tres anchos y ambos idiomas.
