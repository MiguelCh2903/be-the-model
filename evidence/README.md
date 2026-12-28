# evidence

Capturas de Sentry que usa el artículo. Las del video están en [`article/video/assets/`](../article/video/assets/).

- Nombre: `AAAA-MM-DD-que-muestra.png`.
- Cada captura del artículo indica de qué ejecución de `experiment/results/` sale.
- Antes de guardar, comprobar que no se vean claves, correos ni nombres.
- No capturar mientras Sentry diga «Estimated»: los conteos todavía no son exactos. Compararlos con `node article/check-numbers.ts causes` o `npm run summary`.
- No usar como evidencia las trazas del entorno `test`.

## Capturas hechas

| Archivo | Qué muestra | De dónde sale |
|---|---|---|
| [tool-calls-by-check-and-status](2026-12-25-tool-calls-by-check-and-status.png) | Las 751 llamadas de las tareas principales, por `tool.check` y por el estado de Sentry. Las 89 sin el dato figuran como `ok` | Las 64 corridas de `results/main/`. Entorno `main`, del 24 dic 17:00 al 21:30 UTC |
| [silent-miss-ufa](2026-12-25-silent-miss-ufa.png) | La primera petición de clima para Ufá trae horas del 24 y el 25, sin error. Le siguen 12 rechazos | `results/main/qwen3.5-4b/m09-qwen3.5-4b-a1-faebaafa.json`, decisión 3. Traza `42b8025418a14aecb30642095295cdce`, span `972fe3c6d209bfbb` |
| [chennai-both-numbers](2026-12-27-chennai-both-numbers.png) | La última llamada a `weather_forecast` trae los dos datos, 10.5 y 4.6. El agente respondió 4.6 | `results/cases/qwen3.5-4b/c2-3-qwen3.5-4b-a2-d274c8ba.json`. Traza `0ca18d6d4bbe4e7c96311ec981519b5d`, span `884f7ad32e09a28d` |
| [wrong-answers-by-case](2026-12-27-wrong-answers-by-case.png) | Las 27 respuestas incorrectas de los casos, por `task.template` y `task.silent_failure`: 22 sin ningún error de herramienta y 5 con alguno | Las 63 corridas de `results/cases/`. Entorno `cases`, del 27 dic 21:10 al 21:40 UTC. Consulta: `span.op:gen_ai.invoke_agent tags[task.correct,boolean]:false` |
| [fix-before-after](2026-12-27-fix-before-after.png) | Las corridas con los textos originales (28 correctas, 8 incorrectas) y con el texto nuevo (19 y 19), por `task.set` y `task.correct` | Las 74 corridas de `results/cases-reserved-original/` y `results/cases-reserved-fixed/`. De las 19 incorrectas, 2 las estropeó un servicio caído y se repitieron: cuentan 17. Entorno `cases-reserved`, 28 dic 00:00 al 00:35 UTC |
| [second-fix-before-after](2026-12-27-second-fix-before-after.png) | Lo mismo con el segundo arreglo: 15 correctas y 22 incorrectas con los textos originales; 22, 14 y una sin valor con el segundo texto | Las 74 corridas de `results/cases-reserved-2-original/` y `results/cases-reserved-2-fixed/`. Hay una de más por versión: n2-11, intento 1, original, por un servicio caído, y n2-1, intento 3, segundo texto, porque no se pudo leer la respuesta del modelo. Se repitieron y cuentan 21 y 14 de 36. Entorno `cases-reserved-2`, 28 dic 04:20 al 04:50 UTC |

Están recortadas para dejar fuera la barra lateral. En la segunda se plegaron partes de la respuesta para que se vean las horas, y la lista de la izquierda sigue más abajo. No se cambió ningún dato.

Miden más de 2200 píxeles de ancho. Cada una se tomó en cuatro o nueve partes, con la página ampliada al doble, y se unieron sin retocarlas. Las que falten deben tener esa misma calidad.

## Capturas del video

Tres son copias de las de arriba: `chennai-call`, `wrong-by-case` y `before-after`. Las otras tres solo están en el video:

| Archivo | Qué muestra | De dónde sale |
|---|---|---|
| [chennai-answer](../article/video/assets/chennai-answer.png) | La respuesta final de la misma corrida de Chennai, 4.6, e *Issues 0* | Traza `0ca18d6d4bbe4e7c96311ec981519b5d`, span `a60ad9d712e6760c` |
| [la-paz-answer](../article/video/assets/la-paz-answer.png) | Con el texto nuevo, el agente responde 20 y descarta 34.9 | Traza `b557219b608949b7beeaf6c5a26c2792`, span `a7bf387b3fe04d0f`, entorno `cases-reserved` |
| [form](../article/video/assets/form.png) | El caso de la lluvia como lo respondió el experto, en español | `experiment/review/answers.json`, caso 2 |

## Capturas que harán falta

- [x] La decisión que falló, con la salida de la herramienta
- [x] Las respuestas incorrectas por caso, con y sin error
- [ ] La conversación completa en Conversations
- [x] Las respuestas incorrectas antes y después del arreglo, agrupadas por `task.set`
