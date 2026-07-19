# Arquitectura y contratos globales

Estado de referencia: 2026-07-18. Aplicación vanilla, offline-first y sin servicios remotos.

## Propietarios únicos

| Área | Fuente de verdad | Regla |
|---|---|---|
| Identidad, versión, storage, límites, PIN y capacidades | `src/config.js` | Ningún consumidor inventa constantes equivalentes. |
| Datos iniciales, perfiles, actividades y preferencias | `src/seedData.js` | Los defaults se crean sin referencias mutables compartidas. |
| Texto visible y locale | `src/i18n.js` | Todo texto dinámico se obtiene con una clave; metadatos estáticos también se sincronizan. |
| Registry de ilustraciones y sonidos | `src/assets.js` | UI, precarga y cache parten del mismo inventario verificable. |
| Colores, tipografía, espacios, radios, sombras y motion | `styles/tokens.css` | Los demás CSS consumen tokens; no crean una segunda paleta. |
| Estado observable de la sesión | `src/state.js` | La UI renderiza estado; no guarda drafts importantes solo en el DOM. |
| Persistencia, import/export y reset | `src/storage.js` | Solo opera dentro del namespace de la app y valida el esquema completo. |
| Migración de datos | `src/dataMigrations.js` | Convierte versiones anteriores de forma determinista sin tocar raw futuro o fallido. |
| Orquestación de carga, recovery y saves UI/runtime | `src/persistence.js` | Convierte fallos de persistencia en rollback visible; ningún consumidor finge éxito. |
| Reloj y progreso | `src/timerEngine.js` | Existe un único runtime temporal; la UI nunca crea timers paralelos. |
| Revelado y auto-ocultado de controles | `src/presentationMode.js` | Coordina el hold adulto y la sesión efímera de la banda. |
| Registro PWA y wake lock | `src/pwa.js` | Opera únicamente sobre el scope/registro de esta app. |
| Shell offline y cache versionado | `service-worker.js` | Versión, cache y assets cambian coordinadamente. |

`service-worker.js`, `manifest.webmanifest` e `index.html` no pueden importar módulos de configuración durante su carga normal. Por eso las duplicaciones inevitables —versión, nombre, colores y lista de cache— deben estar cubiertas por una prueba de contrato que falle cuando diverjan.

## Flujo de datos

1. `loadDataWithStatus()` lee únicamente `rtg:app:v1`, informa el estado de compatibilidad y entrega un modelo runtime válido; `loadData()` conserva el wrapper que devuelve solo el modelo.
2. `persistence.js` aplica el resultado de carga, mantiene el recovery efímero y revierte el modelo temporal si un save queda bloqueado.
3. `state.js` conserva datos persistibles y estado efímero por separado.
4. `timerEngine.js` deriva `remainingSeconds` y `runtime.progress` de timestamps.
5. `ui.js` transforma estado ya validado en interfaz y emite intenciones.
6. Los handlers actualizan el dueño correcto y persisten solo cuando corresponde.

La aplicación no debe depender de nodos DOM sobrevivientes a un render. Los formularios que pueden provocar rerenders mantienen un draft explícito en estado efímero.

## Contrato de storage

- `APP_STORAGE_PREFIX = "rtg:"`.
- `STORAGE_KEY = "rtg:app:v1"`.
- La clave legacy permitida es exactamente `readyToddlerGo.v1` y solo se elimina mediante una acción explícita.
- Prohibidos `localStorage.clear()`, `sessionStorage.clear()` y barridos por claves ajenas.
- Reset reemplaza solo la clave actual; reparación de caches elimina solo caches y registros del scope de Ready, Toddler, Go!.
- Import acepta únicamente un objeto con versión compatible y esquema completo. Cada campo se normaliza por allowlist; se descartan propiedades desconocidas.
- Una versión distinta, un JSON corrupto —incluido `""`— o datos por encima de un techo persistido de seguridad se conservan byte por byte. Los saves ordinarios quedan bloqueados hasta que reset o import reemplacen explícitamente esa clave.
- En recovery se muestra una advertencia localizada persistente, se ofrece el raw original como descarga y ningún cambio temporal se presenta como guardado.
- Límites de edición y compatibilidad persistida son contratos distintos para texto y colecciones: la UI no crea valores por encima de sus máximos, pero datos legacy reconocidos dentro del techo de seguridad pueden conservarse y volver a exportarse sin truncado incidental.
- Todo valor persistido o importado se trata como texto no confiable antes de entrar a HTML, atributos, URLs o CSS.
- Export no incluye `activeTimer`; debe documentar expresamente cualquier otra omisión intencional.
- Una versión de datos nueva requiere migración determinista, prueba con la versión anterior y rollback documentado.

## Contrato del timer

