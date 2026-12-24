# ADR-0009: `qwen3.5:4b` ocupa la silla en las pruebas

- **Estado:** Aceptada. Se revisa si cambia la dificultad de las tareas.
- **Fecha:** 2026-12-24

## Contexto

El [ADR-0002](0002-modelo-local.md) dejó el modelo exacto a la espera del piloto y pidió tres condiciones: caber entero en la gráfica, producir llamadas válidas y acertar entre 2 y 5 de 6 tareas. La persona responsable pidió preferir un modelo reciente si funcionaba bien.

Varios de los más recientes no caben en 8 GB: `qwen4`, `qwen3.8` e `inkling-2-mini` pesan 18 GB o más en Ollama. `nemotron-3.5-bolt`, `ornith-1.5` y `bonsai-2` tienen versiones pequeñas, pero no se probaron.

## Lo que se midió

Seis tareas piloto, semilla 20261224. Los datos están en `experiment/results/pilot/` y se cuentan con `npm run summary`.

| | `qwen3.5:4b` | `mimo-v2.6:9b` | `qwen3:8b` |
|---|---|---|---|
| Publicado o actualizado en Ollama | Hace 2 meses | Hace 1 mes | Hace 1 año |
| Aciertos | **24 de 24** | 17 de 18 | 6 de 6 |
| Llamadas a herramientas fallidas | 14 de 147 | 76 de 206 | 0 de 24 |
| Segundos decidiendo por tarea | **16** | 26 | 56 |
| Contexto que cabe en la gráfica | 32K, usa 4,1 GB | 32K, usa 6,6 GB | Solo 16K; con 32K necesita 9,8 GB |

## Decisión

Usar **`qwen3.5:4b`** con 32K de contexto, todas las capas en la gráfica y una semilla distinta y anotada en cada turno.

## Por qué no los otros

- **`mimo-v2.6:9b`**, el más reciente. A veces escribe los argumentos en un formato que Ollama 0.40.25 no lee, y Ollama los descarta: `geocode {"query": "Virginia Beach…"}` llega a la herramienta como `geocode {}`. Se comprobó pidiendo la salida sin procesar. Culparíamos al modelo de un fallo del programa que lo ejecuta.
- **`qwen3:8b`**, la primera opción del ADR-0002. Es tres veces más lento y en la tarea p04 llegó a 15.922 de 16.384 tokens. Con tareas más largas se quedaría sin contexto.

## Consecuencias

- **La tercera condición no se cumple con ningún modelo:** las tareas son demasiado fáciles. Según el punto P2 del [plan](../plan.md#puntos-de-decisión), hay que subir la dificultad antes de congelar el protocolo.
- Los intentos 1 a 3 repetían la misma semilla en cada turno, lo que puede favorecer que el modelo se repita. Desde el intento 4 de `qwen3.5:4b` la semilla cambia por turno. Los resultados anteriores se conservan y no se mezclan con los del experimento.
- El único fallo de `mimo-v2.6:9b` fue repetir 10 veces la misma comprobación cuando ya tenía la respuesta. Ocurrió con la semilla repetida, así que no sirve como evidencia sobre el modelo.
- Queda memoria libre para respuestas largas de las herramientas.

## Cuándo revisarla

Si con tareas más difíciles acierta menos de 2 de 6, o si una versión nueva de Ollama corrige la lectura de `mimo-v2.6:9b`.
