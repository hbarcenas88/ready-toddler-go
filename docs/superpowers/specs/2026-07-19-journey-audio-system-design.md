# Sistema coherente de journeys y audio narrativo

**Estado:** diseño aprobado para planificación; sin implementación todavía.  
**Fecha:** 2026-07-19  
**Alcance de release:** elevar los journeys de dinosaurio y avioncito, añadir el countdown de respiración con león y sustituir los sonidos genéricos por un sistema local, audible y semántico.

## Objetivo de producto

Ready, Toddler, Go! debe mostrar una experiencia ilustrada, cálida y legible a primera vista, no una colección de placeholders. El viaje del dinosaurio es el estándar visual mínimo. El avioncito debe alcanzar ese estándar y el countdown de calma debe ofrecer una alternativa de respiración con un león que se regula durante el tiempo.

El sonido debe acompañar el significado del momento: inicio, avance importante y final. El final es una secuencia amable y claramente audible de aproximadamente cinco segundos, con carácter de alarma suave de celular; no es un tintineo breve, no se repite indefinidamente y no debe alterar.

## Decisiones cerradas

| Decisión | Elección |
|---|---|
| Dirección visual | Ilustración infantil editorial, suave y detallada; coherente con el dinosaurio y la referencia aprobada. No se usarán emojis, wireframes ni composiciones genéricas como assets finales. |
| Avioncito | Escena por capas: fondo de aeropuertito/pista/torre, personaje-avión y meta con hangar más pasarela. El avión se desplaza de izquierda a derecha por `runtime.progress`. |
| Dinosaurio | Se reutilizan los WebP existentes; se corrige su escala y composición desde el contrato central de escena y CSS responsive, no redibujando ni duplicando layout. |
| León | Nuevo visual `lionBreathing`, seleccionable en Countdown. Fondo estable y cuatro estados transparentes: enojado, regulándose, tranquilo y feliz. |
| Ritmo del león | El estado se deriva exclusivamente de `runtime.progress`: 0–<25 %, 25–<50 %, 50–<75 % y 75–100 %. En un countdown de 120 s corresponde a 0, 30, 60 y 90 s. |
| Movimiento | Sin timers visuales. Transiciones CSS discretas entre estados; con `prefers-reduced-motion` se sustituye sin animación continua. |
| Sonido | Archivos WAV locales, precargables y cacheados. Inicio y avance son breves; la finalización usa una frase sonora de 4.8–5.5 s y termina sola. |
| Persistencia | Se mantiene `rtg:` y `rtg:app:v1`; no se cambia `dataVersion`. El nuevo valor de visual amplía un enum y los valores existentes siguen válidos. |
| Default existente | `countdownVisual: "journey"` se conserva. El león es una opción opt-in, por lo que un usuario ya existente no recibe un cambio visual inesperado. |

## Límites explícitos

Este release no rediseña Home, actividades, Settings, navegación, import/export ni el modo para mostrar. No cambia las reglas del timer, crea timers paralelos, introduce dependencias, CDNs, APIs remotas, analytics o login. Tampoco modifica los datos de perfiles, preferencias ajenas a la elección de visual de countdown o historial.

Los demás journeys fallback permanecen como están. Solamente dinosaurio, avioncito y león reciben assets nuevos o composición nueva en este milestone.

## Arquitectura y fuentes de verdad

| Área | Dueño único | Contrato del release |
|---|---|---|
| Nombres de visuales, eventos de audio y límites temporales | `src/config.js` | Declara `COUNTDOWN_VISUALS.lionBreathing`, los eventos semánticos y los límites de duración por tipo de sonido. No contiene rutas de archivos. |
| Defaults y valores aceptados | `src/seedData.js`, `src/dataSchema.js` | El default se conserva; el schema obtiene los visuales permitidos desde la constante central y acepta `lionBreathing` sin una migración de datos. |
| Ilustraciones, perfiles de sonido y rutas | `src/assets.js` | Registry único de escenas, estados de león y archivos WAV. Expone resolución de escena y `getTimerSoundCue(timer, event)`; UI, timer y service worker no inventan rutas. |
| Render visual | `src/ui.js` | Consume el estado runtime y el registry. No decide coordenadas ni rutas de un journey individual; solo convierte el contrato de escena en markup seguro. |
| Escala, composición y motion | `styles/tokens.css`, `styles/screens.css` | Tokens para dimensiones y motion global; variables CSS procedentes del registry para cada escena. Nada de dimensiones de journey repetidas en varios selectores. |
| Decisión de eventos | `src/timerEngine.js` | Emite eventos semánticos una vez por timer y umbral. No conoce nombres de WAV, rutas ni lógica de personajes. Sigue siendo el único reloj. |
| Reproducción, autoplay y vibración | `src/sounds.js` | Resuelve el cue, observa `play()`, aplica intensidad y evita solapamientos. El bloqueo de autoplay se comunica honestamente. |
| Offline/versionado | `service-worker.js`, `manifest.webmanifest`, `src/config.js` | Todos los assets finales se precachean y el release hace un único bump coordinado de `APP_INFO.version`, `appVersion` y nombre de cache. |
| Texto visible | `src/i18n.js` | Las etiquetas, descripciones y mensajes de sonido/autoplay existen en ES y EN con el mismo conjunto de claves. |

