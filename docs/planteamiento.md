# Planteamiento

## El problema

Cuando un agente falla, lo habitual es cambiar el prompt o probar un modelo más grande. Muchas veces el modelo no era el problema: la herramienta devolvía algo confuso o faltaba información. Una traza muestra **qué** hizo el agente, pero no si alguien con la misma información lo habría hecho mejor.

## La idea

Sentar a una persona en el lugar del modelo. Ve el mismo contexto, tiene las mismas herramientas y nada más. Ambos resuelven los mismos encargos y Sentry registra las dos trazas con la misma forma.

Comparar quién falla convierte una sensación ("el modelo es malo") en un diagnóstico. El [README](../README.md#la-idea-en-30-segundos) tiene la tabla de los cuatro casos.

## El agente

Un asistente de viaje que responde preguntas con datos reales de mapas y clima. Se eligió porque:

- cualquier persona entiende el encargo sin explicación;
- la respuesta se puede comprobar por código;
- existen herramientas públicas, sin clave y hechas por terceros.

## Hipótesis

- **H1.** Habrá tareas en las que persona y modelo fallen en el mismo paso, y eso señalará un defecto de la herramienta o del contexto.
- **H2.** Corregir lo que indique la comparación mejorará al modelo en tareas que nadie había visto.

Las dos pueden salir falsas. En ese caso el artículo cuenta eso.

## Qué cuenta como éxito

| Nivel | Condición |
|---|---|
| **Mínimo** | Postulación válida: trazas reales, capturas, demo y artículo en inglés |
| **Bueno** | Al menos una divergencia clara entre persona y modelo, explicada con dos trazas lado a lado |
| **Excelente** | La comparación guió un arreglo y el arreglo funcionó en tareas reservadas |

No se puede prometer el premio: hay al menos 534 postulaciones con la plantilla oficial y tres premios.

## Dentro del alcance

- Un agente, dos ocupantes (persona y modelo) y un solo bucle.
- Una página donde la persona ocupa la silla.
- Una demo pública en la que el jurado juega una tarea y luego ve su camino junto al del modelo.
- Entre 3 y 5 participantes adultos.

## Fuera del alcance

- Cuentas de usuario, base de datos o aplicación móvil.
- Varios agentes o entrenamiento de modelos.
- Afirmar que "las personas son mejores que la IA" o al revés: la muestra es demasiado pequeña.

## Lo que ya sabemos y lo que no

**Comprobado**
- La silla es jugable con servicios reales: hay un prototipo en `reference/prototype-seat/`.
- Ninguno de los 612 textos revisados pone a una persona en el lugar del modelo.
- La documentación de Sentry permite instrumentar a mano y no exige un modelo conocido; si el nombre no figura en sus listas de precios, el costo queda en cero.
- Las herramientas elegidas sirven para las tareas: el modelo resolvió con ellas los dos pilotos ([resultados](experimento.md#tareas)).

**Sin comprobar**
- Que un modelo real y una persona se separen de forma interesante.
- Cómo se ve una persona en el panel "Models" de Sentry.
- Que una persona complete las tareas de varios pasos en unos 20 minutos.

**Advertencia.** El prototipo mostró un fallo llamativo: al copiar unas coordenadas en el orden en que aparecían, Estocolmo devolvía 24,3 °C en lugar de 4 °C. Ese prototipo usaba herramientas propias, escritas cuando ya se conocía la trampa. Con las herramientas públicas propuestas es probable que no ocurra. **No hay que construir el artículo contando con ese ejemplo.**
