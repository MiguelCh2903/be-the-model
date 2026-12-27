# reference

Prototipos hechos para decidir la idea. **No son el producto** y no se reutiliza su código sin revisarlo.

| Carpeta | Qué es | Cómo abrirlo |
|---|---|---|
| `prototype-seat/` | Primera versión jugable de la silla, con herramientas propias | Ejecutar `serve.ps1` y abrir `http://localhost:8791/` |
| `prototype-cards/` | Tres decisiones cortas con momentos reales del segundo piloto, para probar si la silla cansa menos | Abrir `index.html`; no necesita internet |
| `prototype-cards-2/` | Tres encargos con momentos reales de las tareas principales: la persona llena la herramienta, ve qué responde, puede probar otra vez y al final dice qué casilla no se entiende y cómo la explicaría. Del 26 de diciembre, reemplazada por el formulario | Abrir `index.html`; no necesita internet |
| `prototype-form/` | Una pregunta por herramienta: si se entiende qué hay que poner. Quien dice que sí escribe qué pondría; quien dice que no, qué no se entiende. Del 26 de diciembre. De aquí salió la revisión del experto ([ADR-0015](../docs/adr/0015-un-experto-revisa-los-fallos.md)) | Abrir `index.html`; no necesita internet |
| `draft-cards-1.2/` | Las 7 tarjetas del [protocolo 1.2](../experiment/protocol/protocol-1.2.md), con su contexto y las respuestas grabadas. No se sellaron y nadie las respondió, tampoco el modelo | Solo datos; la página de las tarjetas ya no las abre |
| `discarded-qr/` | Pruebas de la idea descartada de los QR | Abrir `index.html` en el navegador, con internet |

Las herramientas de `prototype-seat/` se escribieron conociendo la trampa de las coordenadas, así que sus resultados no sirven como evidencia. Lo explica el [ADR-0004](../docs/adr/0004-herramientas-de-terceros.md).

En `prototype-cards/`, los tres momentos se eligieron a mano y los textos de las herramientas están traducidos y resumidos. Las respuestas del modelo y de las herramientas son reales, del 24 de diciembre, pero **tampoco sirven como evidencia**: no siguieron un protocolo. Lo que elige la persona no se ejecuta en vivo ni llega a Sentry. La versión que sí lo hace está en [`app/`](../app/README.md).

Sus cifras del pronóstico salen de una muestra de 12. El [ensayo posterior](../docs/experimento.md#ensayo-del-24-de-diciembre), con 20, es el que vale.
