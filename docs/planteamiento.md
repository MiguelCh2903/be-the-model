# Planteamiento

## El problema

Cuando un agente falla, lo habitual es cambiar el prompt o pagar un modelo más grande. Muchas veces el modelo no era el problema: la herramienta explicaba mal lo que pedía o faltaba información. Una traza muestra **qué** hizo el agente, pero no si lo que leyó se podía entender.

Quien construye el agente se queda sin saber qué arreglar.

## La idea

Sentar a un experto humano en el lugar del modelo. Lee lo mismo que él leyó en cada tipo de fallo y dice si se entiende qué hay que poner, y por qué. La idea se resume en una frase suya: «Si yo no lo entiendo, claro, no lo va a entender la IA».

- **Si no lo entiende, o lo que pondría falla,** se empieza por el texto de la herramienta.
- **Si lo entiende y acierta,** se empieza por el modelo o sus instrucciones.
- **El arreglo se mide** en tareas nuevas. Solo eso confirma el diagnóstico.

Hasta el 26 de diciembre la idea era que varias personas tomaran las decisiones del modelo en tarjetas. El cambio y sus motivos están en el [ADR-0015](adr/0015-un-experto-revisa-los-fallos.md).

El [README](../README.es.md#la-idea-en-30-segundos) tiene la tabla completa y un ejemplo.

## Qué aporta cada pieza

| Pieza | Para qué está |
|---|---|
| **El experto en la silla** | Dice si el texto que leyó el modelo se entiende, y qué falta en él |
| **Sentry** | Muestra dónde tropezó el agente, también cuando no hubo error, y enseña el antes y el después |
| **El arreglo** | Convierte la opinión en algo comprobado. Sin él, esto es solo un comentario |

## Qué nos diferencia

Las demás postulaciones revisadas explican lo que hizo la IA mirando su traza. Aquí una persona lee lo que leyó el modelo, dice qué no se entiende y se mide si corregirlo ayuda. El lector también toma una decisión antes de saber el resultado. El detalle está en [competencia](competencia.md#el-hueco).

## El agente

Un asistente de viaje que responde preguntas con datos reales de mapas y clima. Se eligió porque:

- cualquier persona entiende el encargo sin explicación;
- la respuesta se puede comprobar por código;
- existen herramientas públicas, sin clave y hechas por terceros.

## Hipótesis

- **H1.** El experto no entenderá algunos textos en los que el modelo tropezó, y sabrá decir qué falta. Se reformuló el 26 de diciembre, con 3 de los 7 casos ya comentados, así que en esos no es una predicción.
- **H2.** Corregir los textos con esos comentarios reducirá los tropiezos del modelo en tareas nuevas.

Las dos pueden salir falsas. En ese caso el artículo cuenta eso.

## Qué cuenta como éxito

| Nivel | Condición |
|---|---|
| **Mínimo** | Postulación válida: trazas reales, capturas, demo y artículo en inglés |
| **Bueno** | Los 7 tipos de fallo revisados, y un arreglo que sale de un comentario del experto |
| **Excelente** | El arreglo funcionó en las tareas reservadas |

No se puede prometer el premio: hay al menos 534 postulaciones con la plantilla oficial y tres premios.

## Dentro del alcance

- Un agente, un modelo y un solo bucle.
- Un experto humano que revisa los 7 tipos de fallo.
- Un arreglo en los textos de una herramienta, medido en las tareas reservadas.
- Un video corto como demo.

## Fuera del alcance

- Cuentas de usuario, base de datos o aplicación móvil.
- Varios agentes o entrenamiento de modelos.
- Sesiones con varias personas y tarjetas.
- Afirmar que a otras personas les pasaría lo mismo: solo revisa una.

## Lo que ya sabemos y lo que no

**Comprobado**
- La silla con tareas completas cansa: la persona responsable la probó, se perdió en el primer turno y la encontró muy aburrida.
- Las tarjetas tampoco funcionaron: gustaron al principio, pero al revisarlas a fondo no se entendía qué se pedía.
- **7 causas explican 264 de los 271 tropiezos** del modelo en las 60 ejecuciones válidas ([revisión](../experiment/review/expert-review.md)).
- `weather_forecast` tropezó en 8 de las 9 ejecuciones con respuesta incorrecta.
- Confundir `geocode` con `geocoding` es el tropiezo más frecuente, pero las 28 ejecuciones donde pasó acabaron bien.
- Ninguno de los 612 textos revisados pone a una persona en el lugar del modelo.
- La documentación de Sentry permite instrumentar a mano y no exige un modelo conocido; si el nombre no figura en sus listas de precios, el costo queda en cero.
- Las herramientas elegidas sirven para las tareas: el modelo resolvió con ellas los dos pilotos ([resultados](experimento.md#tareas)).

**Sin comprobar**
- Que un arreglo en los textos de una herramienta mejore al modelo. **Es la pregunta central.**
- Que a otras personas les pase lo mismo que al experto. No se va a comprobar.
- Cómo mostrar la revisión del experto en Sentry, si se decide hacerlo.

**Advertencia.** El prototipo mostró un fallo llamativo: al copiar unas coordenadas en el orden en que aparecían, Estocolmo devolvía 24,3 °C en lugar de 4 °C. Ese prototipo usaba herramientas propias, escritas cuando ya se conocía la trampa. Con las herramientas públicas propuestas es probable que no ocurra. **No hay que construir el artículo contando con ese ejemplo.**
