# Planteamiento

## El problema

Cuando un agente falla, lo habitual es cambiar el prompt o pagar un modelo más grande. Muchas veces el modelo no era el problema: la herramienta explicaba mal lo que pedía o faltaba información. Una traza muestra **qué** hizo el agente, pero no si alguien con la misma información lo habría hecho mejor.

Quien construye el agente se queda sin saber qué arreglar.

## La idea

Sentar a personas en el lugar del modelo, justo en el momento en que tropezó. Ven la misma información y toman la misma decisión, sin saber qué hizo él. Es lo que hace un profesor cuando una pregunta sale mal: si falla un alumno, revisa al alumno; si falla toda la clase, revisa la pregunta.

- **Si las personas también tropiezan,** se empieza por la herramienta.
- **Si aciertan,** se empieza por el modelo o sus instrucciones.
- **El arreglo se mide** en tareas nuevas. Solo eso confirma el diagnóstico.

El [README](../README.md#la-idea-en-30-segundos) tiene la tabla completa y un ejemplo.

## Qué aporta cada pieza

| Pieza | Para qué está |
|---|---|
| **La persona en la silla** | Es la comparación que falta para saber si el fallo es del modelo o de lo que se le dio |
| **Sentry** | Muestra dónde tropezó el agente, guarda la decisión de la persona junto a la del modelo y enseña el antes y el después |
| **El arreglo** | Convierte la comparación en algo útil. Sin él, esto es solo un juego simpático |

## Qué nos diferencia

Las demás postulaciones revisadas explican lo que hizo la IA mirando su traza. Aquí el lector toma la decisión antes de saber el resultado, y esa decisión sirve para diagnosticar. El detalle está en [competencia](competencia.md#el-hueco).

## El agente

Un asistente de viaje que responde preguntas con datos reales de mapas y clima. Se eligió porque:

- cualquier persona entiende el encargo sin explicación;
- la respuesta se puede comprobar por código;
- existen herramientas públicas, sin clave y hechas por terceros.

## Hipótesis

- **H1.** Habrá momentos en los que personas y modelo tropiecen igual, y eso señalará un defecto de la herramienta o del contexto.
- **H2.** Corregir lo que indique la comparación mejorará al modelo en tareas nuevas.

Las dos pueden salir falsas. En ese caso el artículo cuenta eso.

## Qué cuenta como éxito

| Nivel | Condición |
|---|---|
| **Mínimo** | Postulación válida: trazas reales, capturas, demo y artículo en inglés |
| **Bueno** | Al menos un momento en que la comparación con personas señale qué arreglar, explicado con las dos trazas lado a lado |
| **Excelente** | La comparación guió un arreglo y el arreglo funcionó en tareas reservadas |

No se puede prometer el premio: hay al menos 534 postulaciones con la plantilla oficial y tres premios.

## Dentro del alcance

- Un agente, dos ocupantes (persona y modelo) y un solo bucle.
- Tarjetas con decisiones reales del modelo: una situación, opciones y su consecuencia ([ADR-0011](adr/0011-decisiones-en-tarjetas.md)).
- Una demo pública en la que el jurado juega esas tarjetas y ve su decisión junto a la del modelo.
- Cinco participantes adultos o más; dos como mínimo.

## Fuera del alcance

- Cuentas de usuario, base de datos o aplicación móvil.
- Varios agentes o entrenamiento de modelos.
- Afirmar que "las personas son mejores que la IA" o al revés: la muestra es demasiado pequeña.

## Lo que ya sabemos y lo que no

**Comprobado**
- La silla con tareas completas cansa: la persona responsable la probó, se perdió en el primer turno y la encontró muy aburrida.
- Las tarjetas se entienden y gustan más, según esa misma persona. Ya funcionan en `app/` y llegan a Sentry.
- El modelo tropieza de forma repetida en dos de los tres momentos de ensayo ([resultado](experimento.md#ensayo-del-24-de-diciembre)).
- **La tarjeta cambia la decisión:** en la farmacia, el modelo tropieza 20 de 20 veces con todo su contexto y 12 de 20 con la tarjeta. Por eso se propone comparar a las personas con el modelo que vio la tarjeta.
- Ninguno de los 612 textos revisados pone a una persona en el lugar del modelo.
- La documentación de Sentry permite instrumentar a mano y no exige un modelo conocido; si el nombre no figura en sus listas de precios, el costo queda en cero.
- Las herramientas elegidas sirven para las tareas: el modelo resolvió con ellas los dos pilotos ([resultados](experimento.md#tareas)).

**Sin comprobar**
- Que otras personas tropiecen, o no, donde tropieza el modelo. Es la pregunta central.
- Cómo se ve una persona en el panel "Models" de Sentry. En las trazas y en la lista de agentes ya se comprobó que se entiende.
- Que unas 8 tarjetas se jueguen en unos 5 minutos.
- Que un arreglo en la descripción de una herramienta mejore al modelo.

**Advertencia.** El prototipo mostró un fallo llamativo: al copiar unas coordenadas en el orden en que aparecían, Estocolmo devolvía 24,3 °C en lugar de 4 °C. Ese prototipo usaba herramientas propias, escritas cuando ya se conocía la trampa. Con las herramientas públicas propuestas es probable que no ocurra. **No hay que construir el artículo contando con ese ejemplo.**
