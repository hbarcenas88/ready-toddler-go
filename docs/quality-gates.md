# Quality gates por milestone

Antes de iniciar cualquier cambio visual, completar el [Gate de producción visual](visual-production-gate.md). La validación técnica no sustituye su revisión humana de coherencia editorial, narrativa y procedencia de assets.

Estas validaciones son obligatorias y se ejecutan sobre el cambio real antes de commit. No existe autorización permanente para commits, pushes, instalaciones o upgrades.

## 1. Arranque local

PowerShell, desde cualquier ubicación:

```powershell
Set-Location 'C:\Users\analu\OneDrive\Documents\Timmer for Kids'
python -m http.server 8809 --bind 127.0.0.1
```

Abrir `http://127.0.0.1:8809/`. Para una corrida desechable sin mezclar localStorage previo, usar otro puerto/origen, por ejemplo `8810`.

No abrir `index.html` con `file://`: módulos y service worker necesitan HTTP(S).

## 2. Gate de repositorio

```powershell
git status --short --branch
git diff --check
git diff --name-only
git branch -vv --all
git log -10 --oneline --decorate
git remote -v
git worktree list
```

Revisar cada archivo listado. `.superpowers/` y `migration_handoff/` son artefactos locales no trackeados en la auditoría del 2026-07-18; no deben entrar por accidente en un commit.

