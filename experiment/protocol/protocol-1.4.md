# Protocolo 1.4

**Del 27 de diciembre de 2026,** aprobado por la persona responsable hacia las 16:00, antes de sortear las tareas. Rigen los protocolos [1.0](protocol-1.0.md), [1.1](protocol-1.1.md) y [1.3](protocol-1.3.md), que no se editan, salvo lo que dice esta página.

## Por qué

Los casos del 1.3 repetían la misma confusión. La persona responsable pidió casos distintos, con opciones y con fallos creíbles. Lo explica el [ADR-0016](../../docs/adr/0016-casos-variados-y-sutiles.md).

## Qué cambia

**1. Los casos.** Son ocho, sacados de leer los textos de las herramientas y comprobar con llamadas reales qué devuelve cada opción. Nadie modificó las herramientas. **Se publican los ocho, también aquellos en los que el modelo no falle.**

**2. La revisión.** El experto elige una opción y dice por qué, antes de saber qué hizo el modelo. Su comentario se guarda palabra por palabra.

**3. Las tareas del modelo.** Una plantilla por caso que el código pueda comprobar, con 3 tareas cada una y 3 intentos. Los lugares salen de una lista escrita antes, por sorteo con semilla. El caso del tráfico queda fuera: no hay con qué comprobarlo.

**4. Qué es fallar.** La respuesta final no coincide con la calculada aparte, sin usar las herramientas. Se cuenta también si la llamada equivocada dio algún error, porque lo que interesa son los fallos que no avisan.

**5. Qué se arregla.** Una sola herramienta: la del caso con más respuestas incorrectas del modelo, entre aquellos en que el texto no se entiende o engaña. **No se entiende:** el experto respondió «No». **Engaña:** respondió «Sí», pero lo que eligió no funciona al comprobarlo. Es la misma idea que en el 1.3. El arreglo cambia solo sus textos, con lo que el experto señaló.

**6. La prueba del arreglo.** 12 tareas nuevas de ese caso, que nadie abre antes, 3 intentos con cada versión, el mismo día y con las mismas semillas. **Funcionó** si las respuestas incorrectas bajan a la mitad o menos. Si con los textos originales hay menos de 4 incorrectas de 36, no se puede concluir. El resultado se publica también si no mejora.

## Qué no cambia

El modelo, el bucle, las 12 herramientas, un solo experto y la forma de contar.

## Límites

- **El experto respondió antes de que se aprobaran estas reglas,** el 27 de diciembre de 15:53 a 15:58. El asistente no le había enseñado qué hizo el modelo. Eligió en los ocho casos, pero no escribió ningún porqué; los que añada después llevan su propia hora.
- **Los casos se buscaron.** Muestran que un texto puede engañar, no cuántas veces pasa.
- **Hubo una prueba previa** de 33 corridas en el entorno `test`, para ver si las preguntas funcionaban. Sus resultados no cuentan.
- **El experto recibió pistas** de los casos 1, 2 y 4 mientras el asistente los buscaba.
- **Los textos se tradujeron** al español para el experto.
- **Las opciones las escribió el asistente.** Ayudan a decidir más que una casilla vacía.
