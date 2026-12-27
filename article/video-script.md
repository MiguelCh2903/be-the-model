# Guion del video

**Menos de dos minutos, sin voz, con subtítulos en inglés.** Se graba la pantalla de Sentry y se intercalan tres textos fijos. Las cifras del arreglo se completan cuando termine la medición.

Antes de grabar: ocultar la barra lateral de Sentry, que muestra el nombre de la cuenta, y cerrar avisos y otras pestañas.

| # | Segundos | Qué se ve | Subtítulo en inglés |
|---|---|---|---|
| 1 | 0–12 | Texto fijo: `rain_sum · showers_sum · precipitation_sum · precipitation_hours` | *You need the rain for a whole day. The tool gives you four names and no explanation. Which one?* |
| 2 | 12–32 | Sentry, la corrida de Chennai: se abre la llamada a `weather_forecast` y se ven 4.6 y 10.5 | *My agent got both numbers: 4.6 mm of rain, 10.5 mm in total.* |
| 3 | 32–45 | La misma traza, en la respuesta final: 4.6 | *It answered 4.6. The call that brought them shows no error.* |
| 4 | 45–62 | Sentry, las 63 corridas filtradas por `task.silent_failure:true` | *27 wrong answers in 63 runs. In 22 of them, no tool call had failed.* |
| 5 | 62–80 | El caso de la lluvia en el formulario, con la opción elegida y «No se entiende» marcado | *So I sat in its chair: same text, same choice. I marked it as not clear.* |
| 6 | 80–95 | Texto fijo: antes, nada; después, las definiciones oficiales | *One change: the definitions from the official docs. They had never reached the model.* |
| 7 | 95–115 | Sentry, antes y después, agrupado por `task.set` | **[TODO: resultado]** |

El formulario sigue en `http://localhost:8793`. Está en español: el subtítulo lo explica.