- Solo `timerEngine.js` controla el intervalo. No se agregan `setInterval`, `setTimeout` recurrentes ni contadores visuales alternos.
- El progreso visual de journeys consume exclusivamente `runtime.progress`, acotado entre 0 y 1.
- Pausa conserva el restante; reanudación recalcula `endsAt`; `+1` usa la constante central; reinicio usa la duración vigente.
- Para un timer persistido, `endsAt = startedAt + durationSeconds × 1000 + totalPausedMs`; timestamps deben ser enteros seguros, la pausa acumulada no puede superar el tiempo de pared transcurrido y un estado completado no retiene `pausedAt`.
- Pausar en o después del deadline completa por tiempo; reanudar con el reloj movido hacia atrás conserva el estado pausado y nunca resta milisegundos.
- El editor crea actividades de hasta 60 minutos. Una actividad legacy válida puede conservar desde 1 segundo hasta 24 horas, editar otros campos sin redondear su duración e iniciarse sin truncado; `+1` nunca excede el máximo persistible del timer activo.
- Un timer activo sobreviviente a reload se restaura en la pantalla timer antes de mostrar Home.
- Un timer completado mientras la app estaba cerrada entra a la pantalla de finalización una sola vez y registra historial una sola vez.
- Nunca puede existir un timer activo invisible que bloquee iniciar otro.
- Salir a Home con un timer activo requiere una decisión explícita: continuar en segundo plano o terminar/cancelar según el contrato de producto aprobado.

### Máquina de recuperación mínima

| Estado persistido al abrir | Pantalla/acción requerida |
|---|---|
| Sin timer | Onboarding o Home. |
| Corriendo y aún vigente | Timer, runtime recalculado, controles según modo de visualización. |
| Pausado | Timer pausado con duración intacta. |
| Vencido y no finalizado | Completar una vez, registrar una vez y mostrar celebración. |
| Corrupto/incompatible | Aislar el timer inválido, preservar el resto de los datos y explicar la recuperación. |

## Contrato de “Modo para mostrar”

- Sustituye al lock overlay; no difumina ni cubre la escena.
- Mantiene visibles escena, personaje, progreso, tiempo y texto narrativo.
- Oculta pausa, `+1`, reinicio, finalizar y Home para evitar toques infantiles accidentales.
- Muestra un indicador discreto de modo protegido.
- `activeTimer.presentationMode` es el único estado persistido del modo.
- `state.presentationControlsVisible` es sesión efímera y nunca se exporta.
- Un hold de 1.25 segundos sobre el escudo revela la banda.
- La banda se oculta tras 8 segundos sin interacción, por acción explícita, blur o pestaña oculta.
- El escudo y la banda viven en `#presentation-controls`, fuera del subtree actualizado por `runtime`.
- Data v1 migra `screenLocked` a `presentationMode`; versiones futuras o fallos conservan el raw.

## Contrato de audio

- Los ids, archivos, volumen y momentos de reproducción se definen centralmente.
- Inicio, aviso, progreso opcional, final y tap tienen una matriz explícita; un id declarado no queda conectado por accidente a otro archivo.
- La preferencia por actividad tiene significado definido o se elimina mediante migración; no se persisten controles sin efecto.
- Toda promesa de `HTMLMediaElement.play()` se observa. Si el navegador exige gesto tras restaurar la app, se muestra “Toca para activar sonido”; no se finge que el fallback evade autoplay.
- Modo silencioso y vibración son decisiones separadas y comprobables.
- Los sonidos siguen siendo archivos locales, precargables y cacheados.

## Contrato PWA y offline

- El cache shell distingue recursos críticos de opcionales. Si falta un JS/CSS crítico, la instalación falla y conserva el worker anterior funcional.
- El precache del shell se instala como un lote completo con requests `cache: "reload"`; no activa una mezcla de módulos de versiones distintas.
- El fallback HTML solo responde a navegaciones/documentos, nunca a imágenes, audio o módulos.
- Escrituras asíncronas de cache permanecen vivas con `event.waitUntil()` cuando corresponda.
- Un bump de assets cacheados actualiza en el mismo milestone: registry, precache, `APP_VERSION`, `appVersion` y nombre de cache.
- Activación elimina solo caches con el prefijo de esta app.
- Reparar/actualizar opera sobre el registration y scope de esta app, no todos los service workers del origen.
- Manifest incluye identidad estable e iconos compatibles; instalación, primera carga, offline y upgrade se prueban por separado.

## Contrato de idioma

- Español e inglés tienen exactamente el mismo conjunto de claves.
- Ningún texto visible queda en el idioma contrario, incluidos botones administrativos, errores, unidades, fechas y estados vacíos.
- `document.documentElement.lang` cambia con el idioma activo.
- Fecha y hora usan el locale activo explícito, no el default accidental del sistema.
- Nombre, descripción y shortcuts del manifest se revisan como contenido localizado o se documenta el idioma canónico.

## Límite de `ui.js`

La auditoría encontró que `src/ui.js` concentra renders, navegación, formularios, PIN, import/export y delegación de eventos. No se propone un refactor masivo. La extracción será incremental por dominio y solo dentro de un milestone con pruebas de contrato:

1. helpers seguros de texto/atributos;
2. sesión adulta y Modo para mostrar;
3. draft del countdown;
4. pantallas visuales;
5. data management.

Cada extracción conserva la API observable y no mezcla cambios incidentales de timer, Settings, navegación, storage o service worker.

## Regla para aprobar un cambio transversal

Antes de implementar se identifica:

- dueño único del dato;
- consumidores afectados;
- migración necesaria;
- estados normal, vacío, error, reload y offline;
- idiomas ES/EN;
- anchos 360/390/430;
- interacción adulta e infantil;
- impacto en storage, timer, audio, assets y cache.

Si no se puede responder uno de estos puntos, el cambio todavía no está listo para código.
