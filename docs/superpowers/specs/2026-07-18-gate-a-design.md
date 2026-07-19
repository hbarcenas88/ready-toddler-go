# Gate A — Integridad y red de seguridad

Estado: aprobado para implementación el 2026-07-18. Corrección post-review autorizada el mismo día. No autoriza un nuevo commit ni push.

## Objetivo

Eliminar los dos bloqueos P0 antes de modificar el lock, los sonidos o el diseño:

1. restaurar de forma determinista cualquier timer válido después de recargar;
2. impedir que datos persistidos o importados creen HTML ejecutable y rechazar imports estructuralmente inválidos.

## Restricciones

- Mantener `APP_STORAGE_PREFIX = "rtg:"` y `STORAGE_KEY = "rtg:app:v1"`.
- No usar clears globales ni tocar claves de otras apps.
- Mantener un solo runtime de timer y `runtime.progress` como fuente visual.
- Mantener la app vanilla, offline-first y sin dependencias externas.
- No cambiar Modo para mostrar, PIN, audio, Settings, navegación ni estrategia PWA salvo lo indispensable para recuperar el timer y proteger datos.
- Todo archivo cacheado modificado exige bump coordinado de versión/cache.
- No hacer commit sin autorización explícita.

## Enfoques considerados

### A. Módulos puros y tests Node integrados — elegido

- `src/startup.js` decide la pantalla inicial a partir del modelo ya normalizado.
- `src/dataSchema.js` contiene normalización por allowlist y validación estricta de import.
- `src/html.js` contiene el único escape de texto/atributos.
- Tests con `node:test` usando detección nativa de ES modules y ejecución sin aislamiento entre archivos; no se agrega package manager ni dependencia.

Ventajas: límites claros, pruebas rápidas y cambios pequeños en `app.js`, `storage.js` y `ui.js`. Permite probar la lógica sin navegador y validar el comportamiento real después.

### B. Parches directos en archivos existentes — descartado

Reordenar `app.js`, ampliar `normalizeData()` dentro de `storage.js` y escapar interpolaciones una por una en `ui.js`. Es más corto al inicio, pero conserva las tres responsabilidades críticas dentro de archivos ya acoplados y dificulta regresiones automatizadas.

### C. Reescritura de UI con nodos DOM — descartado

Eliminaría gran parte del riesgo de `innerHTML`, pero cambiaría toda la capa de render y las interacciones. Es un refactor transversal incompatible con el alcance de Gate A.

## Diseño técnico

### Recuperación del timer

Secuencia de bootstrap:

1. cargar y normalizar datos;
2. establecer idioma y datos en estado;
3. reconciliar el runtime del timer;
4. resolver la pantalla inicial;
5. suscribir/renderizar;
6. registrar PWA y audio como hasta ahora.

`resolveInitialScreen(data)` devuelve `timer` cuando existe un timer normalizado con estado `running`, `paused` o `completed`. Si no existe, respeta onboarding/Home. Un timer vencido se completa mediante el guard idempotente existente antes de resolver la pantalla; una segunda inicialización no agrega otro historial.

Un active timer corrupto nunca llega a startup: la normalización lo convierte en `null` y preserva el resto de los datos.

### Schema y normalización

`normalizeData(data, language)` construye un objeto nuevo con las únicas propiedades persistibles reconocidas. Defaults provienen de `seedData.js`; límites y enums provienen de `config.js`. Objetos, arrays y propiedades desconocidas no se copian mediante spread abierto.

Se normalizan por separado:

- settings;
- profiles y favoritos;
- activities y nombres localizados;
- countdown preferences;
- history;
- active timer.

IDs deben cumplir un patrón local seguro; números se acotan; strings se limitan; enums vuelven a default; arrays se limitan y deduplican. `journeys` siempre se regenera desde seed. `activeProfileId` debe referenciar un perfil existente.

`validateImport(candidate)` exige el envelope exportado, arrays no vacíos y registros completos/tipados. Un import rechazado no escribe storage. Propiedades adicionales de un import válido se descartan durante normalización.

### Render seguro

`escapeHtml()` y `escapeAttribute()` viven en `src/html.js`. Todo valor de perfil, actividad, historial, timer o clave de storage que entre en template HTML pasa por el helper correcto. Valores de registry/config siguen considerándose internos, aunque se escapan cuando ocupan atributos dinámicos.