## 3. Gate estático sin dependencias

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/*.test.mjs
Get-ChildItem src -Filter *.js | ForEach-Object { node --check $_.FullName }
node --check service-worker.js
```

El runner Node sin dependencias externas comprueba:

- versión de app, `appVersion` y nombre de cache coordinados;
- los 17 assets runtime del registry existen y coinciden con el precache;
- todos los módulos `src/*.js` forman parte del shell offline;
- claves ES/EN idénticas, con 179 entradas por idioma;
- ausencia de `localStorage.clear()` y `sessionStorage.clear()`;
- `APP_STORAGE_PREFIX = "rtg:"` y `STORAGE_KEY = "rtg:app:v1"`;
- un único intervalo del timer;
- rechazo del envelope superficial anterior y round-trip de un export válido;
- normalización por allowlist de writes/exports, descarte de propiedades desconocidas y aislamiento de timer corrupto;
- storage futuro, corrupto, vacío existente o inseguro no se reescribe y expone recovery con respaldo raw;
- límites editables separados de techos persistidos, sin truncar texto ni colecciones legacy compatibles;
- invariantes temporales de `activeTimer`, carreras pause/deadline, techo de `+1`, paridad entre duración aceptada/runtime y reload protegido;
- precache atómico y fresco antes de activar un nuevo shell;
- `seedData.js` consume `STORAGE.dataVersion` en vez de duplicarlo;
- preservación de una clave de otra app durante replace/reset;
- recuperación de timer running/paused/completed, migración v1→v2 e historial idempotente al vencer;
- render seguro de strings hostiles y presencia de CSP local-only.

Los gates de MIME, referencias i18n usadas, paleta/tokens, accesibilidad y estrategia avanzada del service worker siguen siendo trabajo futuro; no se atribuyen a esta suite.

Playwright no fue necesario para descubrir los fallos de esta auditoría. Una suite Playwright dev-only sería útil para regresiones de reload, foco y viewport, pero su instalación requiere autorización separada y no debe convertirse en dependencia runtime.

## 4. Gate funcional de navegador

Ejecutar en ES y EN, con viewport 360, 390 y 430 px:

| Flujo | Validación |
|---|---|
| Onboarding | avanzar, omitir, persistir y no reaparecer indebidamente; |
| Home | presets, favoritos, navegación y cero overflow; |
| Countdown custom | draft sobrevive cambiar journey/visual; validación de 0 y máximos; |
| Actividad | iniciar, pausar, reanudar, `+1`, reiniciar, finalizar y Home; |
| Modo para mostrar | activar; tap casual inocuo; hold <1.25 s cancela; hold completo revela; interacción reinicia 8 s; auto-hide; ocultar; salir; blur protege; |
| Reload corriendo | vuelve al timer correcto y continúa por timestamp; |
| Reload pausado | vuelve pausado y permite continuar/cancelar; |
| Reload vencido | registra y celebra exactamente una vez; |
| Perfil/actividad | crear, editar, favorito, borrar y restaurar defaults; |
| PIN | entrar/salir de modo infantil, cambiar PIN con PIN actual y expiración de sesión; |
| Import/export | round-trip, rechazo de schema inválido y texto hostil renderizado como texto; |
| Reset | conserva todas las claves ajenas al namespace; |
| Accesibilidad | teclado, foco, nombre de diálogo, lector de pantalla y targets 44 px; |

Para cualquier cambio visual capturar evidencia de Home, timer normal, Modo para mostrar y finalización en los tres anchos.

La evidencia visual debe identificar los assets reales usados. Si no existe arte aprobado para una pantalla, el mockup usa un wireframe neutro claramente marcado; no usa emojis, iconos aleatorios ni arte CSS como falso definitivo.

## 5. Gate de timer y persistencia

- Probar normal, pausa, reanudación, `+1`, reinicio, final temprano y final por tiempo.
- Repetir reload en normal, pausado, protegido y justo después de vencer; confirmar que el modo protegido persiste sin exponer la banda.
- Probar upgrade de datos v1→v2: `screenLocked` migra a `presentationMode`; raw futuro o fallido queda intacto.
- Confirmar que historial no se duplica.
- Confirmar que no aparece un timer activo invisible.
- Confirmar que `runtime.progress` es monotónico mientras corre, estable pausado y acotado 0…1.
- Ejecutar un harness con una clave ajena y verificar que reset, migración, import y reparación la conservan.
- Probar datos corruptos y una versión incompatible; confirmar que el JSON raw queda byte por byte intacto y que saves ordinarios no lo reemplazan.

## 6. Gate de audio y dispositivo real

En Chrome/Edge desktop y al menos el teléfono donde se usa la app:

- primera interacción activa audio;
- inicio, aviso y final se oyen según preferencia;
- silent mode no emite audio;
- reload/restauración solicita un toque si autoplay está bloqueado;
- pausa/reanudación no duplica avisos;
- vibración es opcional y no reemplaza el mensaje visual;
- wake lock se adquiere al correr, se recupera tras volver visible y se libera al completar/salir;
- bloqueo de permiso o falta de soporte no rompe el timer.

Los navegadores pueden rechazar `play()` con `NotAllowedError` sin gesto del usuario; la solución es una reactivación visible, no ocultar el error. Referencia: [MDN Autoplay guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay).

## 7. Gate PWA/offline

Con DevTools > Application y en un origen de prueba limpio:

1. registrar el SW y confirmar scope correcto;
2. verificar que el cache esperado contiene todo el shell crítico;
3. activar Offline y recargar Home y timer;
4. comprobar que requests de imagen/audio nunca reciben HTML fallback;
5. simular fallo de un JS crítico y confirmar que el nuevo SW no activa incompleto;
6. subir una versión de prueba y validar install → waiting/activate → cleanup, incluyendo un cliente con cache de la versión anterior y protected reload;
7. reparar la app y confirmar que no actualiza/elimina registrations vecinos;
8. probar instalación en Android y, si es objetivo, iOS.

Para compatibilidad de instalación se requieren iconos raster de respaldo y una identidad estable en manifest. Referencias: [web.dev Web App Manifest](https://web.dev/learn/pwa/web-app-manifest?hl=en) y [web.dev Add a web app manifest](https://web.dev/articles/add-manifest?authuser=19&hl=en).

## 8. Gate de assets y versión

Si cambia un asset cacheado, el mismo diff debe incluir:

- archivo optimizado;
- entrada y metadatos en `src/assets.js`;
- cache/precache sincronizado;
- `APP_VERSION`, `appVersion` y cache version alineados;
- verificación de dimensiones, transparencia y MIME;
- prueba online/offline y upgrade desde la versión anterior.

No aprobar un bump parcial ni “arreglar” una lista manual sin prueba de paridad.

## 9. Definition of Done

Un milestone solo cierra cuando:

- alcance y no-objetivos están escritos;
- tests del síntoma original fallan antes y pasan después;
- gates aplicables tienen evidencia fresca;
- botones/interacciones, storage scoped y PWA/cache/offline fueron auto-revisados;
- ES/EN y 360/390/430 pasaron cuando aplica;
- no hay cambios incidentales;
- documentación y versión están sincronizadas;
- la usuaria autoriza el commit enfocado.