## Contrato de escenas

### Avioncito

Se incorporan tres WebP finales y opacos/transparente según su función:

```
assets/illustrations/journeys/airplane-airport/background.webp
assets/illustrations/journeys/airplane-airport/character.webp
assets/illustrations/journeys/airplane-airport/goal.webp
```

- `background.webp`: 16:9 opaco, aeropuertito con pista, torre de control, vegetación y cielo suave; deja una ruta legible de despegue a llegada.
- `character.webp`: avión infantil expresivo, fondo transparente, orientación hacia la derecha y silueta limpia a tamaño móvil.
- `goal.webp`: hangar/aeropuerto de llegada con pasarela visible, fondo transparente y sin texto embebido.
- Las tres capas se ilustran como un mismo mundo; no se recorta la referencia compuesta ni se combinan estilos distintos.
- `assets.js` define tamaño, trayectoria, base y posición de meta una vez. `runtime.progress` interpola solamente el desplazamiento del personaje.

### Dinosaurio

No se generan archivos nuevos. La escena existente conserva su registry y se le asigna una composición de mayor presencia: el stage responde al ancho disponible y el personaje/meta dejan de quedar limitados por topes que reducen la escena a una miniatura. La regla es que se vea como escena principal sin tapar tiempo, controles o texto en 360 px.

### Respiración con león

Se registran un fondo y cuatro ilustraciones de personaje:

```
assets/illustrations/countdowns/lion-breathing/background.webp
assets/illustrations/countdowns/lion-breathing/angry.webp
assets/illustrations/countdowns/lion-breathing/regulating.webp
assets/illustrations/countdowns/lion-breathing/calm.webp
assets/illustrations/countdowns/lion-breathing/happy.webp
```

El fondo es opaco y sereno; los leones tienen transparencia y encuadre consistente. Su progresión cuenta una historia clara sin demonizar la emoción: energía intensa → respiración guiada → calma → satisfacción. El render selecciona el estado por los cuatro rangos de progreso, no por un contador propio ni por segundos fijos.

El visual debe mostrarse como una nueva elección de Countdown con texto localizado. Cuando está seleccionado, prevalece sobre `journeyId` para render y perfil de audio; el `journeyId` almacenado permanece intacto para compatibilidad del timer existente.

## Contrato de audio

### Eventos y perfiles

El timer emite solo estos eventos: `start`, `progress`, `stage` y `complete`. `assets.js` resuelve el perfil por el timer activo:

| Perfil | Inicio | Avance | Estados | Final |
|---|---|---|---|---|
| `dinosaur` | rugido amistoso corto | sonido de exploración corto | no aplica | rugido alegre + frase final amable |
| `airplane` | motor/despegue suave | pasada/vuelo corto | no aplica | llegada/aterrizaje + frase final amable |
| `lionBreathing` | inhalación guiada suave | no aplica | tres cambios a los 25 %, 50 % y 75 % de progreso, cada uno más calmo | exhalación tranquila + frase final amable |
| `default` | conserva el comportamiento actual mientras otros journeys no entren en este release | conserva comportamiento actual | no aplica | se sustituye por el final local amable del sistema |

Los perfiles de countdown se eligen desde el visual activo: `lionBreathing` usa león; `journey` usa el `journeyId` cuando existe un perfil específico; los demás usan `default`. Actividades no cambian de semántica en este release.

Cada evento se reproduce como máximo una vez por timer. Pausar, reanudar, rerenderizar, entrar/salir de modo para mostrar y repetir ticks no reemiten un cue ya disparado. En el león, los umbrales se definen por progreso para que un countdown de dos minutos tenga cues en 30, 60 y 90 segundos y otras duraciones conserven la misma narrativa proporcional. Si se salta un umbral porque la aplicación vuelve desde segundo plano, se reproduce a lo sumo el estado más reciente pendiente, nunca una ráfaga de cues atrasados.

### Secuencia final audible

