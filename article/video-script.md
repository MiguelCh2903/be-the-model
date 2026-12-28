# Guion del video

**Menos de dos minutos, sin voz, con subtítulos en inglés.** Se graba la pantalla de Sentry y se intercalan los textos fijos. El arreglo no funcionó, y el video lo dice.

Antes de grabar: ocultar la barra lateral de Sentry, que muestra el nombre de la cuenta, y cerrar avisos y otras pestañas.

| # | Segundos | Qué se ve | Subtítulo en inglés |
|---|---|---|---|
| 1 | 0–12 | Texto fijo: `rain_sum · showers_sum · precipitation_sum · precipitation_hours` | *You need the rain for a whole day. The tool gives you four names and no explanation. Which one?* |
| 2 | 12–32 | Sentry, la corrida de Chennai: se abre la llamada a `weather_forecast` y se ven 4.6 y 10.5 | *My agent got both numbers: 4.6 mm of rain, 10.5 mm in total.* |
| 3 | 32–45 | La misma traza, en la respuesta final: 4.6 | *It answered 4.6. The call that brought them shows no error.* |
| 4 | 45–62 | Sentry, las 63 corridas filtradas por respuesta incorrecta y agrupadas por caso | *27 wrong answers in 63 runs. In 22 of them, no tool call had failed.* |
| 5 | 62–80 | El caso de la lluvia en el formulario, con la opción elegida y «No se entiende» marcado | *So I sat in its chair: same text, same choice. I marked it as not clear.* |
| 6 | 80–95 | Texto fijo: antes, nada; después, las definiciones oficiales | *One change: the definitions from the official docs. They had never reached the model.* |
| 7 | 95–110 | Sentry, antes y después, agrupado por `task.set` | *Same 12 tasks, 3 times with each text. Wrong answers: 8 before, 17 after. My fix did not work.* |
| 8 | 110–118 | Texto fijo con la misma frase | *Sit in the chair to find where to look. Then measure.* |

**Enlaces de Sentry:** toma 2 y 3, [la traza de Chennai](https://be-the-model.sentry.io/explore/traces/trace/0ca18d6d4bbe4e7c96311ec981519b5d/?environment=cases&node=span-884f7ad32e09a28d&project=4512655924461568&source=traces&timestamp=1798406602&utc=true), pestaña *Output*. Toma 4, [las 27 respuestas incorrectas](https://be-the-model.sentry.io/explore/traces/?project=4512655924461568&environment=cases&start=2026-12-27T21:10:00&end=2026-12-27T21:40:00&utc=true&mode=aggregate&query=span.op%3Agen_ai.invoke_agent%20tags%5Btask.correct%2Cboolean%5D%3Afalse&aggregateField=%7B%22groupBy%22%3A%22task.template%22%7D&aggregateField=%7B%22groupBy%22%3A%22tags%5Btask.silent_failure%2Cboolean%5D%22%7D&aggregateField=%7B%22yAxes%22%3A%5B%22count(span.duration)%22%5D%7D). Toma 7, [antes y después](https://be-the-model.sentry.io/explore/traces/?project=4512655924461568&environment=cases-reserved&start=2026-12-28T00:00:00&end=2026-12-28T00:35:00&utc=true&mode=aggregate&query=span.op%3Agen_ai.invoke_agent&aggregateField=%7B%22groupBy%22%3A%22task.set%22%7D&aggregateField=%7B%22groupBy%22%3A%22tags%5Btask.correct%2Cboolean%5D%22%7D&aggregateField=%7B%22yAxes%22%3A%5B%22count(span.duration)%22%5D%7D): Sentry cuenta 19 incorrectas con el texto nuevo porque incluye las dos corridas que estropeó un servicio caído y se repitieron.

El formulario sigue en `http://localhost:8793`. Está en español: el subtítulo lo explica.
