# Arquitectura

**Borrador.** Ya funcionan en local el bucle, las repeticiones del modelo, el verificador, el envío a Sentry y el programa para probar un arreglo ([app/](../app/README.md)).

**Desde el 26 de diciembre la persona no ocupa la silla en el programa:** un experto revisa los fallos fuera de él ([ADR-0015](adr/0015-un-experto-revisa-los-fallos.md)). El bucle todavía admite a los dos ocupantes, así que lo que sigue describe el código tal como está.

## Principio

Hay **un solo bucle**. Lo único que cambia es quién ocupa la silla. Así, cualquier diferencia entre trazas viene del ocupante y no del programa ([ADR-0003](adr/0003-un-bucle-dos-ocupantes.md)).

```mermaid
flowchart LR
  T[Tarea o momento congelado] --> B[Bucle del agente]
  B -->|contexto| S{Silla}
  S -->|modelo local| O[Ollama]
  S -->|persona| W[Tarjetas en una página web]
  O -->|decisión| B
  W -->|decisión| B
  B --> H[Herramientas públicas MCP]
  H --> B
  B --> V[Verificador por código]
  B -.->|spans| X[Sentry]
  V -.->|resultado| X
```

## Piezas

| Pieza | Responsabilidad | No hace |
|---|---|---|
| **Bucle** | Arma el contexto, pide una decisión, ejecuta la herramienta, repite hasta responder o agotar pasos | No sabe quién decide |
| **Silla** | Interfaz única: recibe contexto y herramientas, devuelve una llamada o la respuesta final | No ejecuta herramientas |
| **Tarjetas** | Muestran un momento congelado, recogen la decisión y se la pasan al bucle | Retiradas del experimento |
| **Momentos** | Archivo con el contexto exacto que tenía el modelo antes de decidir y de qué ejecución sale | No se editan a mano |
| **Herramientas** | Servidores MCP de terceros, sin modificar ([ADR-0004](adr/0004-herramientas-de-terceros.md)) | |
| **Arreglo** | Cambia los textos que lee el modelo, corre las dos versiones y aplica el criterio del protocolo | No toca los servidores ni el bucle |
| **Verificador** | En una tarea, compara la respuesta con la calculada. En un momento, decide si la decisión trajo el dato que hacía falta | No usa modelos |

## La traza

```text
invoke_agent Travel Assistant        una tarea, un ocupante
├── chat <modelo> | chat human       una decisión
├── execute_tool <herramienta>       una llamada
├── chat ...
└── execute_tool ...
```

Con las tarjetas, la traza de una persona tiene una sola decisión y su herramienta. Cada repetición del modelo en ese momento tiene la misma forma, y eso permite ponerlas juntas.

**En los momentos, las herramientas responden con lo grabado** al congelarlos. Así todos reciben lo mismo: «7 días de pronóstico» significa otras fechas mañana, y un servicio caído parecería un error de quien decide. El span lo declara con `tool.recorded_at` y dura casi cero. Solo se graban respuestas y errores causados por la llamada. Si el servicio está caído, el intento se descarta como fallo técnico.