- Dura entre **4.8 y 5.5 segundos** en el archivo final real, incluida la salida suave.
- Contiene una frase musical/sonora amable repetida con espacio, suficientemente perceptible en un celular normal; no usa timbres agudos agresivos ni alarma continua.
- Empieza una sola vez al completar y no queda en bucle. La próxima finalización legítima de otro timer puede reproducirla otra vez.
- `soft` y `noticeable` cambian volumen, no recortan ni alargan la duración narrativa.
- Con sonido desactivado no se crea audio. Vibración sigue siendo una preferencia separada.
- Si `HTMLMediaElement.play()` es bloqueado tras restaurar la app, la UI muestra la acción localizada para activar sonido. No se afirma que un fallback evite las reglas de autoplay.

Los archivos se almacenan bajo `assets/sounds/journeys/<profile>/` y cada id se registra una sola vez en `assets.js`. El fallback técnico solo se usa si el archivo no puede cargarse; su duración de final también debe cumplir 4.8–5.5 s, pero no sustituye la aceptación auditiva de los WAV finales.

## Datos, estados y fallos

- Agregar un valor a `COUNTDOWN_VISUALS` no requiere migrar ni reescribir datos existentes. `journey`, `trafficLight` y `circle` siguen normalizándose como hoy.
- Un valor de visual desconocido se normaliza al default existente, no se conserva como una ruta ni se interpola en HTML/CSS.
- Assets ausentes o fallidos muestran el fallback ya registrado para el visual correspondiente; no deben quebrar el timer ni ocultar el tiempo.
- Un sonido ausente, una promesa rechazada o una falta de soporte de audio no detiene el timer, no duplica historial y deja una advertencia accionable solo cuando el usuario puede resolver autoplay.
- Ninguna señal de audio, imagen, estado de animación o UI se persiste como una segunda fuente de progreso. El único dato temporal observable es `runtime.progress` derivado por `timerEngine.js`.

## PWA, cache y versión

Todos los WebP y WAV incorporados se agregan al mismo registry que alimenta el test de paridad y el precache. El release no permite publicar un asset que solo cargue online.

El diff que introduzca assets cacheados incluye, en el mismo commit de release:

1. archivos optimizados y validados;
2. registry de `assets.js` y metadatos de escena/perfil;
3. lista de precache del service worker;
4. bump idéntico de `APP_INFO.version`, `appVersion` y cache name;
5. pruebas de instalación limpia, upgrade desde la versión anterior y reload offline.

## Validación requerida

### Automatizada

- Extender los contratos Node sin dependencias para verificar que cada asset del registry existe, se precachea y no hay rutas huérfanas.
- Verificar paridad de versión/cache, ids de audio únicos, perfiles completos y que el final registra una duración WAV dentro de 4.8–5.5 s; inicio/progreso deben ser menores de 1.5 s.
- Probar con reloj controlado que cada evento se emite una vez, que pausa/reanudación y rerenders no duplican, y que un salto de background no reproduce una cascada de estados de león.
- Probar esquema: `lionBreathing` válido, valores desconocidos normalizados, datos existentes no migrados ni mutados incidentalmente.
- Probar que el render de cada escena consume el registry y que la progresión es `runtime.progress` acotado entre 0 y 1.
- Mantener los contratos existentes de storage scoped, recovery, timer, modo para mostrar y service worker.

### Navegador y teléfono

- Revisar en ES y EN, a 360, 390 y 430 px: countdown normal, avioncito, dinosaurio reescalado, león en sus cuatro estados y finalización.
- En cada ancho: no overflow horizontal, tiempo y narrativa legibles, controles adultos no quedan cubiertos y targets conservan el mínimo establecido.
- Con `prefers-reduced-motion`: no hay respiración/cámara/parallax continua; los cuatro estados siguen siendo comprensibles.
- Instalar en un origen limpio; probar online, offline, upgrade y reload con timer corriendo/pausado/finalizado.
- En el teléfono real: escuchar los cuatro perfiles, comparar `soft` y `noticeable`, confirmar que el final dura aproximadamente cinco segundos sin resultar estridente, probar sonido desactivado, autoplay tras reload y modo para mostrar.

La aceptación auditiva y estética exige revisión humana en celular. Los tests garantizan rutas, duración, una sola emisión y cache; no pueden certificar por sí solos que una ilustración o sonido sea agradable.

## Milestones de implementación previstos

1. **Contrato central y tests de caracterización:** enums, registry semántico, resolución de escena/cue, schema/i18n mínimo y pruebas antes de assets. Sin alteración visual de los usuarios existentes.
2. **Pack visual completo:** avión, león, recomposición del dinosaurio y responsive/reduced-motion; registry y precache se actualizan juntos.
3. **Pack sonoro y release PWA:** WAV finales, emisión por eventos, controles de autoplay, validación de dispositivo, bump coordinado, revisión, PR y merge autorizados.

Cada milestone se revisa contra `docs/quality-gates.md`. No se harán commits, push, PR ni merge sin autorización explícita de la usuaria.
