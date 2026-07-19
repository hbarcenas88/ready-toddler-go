# Modo para mostrar — diseño aprobado

Estado: diseño funcional aprobado; pendiente de revisión del archivo y plan de implementación.

Base técnica: Gate A en `ccd12bf` (`fix: complete Gate A recovery safeguards`).

## Objetivo

Sustituir el lock overlay de pantalla completa por un “Modo para mostrar” que mantenga la historia y el tiempo visibles mientras evita que un niño active por accidente pausa, reanudación, `+1`, reinicio, finalización o Home.

El adulto debe poder revelar temporalmente esos controles con un gesto deliberado, sin detener ni alterar el countdown y sin introducir un segundo reloj funcional.

## Alcance

Este milestone incluye:

- eliminar el overlay bloqueante y sus destellos/blur;
- implementar los estados adulto, protegido, revelando y ventana adulta;
- reemplazar el campo persistido `activeTimer.screenLocked` por `activeTimer.presentationMode`;
- migrar storage e imports de `dataVersion: 1` a `dataVersion: 2`;
- mantener el namespace `rtg:` y la key `rtg:app:v1`;
- preservar el modo protegido tras reload;
- añadir pruebas automatizadas y validación móvil, accesible y offline;
- coordinar versión de app y cache en `1.0.12`.

Quedan fuera:

- sonidos, autoplay y vibración;
- nuevos assets o journeys;
- rediseño visual general de Home, timer o finalización;
- cambios a Settings, PIN, perfiles, historial o navegación general;
- cambios a la aritmética del timer o a `runtime.progress`.

## Decisiones aprobadas

- La migración será explícita: no se conservará `screenLocked` como alias interno permanente.
- `activeTimer.presentationMode` será un booleano persistido.
- La ventana adulta será estado de sesión y nunca se guardará en `localStorage`.
- El hold durará 1.25 segundos.
- La ventana adulta se ocultará tras 8 segundos sin interacción.
- Una interacción de pointer o teclado dentro de la banda reiniciará esos 8 segundos.
- Habrá acciones separadas para “Ocultar controles” y “Salir de Modo para mostrar”.
- El gesto y la banda vivirán fuera del subtree que se vuelve a renderizar con cada tick.

## Máquina de estados

| Estado | Persistido | Sesión | Interfaz |
|---|---:|---:|---|
| Adulto | `presentationMode: false` | controles temporales cerrados | controles normales y acción “Mostrar al niño” |
| Protegido | `presentationMode: true` | `presentationControlsVisible: false` | escena completa y escudo de protección |
| Revelando | `presentationMode: true` | hold activo | escudo con progreso continuo |
| Ventana adulta | `presentationMode: true` | `presentationControlsVisible: true` | banda compacta de controles |
| Completado | `presentationMode: false` | sesión limpia | celebración y acción de Home |

### Transiciones

| Origen | Evento | Destino | Efecto persistido |
|---|---|---|---|
| Adulto | Activar “Mostrar al niño” | Protegido | guardar `presentationMode: true` |
| Protegido | Soltar/cancelar antes de 1.25 s | Protegido | ninguno |
| Protegido | Completar hold | Ventana adulta | ninguno |
| Ventana adulta | 8 s de inactividad | Protegido | ninguno |
| Ventana adulta | “Ocultar controles” | Protegido | ninguno |
| Ventana adulta | “Salir de Modo para mostrar” | Adulto | guardar `presentationMode: false` |
| Ventana adulta | Pausa/reanudar o `+1` | Ventana adulta | guardar solo el cambio normal del timer y reiniciar auto-hide |
| Ventana adulta | Reiniciar | Adulto | reiniciar timer con `presentationMode: false` |
| Cualquier estado activo | Completar o Home | Completado/Home | limpiar el modo junto con el lifecycle normal |
| Protegido | Reload | Protegido | conservar `presentationMode: true`; no restaurar la ventana adulta |

Si el timer vence durante el hold o mientras la banda está visible, se cancelan hold, animación y auto-hide antes de mostrar la finalización.

Al ocultarse la página o perder foco, un hold en curso se cancela y una ventana adulta abierta vuelve inmediatamente al estado protegido. Al regresar a la app no quedan controles adultos expuestos.

## Migración de datos v1 → v2

### Contratos que no cambian

- `STORAGE.appStoragePrefix` continúa siendo `rtg:`.
- `STORAGE.key` continúa siendo `rtg:app:v1`.
- No se llama `localStorage.clear()` ni se inspeccionan/modifican keys ajenas a `rtg:`.
- Datos corruptos, inseguros, futuros o no soportados permanecen byte por byte intactos.

### Registro central

`src/dataMigrations.js` contendrá un registro explícito de migraciones puras. La migración v1→v2:

