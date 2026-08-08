# Estado — recuperación de experiencia

| Campo | Estado actual |
|---|---|
| Ola | 1 — contrato, auditoría y dirección de canvas |
| Rama de trabajo | `codex/experience-recovery` |
| Código de producto | sin cambios en esta ola |
| Baseline automatizado | 88/88 pruebas Node pasan |
| Dirección de producto | aprobada |
| Dirección visual fuente | Storybook de Stitch revisado y aprobado por la persona usuaria; falta reproducirlo funcionalmente en la app. |
| Biblioteca fuente de assets | Revisada: Inicio, Actividades, Cuenta Rápida, ocho rutinas y seis viajes tienen exports Stitch catalogados; todavía no son assets runtime. |
| Calmarse | Leoncito canónico fijado; la calma cambia con ambiente/movimiento del mismo personaje, no con swaps de diseños distintos. |
| Plan de ejecución | Definido en tres olas: [base y actividades](../../superpowers/plans/2026-08-02-storybook-foundation-and-activities.md), [viajes y cuenta rápida](../../superpowers/plans/2026-08-02-storybook-journeys-and-quick-countdown.md), y [release/verificación](../../superpowers/plans/2026-08-02-storybook-release-and-verification.md). |
| Assets finales nuevos | ninguno integrado todavía |
| Audio final nuevo | ninguno |
| Publicación | no solicitada |
| Teléfono/PWA/offline/audio real | pendiente de evidencia futura |

## Bloqueos conocidos

## Actualización observada — 2026-08-08, Ola 2 en gate

- La cuenta rápida ya expone solamente `Viajes` y `Semáforo`; la galería permite descubrir y elegir seis viajes sin un selector oculto. La selección sobrevivió a alternar el modo visual y el foco de teclado se verificó en español.
- No se aprueba la Ola 2 ni se prepara release todavía: `car-finish/goal.webp` es una casa en vez de una meta; `train-station/goal.webp` contiene UI capturada en lugar de una estación aislada. Son incoherencias visibles para un niño.
- Dependencia exacta: dos assets Stitch aprobados, transparentes y sin texto/UI/marcas (meta para el auto y estación/andén para el tren). Una vez integrados se repite el gate visual completo y la revisión independiente.

## Actualización observada — 2026-08-02, Ola 1

- La Ola 1 está aprobada dentro de su alcance: las ocho actividades usan escenas locales por capas, el selector de rutinas futuras usa ocho familias ilustradas y los timers no usan emoji ni placeholder.
- Revisión independiente en origen local fresco: 360, 390 y 430 px sin desborde horizontal observado; en `Calmarse` hay una sola instancia del leoncito canónico, el tiempo es legible y los controles permanecen alcanzables.
- La suite local más reciente pasó 108/108 y `git diff --check` está limpio. No hubo commit, publicación, cambio de versión, cache, service worker ni claves de storage.
- La aprobación del release sigue bloqueada por la Ola 2: Quick Countdown todavía ofrece `Calma y respiración` y `Círculo`. Debe limitarse a `Viajes` y `Semáforo`; el león queda solo en `Calmarse`.
- Teléfono real, PWA instalada, offline, upgrade, sonido/autoplay y reduced-motion observado en dispositivo siguen pendientes; no se presentan como aprobados.

- `git ls-remote` no puede consultar GitHub desde esta máquina por `SEC_E_NO_CREDENTIALS`; no se afirmará estado remoto sin otra evidencia.
- La calidad final de imágenes y sonidos necesita fuentes aprobadas y revisión en pantallas reales.
- La dirección Storybook y la biblioteca fuente ya están aprobadas; falta ejecutar la primera ola sin sustituirlas por arte inventado.
## Actualización observada — 2026-08-08, destinos corregidos (gate no aprobado)

- El bloqueo de los dos assets anteriores queda reemplazado por la observación local: las rutas activas de auto y tren mostraron meta/estación ilustradas, sin fallback genérico ni texto/UI incrustado visible; el contrato automático de destinos limpios también pasó.
- La Ola 2 sigue bloqueada: el Browser integrado no mantuvo de forma atribuible los overrides solicitados de 360/390/430 px (lecturas locales llegaron a 1280×720 tras pedir 360×800), por lo que no se puede aprobar esa cobertura responsive. En el final del auto, el control visible `Back Home` se superpuso al protagonista; no se confirma que protagonista y destino permanezcan despejados ni que el destino quede detrás en los seis casos.
- Corrección posterior revisada: un Journey terminado ahora mantiene `Listo` y su único retorno dentro de la zona superior de lectura; los controles inferiores quedan vacíos. La cobertura responsive atribuible 360/390/430 sigue pendiente.
