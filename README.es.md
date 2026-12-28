# be-the-model

> **Cuando tu agente falle, siéntate en su silla. Si tú también te equivocas, no cambies de modelo: arregla la herramienta.**

Proyecto para el [Sentry Agent Tracing Challenge](https://dev.to/challenges/sentry-2026-12-02/) de DEV. [El artículo publicado](https://dev.to/miguelch2903/i-fixed-one-tool-description-wrong-answers-went-from-8-to-17-4566), en inglés. [English version](README.md).

| | |
|---|---|
| **Estado** | Un experto humano respondió ocho casos y el modelo hizo 63 corridas sobre siete de ellos. El primer arreglo **no funcionó**: 8 respuestas incorrectas de 36 con los textos originales y 17 con el nuevo. El segundo las bajó de 21 a 14, sin llegar a la mitad que pedía la regla ([estado](docs/plan.md#estado-al-27-de-diciembre)). |
| **Cierre** | 28 de diciembre de 2026, 2:59 a. m. hora de Lima (27 de diciembre, 23:59 PST) |

## La idea en 30 segundos

Tu agente de IA falla. Sentry te muestra **qué** hizo, paso a paso, pero no **de quién es la culpa**. Lo habitual es culpar al modelo y pagar uno más grande.

Antes de cambiar de modelo, siéntate en su silla: lee lo mismo que leyó él e intenta llenar lo que la herramienta pide. **Si tú no lo entiendes, el modelo tampoco tiene por qué.**

1. **Sentry muestra dónde falla el agente,** también cuando nada dio error.
2. **Un experto humano se sienta en su silla:** ocho casos donde una herramienta puede engañar. Elige y dice si el texto se entiende, antes de saber qué hizo el modelo.
3. **Se corrige el texto** de una herramienta, elegida con una regla escrita antes de correr.
4. **Se vuelve a medir** en tareas que nadie ha visto. Eso confirma o descarta el diagnóstico.

| ¿El experto sabe qué poner? | Por dónde se empieza |
|---|---|
| No | El texto de la herramienta, sin cambiar de modelo |
| Sí, pero lo que pondría falla | El texto de la herramienta, porque engaña |
| Sí, y funciona | Las instrucciones del agente o el modelo |

La opinión del experto es una pista, no una prueba. **La prueba es que el arreglo funcione en tareas nuevas.**

### Un ejemplo

El agente quería la temperatura del 29 de diciembre y era día 24. La herramienta pide «días a pronosticar, empezando hoy». En 18 de 20 intentos el modelo pidió 5 y recibió hasta el 28, sin ningún aviso de que faltaba el 29.

El experto leyó lo mismo y dijo: «Eso parece un rango de tiempo […] pero yo solo quiero saber el 29. […] Si yo no lo entiendo, claro, no lo va a entender la IA». La herramienta sí permite pedir un solo día, con fecha de inicio y de fin, pero su texto no lo explica. Todavía no se ha medido si explicarlo ayuda.

### Para quién sirve

Para quien construye agentes y tiene que decidir qué arreglar. Quien lee el artículo puede caer en el mismo error antes de que se lo expliquen.

## Por dónde empezar a leer

1. [Los ocho casos](experiment/review/cases-review.md): qué eligió el experto y qué redactó la IA. La revisión anterior, de 7 causas, está en [expert-review.md](experiment/review/expert-review.md).
2. [Planteamiento](docs/planteamiento.md): problema, hipótesis, alcance y qué cuenta como éxito.
3. [Plan](docs/plan.md): calendario, puntos de decisión, riesgos y lo que necesito de ti.
4. [Experimento](docs/experimento.md): las tareas, qué cuenta como tropiezo, la revisión y cómo se mide el arreglo.
5. [Arquitectura](docs/arquitectura.md): piezas y trazas.
6. [Bases del concurso](docs/bases.md): lista de verificación para no quedar descalificados.
7. [Competencia](docs/competencia.md): qué hay publicado y dónde está el hueco.
8. [Decisiones (ADR)](docs/adr/README.md): qué se decidió, por qué y qué sigue abierto.

## Carpetas

```text
be-the-model/
├── README.md         Presentación en inglés
├── README.es.md      Esta página
├── LICENSE           MIT para el código; los datos de mapas y clima tienen su propia licencia
├── AGENTS.md         Reglas para cualquier asistente de IA que trabaje aquí
├── docs/             Planteamiento, plan, experimento y arquitectura
│   └── adr/          Una decisión por archivo
├── app/              El bucle del agente y las mediciones; también las tarjetas, que ya no se usan
├── experiment/       Protocolos, tareas, revisión del experto y resultados crudos
├── evidence/         Capturas de Sentry
├── article/          Borrador del artículo para DEV, en inglés, su comprobador de cifras y las escenas del video
└── reference/        Prototipos previos; no son el producto
```

Los nombres de carpetas están en inglés porque el repositorio será público para el jurado. Los documentos de trabajo están en español.
