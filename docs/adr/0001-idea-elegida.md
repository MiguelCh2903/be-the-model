# ADR-0001: Una persona ocupa el lugar del modelo

- **Estado:** Aceptada
- **Fecha:** 2026-12-24

## Contexto

Hay más de 600 publicaciones y tres premios. Dominan las historias de tokens desperdiciados, herramientas que fallan en silencio y respuestas equivocadas en trazas sin errores. Hace falta una idea distinta que además use las trazas de verdad.

Se generaron ideas por tres vías, dos de ellas sin conocer las propuestas previas. Dos evaluadores de IA puntuaron 12 candidatas sin saber su autor y en órdenes opuestos. Puntaje: promedio de los tres criterios oficiales por la probabilidad de terminarla.

| Idea | Evaluador 1 | Evaluador 2 |
|---|---|---|
| **Persona en lugar del modelo** | **5,63 (1.ª)** | **6,00 (1.ª)** |
| Herramientas placebo | 5,17 (2.ª) | 5,37 (2.ª) |
| Preguntar la respuesta tras cada paso | 3,85 (5.ª) | 5,25 (3.ª) |
| Coordenadas invertidas | 3,99 (3.ª) | 4,40 (5.ª) |
| QR que siguen siendo legibles | 3,08 (8.ª) | 3,83 (7.ª) |

## Decisión

Comparar a una persona y a un modelo que resuelven las mismas tareas en el mismo agente, y usar esa comparación para decidir qué arreglar.

## Alternativas

| Opción | Por qué no |
|---|---|
| Herramientas placebo | Más rigurosa, pero menos fácil de recordar. Queda como **plan B** |
| QR que siguen siendo legibles | Depende de que el agente se equivoque solo, y eso no está probado |
| Trazas convertidas en música | Ya la presentó otra persona |

## Consecuencias

- Se entiende con una frase y el jurado puede jugar.
- Casi cualquier resultado se puede contar con honestidad.
- Depende de conseguir participantes en plenas fiestas.
- Obliga a cerrar con un arreglo; si no, queda en anécdota.

**Límite de esta evaluación.** Los evaluadores son modelos de IA y las descripciones las redactó el mismo asistente que propuso la idea ganadora. Es un indicio, no una prueba.

## Cuándo revisarla

En el punto de decisión P3 del [plan](../plan.md#puntos-de-decisión), si persona y modelo hacen casi lo mismo.
