# Revisión de los ocho casos: quién dijo qué

**Del 27 de diciembre de 2026.** Las respuestas originales están en [answers.json](answers.json), selladas antes de sortear las tareas.

- **El experto** eligió una opción en cada caso y dijo si el texto se entendía. No escribió ningún porqué. A las 18:05, antes de ver ningún resultado del modelo, pidió al asistente que planteara la explicación.
- **El asistente (IA)** redactó lo que sigue. No es la opinión del experto ni debe citarse como tal.

## Explicación del asistente

**Caso 2, la lluvia. Es el que toca arreglar.** `weather_forecast` ofrece `precipitation_sum`, `rain_sum`, `showers_sum` y `precipitation_hours` solo por su nombre. No dice que la primera es el total y que la segunda deja fuera los chubascos. La documentación oficial de Open-Meteo sí lo explica, pero ese texto no llega a quien usa la herramienta.

**Caso 8, el tiempo en Sapporo.** La herramienta devuelve `weather_code: 73` sin la tabla que traduce el número. Con lo que se ve no se puede saber que es nieve moderada.

## Consecuencia para el arreglo

El protocolo 1.4 pide cambiar el texto «con lo que el experto señaló». Señaló qué texto no se entiende, pero no qué le falta. Por eso el arreglo copia las definiciones oficiales, sin añadir cuál elegir. El artículo debe decir que lo redactó la IA.
