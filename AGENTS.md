# Reglas para asistentes de IA

Lee primero [docs/planteamiento.md](docs/planteamiento.md), [docs/plan.md](docs/plan.md) y los [ADR](docs/adr/README.md).

## Estado

Al 24 de diciembre funcionan en local el bucle, las tarjetas para personas, las repeticiones del modelo y el envío a Sentry. El [protocolo 1.0](experiment/protocol/protocol-1.0.md) está **congelado** (el [1.1](experiment/protocol/protocol-1.1.md) solo cambió el diseño del aviso): no se edita, y nadie abre `experiment/tasks/reserved.json` hasta describir el arreglo. Todavía no ha participado nadie. El detalle está en el [plan](docs/plan.md#estado-al-24-de-diciembre).

La persona responsable autorizó esa instalación y ese código, paso por paso. No instales nada más, no descargues otros modelos ni amplíes `app/` hasta que lo pida.

## Reglas que no se negocian

1. **Nada inventado.** Todo número del artículo sale de un archivo en `experiment/results/` o de una captura en `evidence/`. Si no se midió, se dice.
2. **Nada plantado.** No diseñes tareas ni herramientas para provocar un fallo. Si un fallo se provoca, se declara.
3. **El protocolo se congela antes de correr.** Después solo cambia con una versión nueva y una nota del motivo.
4. **Persona y modelo reciben lo mismo.** Cualquier diferencia inevitable se anota en [docs/experimento.md](docs/experimento.md).
5. **A la persona no se le asignan tokens ni costo.** Esos campos quedan vacíos.
6. **Sin datos personales.** Participantes con alias. Nada de nombres, correos ni ubicaciones reales en Sentry, en el repositorio ni en el artículo.
7. **Las claves van en `.env`**, que Git ignora. Nunca en documentos, capturas ni commits.
8. **Publicar es decisión humana.** No publiques en DEV ni subas a GitHub sin un sí explícito: solo cuenta la primera postulación.

## Cómo trabajar

- Una decisión con alternativas reales va en un ADR nuevo, con la [plantilla](docs/adr/plantilla.md). Un ADR aceptado no se reescribe: se reemplaza por otro.
- Documentos de trabajo en español; código, nombres de archivos y artículo en inglés.
- Respeta el límite de los servicios públicos de mapas: una petición por segundo.
- Para probar las tarjetas usa siempre el alias `test`. `p1`, `p2`… son participantes reales y se guardan como resultados.
- Si algo tarda o no convence, revisa los puntos de decisión del [plan](docs/plan.md) antes de ampliar el alcance.