1. clona el objeto candidato sin mutar el valor parseado original;
2. si existe `activeTimer`, asigna `presentationMode: Boolean(activeTimer.screenLocked)`;
3. elimina `activeTimer.screenLocked`;
4. asigna `dataVersion: 2`;
5. no modifica perfiles, actividades, preferencias, historial ni timestamps.

La función devuelve un candidato; no escribe storage por sí misma.

### Pipeline de carga

1. Leer una sola vez `rtg:app:v1`.
2. Si no existe, crear defaults v2.
3. Parsear JSON sin modificar el raw.
4. Rechazar sin escribir datos corruptos, inseguros, futuros o versiones sin ruta registrada.
5. Para v1 seguro, migrar en memoria.
6. Normalizar y validar completamente el candidato v2.
7. Escribir v2 solamente después de que todas las validaciones pasen.
8. Si la escritura falla, conservar el raw v1 y activar un estado localizado de recuperación de migración.

La escritura de migración será la única excepción controlada al guard que normalmente bloquea versiones distintas de la actual. No se relajará `canOverwriteStoredData()` para saves ordinarios.

### Import/export

- Nuevos exports declaran `dataVersion: 2` y continúan excluyendo timers activos.
- Un export v1 válido se migra en memoria antes de su validación final.
- Un import v1 que contenga un timer activo sigue siendo inválido; la migración no amplía el contrato de export.
- Imports futuros, corruptos o fuera de límites siguen rechazándose sin escribir.

## Arquitectura de componentes

### `src/config.js`

- subir `STORAGE.dataVersion` a `2`;
- subir `APP_INFO.version` a `1.0.12`;
- añadir `PRESENTATION_MODE.holdMs = 1250`;
- añadir `PRESENTATION_MODE.autoHideMs = 8000`.

No se repetirán estos valores en UI, CSS, tests o documentación ejecutable.

### `src/dataMigrations.js`

Módulo puro para detectar rutas soportadas y migrar candidatos de storage/import. No conoce el DOM ni llama `localStorage`.

### `src/storage.js`

Orquesta detección de versión, safety limits, migración, normalización, escritura final y estados de recuperación. Expone una ruta de preparación de imports que devuelve el candidato actual, en lugar de validar v1 como si ya fuera v2.

### `src/state.js`

Añade `presentationControlsVisible`, inicializado en `false`, con setters explícitos. Este estado no forma parte de `state.data` ni se exporta.

### `src/presentationMode.js`

Controlador único de interacción de sesión:

- iniciar/cancelar hold;
- mantener exactamente un `requestAnimationFrame` durante el hold;
- revelar controles al cumplir 1.25 segundos;
- mantener exactamente un timeout cancelable de auto-hide;
- reiniciar el plazo con interacción adulta;
- ocultar controles y limpiar listeners/timers;
- reaccionar a `visibilitychange`, blur, finalización y navegación.

El controlador no calcula tiempo restante ni progreso narrativo.

### `src/timerEngine.js`

Reemplaza `setScreenLocked()` por acciones semánticas para entrar/salir del modo. Usa el rollback central de `persistCurrentData()` y limpia la sesión al reiniciar, completar o ir a Home.

### `index.html` y `src/ui.js`

`index.html` añade un `#presentation-controls` hermano de `#app`. La UI principal continúa renderizando escena, tiempo y texto; el contenedor estable renderiza solo el escudo o la banda adulta.

El renderer del contenedor estable usa una firma mínima —idioma, estado protegido, visibilidad temporal y estado running/paused— y no reemplaza su DOM durante ticks que no cambian esa firma. Así el hold, el pointer capture y el foco sobreviven al render de `runtime`.

Los controles protegidos no se esconden únicamente con CSS: no se renderizan en `#app`, por lo que no reciben foco, clicks ni pointer events.

### i18n y estilos

Todos los textos nuevos se añaden con paridad exacta ES/EN. Colores, radios, sombra, targets, motion y safe areas usan `styles/tokens.css`; no se codifican valores visuales repetidos en componentes.

El overlay, panel y textos antiguos de lock se eliminan cuando ya no tienen consumidores.

## Interacción detallada

### Entrada

En el estado adulto, la acción “Mostrar al niño” persiste `presentationMode: true`. Si el save falla, Gate A restaura el modelo anterior y muestra el aviso persistente existente; la UI no aparenta estar protegida.

### Protegido

La escena, personaje, progreso, tiempo y frase narrativa permanecen visibles. El escudo es un control estable con nombre accesible e instrucción breve. Un click/tap casual no cambia estado.

### Hold

Pointer y teclado (`Space`/`Enter`) comparten el mismo lifecycle. El progreso visual se actualiza con `requestAnimationFrame` solo durante el gesto y se cancela ante:

