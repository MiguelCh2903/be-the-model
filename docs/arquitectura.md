# Arquitectura

**Borrador.** El bucle, las dos sillas, el verificador y las trazas ya funcionan en local ([app/](../app/README.md)). La repetición pública aún no existe.

## Principio

Hay **un solo bucle**. Lo único que cambia es quién ocupa la silla. Así, cualquier diferencia entre trazas viene del ocupante y no del programa ([ADR-0003](adr/0003-un-bucle-dos-ocupantes.md)).

```mermaid
flowchart LR
  T[Tarea] --> B[Bucle del agente]
  B -->|contexto| S{Silla}
  S -->|modelo local| O[Ollama]
  S -->|persona| W[Página web]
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
| **Página** | Muestra a la persona lo mismo que recibe el modelo | No da pistas ni valida |
| **Herramientas** | Servidores MCP de terceros, sin modificar ([ADR-0004](adr/0004-herramientas-de-terceros.md)) | |
| **Verificador** | Compara la respuesta con la calculada | No usa modelos |
| **Repetición pública** | Página estática para el jurado con ejecuciones grabadas y una tarea jugable | No necesita Sentry ni un modelo encendido |

## La traza

```text
invoke_agent Travel Assistant        una tarea, un ocupante
├── chat <modelo> | chat human       una decisión
├── execute_tool <herramienta>       una llamada
├── chat ...
└── execute_tool ...
```

El bucle crea los spans, no la silla, así que ambas trazas tienen la misma forma. Se sigue la [instrumentación manual de Sentry](https://docs.sentry.io/platforms/javascript/guides/node/agent-tracing/).

**Atributos propios**

| Atributo | Ejemplo | Uso |
|---|---|---|
| `seat.occupant` | `human`, `model` | Comparar en una sola consulta |
| `seat.alias` | `p2` | Separar participantes sin identificarlos |
| `task.id`, `task.set` | `m07`, `main` | Unir las dos trazas de la misma tarea |
| `task.correct` | `true` | Marcar respuestas equivocadas que no dieron error |
| `task.outcome` | `answered`, `out_of_steps` | Distinguir una respuesta de quedarse sin turnos |
| `protocol.version` | `1.0` | Saber con qué reglas se corrió |

Cada tarea tiene su `gen_ai.conversation.id` para poder leerla completa en Conversations.

## Avisos de otros participantes, por comprobar

- Un campo propio con la palabra `token` llegó oculto como `[Filtered]` ([fuente](https://dev.to/wst2002rk/the-tool-said-evidence-incomplete-my-agent-answered-anyway-597b)).
- Una consulta en Explore puede leer solo una parte de los datos y dar conteos menores (misma fuente). Los números del artículo se contrastan con los archivos locales.

## Primera prueba técnica

Antes de construir nada más, una prueba mínima debe demostrar cuatro cosas:
1. Un span con modelo `human` aparece en Sentry y se entiende.
2. Dejar los tokens vacíos no rompe los paneles.
3. Los servidores de herramientas arrancan y responden en este equipo.
4. El modelo local completa una tarea piloto llamando a herramientas.

### Resultado del 24 de diciembre

| Punto | Estado | Qué se vio |
|---|---|---|
| 1. Span con modelo `human` | **A medias** | El SDK lo genera con la forma prevista. Falta verlo en Sentry: aún no hay DSN |
| 2. Tokens vacíos | **A medias** | Los spans humanos salen sin campos de tokens. Falta ver los paneles |
| 3. Herramientas | **Cumplido** | Los dos servidores arrancan en Windows y ofrecen 12 herramientas |
| 4. Modelo local | **Cumplido** | Tres modelos probados; detalle en el [ADR-0009](adr/0009-modelo-de-las-pruebas.md) |

**Decisiones tomadas al construirla**
- Las integraciones automáticas de Sentry están apagadas. Si no, el modelo tendría spans HTTP que la persona no tiene. Por eso `gen_ai.conversation.id` se escribe a mano en cada span.
- El nombre del equipo no se envía.
- Los servidores MCP arrancan en una carpeta vacía: `open-meteo-mcp` lee el `.env` de donde se ejecuta y ahí está la clave de Sentry.
- Las instrucciones generales que publican los servidores no se muestran a nadie. Las de `open-meteo-mcp` hablan de herramientas que aquí no están.

**Fallos de las herramientas que nadie provocó**
- La descripción de `route` recomienda `route_matrix` y `optimize_route`, pero el grupo `essential` no las incluye. El modelo intentó usar `route_matrix`.
- `geocode` pide `query` y `geocoding` pide `name`. El modelo los confunde.
- `find_nearby_pois` promete resultados "sorted by distance", pero baja solo cuatro veces los lugares pedidos y ordena esos. Con `limit: 1` dio una farmacia a 1,8 km cuando la más cercana estaba a 893 m. Se comprobó con una consulta aparte a Overpass y leyendo su código.
- `geocoding` con "Ciudad, País" suele devolver solo `{"generationtime_ms": …}`, sin decir que no encontró nada.
- Las definiciones de las 12 herramientas ocupan unos 9.600 tokens en cada decisión.
- Los servidores públicos de Overpass (hospitales) respondieron con errores 502 y esperas de unos 30 segundos.
