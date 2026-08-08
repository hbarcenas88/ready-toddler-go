# Progreso — recuperación de experiencia

## 2026-08-02

- Se revisaron los exports individuales de Stitch para Inicio, Actividades, Cuenta Rápida, ocho rutinas y los seis viajes. Se conservaron fuentes de composición y assets por pieza; no se copió HTML, URLs remotas ni temporizadores simulados al repositorio.
- El primer lote de actividades queda cubierto con escenas de dientes, manos, vestirse, juguetes, comer, baño, calmarse y salir de casa. El asset de vapor con el texto accidental `detalles-vapor` queda excluido.
- Para `Calmarse`, la persona usuaria aprobó un solo leoncito canónico. Las otras poses no se usarán como frames porque cambian diseño/encuadre; la regulación se expresará mediante luz, motitas y respiración del mismo asset derivadas de `runtime.progress`.
- La decisión y el inventario se consolidaron en `docs/superpowers/specs/2026-08-02-storybook-asset-integration-design.md`. No hubo cambios de producto, cache, versión, storage ni publicación.
- Con la aprobación de la especificación se descompuso el trabajo en tres planes enlazados: base Storybook y ocho Actividades, seis Viajes con Cuenta Rápida, y una sola ola de release/cache `1.0.16`. Para rutinas futuras se usará un selector de familia visual aprobada; no se volverá al emoji como arte de producto. Aún no hay cambios de producto ni Git publicados.

- Ola 1 implementada y revisada: intake reproducible de 17 roles de assets, registry de ocho familias de actividad, canvas Storybook común, selector ilustrado para rutinas personalizadas y timers de actividad por capas.
- QA local en orígenes frescos: se observaron Inicio, favoritos, catálogo, selector, `Calmarse` y finalización. Un bug de botón `Editar` vacío a 360 px y otro de controles de timer recortados fueron corregidos con RED/GREEN; la entrada a timer ahora restaura el scroll a cero.
- Revisión visual independiente Terra high aprobó la Ola 1 en alcance después de confirmar 360/390/430 px, un león canónico, canvas continuo, controles visibles y 108/108 tests Node. No se recorrieron humanamente los ocho timers completos en los tres tamaños.
- Bloqueo trasladado a Ola 2: Quick Countdown aún contiene el león y Círculo. La siguiente ola debe dejar únicamente Viajes y Semáforo antes de cualquier propuesta de release.

## 2026-07-31

- Alcance integral aprobado por la persona usuaria.
- Se verificó que el root está detached y conserva archivos no rastreados; no se editó.
- Se creó la rama aislada `codex/experience-recovery` desde el worktree que contiene el estado visual a recuperar.
- Baseline local: 88/88 pruebas Node pasan.
- Se registraron el contrato de producto, contrato visual, auditoría de recuperación y especificación de canvas.
- Con autorización explícita, se compartieron solamente fragmentos de UI/CSS necesarios con SuperDesign y se generaron dos direcciones de canvas sin iconos ni ilustraciones finales inventadas: «Libro de rutinas» y «Camino de hoy».
- Revisión en canvas: ambas propuestas conservan sólo Viajes y Semáforo en Cuenta Rápida; no incluyen Círculo ni el leoncito. Son composiciones de estructura, no assets finales.
- Revisión de ajuste: «Camino de hoy» se adapta sin desborde horizontal en 360, 390 y 430 px. «Libro de rutinas» se fija a 390 px y por eso queda descartado como dirección de implementación.
- La persona usuaria aprobó explorar la dirección «álbum ilustrado contemporáneo»: color rico, contraste editorial, lienzo continuo y controles táctiles artesanales, inspirada sin copiar el código de Stitch aportado.
- Se generó el canvas sin imágenes «Storybook Home (Fixed Contrast)». No se enviaron archivos del proyecto, documentación interna ni ilustraciones finales a SuperDesign en esta pasada.
- Revisión de canvas: Inicio contiene una entrada a Actividades y Cuenta Rápida con sólo Viajes/Semáforo; no hay león, círculo, modos ni pantallas ajenas. El contraste se corrigió tras descubrir que el primer borrador no aplicaba sus colores personalizados.
- El canvas corregido no presenta desborde horizontal en 360, 390 ni 430 px. La interacción Viajes recibe foco; el aviso de Tailwind CDN pertenece al preview de SuperDesign, no al producto.
- La persona usuaria detectó correctamente que esa rama aún heredaba la composición limitada del borrador base. Se descarta como candidata de dirección.
- Se creó el proyecto limpio «Ready, Toddler, Go! — Álbum editorial V2» y el canvas «Versión en Español» sin reutilizar borradores, código, CSS, documentación ni assets del proyecto. No contiene imágenes finales ni recursos externos.
- Revisión de V2: conserva sólo Actividades y Cuenta Rápida con Viajes/Semáforo, texto en español y una composición editorial no basada en tarjetas. No presenta desborde horizontal en 360, 390 ni 430 px; Viajes recibe foco. El aviso de Tailwind CDN pertenece al preview de SuperDesign, no al producto.
- Pendiente: revisión humana de V2. No se han modificado pantallas de producto.

