# ADR-0012: Los momentos se buscan primero en Sentry

- **Estado:** Aceptada. Completa el punto 1 del [ADR-0011](0011-decisiones-en-tarjetas.md). Los umbrales se fijan al congelar el protocolo.
- **Fecha:** 2026-12-24

## Contexto

El primer criterio del jurado es el uso significativo de Sentry, y nuestra historia dice que Sentry encuentra el momento en que el agente tropezó. **No era cierto:** los 84 intentos de los pilotos corrieron antes de conectarlo, y los hallazgos salieron de archivos locales.

Además, la traza no mostraba lo más importante. En el segundo piloto hubo 24 llamadas que respondieron sin error y sin el dato que hacía falta, como el clima de hoy en vez del pedido. En Sentry se verían como correctas. Y todos los errores llegaban con la misma etiqueta, viniera el fallo de la llamada o del servicio.

## Decisión

El código revisa cada respuesta de una herramienta y lo escribe en su span, en `tool.check`. Los momentos se eligen con una consulta de Sentry sobre esa marca, según la [regla del experimento](../experimento.md#cómo-se-eligen). Los archivos locales sirven para comprobar el conteo.

## Alternativas

| Opción | Por qué no |
|---|---|
| Repetir 20 veces todas las decisiones | Cerca de dos horas (estimación), y Sentry solo guardaría el resultado |
| Marcar las respuestas sin el dato como error del span | La herramienta no dio error. Inflaría los paneles de Sentry |
| Reenviar los pilotos a Sentry | Serían trazas con hora falsa |
| Que otro modelo juzgue cada respuesta | Un modelo no puede ser quien decide si otro falló |

## Consecuencias

- Sentry pasa de guardar el resultado a señalar dónde mirar.
- La persona y el modelo reciben la misma marca, porque la pone el bucle.
- La marca es una pista, no un veredicto. Cuando el código no puede juzgar, escribe `unchecked`.
- **La marca la ponemos nosotros.** El artículo debe decirlo: Sentry no detecta solo un dato equivocado; permite buscarlo cuando la traza lo lleva.

## Cuándo revisarla

Si el viernes la consulta de Sentry y los archivos locales no coinciden, o si casi ningún candidato tropieza al repetirlo.
