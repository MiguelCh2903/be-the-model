# Protocolo 1.3

**Del 26 de diciembre de 2026,** aprobado por la persona responsable antes de escribir el arreglo. Rigen el [protocolo 1.0](protocol-1.0.md) y el [1.1](protocol-1.1.md), que no se editan, salvo lo que dice esta página. Las huellas están en [`fingerprints.json`](fingerprints.json). El [1.2](protocol-1.2.md) no llegó a sellarse ni a usarse.

## Por qué

La persona responsable probó las tarjetas y dos prototipos, y no le parecieron claros. Propuso algo más simple: que un solo experto humano revise los fallos reales del modelo y diga si la explicación de cada herramienta se entiende. No había participado nadie. Lo explica el [ADR-0015](../../docs/adr/0015-un-experto-revisa-los-fallos.md).

## Qué cambia

**1. Un experto en vez de varias personas.** No habrá sesiones ni tarjetas. El experto es la persona responsable, que trabaja con agentes de IA. El asistente de IA no ocupa ese papel.

**2. Los casos.** Todas las causas con 5 tropiezos o más en las 60 ejecuciones válidas: son 7 y suman 264 de 271. Ya no hay sorteo.

**3. La revisión.** En cada caso el experto ve qué se necesita y qué explica la herramienta, y dice si se entiende. Su comentario se guarda palabra por palabra. El asistente lo redacta mejor, sin añadir ideas, y el experto aprueba la redacción. Está en [`expert-review.md`](../review/expert-review.md).

**4. Cómo se interpreta.**

| ¿El experto sabe qué poner? | Por dónde se empieza |
|---|---|
| No | El texto de la herramienta |
| Sí, pero lo que pondría falla | El texto de la herramienta, porque engaña |
| Sí, y funciona | Las instrucciones del agente o el modelo |

**5. Qué se arregla.** Una sola herramienta: la que tropieza en más ejecuciones con respuesta incorrecta. Es `weather_forecast`, con 8 de 9. El arreglo cambia solo sus textos, y solo en lo que el experto señaló.

## Qué no cambia

La prueba del arreglo: 12 tareas reservadas, 3 intentos con cada versión, el mismo día, y el mismo criterio para decir si funcionó. Tampoco cambian el modelo, el bucle, las marcas ni el verificador. El resultado se publica también si no mejora.

## Límites

- **Es la opinión de una persona.** No permite decir que a otras les pase lo mismo. Lo que confirma o descarta el diagnóstico es la prueba del arreglo.
- **El experto conocía el proyecto** y, en varios casos, ya sabía qué había hecho el modelo.
- **Los comentarios de los casos 1, 2 y 3 son anteriores a este protocolo.** Los hizo al probar las tarjetas y los prototipos.
- **Leyó los textos traducidos al español.** El modelo los lee en inglés.
- **La herramienta que se arregla ya se conocía** al escribir la regla que la elige.
