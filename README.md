# be-the-model

> **Cuando tu agente falle, siéntate en su silla. Si tú también te equivocas, no cambies de modelo: arregla la herramienta.**

Proyecto para el [Sentry Agent Tracing Challenge](https://dev.to/challenges/sentry-2026-12-02/) de DEV.

| | |
|---|---|
| **Estado** | Las tarjetas funcionan y llegan a Sentry, y el modelo ya se midió en tres momentos de ensayo. El [protocolo](experiment/protocol/protocol-1.0.md) está congelado. Falta que el modelo haga las tareas principales y que participen personas ([estado](docs/plan.md#estado-al-24-de-diciembre)). |
| **Cierre** | 28 de diciembre de 2026, 2:59 a. m. hora de Lima (27 de diciembre, 23:59 PST) |
| **Meta propia** | Publicar el 27 de diciembre antes de las 18:00 de Lima |
| **Premio** | Tres ganadores de USD 1.000 |

## La idea en 30 segundos

Tu agente de IA falla. Sentry te muestra **qué** hizo, paso a paso, pero no **de quién es la culpa**. Lo habitual es culpar al modelo y pagar uno más grande.

Piensa en un examen. Si un alumno falla una pregunta, quizá no estudió. Si falla toda la clase, probablemente la pregunta está mal escrita. Hoy el modelo es ese único alumno. **Las personas en la silla son el resto de la clase.**

1. **Sentry encuentra el momento** en que el agente tropezó.
2. **Varias personas toman esa misma decisión**, con la misma información y sin saber qué hizo el modelo.
3. **Se compara:** quién tropieza indica qué arreglar.
4. **Se arregla y se vuelve a medir.** Eso confirma o descarta el diagnóstico.

| ¿Quién tropieza? | Qué sugiere | Qué se prueba primero |
|---|---|---|
| Los dos | Las instrucciones de la herramienta confunden | Aclarar la herramienta, sin cambiar de modelo |
| Solo el modelo | La información alcanzaba | Las instrucciones del agente o el modelo |
| Solo las personas | La tarjeta no se entiende, o la tarea pide constancia y no criterio | Revisar la tarjeta antes de concluir nada |
| Nadie | Ese momento no es el problema | Mirar otro |

La tabla da una pista, no una prueba: varias personas también pueden compartir un error. **La prueba es que el arreglo funcione en tareas nuevas.**

### Un ejemplo

El agente necesita la temperatura del 31 de diciembre. En un ensayo, el modelo repitió esa decisión 20 veces y tropezó en 17. En 8 recibió el clima de hoy, sin ningún aviso. En 6 recibió un error, porque la herramienta exige fecha de inicio y de fin juntas y su descripción no lo dice. Si las personas también tropiezan ahí, el arreglo puede ser explicar en esa descripción cómo se pide un día concreto. Todavía no se ha probado con participantes.

### Para quién sirve

Para quien construye agentes y tiene que decidir qué arreglar. Quien juega aporta la comparación, y quien lee el artículo puede caer en el mismo error antes de que se lo expliquen.

## Por dónde empezar a leer

1. [Tarjetas de prueba](reference/prototype-cards/index.html): tres decisiones para jugar en un par de minutos. **Quien vaya a participar no debe abrirlas,** porque muestran las respuestas.
2. [Planteamiento](docs/planteamiento.md): problema, hipótesis, alcance y qué cuenta como éxito.
3. [Plan](docs/plan.md): calendario, puntos de decisión, riesgos y lo que necesito de ti.
4. [Experimento](docs/experimento.md): cómo se compara a la persona con el modelo sin hacer trampa.
5. [Arquitectura](docs/arquitectura.md): piezas y trazas.
6. [Bases del concurso](docs/bases.md): lista de verificación para no quedar descalificados.
7. [Competencia](docs/competencia.md): qué hay publicado y dónde está el hueco.
8. [Decisiones (ADR)](docs/adr/README.md): qué se decidió, por qué y qué sigue abierto.

## Carpetas

```text
be-the-model/
├── README.md         Esta página
├── AGENTS.md         Reglas para cualquier asistente de IA que trabaje aquí
├── docs/             Planteamiento, plan, experimento y arquitectura
│   └── adr/          Una decisión por archivo
├── app/              El bucle del agente, las tarjetas y las mediciones
├── experiment/       Protocolo congelado, tareas, momentos y resultados crudos
├── evidence/         Capturas de Sentry y material del video (aún vacía)
├── article/          Esquema del artículo para DEV; el texto irá en inglés
└── reference/        Prototipos previos; no son el producto
```

Los nombres de carpetas están en inglés porque el repositorio será público para el jurado. Los documentos de trabajo están en español.
