# reference

Prototipos hechos para decidir la idea. **No son el producto** y no se reutiliza su código sin revisarlo.

| Carpeta | Qué es | Cómo abrirlo |
|---|---|---|
| `prototype-seat/` | Primera versión jugable de la silla, con herramientas propias | Ejecutar `serve.ps1` y abrir `http://localhost:8791/` |
| `prototype-cards/` | Tres decisiones cortas con momentos reales del segundo piloto, para probar si la silla cansa menos | Abrir `index.html`; no necesita internet |
| `discarded-qr/` | Pruebas de la idea descartada de los QR | Abrir `index.html` en el navegador, con internet |

Las herramientas de `prototype-seat/` se escribieron conociendo la trampa de las coordenadas, así que sus resultados no sirven como evidencia. Lo explica el [ADR-0004](../docs/adr/0004-herramientas-de-terceros.md).

En `prototype-cards/`, los tres momentos se eligieron a mano y los textos de las herramientas están traducidos y resumidos. Las respuestas del modelo y de las herramientas son reales, del 24 de diciembre, pero **tampoco sirven como evidencia**: no siguieron un protocolo. Lo que elige la persona no se ejecuta en vivo ni llega a Sentry. La versión que sí lo hace está en [`app/`](../app/README.md).

Sus cifras del pronóstico salen de una muestra de 12. El [ensayo posterior](../docs/experimento.md#ensayo-del-24-de-diciembre), con 20, es el que vale.
