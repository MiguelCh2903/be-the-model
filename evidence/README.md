# evidence

Capturas de Sentry y material del video.

- Nombre: `AAAA-MM-DD-que-muestra.png`.
- Cada captura del artículo indica de qué ejecución de `experiment/results/` sale.
- Antes de guardar, comprobar que no se vean claves, correos ni nombres.
- No capturar mientras Sentry diga «Estimated»: los conteos todavía no son exactos. Compararlos con `npm run stumbles`.
- No usar como evidencia las trazas del entorno `test`.

## Capturas hechas

| Archivo | Qué muestra | De dónde sale |
|---|---|---|
| [tool-calls-by-check-and-status](2026-12-25-tool-calls-by-check-and-status.png) | Las 751 llamadas de las tareas principales, por `tool.check` y por el estado de Sentry. Las 89 sin el dato figuran como `ok` | Las 64 corridas de `results/main/`. Entorno `main`, del 24 dic 17:00 al 21:30 UTC |
| [silent-miss-ufa](2026-12-25-silent-miss-ufa.png) | La primera petición de clima para Ufá trae horas del 24 y el 25, sin error. Le siguen 12 rechazos | `results/main/qwen3.5-4b/m09-qwen3.5-4b-a1-faebaafa.json`, decisión 3. Traza `42b8025418a14aecb30642095295cdce`, span `972fe3c6d209bfbb` |

Están recortadas para dejar fuera la barra lateral. En la segunda se plegaron partes de la respuesta para que se vean las horas, y la lista de la izquierda sigue más abajo. No se cambió ningún dato.

Miden 2252 píxeles de ancho. Cada una se tomó en cuatro partes, con la página ampliada al doble, y se unieron sin retocarlas. Las que falten deben tener esa misma calidad.

## Capturas que harán falta

- [ ] Panel de agentes con la persona y el modelo
- [ ] El mismo momento decidido por una persona y por el modelo, lado a lado
- [x] La decisión que falló, con la salida de la herramienta
- [ ] La conversación completa en Conversations
- [ ] El mismo momento antes y después del arreglo
