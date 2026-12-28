# Guion del video

**Un minuto con 53 segundos, sin sonido, con textos en inglés.** El arreglo no funcionó, y el video lo dice. Está en [YouTube](https://youtu.be/9_oTL59xN10), no listado.

No es una grabación de pantalla: son capturas reales de Sentry y del formulario, con acercamientos y marcos encima. Ningún dato de las capturas está cambiado. Las escenas están en [`video/index.html`](video/index.html) y el asistente las montó con [HyperFrames](https://github.com/heygen-com/hyperframes), que convierte una página en video. [`check-numbers.ts`](check-numbers.ts) comprueba contra los resultados las cifras que aparecen en pantalla.

| # | Segundos | Qué se ve | Texto en inglés |
|---|---|---|---|
| 1 | 0–10 | Los cuatro nombres que ofrece la herramienta | *It explains none of them. Which one do you ask for?* |
| 2 | 10–25 | Sentry, la corrida de Chennai: la llamada que trajo 10.5 y 4.6 | *One call brought both numbers. That call worked.* |
| 3 | 25–36 | La misma traza: la respuesta final, 4.6, y *Issues 0* | *Wrong answer, and nothing turned red.* |
| 4 | 36–50 | Sentry, las respuestas incorrectas agrupadas por caso | *27 wrong answers in 63 runs. 22 where not one tool call had failed.* |
| 5 | 50–64 | El caso de la lluvia en el formulario, con la opción elegida y «No» marcado | *I got it right, and still marked the text as not clear.* |
| 6 | 64–77 | Antes, nada; después, las definiciones oficiales | *Then 12 new cities, 3 times with each text.* |
| 7 | 77–91 | Sentry, antes y después: 8 y 17 | *My fix did not work.* |
| 8 | 91–104 | Sentry, la respuesta de La Paz con el texto nuevo | *It used the definition to throw away the right number.* |
| 9 | 104–113 | Cierre | *Sit in the chair to find where to look. Then measure.* |

El formulario y las respuestas del modelo están en español: el video pone la traducción al lado.

## Volver a generarlo

Hace falta [HyperFrames](https://github.com/heygen-com/hyperframes) 0.10.69, Chrome y FFmpeg. No son parte del proyecto. Las letras son Bahnschrift y Consolas, que vienen con Windows. Desde `article/video`:

```powershell
npx hyperframes@0.10.69 render --output renders/be-the-model-demo.mp4 --fps 30
```

## De dónde sale cada captura

**Enlaces de Sentry:** escenas 2 y 3, [la traza de Chennai](https://be-the-model.sentry.io/explore/traces/trace/0ca18d6d4bbe4e7c96311ec981519b5d/?environment=cases&node=span-884f7ad32e09a28d&project=4512655924461568&source=traces&timestamp=1798406602&utc=true), pestaña *Output*. Escena 4, [las 27 respuestas incorrectas](https://be-the-model.sentry.io/explore/traces/?project=4512655924461568&environment=cases&start=2026-12-27T21:10:00&end=2026-12-27T21:40:00&utc=true&mode=aggregate&query=span.op%3Agen_ai.invoke_agent%20tags%5Btask.correct%2Cboolean%5D%3Afalse&aggregateField=%7B%22groupBy%22%3A%22task.template%22%7D&aggregateField=%7B%22groupBy%22%3A%22tags%5Btask.silent_failure%2Cboolean%5D%22%7D&aggregateField=%7B%22yAxes%22%3A%5B%22count(span.duration)%22%5D%7D). Escena 7, [antes y después](https://be-the-model.sentry.io/explore/traces/?project=4512655924461568&environment=cases-reserved&start=2026-12-28T00:00:00&end=2026-12-28T00:35:00&utc=true&mode=aggregate&query=span.op%3Agen_ai.invoke_agent&aggregateField=%7B%22groupBy%22%3A%22task.set%22%7D&aggregateField=%7B%22groupBy%22%3A%22tags%5Btask.correct%2Cboolean%5D%22%7D&aggregateField=%7B%22yAxes%22%3A%5B%22count(span.duration)%22%5D%7D): Sentry cuenta 19 incorrectas con el texto nuevo porque incluye las dos corridas que estropeó un servicio caído y se repitieron. Escena 8, la traza `b557219b608949b7beeaf6c5a26c2792`, en el entorno `cases-reserved`.
