# Auditoría profunda de consistencia — 2026-07-18

## Resultado ejecutivo

El repositorio migrado contiene una app funcional y coherente en sus invariantes básicos: vanilla, offline-first, sin dependencias externas, storage scoped y un solo runtime de timer. La auditoría no recomienda empezar por un rediseño. Encontró dos bloqueos P0 que deben corregirse primero:

1. un timer activo no recupera su pantalla después de reload y uno pausado puede impedir iniciar otro sin ofrecer salida;
2. datos persistidos/importados se interpolan en `innerHTML` sin escape sistemático y el import valida demasiado poco.

El lock actual debe reemplazarse por “Modo para mostrar”: su destello y dificultad no son solo visuales. El DOM del botón mantenido se reconstruye durante los ticks, mientras el gesto depende de un timeout de tres segundos. Después de los P0, el orden recomendado es Modo para mostrar, audio/wake lock, fundación visual, dinosaurio+avioncito y resto de pantallas.

Esta auditoría agregó únicamente documentación. No cambió código, assets, storage, versión, service worker ni Git history.

## Actualización de implementación — Gate A

Estado al 2026-07-18: Gate A fue commiteado como `968d70f`, publicado en `codex/gate-a` y abierto como draft PR #1. La corrección post-review autorizada permanece sin commit/push en el working tree y coordina app/cache en `1.0.11`. La auditoría original que sigue debajo conserva el baseline `1.0.7`.

- **P0-1 resuelto en Gate A:** startup reconcilia el runtime antes de elegir pantalla y restaura timers `running`, `paused` y `completed`. Un timer vencido durante ausencia se completa una sola vez; dos inicializaciones dejan exactamente una entrada de historial.
- **P0-2 resuelto en Gate A:** normalización por allowlist, validación estricta de import, límites centralizados, escape único de texto/atributos y CSP local-only. Un JSON estructuralmente inválido no reemplazó perfil, idioma ni historial en el origen aislado.
- **Red de seguridad ampliada:** 42 pruebas Node sin dependencias cubren además storage futuro/corrupto/vacío/unsafe no reescribible, recovery persistente, export normalizado, texto y colecciones legacy no truncadas, coherencia temporal del timer, segundos arbitrarios y precache atómico.
- **Aceptación de navegador:** reload running y paused volvió al timer; `+1`, pausa/reanudar y final temprano funcionaron; una actividad de 10 segundos conservó exactamente la duración tras editar solo su nombre; el reload offline funcionó con el servidor apagado y un cliente nuevo quedó sin warnings/errors.
- **Responsive:** la corrida inicial encontró 21–22 px de overflow a 360 px y ninguno a 390/430. Las validaciones calibradas de Gate A a 360/390/430 CSS px no reprodujeron overflow. El único CSS nuevo corresponde al warning de recovery; la confirmación en dispositivo real sigue pendiente.
- **Límites vigentes:** se probó localmente upgrade desde un cache anterior inconsistente a `1.0.11`, pero no instalación/upgrade ni audio/wake lock en el teléfono real. El fallback por tipo y lifetime del cache runtime siguen en P1-5.

### Corrección técnica post-review

- Una versión distinta de `STORAGE.dataVersion`, un JSON corrupto —incluido `""`— o datos sobre un techo duro permanece byte por byte en `rtg:app:v1`; recovery bloquea writes, revierte cambios temporales y ofrece respaldo raw.
- La UI consume límites editables desde `config.js`; el schema usa techos persistidos separados para conservar texto y colecciones legacy, y todo export/write ordinario se normaliza por allowlist.
- `activeTimer` valida enteros seguros, orden temporal, ecuación de deadline, pausa acumulada acotada y campos permitidos por estado; pausar vencido completa y un reloj hacia atrás no resta pausa.
- Actividades nuevas siguen limitadas a 60 minutos; una actividad legacy válida de 1 segundo a 24 horas conserva su valor y el runtime ya no la trunca. `+1` queda acotado al máximo persistible.
- `seedData.js` consume `STORAGE.dataVersion`; no mantiene un segundo literal de versión.
- **Browser post-review:** reload running/paused, `+1`, final temprano y edición legacy de 10 segundos pasaron; límites 80/160/120/16 aparecieron en los formularios; 360/390/430 no mostraron overflow.
- **PWA post-review:** el navegador reprodujo una pantalla blanca por mezcla de módulos cacheados; `1.0.11` cambió install a un lote completo con requests frescos. El mismo cliente actualizó a shell consistente, un cliente nuevo tuvo consola limpia y Home recargó offline con Python detenido.

