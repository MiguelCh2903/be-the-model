# Decisiones de arquitectura (ADR)

Un ADR explica una decisión importante: qué se eligió, qué se descartó y qué consecuencias trae. Sirve para no volver a discutir lo mismo y para saber cuándo conviene cambiar de opinión.

| N.º | Decisión | Estado |
|---|---|---|
| [0001](0001-idea-elegida.md) | Una persona ocupa el lugar del modelo | Aceptada |
| [0002](0002-modelo-local.md) | Modelo local con Ollama, no de nube | Aceptada |
| [0003](0003-un-bucle-dos-ocupantes.md) | Un solo bucle con dos ocupantes | Propuesta |
| [0004](0004-herramientas-de-terceros.md) | Herramientas públicas de terceros, sin modificar | Propuesta |
| [0005](0005-registrar-a-la-persona-en-sentry.md) | Cómo aparece la persona en Sentry | Propuesta |
| [0006](0006-protocolo-congelado.md) | Protocolo congelado y tareas reservadas | Aceptada |
| [0007](0007-stack-node.md) | Una sola tecnología: Node.js | Propuesta |
| [0008](0008-participantes-y-privacidad.md) | Participantes con alias y consentimiento | Aceptada |
| [0009](0009-modelo-de-las-pruebas.md) | `qwen3.5:4b` ocupa la silla en las pruebas | Aceptada |
| [0010](0010-comparar-los-pasos.md) | Comparar los pasos, no solo el acierto | Reemplazada por la 0011 |
| [0011](0011-decisiones-en-tarjetas.md) | La persona toma decisiones sueltas en tarjetas | Reemplazada por la 0015 |
| [0012](0012-los-momentos-salen-de-sentry.md) | Los momentos se buscan primero en Sentry | Aceptada |
| [0013](0013-encargos-en-espanol.md) | Los encargos y las tarjetas van en español | Aceptada |
| [0014](0014-rehacer-las-tarjetas.md) | Las tarjetas se rehacen antes de la primera persona | Reemplazada por la 0015 |
| [0015](0015-un-experto-revisa-los-fallos.md) | Un experto humano revisa los fallos | Aceptada |
| [0016](0016-casos-variados-y-sutiles.md) | Los casos se cambian por fallos variados y sutiles | Aceptada |
| [0017](0017-un-segundo-arreglo.md) | Se mide un segundo arreglo antes del cierre | Aceptada |

## Estados

- **Propuesta:** recomendada, a la espera de visto bueno o de una prueba.
- **Aceptada:** se trabaja con ella.
- **Reemplazada:** ya no vale; enlaza a la que la sustituye.

Un ADR aceptado no se reescribe. Si cambia la decisión, se crea otro. Usa la [plantilla](plantilla.md).
