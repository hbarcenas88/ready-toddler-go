# Ready, Toddler, Go! — documentación operativa

Esta carpeta es la fuente de verdad para evolucionar la aplicación de forma consistente. Complementa el `README.md`; no sustituye el código ni autoriza cambios por sí sola.

## Documentos vigentes

- [`audits/2026-07-18-deep-consistency-audit.md`](audits/2026-07-18-deep-consistency-audit.md): estado confirmado, riesgos, evidencia y fixes listos para planificar.
- [`architecture-and-contracts.md`](architecture-and-contracts.md): propietarios de cada dato y contratos que ningún cambio debe romper.
- [`design-direction.md`](design-direction.md): dirección visual acordada y especificación de “Modo para mostrar”.
- [`quality-gates.md`](quality-gates.md): validaciones obligatorias antes de cerrar cada milestone.
- [`superpowers/specs/2026-07-18-presentation-mode-design.md`](superpowers/specs/2026-07-18-presentation-mode-design.md): contrato aprobado de migración, interacción, accesibilidad y cierre de “Modo para mostrar”.

## Regla de mantenimiento

Si una decisión cambia comportamiento, datos, diseño, audio, assets o PWA, se actualiza primero el documento dueño del contrato y luego se implementa un milestone enfocado. Los prototipos HTML, chats y capturas son material de exploración; una decisión solo se considera vigente cuando está registrada aquí.