El bucle crea los spans, no la silla, así que ambas trazas tienen la misma forma. Se sigue la [instrumentación manual de Sentry](https://docs.sentry.io/platforms/javascript/guides/node/agent-tracing/).

**Atributos propios**

| Atributo | Ejemplo | Uso |
|---|---|---|
| `seat.occupant` | `human`, `model` | Comparar en una sola consulta |
| `seat.alias` | `p2` | Separar participantes sin identificarlos |
| `task.id`, `task.set` | `m07`, `main` | Unir las trazas de la misma tarea. Al probar el arreglo, separa `reserved-original` de `reserved-fixed` |
| `task.attempt` | `1` | Separar los intentos de una misma tarea |
| `decision.number` | `3` | Saber qué decisión de la ejecución congelar. Con `gen_ai.conversation.id` basta para encontrarla |
| `tool.check` | `missing_data` | Encontrar las llamadas que tropezaron, también las que no dieron error ([valores](experimento.md#cómo-se-eligen)) |
| `error.type` | `rejected_call`, `service_failure` | Separar una llamada mal hecha de un servicio caído. Antes todos eran `tool_error` |
| `moment.id` | `m07-3` | Reunir a todos los que decidieron en el mismo momento |
| `moment.stumbled` | `true` | Contar quién tropezó, aunque la herramienta no diera error. No se escribe si no se usó ninguna |
| `seat.view` | `context`, `card` | Separar al modelo con todo su contexto del modelo con la tarjeta |
| `seat.choice` | `start-end`, `other` | Saber qué opción de la tarjeta se eligió |
| `tool.recorded_at` | fecha y hora | Declarar que la respuesta es grabada |
| `task.correct` | `true` | Marcar respuestas equivocadas que no dieron error |
| `task.outcome` | `answered`, `out_of_steps`, `decided` | Distinguir una respuesta, quedarse sin turnos y una decisión suelta |
| `protocol.version` | `1.0` | Saber con qué reglas se corrió. Sigue en 1.0 con el [protocolo 1.1](../experiment/protocol/protocol-1.1.md), que no toca el bucle |

Cada tarea tiene su `gen_ai.conversation.id` para poder leerla completa en Conversations.

## Avisos de otros participantes

- **Por comprobar:** un campo propio con la palabra `token` llegó oculto como `[Filtered]` ([fuente](https://dev.to/wst2002rk/the-tool-said-evidence-incomplete-my-agent-answered-anyway-597b)).
- **Comprobado:** una consulta en Explore puede leer solo una parte de los datos (misma fuente). Justo después de enviar 394 spans, la vista agrupada decía «Estimated», mostraba 32 tropiezos donde hubo 17 y omitía un grupo. Minutos después coincidía con los archivos en los 11 grupos. No se captura nada mientras diga «Estimated», y los números del artículo salen de los archivos locales.

## Primera prueba técnica

Antes de construir nada más, una prueba mínima debe demostrar cuatro cosas:
1. Un span con modelo `human` aparece en Sentry y se entiende.
2. Dejar los tokens vacíos no rompe los paneles.
3. Los servidores de herramientas arrancan y responden en este equipo.
4. El modelo local completa una tarea piloto llamando a herramientas.

### Resultado del 24 de diciembre

| Punto | Estado | Qué se vio |
|---|---|---|
| 1. Span con modelo `human` | **Cumplido** | Una decisión de prueba desde las tarjetas llegó con sus 3 spans y el modelo `human`. **La pulsó el asistente de IA, no una persona:** prueba la conexión, no es un dato |
| 2. Tokens vacíos | **Cumplido** | La vista de agentes muestra la decisión humana con el costo vacío («—») y sin errores |
| 3. Herramientas | **Cumplido** | Los dos servidores arrancan en Windows y ofrecen 12 herramientas |
| 4. Modelo local | **Cumplido** | Tres modelos probados; detalle en el [ADR-0009](adr/0009-modelo-de-las-pruebas.md) |

**Decisiones tomadas al construirla**
- Las integraciones automáticas de Sentry están apagadas. Si no, el modelo tendría spans HTTP que la persona no tiene. Por eso `gen_ai.conversation.id` se escribe a mano en cada span.
- El nombre del equipo no se envía. En los tres spans revisados en Sentry tampoco hay IP ni ubicación.
- La vista de Sentry no muestra lo que el encargo pone entre `<` y `>`: «RESPUESTA: <temperatura>; <minutos>» se ve como «RESPUESTA: ;». Desde el protocolo 1.0 el formato va entre corchetes.
- Los servidores MCP arrancan en una carpeta vacía: `open-meteo-mcp` lee el `.env` de donde se ejecuta y ahí está la clave de Sentry.
- Las instrucciones generales que publican los servidores no se muestran a nadie. Las de `open-meteo-mcp` hablan de herramientas que aquí no están.

**Fallos de las herramientas que nadie provocó**
- La descripción de `route` recomienda `route_matrix` y `optimize_route`, pero el grupo `essential` no las incluye. El modelo intentó usar `route_matrix`.
- `geocode` pide `query` y `geocoding` pide `name`. El modelo los confunde: al quitar `geocoding`, el error desaparece ([prueba](experimento.md#tareas)).
- `weather_forecast` no avisa de que `start_date` exige `end_date` ni de que no admite `forecast_days` a la vez, y su mensaje de error tampoco lo aclara.
- `find_nearby_pois` promete resultados "sorted by distance", pero baja solo cuatro veces los lugares pedidos y ordena esos. Con `limit: 1` dio una farmacia a 1,8 km cuando la más cercana estaba a 893 m. Se comprobó con una consulta aparte a Overpass y leyendo su código.
- `geocoding` con "Ciudad, País" suele devolver solo `{"generationtime_ms": …}`, sin decir que no encontró nada.
- Las definiciones de las 12 herramientas ocupan unos 9.600 tokens en cada decisión.
- Los servidores públicos de Overpass (hospitales) respondieron con errores 502 y esperas de unos 30 segundos.
