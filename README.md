# be-the-model

> **Reemplacé al modelo de mi agente por personas.** Mismas instrucciones, mismas herramientas, mismos encargos. Sentry registra ambas trazas y el punto donde se separan dice qué hay que arreglar.

Proyecto para el [Sentry Agent Tracing Challenge](https://dev.to/challenges/sentry-2026-12-02/) de DEV.

| | |
|---|---|
| **Estado** | Prueba técnica funcionando en local. Falta conectar Sentry, decidir el ajuste final de las pruebas y congelar el protocolo ([estado](docs/plan.md#estado-al-24-de-diciembre)). |
| **Cierre** | 28 de diciembre de 2026, 2:59 a. m. hora de Lima (27 de diciembre, 23:59 PST) |
| **Meta propia** | Publicar el 27 de diciembre antes de las 18:00 de Lima |
| **Premio** | Tres ganadores de USD 1.000 |

## La idea en 30 segundos

Un agente es un bucle: alguien lee el contexto, decide qué herramienta usar y vuelve a leer. Ese "alguien" suele ser un modelo. Aquí también se sienta una persona, con exactamente la misma información.

| ¿Quién falla? | Qué significa | Qué se arregla |
|---|---|---|
| Los dos | La herramienta o el contexto están mal | La herramienta, no el prompt |
| Solo el modelo | La información bastaba | El prompt o el modelo |
| Solo la persona | La tarea pide constancia, no criterio | Nada; es buen trabajo para un agente |
| Ninguno | Tarea resuelta | Mirar costo y pasos de más |

## Por dónde empezar a leer

1. [Planteamiento](docs/planteamiento.md): problema, hipótesis, alcance y qué cuenta como éxito.
2. [Plan](docs/plan.md): calendario, puntos de decisión, riesgos y lo que necesito de ti.
3. [Experimento](docs/experimento.md): cómo se compara a la persona con el modelo sin hacer trampa.
4. [Arquitectura](docs/arquitectura.md): piezas y trazas.
5. [Bases del concurso](docs/bases.md): lista de verificación para no quedar descalificados.
6. [Competencia](docs/competencia.md): qué hay publicado y dónde está el hueco.
7. [Decisiones (ADR)](docs/adr/README.md): qué se decidió, por qué y qué sigue abierto.

## Carpetas

```text
be-the-model/
├── README.md         Esta página
├── AGENTS.md         Reglas para cualquier asistente de IA que trabaje aquí
├── docs/             Planteamiento, plan, experimento y arquitectura
│   └── adr/          Una decisión por archivo
├── app/              El bucle del agente y la silla (prueba técnica)
├── experiment/       Tareas, protocolo congelado y resultados crudos
├── evidence/         Capturas de Sentry y material del video
├── article/          El artículo para DEV, en inglés
└── reference/        Prototipos previos; no son el producto
```

Los nombres de carpetas están en inglés porque el repositorio será público para el jurado. Los documentos de trabajo están en español.
