# ADR-0010: Comparar los pasos, no solo el acierto

- **Estado:** Reemplazada por el [ADR-0011](0011-decisiones-en-tarjetas.md).
- **Fecha:** 2026-12-24

## Contexto

`qwen3.5:4b` resuelve las 6 tareas de los dos pilotos, así que contar tareas acertadas no separa a nadie. Pero no las resuelve limpio. En el segundo piloto, de 195 llamadas a herramientas, 41 fallaron y 10 repitieron una anterior con los mismos datos. Una misma tarea (q05) tomó 5, 14 y 10 llamadas.

El plan recomendaba pasar a un modelo más pequeño. Esa recomendación se retira.

## Decisión

Se mantienen el modelo y las tareas. En cada tarea se comparan tres cuentas entre la persona y el modelo: **llamadas totales, fallidas y repetidas**. El acierto se sigue midiendo.

Se cuentan llamadas y no turnos porque el modelo pidió varias herramientas a la vez en 42 de 131 turnos y la persona solo puede pedir una.

## Alternativas

| Opción | Por qué no |
|---|---|
| Modelo más pequeño (`qwen3.5:2b`) | Achicarlo hasta que falle se parece a provocar el fallo, y los tropiezos de modelos pequeños ya son un tema común ([competencia](../competencia.md#qué-modelos-usan)) |
| Tareas más difíciles | El mismo problema por el otro lado |
| Pasar ya a herramientas placebo | Descarta la idea que nadie más presenta. Sigue como plan B |

## Consecuencias

- El artículo puede contar qué cuesta llegar a una respuesta correcta, no solo si se llegó.
- **La tabla de los cuatro casos ya no basta.** La página muestra a la persona los campos de cada herramienta, así que no puede equivocarse de parámetro. Si solo falla el modelo, antes de culparlo hay que comprobar si la página protegió a la persona de ese error.
- Con pocas personas, la cuenta de pasos describe casos; no demuestra una tendencia.

## Cuándo revisarla

En el punto P3 del [plan](../plan.md#puntos-de-decisión), si los pasos de la persona y del modelo tampoco muestran una diferencia que merezca contarse.
