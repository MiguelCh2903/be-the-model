# Reglas para asistentes de IA

Lee primero [docs/planteamiento.md](docs/planteamiento.md), [docs/plan.md](docs/plan.md) y los [ADR](docs/adr/README.md).

## Estado

Al cierre del 27 de diciembre, con las 63 corridas y los dos arreglos ya medidos, el enfoque es este ([ADR-0015](docs/adr/0015-un-experto-revisa-los-fallos.md) y [ADR-0016](docs/adr/0016-casos-variados-y-sutiles.md)): **un solo experto humano, la persona responsable, responde ocho casos donde una herramienta puede engañar**, el modelo hace tareas de esos casos, se corrigen los textos de una herramienta y se mide si el modelo falla menos. No hay participantes, sesiones ni tarjetas.

- **Reglas:** los protocolos [1.0](experiment/protocol/protocol-1.0.md), [1.1](experiment/protocol/protocol-1.1.md), [1.3](experiment/protocol/protocol-1.3.md), [1.4](experiment/protocol/protocol-1.4.md) y [1.5](experiment/protocol/protocol-1.5.md) están congelados y no se editan. El [1.2](experiment/protocol/protocol-1.2.md) no se selló ni se usó.
- **Revisión:** las respuestas del experto están en `experiment/review/answers.json`. La anterior, de 7 causas, quedó en [expert-review.md](experiment/review/expert-review.md) y solo se retoma si el 1.4 no llega a tiempo.
- **Nadie abre `experiment/tasks/reserved.json` ni `experiment/tasks/cases-reserved.json`** hasta que el arreglo esté escrito y sellado.
- **Resultado:** el primer arreglo no funcionó, 8 respuestas incorrectas de 36 con los textos originales y 17 con el nuevo. La persona responsable pidió un segundo ([ADR-0017](docs/adr/0017-un-segundo-arreglo.md)): bajó de 21 a 14, sin llegar a la mitad que pedía la regla. No hay un tercero: se publica así.

El detalle está en el [plan](docs/plan.md#estado-al-27-de-diciembre).

La persona responsable autorizó esa instalación y ese código, paso por paso. No instales nada más, no descargues otros modelos ni amplíes `app/` hasta que lo pida.

## Reglas que no se negocian

1. **Nada inventado.** Todo número del artículo sale de un archivo en `experiment/results/` o de una captura en `evidence/`. Si no se midió, se dice.
2. **Nada plantado.** No diseñes tareas ni herramientas para provocar un fallo. Si un fallo se provoca, se declara.
3. **El protocolo se congela antes de correr.** Después solo cambia con una versión nueva y una nota del motivo.
4. **El experto lee lo mismo que el modelo.** Cualquier diferencia inevitable, como la traducción, se anota en [docs/experimento.md](docs/experimento.md).
5. **A la persona no se le asignan tokens ni costo.** Esos campos quedan vacíos.
6. **Sin datos personales.** Participantes con alias. Nada de nombres, correos ni ubicaciones reales en Sentry, en el repositorio ni en el artículo.
7. **Las claves van en `.env`**, que Git ignora. Nunca en documentos, capturas ni commits.
8. **Publicar es decisión humana.** No publiques en DEV ni subas a GitHub sin un sí explícito: solo cuenta la primera postulación.

## Cómo trabajar

- Una decisión con alternativas reales va en un ADR nuevo, con la [plantilla](docs/adr/plantilla.md). Un ADR aceptado no se reescribe: se reemplaza por otro.
- Documentos de trabajo en español; código, nombres de archivos y artículo en inglés.
- Respeta el límite de los servicios públicos de mapas: una petición por segundo.
- **El experto opina y el asistente redacta.** Guarda su comentario palabra por palabra, no le añadas ideas y espera a que apruebe la redacción. Nunca opines en su lugar ni digas que lo hizo una persona si lo hizo la IA.
- Si abres las tarjetas, usa siempre el alias `test`.
- Si algo tarda o no convence, revisa los puntos de decisión del [plan](docs/plan.md) antes de ampliar el alcance.
