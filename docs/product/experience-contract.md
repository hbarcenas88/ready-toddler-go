# Contrato de experiencia de producto

**Estado:** dirección de recuperación aprobada; todavía no autoriza cambios de interfaz.  
**Fecha:** 2026-07-31.  
**Propósito:** impedir que una decisión de contenido, ilustración o navegación vuelva a mezclarse con otra pantalla por comodidad técnica.

## Promesa de Ready, Toddler, Go!

La app acompaña a un niño en rutinas reales con un tiempo visible y una historia tranquila. La experiencia debe transmitir: “sé qué toca hacer, cuánto falta y qué está pasando”, incluso para quien no lee los segundos.

La app no es un catálogo de iconos ni un temporizador genérico con ilustraciones decorativas. Cada pantalla tiene una función clara y una composición continua.

## Mapa de experiencias

| Experiencia | Para qué sirve | Qué puede aparecer | Qué no puede aparecer |
|---|---|---|---|
| Inicio | Elegir de forma rápida una rutina o un countdown. | Entrada ilustrada a Actividades y Quick Countdown; favoritos reales. | Mosaico de mini-tarjetas, emojis como arte, selector escondido para contenido importante. |
| Actividades | Elegir una rutina cotidiana y ponerle tiempo. | Tarjetas ilustradas, duración, favorito y edición discreta. | Personajes reutilizados fuera de su historia, placeholders o emoji como visual final. |
| Timer de actividad | Acompañar una sola rutina. | Escena de esa rutina, tiempo claro, frase corta y controles seguros. | Escena de Viaje, controles sobre el elemento protagonista, interfaz ajena a la tarjeta que la inició. |
| Quick Countdown | Iniciar un tiempo rápido, sin elegir una rutina. | Dos modos: **Viajes** y **Semáforo**; presets y tiempo personalizado. | León, círculo, actividades camufladas como “visuales”, selector de arte sin contexto. |
| Viajes | Convertir el paso del tiempo en una historia espacial. | Escena protagonista, personaje, destino, ruta y llegada al cero. | Ilustración reducida a miniatura, meta tocada antes de cero o UI cubriendo la historia. |
| Finalización | Celebrar y ofrecer el siguiente paso. | Resultado, ilustración coherente, una acción principal y una secundaria. | Confeti aislado, ruido excesivo o un final visual sin relación con la actividad. |
| Ajustes, perfil, historial y ayuda | Configurar y consultar sin romper el tono del producto. | Superficie clara, jerarquía serena, iconografía funcional consistente. | El mismo mosaico de tarjetas decorativas de las pantallas infantiles. |

## Actividades actuales y familias ilustradas

Las ocho actividades iniciales son el primer lote completo. Todas reciben un visual de cuento definido como familia, no un icono temporal.

| Actividad | Escena narrativa | Familia reutilizable para nuevas actividades |
|---|---|---|
| Lavarse los dientes | Baño cálido, espejo, espuma y una cinta de pasta de colores. | Baño y autocuidado. |
| Lavarse las manos | Lavabo amable y burbujas que suben suavemente. | Baño y autocuidado. |
| Vestirse | Habitación, armario y ropa preparada para el siguiente paso. | Habitación y preparación. |
| Recoger juguetes | Bloques, peluche y trenecito viajan hacia un canasto visible. | Juego y orden. |
| Comer | Mesa acogedora, plato colorido y ambiente familiar. | Cocina y mesa. |
| Ir al baño | Ambiente respetuoso: banquito, puerta y objetos de rutina; nunca se representa intimidad corporal. | Baño y autocuidado. |
| Calmarse | El leoncito existente guía respiración en su propio entorno de calma. | Calma y regulación. |
| Salir de casa | Mochila, zapatos alineados y puerta con luz exterior. | Transición y salida. |

Las nuevas actividades deben elegir una familia aprobada —baño, habitación, juego, cocina, transición o calma—. Nunca reciben automáticamente un emoji. Si una rutina requiere un mundo nuevo, se añade a la siguiente producción de assets con storyboard y aprobación de pantalla compuesta.

## Decisiones cerradas

### Calmarse: personaje y progreso

- `Calmarse` usa un **solo leoncito canónico** durante toda la sesión. Las variantes que no conservan el mismo diseño, encuadre y vestuario no se intercambian como si fueran frames.
- La historia de regulación se expresa con respiración mínima del mismo personaje, luz ambiental y motitas lentas derivadas de `runtime.progress`; con movimiento reducido, esos cambios se comunican por estado sin animación continua.
- El asset fuente seleccionado y las piezas excluidas se registran en `docs/superpowers/specs/2026-08-02-storybook-asset-integration-design.md`. Aún no es un asset runtime ni modifica el timer.

- **Leoncito:** pertenece solamente a `Calmarse`. No aparece como opción de Quick Countdown ni representa higiene, comida, vestirse o viajes.
- **Personajes durante la nueva identidad:** la pieza aprobada del leoncito es la fuente canónica de `Calmarse` y no se intercambia por otras poses incompatibles. En Viajes, dinosaurio y avioncito se revisarán dentro de su escena compuesta antes de decidir, con la persona usuaria, si se conservan, se recomponen o se reemplazan. Nunca se pegan assets heredados por conveniencia para aparentar continuidad.
- **Quick Countdown:** conserva solo `Viajes` y `Semáforo`. Se retira `Círculo`; se retira el visual de respiración con león de este flujo.
- **Viajes:** la elección de viaje debe convertirse en una galería comprensible, no depender de un `<select>` como descubrimiento principal. Perrito, avión, carro, cohete, tren y dinosaurio pasan por la misma revisión de escala y narrativa; no se considera terminado un viaje porque solo dinosaurio o avión tengan buena composición.
- **Semáforo:** es un modo de espera claro y amable; se diseña como una escena propia, no como tres círculos CSS sin mundo visual.
- **Personajes:** no se inventa uno nuevo por tarjeta. Cualquier protagonista infantil recurrente se aprueba una sola vez en el canvas y luego se reutiliza con consistencia.

## Sonido como parte de la experiencia

El sistema actual de tonos es prototipo técnico, no dirección sonora final. El futuro pack distingue:

- señales de sistema: toque, confirmación, inicio, aviso y final;
- foley contextual: burbujas, mochila, juguetes, despegue u otros efectos que tengan sentido;
- identidad musical breve: opcional y suave, nunca una alarma agresiva;
- accesibilidad: la historia debe comprenderse sin sonido, y el sonido no reemplaza tiempo ni texto.

Los assets finales de audio tendrán origen y permiso de uso registrados. Una pieza musical generativa puede servir como motivo o ambiente; los cues cortos deben ser controlables, breves y consistentes.

## No objetivos de esta recuperación

- No cambiar el modelo de storage, migrar `dataVersion` ni tocar datos del teléfono.
- No añadir login, analítica, API remota, framework o fuentes externas.
- No crear nuevos journeys o actividades sin una familia visual aprobada.
- No publicar una mezcla de estilo anterior y nuevo como release para usuarios.
