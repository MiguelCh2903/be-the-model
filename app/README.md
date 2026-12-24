# app

La prueba técnica: un bucle, dos sillas y las trazas. Diseño en [docs/arquitectura.md](../docs/arquitectura.md).

## Preparar

Hace falta Node.js 26 y Ollama con el modelo elegido en el [ADR-0009](../docs/adr/0009-modelo-de-las-pruebas.md).

```powershell
npm ci --ignore-scripts
```

## Usar

Todo se ejecuta desde esta carpeta.

| Comando | Qué hace |
|---|---|
| `npm run seat -- p1` | Abre la silla para el participante `p1` en `http://127.0.0.1:8790` |
| `npm run seat -- p1 pilot-2` | Lo mismo, con otro grupo de tareas |
| `npm run model -- qwen3.5:4b pilot-2 3` | El modelo hace tres veces las tareas del segundo piloto |
| `npm run summary -- pilot-2` | Cuenta aciertos y errores desde los archivos de resultados |
| `npm run tasks -- pilot-2 6 20261225` | Vuelve a sortear las tareas con su semilla. Sobrescribe el archivo, y los datos que cambian con el tiempo, como el pronóstico, pueden alterar el sorteo |
| `node src/recheck.ts pilot-2` | Aplica el verificador actual a respuestas ya guardadas, sin modificarlas |
| `npm run check:tools` | Comprueba que las herramientas de terceros respondan |
| `npm test` | Prueba el verificador |

Para probar la silla sin ensuciar los resultados, define antes `RESULTS_DIR` con otra carpeta.

## Trazas

Copia `.env.example` como `.env` en la raíz del proyecto y pega el DSN de Sentry. Sin DSN **no sale nada del equipo**: las mismas trazas se guardan en `app/.local/envelopes.ndjson`.

## Archivos

| Archivo | Responsabilidad |
|---|---|
| `src/loop.ts` | El bucle y los spans. No sabe quién decide |
| `src/seat-model.ts` | Silla del modelo, con Ollama |
| `src/seat-server.ts`, `public/seat.html` | Silla de la persona |
| `src/tools.ts` | Arranca los servidores MCP sin modificarlos |
| `src/verify.ts`, `src/truth.ts` | Verificador y respuestas correctas, calculadas sin usar las herramientas |
| `src/generate-tasks.ts` | Tareas sorteadas con semilla |
| `src/run-model.ts`, `src/summary.ts`, `src/recheck.ts` | Correr el modelo, contar resultados y revisar veredictos |
| `src/telemetry.ts` | Sentry o archivo local |