- `pointerup`, `pointercancel` o pérdida de captura;
- `keyup` antes del umbral;
- blur o pestaña oculta;
- finalización, reinicio o navegación.

La animación no usa blur ni flash. Con `prefers-reduced-motion`, conserva un cambio de estado perceptible sin animación continua; el tiempo requerido no cambia.

### Ventana adulta

La banda contiene pausa/reanudar, `+1`, reinicio, finalizar, Home, “Ocultar controles” y “Salir de Modo para mostrar”. Las acciones destructivas conservan las confirmaciones existentes; este milestone no cambia su semántica.

Una interacción de pointer o teclado dentro de la banda reinicia el auto-hide, salvo que la propia acción complete, navegue o salga del modo. `Escape` oculta la banda y vuelve al escudo.

## Foco y accesibilidad

- Targets interactivos: mínimo 44 × 44 CSS px.
- Al completar el hold, el foco pasa al primer control de la banda.
- Al ocultar la banda, el foco vuelve al escudo.
- Al salir del modo, el foco vuelve a “Mostrar al niño”.
- La transición a protegido se anuncia una vez mediante un status localizado; no se anuncia en cada tick.
- El estado no depende solo del color.
- No existe contenido adulto oculto pero enfocable.
- El flujo funciona con pointer, touch y teclado.
- ES y EN caben sin overflow horizontal a 360, 390 y 430 px.

## Manejo de errores y concurrencia

- Solo puede existir un hold, un animation frame y un timeout de auto-hide.
- Iniciar un gesto nuevo cancela limpiamente el anterior.
- Un tick del countdown no reinicia ni cancela el hold.
- El auto-hide nunca modifica `startedAt`, `endsAt`, `pausedAt`, `totalPausedMs`, `durationSeconds` ni `runtime.progress`.
- Una escritura bloqueada revierte la mutación temporal mediante el mecanismo de Gate A.
- Un timer que vence durante cualquier transición completa y registra historial exactamente una vez.
- Una migración fallida no deja una mezcla v1/v2 en storage.

## Estrategia de pruebas

### Automatizadas

- v1 con `screenLocked: true`, `false` y ausente migra correctamente a v2;
- `screenLocked` desaparece del resultado normalizado;
- todos los demás campos se preservan semánticamente;
- versiones futuras y datos inseguros conservan el raw byte por byte;
- fallo de escritura durante migración conserva v1 y activa recuperación;
- export v1 válido se prepara e importa; import inválido o futuro se rechaza;
- activación/desactivación persiste y hace rollback si el save falla;
- hold corto no revela; hold completo revela una sola vez;
- interacción reinicia auto-hide; timeout y acción explícita ocultan;
- completar/reiniciar/Home limpia todos los recursos de sesión;
- el timer sigue derivando el journey exclusivamente de `runtime.progress`;
- diccionarios ES/EN conservan paridad;
- registry offline y service worker incluyen el nuevo módulo;
- app y cache quedan coordinados en `1.0.12`.

### Navegador

Ejecutar en ES y EN, a 360, 390 y 430 px:

1. iniciar countdown y actividad;
2. activar modo protegido;
3. comprobar que taps casuales no ejecutan controles;
4. cancelar un hold corto y completar uno de 1.25 segundos;
5. pausar/reanudar, añadir un minuto y comprobar el reinicio de 8 segundos;
6. ocultar explícitamente y salir del modo;
7. reiniciar, finalizar y volver a Home;
8. recargar corriendo, pausado y protegido;
9. dejar vencer durante hold y durante ventana adulta;
10. validar teclado, foco, reduced motion, targets y overflow.

Para cada ancho se captura evidencia de timer adulto, protegido, banda revelada y finalización.

### PWA y upgrade

- instalar/abrir una versión `1.0.11` con datos v1 y timer activo bloqueado;
- actualizar a `1.0.12` y comprobar migración a protegido sin perder el timer;
- verificar que el shell nuevo se instala como lote completo;
- recargar offline corriendo, pausado y protegido;
- confirmar que no aparece una mezcla de módulos ni un blank screen;
- confirmar que ninguna key ajena al namespace cambia.

## Criterio de aceptación

El milestone se considera terminado solo cuando:

- ya no existe overlay de pantalla completa, blur ni flash;
- un toque casual no puede ejecutar controles adultos;
- el adulto revela controles en 1.25 segundos con feedback estable;
- la banda se oculta a los 8 segundos o por acción explícita;
- reload protegido vuelve protegido;
- timer, historial, storage scoped y PWA/offline pasan sus gates;
- 360, 390 y 430 px pasan en ES y EN;
- la migración v1→v2 y los exports v1 tienen cobertura;
- no se mezclaron sonidos, assets ni rediseño general en el cambio.