La prueba de integración de render usa `renderApp()` real con datos hostiles y confirma que `<img>`, `<svg>` y atributos inyectados aparecen como texto escapado, no como markup.

Se agrega CSP en `index.html` como defensa en profundidad compatible con módulos, service worker, assets locales y styles inline existentes. CSP no sustituye schema ni escape.

## Manejo de errores

- JSON corrupto al cargar: conservar comportamiento actual de recuperación a defaults.
- Modelo guardado parcialmente válido: salvar campos reconocibles y reemplazar los inválidos por defaults.
- Import inválido: devolver `false`, no llamar `replaceData()` y mostrar el error localizado actual.
- Active timer inválido: descartarlo sin borrar perfiles, actividades, preferencias o historial válidos.
- Timer vencido al abrir: completar una sola vez y mostrar finalización.

## Addendum post-review — compatibilidad no destructiva

La revisión técnica del commit `968d70f` añadió cuatro precisiones al diseño, sin ampliar Gate A:

1. `loadDataWithStatus()` distingue storage vacío, versión actual, JSON corrupto y versión incompatible. Una versión distinta de la actual nunca se migra implícitamente ni se reescribe mediante un save ordinario. Solo reset o import confirmados pueden reemplazarla.
2. Los límites editables permanecen pequeños y centralizados, mientras un techo persistido mayor conserva texto legacy. Un valor antiguo por encima del límite editable puede conservarse sin permitir que la UI cree uno nuevo equivalente.
3. Un timer persistido solo sobrevive si timestamps, duración, pausa y deadline cumplen la ecuación del motor y las invariantes específicas de `running`, `paused` o `completed`.
4. El editor crea actividades de hasta 60 minutos. Una actividad legacy válida de hasta 24 horas puede conservarse, editarse sin reducción forzada e iniciarse con exactamente su duración almacenada. El timer activo y `+1` nunca superan el techo persistido de 24 horas.

Todos los writes ordinarios y exports pasan por la normalización central. Los valores incompatibles no se reparan mediante mutaciones parciales dispersas en la UI.

La segunda revisión y la aceptación PWA añadieron estas precisiones:

5. La presencia de la clave se comprueba con `raw === null`; un valor existente `""` es corrupto, bloquea la migración legacy y se conserva exactamente.
6. Los máximos del editor no son máximos históricos. Colecciones legacy dentro de techos persistidos mayores hacen round-trip; superar un techo duro activa recovery en lugar de recortar.
7. Recovery vive en estado efímero, muestra una advertencia ES/EN, revierte writes bloqueados y permite descargar el raw antes de reset/import.
8. La pausa acumulada queda acotada por tiempo transcurrido; pausar vencido completa y una regresión de reloj no genera delta negativo.
9. El input de actividad acepta segundos arbitrarios y conserva exactamente la duración original cuando solo se edita otro campo.
10. Un nuevo shell se precachea completo con fetch fresco antes de activar; la aceptación debe incluir upgrade desde cache anterior además de reload offline.

## Pruebas y aceptación

- RED/GREEN para resolver running, paused, completed y ausencia de timer.
- Caracterización de timer vencido: historial exactamente uno incluso tras reinicializar.
- RED/GREEN para rechazo de perfiles/actividades vacíos o mal tipados.
- RED/GREEN para eliminación de propiedades desconocidas y active timer corrupto.
- RED/GREEN del render real con strings hostiles.
- Contratos estáticos: versión/cache, assets, i18n, namespace, cero clears globales y un solo intervalo.
- Browser aislado: reload corriendo, pausado, vencido y render de nombre hostil.
- Smoke de onboarding, Home, preset, pausa/reanuda, `+1`, terminar y reset scoped.
- Revisión 360/390/430 para confirmar que Gate A no introdujo cambios visuales.
- Validación offline básica después del bump coordinado.

## Fuera de alcance

- Modo para mostrar y PIN.
- Autoplay, sonidos y wake lock.
- Refactor general de `ui.js`.
- Rediseño y assets del avioncito/dinosaurio.
- Correcciones P1/P2 restantes del service worker (fallback por tipo y lifetime de writes), manifest o tokens.