Comando de evidencia:

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/*.test.mjs
```

## Alcance y método

- Lectura completa de los diez archivos de `migration_handoff/` antes de cualquier edición.
- Diagnóstico Git y entorno de solo lectura.
- Lectura completa de HTML, manifest, service worker, 15 módulos JS y cuatro CSS.
- Inventario de imports, funciones, estado, i18n, valores repetidos, assets y sonidos.
- Flujos aislados en `http://127.0.0.1:8810`, sin tocar producción ni el teléfono.
- Pruebas a 360, 390 y 430 px.
- Harnesses aislados para storage/import/reset y VM para install/fetch del service worker.
- Verificación de sintaxis con Node.

Limitaciones:

- no se modificó ni inspeccionó el localStorage del teléfono;
- la usuaria confirmó que no existe JSON de respaldo para importar;
- no se completó una prueba de instalación/upgrade PWA en dispositivo real;
- la consulta CLI al remoto falló por credenciales Schannel;
- delete de actividad requiere confirmación manual porque la automatización no activó el control destructivo;
- no existe suite automatizada instalada.

## Estado confirmado al inicio de la migración

La tabla siguiente conserva el baseline previo a Gate A. El estado vigente de rama, commit, PR y versión está registrado en “Actualización de implementación — Gate A”.

| Área | Estado |
|---|---|
| Ruta | `C:\Users\analu\OneDrive\Documents\Timmer for Kids` |
| Rama | `main...origin/main` |
| HEAD local | `af7aacbae79f0cae0c2d02c7ecd1f5cc1a34b3c1` |
| Remote configurado | `https://github.com/hbarcenas88/ready-toddler-go.git` |
| Worktree | principal, sin worktrees adicionales reportados |
| Modificados trackeados al iniciar | ninguno |
| No trackeados al iniciar | `.superpowers/`, `migration_handoff/` |
| App | `1.0.7` |
| Service worker | `appVersion = 1.0.7`, cache `ready-toddler-go-v1.0.7` |
| Storage | prefijo `rtg:`, clave `rtg:app:v1`, dataVersion 1 |
| Assets runtime | 17 en registry y 17 rutas de assets en SW; todos existen |
| Assets físicos | 20; tres SVG fuente de dinosaurio no están en runtime/cache |
| Dependencias | sin `package.json`, lockfile, framework, CDN o API remota |
| Tests/CI/build | no existen |

### Git

En el diagnóstico inicial, el ref local y el ref remoto almacenado coincidían en el mismo commit, pero `git ls-remote --heads origin` devolvió `SEC_E_NO_CREDENTIALS`. Esa limitación quedó superada después: la rama `codex/gate-a` se publicó y el draft PR #1 se creó correctamente.

`git diff --check` no mostró errores de whitespace; sí avisos esperables por `core.autocrlf=true` sobre conversión LF→CRLF cuando Git vuelva a tocar archivos.

## Diferencias de máquina frente al handoff

| Componente | Handoff | Máquina actual | Impacto |
|---|---|---|---|
| Ruta | `C:\Users\320007817\OneDrive - Philips\Documents\Timmer for Kids` | `C:\Users\analu\OneDrive\Documents\Timmer for Kids` | Scripts/documentos con ruta absoluta antigua no son portables. |
| Windows | máquina anterior no fijada con precisión | NT 10.0.26200.0 | Revalidar browser/PWA. |
| PowerShell | no fijado | 5.1.26100.8875 | Evitar cmdlets exclusivos de PowerShell 7. |
| Git | 2.54.0.windows.1 | 2.54.0.windows.1 | Sin diferencia. |
| Python PATH | 3.12.10 | 3.14.5 | Servidor local disponible; posible diferencia de MIME/comportamiento menor. |
| Node/npm PATH | ausentes | Node 24.16.0 / npm 11.13.0 | Permite checks; no autoriza instalar paquetes. |
| Codex runtime | Node 24.14, Python 3.12.13, pnpm 11.7 bundle | no hay workspace runtime bundle configurado; Desktop activo | Usar herramientas disponibles, no asumir bundle previo. |
| Navegadores | no fijados | Chrome 150.0.7871.124; Edge 150.0.4078.65 | Repetir PWA en versiones reales actuales. |
| Git remoto | operativo en el handoff | consulta live bloqueada por credenciales | Bloquea confirmar/push, no la auditoría local. |

## Archivos y datos locales faltantes

- No se encontraron los PNG originales de dinosaurio mencionados en el handoff (`background.png`, `character.png`, `goal.png`). Los WebP runtime y SVG fuente sí existen, por lo que la app no queda rota.
- No hay composición por capas del avioncito; solo `assets/illustrations/journeys/airplane-airport.svg` como fallback.
- No hay JSON exportado. La usuaria indicó que su data vigente vive en localStorage del teléfono y que no desea importar un backup.
- No hay credencial CLI funcional para consultar GitHub.
- No hay tests, runner, linter, CI ni diseño acordado en `.md` antes de esta auditoría.
- `.superpowers/` contiene prototipos visuales locales no trackeados. Debe decidirse explícitamente si se conservan como exploración, se ignoran o se documenta su reemplazo; no incluirlos incidentalmente.

## Invariantes que sí pasan

- No se encontró `localStorage.clear()` ni `sessionStorage.clear()`.
- Las operaciones actuales de reset y limpieza de legacy usadas en harness preservaron una clave ajena.
- `getAppStorageSummary()` enumeró únicamente claves `rtg:`.
- Existe un solo `setInterval`, dentro de `timerEngine.js`.
- Journey usa `runtime.progress` (`src/ui.js:277`); no hay timer visual paralelo.
- ES y EN tienen 166 claves cada uno, sin diferencias de conjunto ni referencias inexistentes.
- Los 17 assets runtime declarados coinciden con las 17 rutas cacheadas y respondieron 200/MIME correcto localmente.
- Los cinco WAV son locales, mono, 44.1 kHz, 16-bit y pequeños.
- Todos los módulos JS y el service worker pasaron `node --check` en la corrida de auditoría.

Estos resultados son baseline, no sustituyen pruebas de regresión después de un cambio.

## Hallazgos y fixes concretos

### P0-1 — Timer activo invisible o bloqueado tras reload — resuelto en Gate A

**Evidencia.** `src/app.js:9-20` decide Onboarding/Home antes de `initializeTimerRuntime()`. El runtime se recupera, pero la pantalla no. En navegador:

- reload corriendo mostró Home; con lock, el overlay quedó sobre Home;
- el timer terminó en background sin mostrar finalización;
- reload pausado mostró Home y un preset nuevo no inició porque ya existía un timer no completado.

**Impacto.** La función central de la app puede quedar inaccesible y el historial/fin visual pueden divergir.

**Fix listo para implementar.**

1. Crear una función central `resolveInitialScreen(data, runtime)`.
2. Inicializar/reconciliar timer antes de decidir la pantalla.
3. Implementar la máquina de recuperación de `architecture-and-contracts.md`.
4. Hacer idempotente completar/registrar al vencer durante ausencia.
5. Impedir que un timer activo quede invisible; Home debe ofrecer volver al timer si ese estado se permite.
6. Añadir regresiones para running, paused, expired y protected reload.

**Aceptación.** Los cuatro estados se restauran correctamente, historial no duplica y siempre existe una salida visible.

### P0-2 — Import/persistencia pueden inyectar HTML ejecutable — resuelto en Gate A

**Evidencia.** Una prueba guardó el nombre inocuo `<b>Peque</b>` y Home creó un nodo `<b>`, confirmando interpretación HTML. `renderApp()` reemplaza `root.innerHTML` (`src/ui.js:56-75`) y varias plantillas interpolan perfil/actividad sin `escapeHtml`. `validateImport()` (`src/storage.js:88-98`) solo verifica forma superficial; objetos vacíos de perfil/actividad fueron aceptados. `replaceData()` conserva propiedades inesperadas mediante spread amplio.

**Impacto.** Un JSON hostil o datos corruptos pueden ejecutar markup/handlers, romper pantallas y acceder al storage del mismo origen. El prefijo `rtg:` no protege frente a JavaScript ya ejecutándose en el origen.

**Fix listo para implementar.**

1. Definir schema/normalizadores por allowlist para settings, profiles, activities e history.
2. Limitar longitudes, tipos, enums, números y URLs/asset ids permitidos.
3. Crear helpers únicos `escapeText`/`escapeAttribute` o migrar nodos de usuario a `textContent`.
4. Auditar todas las interpolaciones persistidas, no solo el nombre del perfil.
5. Rechazar import inválido antes de escribir y mostrar errores localizados por campo.
6. Añadir CSP meta compatible como defensa en profundidad, sin tratarla como sustituto del escape.
7. Probar payloads con tags, comillas, atributos y propiedades extra; deben mostrarse como texto o rechazarse.

**Aceptación.** Ningún valor importado/persistido crea nodos o atributos ejecutables; schema inválido no modifica storage.

### P1-1 — Lock overlay inestable y contrario al objetivo real

**Evidencia.** El overlay cubre 390×844 con blur. `renderLockOverlay()` está en `src/ui.js:602-605`; el hold se maneja alrededor de `src/ui.js:732`. El timer notifica y `renderApp()` reconstruye el subtree durante el gesto. Controles de fondo siguen en el árbol accesible y no hay semántica de diálogo/inert.

**Fix listo para implementar.** Reemplazarlo por el contrato “Modo para mostrar” de los documentos de arquitectura/diseño: controles ocultos, escena visible, estado de hold fuera del subtree de tick y revelado de 1–1.5 segundos.

**Aceptación.** Cien ticks no cancelan el gesto; toques casuales no accionan controles; no hay flash/blur; teclado y lector de pantalla tampoco llegan a controles ocultos.

### P1-2 — Draft del countdown se pierde al cambiar preferencias

**Evidencia.** Con segundos y etiqueta escritos, cambiar journey guardó preferencias y rerenderizó todo; el formulario volvió a 0:00 y etiqueta vacía. El modal se genera desde defaults en `src/ui.js:554-568`.

**Fix listo para implementar.** Modelar `customCountdownDraft` efímero en estado; actualizarlo por input/change; renderizar desde el draft; limpiar solo en cancel/start exitoso. Alternativamente limitar el rerender al fragmento sin destruir el formulario, conservando un solo patrón global.

**Aceptación.** Journey, visual e idioma definido por producto no borran duración/etiqueta; cerrar sí descarta según contrato.

### P1-3 — Protección adulta se puede evadir y no tiene sesión coherente

**Evidencia.** Desde child mode fue posible volver a adult controls sin PIN. “Cambiar PIN” solo pidió el nuevo PIN. Un unlock correcto dejó la sección abierta indefinidamente; el rerender cerró el accordion, obligando a reabrirlo.

**Fix listo para implementar.** Crear `adultSession` efímera central con expiración/alcance; exigir PIN actual para cambiarlo y para salir de child mode; preservar sección/detalle después de validar; invalidar al navegar, ocultarse la app o expirar según decisión de producto.

**Aceptación.** Todas las rutas protegidas consultan el mismo guard; no hay bypass por select, rerender o deep action.

### P1-4 — Sonido no se recupera después de reload sin gesto

**Evidencia.** El flujo iniciado por usuario sonó. Tras reload con timer activo, el final produjo `NotAllowedError`; Web Audio también quedó bloqueado. Solo start/almost/finish usan sonidos (`src/timerEngine.js:47,167,225`), mientras otros ids/configuraciones están declarados sin UX efectiva.

**Fix listo para implementar.** Estado central `audioReady/audioBlocked`; observar `play()`; CTA localizada de reactivación; matriz de triggers/preferencias; eliminar o conectar ids mediante decisión explícita. No intentar eludir la política del navegador.

**Aceptación.** Tras restaurar, la UI explica y reactiva audio con un toque; nunca promete sonido silenciosamente.

### P1-5 — Estrategia avanzada del service worker — mitigación parcial en Gate A

**Evidencia.** La simulación original hizo fallar `./src/ui.js`; install resolvió porque cada asset se capturaba como opcional. En aceptación posterior, un cliente recibió `persistence.js` nuevo y `state.js` viejo y quedó en blanco. Gate A corrigió esta parte con `cache.addAll()` y requests `cache: "reload"`; el upgrade local y reload offline pasaron. Aún quedan abiertos el fallback HTML para requests no-documento y la escritura runtime sin `event.waitUntil()`.

**Fix restante listo para implementar.** Separar explícitamente `CRITICAL_SHELL` y `OPTIONAL_ASSETS` si se desean opcionales; limitar fallback HTML a `request.mode === "navigate"`/document; estrategia por tipo; mantener `cache.put` vivo; pruebas VM y navegador.

**Aceptación.** Un JS crítico ausente conserva el worker anterior; imágenes/audio offline nunca reciben HTML; update completo activa y limpia solo caches propios.

### P1-6 — Wake lock no sigue el ciclo de vida

**Evidencia.** Se solicita al iniciar/reiniciar, pero no se readquiere en `visibilitychange`, resume o bootstrap restaurado. Los navegadores pueden liberarlo al quedar inactiva la página.

**Fix listo para implementar.** Controlador idempotente derivado de `activeTimer.status`, preferencia y visibilidad; listener de release/visibility; adquirir al restaurar/reanudar y liberar al pausar/completar/salir según contrato.

**Aceptación.** Bloquear/desbloquear teléfono o cambiar de app no deja el journey corriendo sin readquirir cuando vuelve visible.

### P2-1 — Sistema visual no centralizado y escena demasiado pequeña

**Evidencia.** Hay 44 tokens declarados, 40 usados, 10 sin consumo y 38 apariciones de color crudo fuera de tokens. A 390 px el stage de dinosaurio fue aproximadamente 316.7×190 dentro de una tarjeta de 358 px; personaje ~107.7×81.1 y meta ~82.3×35.9. Los controles consumen ~176 px verticales.

**Fix listo para implementar.** Primero completar tokens semánticos y reemplazar valores crudos por lotes; luego construir shell scene-first y mover escalas/anchors por asset a `assets.js`. No ajustar cada pantalla con overrides aislados.

**Aceptación.** Check automático de paleta, escena dominante en tres anchos, targets ≥44 px y mismo sistema en Home/timer/final.

### P2-2 — Fuentes de verdad duplicadas o estado sin efecto

Casos confirmados:

- versión/nombre/theme duplicados entre config, HTML, manifest y SW sin test;
- `createDefaultData()` hardcodea `dataVersion: 1` (`src/seedData.js:159-163`) en vez de `STORAGE.dataVersion`;
- pasos `[0,15,30,45]` no consumen `customSecondsStep`;
- umbral de audio 10, toast 2600 y etapas .42/.72 están hardcodeados;
- prefijo de cache y wake lock `"screen"` se duplican mientras constantes quedan sin uso;
- `settings.countdownVisual`, `countdownPreferences.defaultVisual`, `profile.preferredLanguage` y `settings.language` se solapan;
- `showCountdownNumbers` se persiste sin control de Settings;
- `data.journeys` persiste, pero UI usa `JOURNEYS` importado y export lo omite;
- favorito existe por actividad y perfil; la sincronización iguala perfiles;
- `soundPreference` por actividad no afecta el sonido;
- varios ids de sonido y `THEME_REGISTRY` no tienen consumidor.

**Fix listo para implementar.** Crear test de contratos; decidir dueño/canonical por cada duplicación; migrar datos antes de eliminar campos; remover solo dead state confirmado y en milestones relacionados.

### P2-3 — Accesibilidad e interacción incompletas

**Evidencia.** Favorito/editar midieron 40 px; modales carecen de `aria-labelledby`, focus trap y Escape; fondo no se vuelve inert; toggles booleanos son selects con textos ambiguos; contenido de details requiere validación manual de lector.

**Fix listo para implementar.** Primitivas centrales de botón/modal/disclosure/toggle y matriz teclado/lector; no parches por pantalla.

### P2-4 — Instalabilidad PWA frágil

**Evidencia.** Manifest solo declara SVG, sin `id`, raster 192/512 de respaldo ni `apple-touch-icon`.

**Fix listo para implementar.** Generar iconos locales 192/512 y maskable, fijar `id`/`start_url`/scope coherentes, agregar touch icon si iOS es objetivo y probar instalación/upgrade real.

### P2-5 — Reparación PWA toca registrations vecinos

**Evidencia.** `clearAppCaches()` limita caches por prefijo, pero solicita `.update()` a todos los service-worker registrations del origen (`src/pwa.js:11-22`).

**Fix listo para implementar.** Conservar registration propio al registrar o consultar por scope exacto; actualizar únicamente ese registro.

### P2-6 — Globalización incompleta

**Evidencia.** `removeOldStorageKey` en español contiene texto inglés (`src/i18n.js:118`); `formatDurationBadge()` hardcodea “min”; history usa `toLocaleString()` sin locale; HTML/manifest/noscript arrancan en inglés.

**Fix listo para implementar.** Unidades y fechas con locale activo, corrección de clave, estrategia de metadatos estáticos y prueba de paridad/render por idioma.

### P3 — Deuda menor localizada

- `renderActivityCard()` V1 está muerto; V2 es el consumidor real.
- arrays mutables de perfil default pueden compartirse entre instancias por spread superficial.
- animación `pop` puede sobrescribir el `translateX(-50%)` de celebración.
- ~~storage corrupto cae a defaults sin mensaje/recuperación exportable~~ — resuelto en Gate A con recovery persistente y respaldo raw.
- `startInProgress` debe limpiarse en `finally` ante excepción síncrona.

Resolver únicamente dentro del milestone dueño y con regresión; no hacer un “cleanup” transversal.

## Consistencia de assets y audio

### Assets

- Dinosaurio: WebP runtime válidos — fondo 1200×675 RGB (56,308 B), personaje 640×482 RGBA (65,418 B), meta 640×279 RGBA (65,484 B).
- Dinosaurio también conserva tres SVG fuente no cacheados; su rol debe documentarse.
- Avión, carro, perrito, cohete y tren usan SVG fallback pequeños (220×160); no equivalen a escenas por capas.
- No se detectaron URLs externas en source/assets.

### Audio

- `start.wav` 0.285 s; `almost-done.wav` 0.370 s; `finish.wav` 0.570 s; `progress-soft.wav` 0.090 s; `tap.wav` 0.045 s.
- `completeSoft` y `completeNoticeable` apuntan al mismo `finish.wav`; hoy la intensidad cambia volumen, no identidad sonora.
- La preferencia `soundPreference` de actividades no tiene efecto.

Antes de “atacar sonidos” se debe aprobar la matriz trigger × preferencia × volumen × vibración × fallback y luego probar teléfono real.

## Estado de centralización

| Fuente esperada | Estado | Acción |
|---|---|---|
| `config.js` | parcial | eliminar hardcodes/duplicaciones con test de contrato; |
| `seedData.js` | parcial | defaults profundos, schema y campos canónicos; |
| `i18n.js` | buena paridad, cobertura incompleta | corregir textos/unidades/locale/metadatos; |
| `assets.js` | registry runtime alineado | convertirlo en fuente verificable del SW y agregar metadata del avión; |
| `tokens.css` | incompleto | consolidar paleta/escala antes del rediseño; |
| docs de diseño/arquitectura | inexistentes antes | creados por esta auditoría; mantenerlos con cada decisión. |

Conclusión: la app está centralizada parcialmente, pero todavía permite varias verdades simultáneas. La corrección debe comenzar con contratos automáticos y migraciones pequeñas, no con un refactor total.

## Backlog recomendado por milestones

### Gate A — Integridad y red de seguridad

- regresiones mínimas sin dependencia para versiones/assets/i18n/storage;
- recuperación del timer;
- schema/normalización/escape de datos;
- baseline de reload y offline.

No cambia el diseño. Es prerequisito para trabajar con seguridad.

### Milestone 1 — Modo para mostrar y sesión adulta

- retirar lock overlay;
- implementar modo protegido y hold 1–1.5 s;
- unificar guards de PIN/sesión;
- preservar interacción accesible y reload.

### Milestone 2 — Sonidos y lifecycle

- matriz sonora aprobada;
- estado de autoplay/reactivación;
- preferencias con efecto real;
- wake lock y visibility lifecycle;
- validación en teléfono.

### Milestone 3 — Fundación visual

- tokens completos;
- primitivas de tarjeta/botón/modal;
- Home y shell de timer scene-first;
- responsive 360/390/430 y ES/EN.

### Milestone 4 — Dinosaurio y avioncito

- reescala/recorrido del dinosaurio;
- assets por capas del avioncito;
- registry/cache/version coordinados;
- offline y upgrade.

### Milestone 5 — Consistencia restante

- actividades, finalización, journeys restantes;
- PWA install polish, i18n/metadatos y deuda P2/P3;
- no mezclar con nuevas funciones no aprobadas.

Cada milestone requiere plan breve, autorización, cambio enfocado, pruebas y autorización separada de commit.

## Riesgos que bloquean continuar

Los tres bloqueos originales de Gate A ya tienen implementación, regresiones y aceptación local. Antes de merge o de iniciar Modo para mostrar todavía bloquean:

1. obtener autorización separada de commit/push para el patch correctivo;
2. revalidar el draft PR después de publicar ese commit;
3. mantener el PR en draft hasta una decisión explícita de merge.

No bloquean trabajar localmente, pero siguen pendientes en milestones posteriores:

- instalación/upgrade PWA, audio y wake lock en dispositivo real;
- overflow preexistente de 360 px;
- assets por capas definitivos del avioncito.

## Próxima tarea propuesta, sin implementar

Publicar, con autorización, la corrección post-review de Gate A y revalidar el PR draft. Después, planificar **Modo para mostrar** como milestone enfocado; audio/wake lock y rediseño permanecen separados.

Playwright no es obligatorio para este cierre. El navegador integrado y los tests Node cubren el alcance actual; una instalación Playwright dev-only sigue requiriendo autorización separada.