## Regla de actualización

Registrar aquí hechos terminados y bloqueos reales. No usar frases como “casi listo” ni afirmar validación de teléfono sin evidencia observada.

## 2026-08-08

- Ola 2, gate visual parcial: en un origen local fresco se observaron en 360 px la galería de seis viajes, únicamente `Viajes` y `Semáforo`, la escena activa de dinosaurio y de avión, y su estado de finalización. No hubo errores ni advertencias de consola.
- ES/EN y teclado: Español mostró exactamente `Viajes` y `Semáforo`; la tecla End trasladó la selección y el foco al dinosaurio. Al cambiar temporalmente a Semáforo y volver, el viaje elegido se conservó. En 390 px inició también la escena de auto sin errores.
- El gate se detiene por calidad de fuente: el destino activo del auto es una casa, no una meta, y el destino activo del tren contiene una captura de la interfaz. Se requieren dos cutouts aprobados de Stitch, sin UI/texto/marcas: una meta para el auto y una estación/andén para el tren. No se sustituirán con iconos ni arte inventado.
- Permanecen pendientes 430 px para todos los viajes, `prefers-reduced-motion`, normalización observada de preferencias antiguas, PWA/offline/teléfono y la revisión Terra high final de la Ola 2.
## 2026-08-08 — repetición del gate de destinos

- Se iniciaron auto y tren desde controles visibles en orígenes locales separados y se usó `Finish now` para llegar a `0:00`. Las capturas in-app registraron inicio y final de ambos recorridos. Los destinos activos ya se vieron como meta y estación ilustradas, sin texto/UI incrustado ni fallback genérico visible; por tanto se retira el bloqueo específico de los dos exports incorrectos.
- El gate no queda aprobado. El override del Browser integrado fue inconsistente: después de solicitar 360×800, las lecturas de la página devolvieron 1280×720; una captura posterior de tren mostró 390×800 tras otro cambio. No existe evidencia atribuible de las seis combinaciones 360/390/430 solicitadas.
- En la llegada del auto la acción `Back Home` quedó sobre el protagonista. La relación final de destino detrás del personaje y la ausencia de controles que oculten protagonista/destino requieren nueva verificación responsive con un viewport fiable. Siguen pendientes reduced-motion, PWA/offline, teléfono, audio real, upgrade y revisión final.
- Corrección posterior revisada: en Journey completado, `Listo` y `Volver a inicio` se renderizan dentro de la zona superior de lectura y la zona inferior queda vacía. RED 40/41, GREEN focal 70/70 y re-revisión independiente sin hallazgos importantes. Se conserva como pendiente la evidencia responsive atribuible.

## 2026-08-08 — contrato de audio de Journey

- Los finales runtime de cuenta regresiva (general, dinosaurio y avión) ahora declaran cuatro llamadas suaves y duran 6.7 s. Las dos entradas de dinosaurio y avión declaran dos llamadas y duran 1.45 s, dentro del límite de aviso breve.
- RED observado: el contrato focal falló porque no existía un plan de audio central; tras regenerar los WAVs desde el generador existente, el contrato pasó 25/25. Las duraciones medidas fueron 6,700 ms para los tres finales y 1,450 ms para ambos inicios.
- Este resultado prueba composición, rutas y duración; no equivale a escucha humana ni a aceptación de audio en teléfono, que siguen pendientes.
