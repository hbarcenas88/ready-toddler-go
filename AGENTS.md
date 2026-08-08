# Acuerdo operativo de Ready, Toddler, Go!

## Propósito

Ready, Toddler, Go! acompaña rutinas infantiles con tiempo claro, escenas de cuento y controles seguros. El resultado debe sentirse como un producto infantil premium y tranquilo, no como una herramienta administrativa decorada con iconos.

## Regla de lenguaje y colaboración

- Hablar en español con la persona usuaria, con explicaciones sencillas y orientadas al resultado.
- Antes de iniciar una ola, declarar si hace falta un subagente, qué modelo se propone y por qué. No usar Sol por defecto. Un revisor visual independiente puede usar Terra alto; verificaciones mecánicas pueden usar Terra medio.
- No interrumpir por documentación, diagnósticos, pruebas o tareas internas normales de una ola ya aprobada. Detenerse solo cuando cambie el alcance de producto, falte una decisión de contenido o se requiera autorización para publicar.
- Entregar siempre documentos reales como enlaces clicables; no sustituirlos por rutas de texto.

## Seguridad del repositorio y datos

- Nunca editar el checkout raíz si está detached ni modificar sus archivos no rastreados.
- Trabajar en un worktree enlazado y una rama `codex/` aislada. Antes de editar, comprobar rama, worktree y estado.
- Mantener `APP_STORAGE_PREFIX = "rtg:"`, `STORAGE_KEY = "rtg:app:v1"` y `dataVersion: 2`.
- Prohibidos `localStorage.clear()`, `sessionStorage.clear()` y cualquier operación sobre claves ajenas al namespace `rtg:`.
- Si cambian assets cacheados, registry, service worker y versión/caché se actualizan juntos y se prueban online/offline.
- No asegurar éxito en teléfono, PWA, audio, upgrade u offline sin evidencia observada en ese contexto.

## Flujo por ola

1. **Contrato**: inventario de pantallas, objetivo de producto, no-objetivos y matriz de assets/sonidos.
2. **Diseño compuesto**: canvas con pantallas y flujos completos; cada pantalla con ilustración debe exportar también cada visual interior como asset independiente. La composición valida experiencia, jerarquía y toque; los assets independientes permiten corregir un defecto puntual sin regenerar una pantalla aprobada. Nunca aprobar arte final sólo por un asset aislado ni un mockup que simule arte final con emoji, CSS decorativo o clipart.
3. **Especificación y plan**: documentar decisiones cerradas, pruebas y riesgos antes de código.
4. **Implementación enfocada**: TDD para comportamiento; cambios pequeños y reversibles dentro de la ola, no parches que contradigan el contrato.
5. **Revisión doble**: quien implementa verifica funcionalidad; un revisor independiente recorre la app como usuario final y revisa capturas reales.
6. **Candidato de release**: evidencia de interacción, 360/390/430 px, almacenamiento scoped, cache/PWA y `prefers-reduced-motion`.

Una aprobación de dirección autoriza los pasos internos de su ola. La publicación hacia `main` y cualquier acción externa irreversible se solicita una vez, en lenguaje sencillo, cuando exista un candidato verificable.

## Reglas visuales obligatorias

- Las ilustraciones infantiles son editoriales, cálidas, con profundidad y coherentes con los assets aprobados. No se usan emojis, iconos genéricos ni placeholders como contenido final.
- La pantalla debe sentirse como un lienzo continuo; controles, tiempo y escena se componen juntos. Se prohíben recuadros dentro de recuadros que reduzcan la historia a un adorno.
- Actividades, Quick Countdown y Viajes tienen responsabilidades distintas definidas en `docs/product/experience-contract.md`.
- Un personaje existente no se reutiliza fuera de su historia aprobada. El leoncito solo pertenece a la actividad **Calmarse**.
- Cada imagen registra procedencia, función narrativa, pantalla, estado y anchos validados en el registro de assets.
- Todo prompt para una pantalla nueva pide dos salidas: la pantalla compuesta y un asset independiente por cada ilustración que la compone. Un prompt correctivo puede pedir solo la pieza faltante o defectuosa si ya existe una composición aprobada; luego esa composición se vuelve a comprobar en el producto. Todo prompt prohíbe texto, marcas, firmas o caracteres accidentales dentro de cada asset.
- En journeys, personaje y destino conservan separación visible hasta `runtime.progress = 1`; el contacto ocurre únicamente en cero.

## Documentos que mandan

- `docs/architecture-and-contracts.md`: invariantes técnicas, datos, timer, PWA y audio.
- `docs/product/experience-contract.md`: mapa de producto y responsabilidades por pantalla.
- `docs/design-system/visual-contract.md`: sistema visual, composición y procedencia de assets.
- `docs/audits/`: hechos observados, no promesas.
- `docs/releases/experience-recovery/`: progreso, estado y verificación para esta recuperación.
- `docs/quality-gates.md`: pruebas técnicas; `verifier.md` traduce al usuario solo lo que puede evaluar de forma honesta.

Los borradores dentro de `.superpowers/` o `.superdesign/` son material de trabajo. No sustituyen los contratos versionados.
