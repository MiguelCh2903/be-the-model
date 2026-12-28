# app

Un bucle, dos ocupantes y sus trazas. Diseño en [docs/arquitectura.md](../docs/arquitectura.md).

**Ya no hay sesiones con personas** ([ADR-0015](../docs/adr/0015-un-experto-revisa-los-fallos.md)). De esta carpeta se siguen usando el modelo, las mediciones y la prueba del arreglo. Las tarjetas (`cards`) y la silla con formularios (`seat`) se conservan, pero no forman parte del experimento.

## Preparar

Hace falta Node.js 26 y Ollama con el modelo elegido en el [ADR-0009](../docs/adr/0009-modelo-de-las-pruebas.md).

```powershell
npm ci --ignore-scripts
```

## Usar

Todo se ejecuta desde esta carpeta.

| Comando | Qué hace |
|---|---|
| `npm run cards -- test main` | Abre las tarjetas retiradas en `http://127.0.0.1:8792`. Usa siempre `test`. Llegan a Sentry en el entorno `test` y sus archivos quedan en `app/.local`, fuera de los resultados |
| `npm run moments -- pilot-2` | Congela los momentos de `experiment/moments/pilot-2-cards.json` y dice qué opciones tropiezan |
| `npm run repeat -- qwen3.5:4b pilot-2 20` | El modelo decide 20 veces en cada momento: con el contexto completo y con la tarjeta. Si se corta, al repetirlo sigue donde quedó. Con el contexto completo solo funciona el mismo día UTC de la ejecución original, que en Lima termina a las 19:00, porque «7 días de pronóstico» cambia de fechas |
| `npm run stumbles -- pilot-2` | Cuenta quién tropieza en cada momento, desde los archivos de resultados. Con `main`, las tarjetas del protocolo 1.0 |
| `npm run seat -- p1 pilot-2` | Silla anterior, con tareas completas, en `http://127.0.0.1:8790`. Ya no se usa |
| `npm run model -- qwen3.5:4b pilot-2 3` | El modelo hace tres veces las tareas del segundo piloto |
| `$env:OMIT_TOOLS="geocoding"; npm run model -- qwen3.5:4b pilot-2 3` | Lo mismo sin una herramienta. Se guarda aparte, en `pilot-2-without-geocoding`. La variable sigue activa hasta cerrar la terminal |
| `npm run summary -- pilot-2 1` | Cuenta aciertos, errores y marcas `tool.check` desde los archivos, y lista los momentos por repetir de ese intento, en el orden del sorteo |
| `npm run tasks -- pilot-2 6 20261225` | Vuelve a sortear las tareas con su semilla. Sobrescribe el archivo, y los datos que cambian con el tiempo, como el pronóstico, pueden alterar el sorteo |
| `node src/recheck.ts pilot-2` | Aplica el verificador actual a respuestas ya guardadas, sin modificarlas |
| `npm run fix -- qwen3.5:4b` | Prueba el arreglo: las 12 tareas reservadas, 3 veces con los textos originales y 3 con los cambiados. **No arranca hasta que el arreglo esté escrito y sellado** ([pasos](#probar-el-arreglo)) |
| `npm run cases -- qwen3.5:4b` | Las 21 tareas del protocolo 1.4, 3 veces cada una. Si se corta, repite el comando y sigue donde quedó; `retry` repite una vez lo que falló por un servicio caído. En Sentry, entorno `cases`: `task.silent_failure` marca una respuesta equivocada sin ningún error, y `tool.quiet_check`, una llamada que trajo otra cosa sin avisar |
| `npm run draw:cases` | Sortea esas tareas con su semilla. Se niega si el archivo ya existe |
| `npm run fix -- qwen3.5:4b cases-reserved` | Prueba el arreglo del 1.4: cuenta respuestas incorrectas. Con `cases-reserved-2`, el segundo arreglo, del 1.5 |
| `node src/generate-second-fix.ts` | Sortea las 12 ciudades del segundo arreglo. Se niega si el archivo ya existe o si el arreglo no está sellado |
| `npm run fingerprints` | Comprueba que nada de lo congelado en el protocolo haya cambiado |
| `npm run check:tools` | Comprueba que las herramientas de terceros respondan |
| `npm test` | Prueba el verificador y la regla de tropiezo |

Las tarjetas con `test` no ensucian los resultados. Para probar cualquier otro comando, define antes `RESULTS_DIR` con otra carpeta.

## Probar el arreglo

1. Escribe el cambio en `experiment/fixes/reserved.json`, con la misma forma que [el del ensayo](../experiment/fixes/pilot-2.json): `why` dice qué comentario del [experto](../experiment/review/expert-review.md) lo sugirió y `tool`, qué herramienta se cuenta. El cambio va en `edits` (textos de herramientas) o en `instruction` (una línea más para el agente), nunca en los dos.
2. Séllalo con `npm run fingerprints -- write fix` y guárdalo en Git. Después ya no se cambia.
3. Ejecuta `npm run fix -- qwen3.5:4b`. Son 72 corridas, **entre una hora y casi dos**, y todas deben caber en el mismo día UTC: en Lima, ese día cambia a las 19:00. El programa pide 2 h 24 min de margen, así que hay que empezar **antes de las 16:30** o esperar a que den las 19:00.
4. Si se corta, repite el mismo comando: sigue donde quedó. Si algo falló por un servicio caído, añade `retry` cuando vuelva; cada corrida se repite una sola vez.

En cada edición, `from` es el texto exacto que da el servidor, en inglés, y `field` es la casilla; sin `field` se cambia la descripción de la herramienta. Si `from` no aparece tal cual, el programa se detiene. No sirve para quitar una herramienta ni para cambiar lo que hace.

**En Sentry,** agrupa por `task.set` (`reserved-original` y `reserved-fixed`) y `tool.check`. La traza guarda la descripción de cada herramienta, pero no la de sus casillas: si el arreglo cambia una casilla, el texto nuevo no se ve ahí.

Con otro grupo, como `npm run fix -- qwen3.5:4b pilot-2 1 q01,q02`, es un ensayo: va al entorno `test` y a `app/.local`.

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
| `src/fixes.ts`, `src/run-fix.ts` | Aplicar un arreglo a los textos que lee el modelo, comparar las dos versiones y aplicar el criterio del protocolo |
| `src/fingerprints.ts` | Huellas de lo congelado |
| `src/telemetry.ts` | Sentry o archivo local |
