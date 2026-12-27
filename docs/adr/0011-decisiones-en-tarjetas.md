# ADR-0011: La persona toma decisiones sueltas en tarjetas

- **Estado:** Reemplazada por el [ADR-0015](0015-un-experto-revisa-los-fallos.md). Reemplazó al [ADR-0010](0010-comparar-los-pasos.md).
- **Fecha:** 2026-12-24

## Contexto

La silla pedía resolver tareas completas llenando formularios. En el segundo piloto cada tarea tomó unas 11 llamadas. La persona responsable la probó, se perdió en el primer turno y la encontró muy aburrida. Tampoco quedaba claro para qué servía sentarse ahí.

Después probó tres tarjetas con momentos reales del piloto y le gustaron ([prototipo](../../reference/prototype-cards/index.html)).

## Decisión

Cada persona toma unas 8 decisiones sueltas, una por tarjeta. Cada tarjeta es un **momento**: un punto real de una ejecución del modelo, congelado justo antes de que decidiera. Se compara quién tropieza en cada momento.

Para que siga siendo una comparación y no un juego de preguntas:

1. **Los momentos se eligen con una regla escrita antes**, no por ser llamativos. También entran momentos donde el modelo no tropieza, para que no parezcan todas trampas.
2. **Las opciones salen de lo que hizo el modelo** al repetir ese momento, más «Haría otra cosa». Si ninguna sirve, se añade una que sí y se declara.
3. **La información es la misma.** La tarjeta la resume y el contexto completo queda a un clic.
4. **El modelo también responde la tarjeta.** Así se sabe si el resumen cambia la decisión.
5. **La elección se ejecuta y se registra en Sentry** con la misma forma que la del modelo.
6. **La persona no sabe qué hizo el modelo** ni para qué sirve la prueba hasta terminar.

## Alternativas

| Opción | Por qué no |
|---|---|
| Tareas completas con formularios | Cansan, y hacen difícil conseguir participantes en fiestas |
| Tarjetas solo como demo, sin registrar a la persona | [Nightline](https://dev.to/lanterndelta/my-ai-agent-missed-a-train-by-314-minutes-every-call-succeeded-2jpj) ya deja que el lector elija y compare. Se perdería lo que nos distingue |
| Centrar todo en la farmacia más cercana | Viene de una sola ejecución y el lector elegiría un caso escogido por llamativo |

## Consecuencias

- Es más corto y se entiende sin saber de IA. Falta medir cuánto dura.
- Cada decisión del modelo se puede repetir 20 veces en unos dos minutos o menos, así que se compara con más datos.
- **Se pierde** la comparación de una tarea de principio a fin: llamadas totales, fallidas y repetidas de la persona. Del modelo se siguen midiendo.
- Las opciones dan pistas que el modelo no tuvo. Por eso existen los puntos 2 y 4, y se declara en el artículo.
- Hay que ampliar `app/` para arrancar el bucle desde un momento congelado.
- La página ya no muestra el texto tal cual, como pedía el [ADR-0003](0003-un-bucle-dos-ocupantes.md). El bucle único se mantiene.

## Nota del 24 de diciembre, después de probarlas

- `app/` ya arranca el bucle desde un momento congelado, para personas y para el modelo.
- **Se cumplió uno de los motivos para revisar esta decisión:** el modelo decide distinto con la tarjeta ([ensayo](../experimento.md#ensayo-del-24-de-diciembre)). Se propone mantener las tarjetas y comparar a las personas con el modelo en tarjeta, que vio las mismas opciones. La persona responsable lo aprobó el mismo día, al congelar el [protocolo 1.0](../../experiment/protocol/protocol-1.0.md).

## Cuándo revisarla

En el punto P3 del [plan](../plan.md#puntos-de-decisión), o si el modelo decide distinto con la tarjeta que con el contexto completo.
