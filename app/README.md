# app

Un bucle, dos ocupantes y sus trazas. Diseño en [docs/arquitectura.md](../docs/arquitectura.md).

Las sesiones usan **tarjetas** con decisiones sueltas ([ADR-0011](../docs/adr/0011-decisiones-en-tarjetas.md)). La silla anterior, con tareas completas y formularios, sigue disponible como `seat`.

## Preparar

Hace falta Node.js 26 y Ollama con el modelo elegido en el [ADR-0009](../docs/adr/0009-modelo-de-las-pruebas.md).

```powershell
npm ci --ignore-scripts
```

## Usar

Todo se ejecuta desde esta carpeta.

| Comando | Qué hace |
|---|---|
| `npm run cards -- test main` | Abre las tarjetas en `http://127.0.0.1:8792` para probarlas. Llegan a Sentry en el entorno `test` y sus archivos quedan en `app/.local`, fuera de los resultados |
| `npm run cards -- p1 main` | Lo mismo para el participante `p1`. **Sin `main` se abren las tarjetas de ensayo.** **Esto sí cuenta:** se guarda en `experiment/results`. Si se reinicia, no repite tarjetas ya respondidas |
| `npm run moments -- pilot-2` | Congela los momentos de `experiment/moments/pilot-2-cards.json` y dice qué opciones tropiezan |
| `npm run repeat -- qwen3.5:4b pilot-2 20` | El modelo decide 20 veces en cada momento: con el contexto completo y con la tarjeta. Si se corta, al repetirlo sigue donde quedó. Con el contexto completo solo funciona el mismo día UTC de la ejecución original, que en Lima termina a las 19:00, porque «7 días de pronóstico» cambia de fechas |
| `npm run stumbles -- pilot-2` | Cuenta quién tropieza en cada momento, desde los archivos de resultados |
| `npm run seat -- p1 pilot-2` | Silla anterior, con tareas completas, en `http://127.0.0.1:8790`. Ya no se usa en las sesiones |
| `npm run model -- qwen3.5:4b pilot-2 3` | El modelo hace tres veces las tareas del segundo piloto |
| `$env:OMIT_TOOLS="geocoding"; npm run model -- qwen3.5:4b pilot-2 3` | Lo mismo sin una herramienta. Se guarda aparte, en `pilot-2-without-geocoding`. La variable sigue activa hasta cerrar la terminal |
| `npm run summary -- pilot-2 1` | Cuenta aciertos, errores y marcas `tool.check` desde los archivos, y lista los momentos por repetir de ese intento, en el orden del sorteo |
| `npm run tasks -- pilot-2 6 20261225` | Vuelve a sortear las tareas con su semilla. Sobrescribe el archivo, y los datos que cambian con el tiempo, como el pronóstico, pueden alterar el sorteo |
| `node src/recheck.ts pilot-2` | Aplica el verificador actual a respuestas ya guardadas, sin modificarlas |
| `npm run fingerprints` | Comprueba que nada de lo congelado en el protocolo haya cambiado |
| `npm run check:tools` | Comprueba que las herramientas de terceros respondan |
| `npm test` | Prueba el verificador y la regla de tropiezo |

Las tarjetas con `test` no ensucian los resultados. Para probar cualquier otro comando, define antes `RESULTS_DIR` con otra carpeta.

## Trazas

Copia `.env.example` como `.env` en la raíz del proyecto y pega el DSN de Sentry. Sin DSN **no sale nada del equipo**: las mismas trazas se guardan en `app/.local/envelopes.ndjson`. Si Sentry no acepta una traza, la terminal lo avisa.

Las trazas nuevas tardan alrededor de un minuto en verse. Los conteos agrupados tardan más: si la vista dice «Estimated», todavía no son exactos. Para comparar en Explore → Traces, agrupa por `moment.id`, `seat.occupant`, `seat.view` y `moment.stumbled`. En el buscador, los valores sí/no se escriben con su tipo: `tags[moment.stumbled,boolean]:true`.

**Encontrar dónde tropezó el agente.** En Explore → Traces, elige el entorno del grupo (`main`), escribe esta consulta y agrupa por `task.id`, `gen_ai.tool.name`, `tool.check`, `gen_ai.conversation.id` y `decision.number`:

```text
span.op:gen_ai.execute_tool tool.check:[rejected_call,missing_data] tags[task.attempt,number]:1
```

El `gen_ai.conversation.id` es el nombre del archivo de resultados, y `decision.number`, la decisión que se congela. Los valores de `tool.check` están en la [regla](../docs/experimento.md#cómo-se-eligen).

## Archivos

| Archivo | Responsabilidad |
|---|---|
| `src/loop.ts` | El bucle y los spans. No sabe quién decide |
| `src/seat-model.ts` | Silla del modelo, con Ollama |
| `src/cards-server.ts`, `public/cards.html` | Silla de la persona, con tarjetas |
| `src/moments.ts`, `src/freeze-moments.ts` | Momentos congelados, respuestas grabadas y qué cuenta como tropiezo |
| `src/checks.ts` | Qué puede decir el código de cada llamada: rechazada, sin el dato, servicio caído |
| `src/run-moments.ts`, `src/stumbles.ts` | Repetir los momentos con el modelo y contar tropiezos |
| `src/seat-server.ts`, `public/seat.html` | Silla anterior, con tareas completas |
| `src/tools.ts` | Arranca los servidores MCP sin modificarlos |
| `src/verify.ts`, `src/truth.ts` | Verificador y respuestas correctas, calculadas sin usar las herramientas |
| `src/generate-tasks.ts` | Tareas sorteadas con semilla |
| `src/run-model.ts`, `src/summary.ts`, `src/recheck.ts` | Correr el modelo, contar resultados y revisar veredictos |
| `src/fingerprints.ts` | Huellas de lo congelado |
| `src/telemetry.ts` | Sentry o archivo local |
