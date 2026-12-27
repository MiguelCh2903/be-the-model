# article

**[`post.md`](post.md)** es el borrador, en inglés. Tiene escrito todo lo que ya se midió; lo que falta está marcado con `[TODO]`: la revisión del experto, el arreglo, las capturas, el video y el cierre.

`node article/check-numbers.ts` recalcula cada cifra medida desde los archivos, avisa si el texto dice otra cosa y cuenta lo que falta. Con `causes` al final, muestra además las causas de los tropiezos. Hay que ejecutarlo después de cada cambio y antes de publicar.

**Título provisional:** *My Agent Failed. I Sat in Its Chair to Find Out Why.*

**La frase que debe quedar:** *If I can't tell what a tool is asking for, why would the model?* La dijo la persona responsable, en español, al probar el prototipo: «Si yo no lo entiendo, claro, no lo va a entender la IA».

El título definitivo depende del resultado y no puede prometer nada que no haya pasado.

## Primero para qué, después cómo

La persona responsable del proyecto jugó las tarjetas, le gustaron y aun así no entendió para qué servían. A quien lea le pasará lo mismo si no se explica. Este es el orden:

1. **Una decisión para el lector,** sin contarle nada todavía.
2. **La pregunta:** el modelo falló ahí. ¿Es culpa del modelo o de la herramienta?
3. **La silla:** antes de pagar un modelo más grande, leí lo mismo que él. Yo tampoco lo entendí.
4. **La revisión:** los 7 tipos de fallo y qué no se entiende en cada uno.
5. **El arreglo** y si funcionó en tareas nuevas.

Nunca decir «personas» ni «participantes»: hubo un solo experto, y es quien postula. Tampoco presentar como suyo lo que propuso el asistente.

## Material que ya hay

Sale del ensayo del 24 de diciembre, con momentos elegidos a mano. Sirve para escribir el borrador; las cifras finales salen del protocolo congelado.

| Hallazgo | Dónde está |
|---|---|
| Pedir el clima del 31 y recibir el de hoy sin ningún aviso | [Ensayo](../docs/experimento.md#ensayo-del-24-de-diciembre) |
| Una herramienta que promete «el más cercano» y recorta la lista antes de ordenarla | [Fallos que nadie provocó](../docs/arquitectura.md#resultado-del-24-de-diciembre) |
| Dos herramientas con nombre casi igual que el modelo confundía | [Prueba sin `geocoding`](../docs/experimento.md#tareas) |
| Conteos de Sentry que al principio son estimados | [Avisos](../docs/arquitectura.md#avisos-de-otros-participantes) |

## Esquema, según la plantilla oficial

| Sección | Qué debe responder |
|---|---|
| Apertura | Los puntos 1 a 3 de arriba, en menos de 100 palabras |
| *What I Built* | El agente, el modelo, las herramientas de terceros y los cuatro pasos |
| *Demo* | Video corto: el fallo en Sentry, el texto, el comentario y el antes y después |
| *Code* | Repositorio, si se decide publicarlo |
| *How I Traced My Agent with Sentry* | El bucle, sus spans y la marca `tool.check` |
| *What the Traces Showed* | Rendimiento, qué salió mal y cómo se arregló |
| *Traces and Screenshots* | Pocas capturas, cada una con una sola idea |
| *Bonus* | Conversations, llamadas rotas o tokens desperdiciados que aparezcan de verdad |

## Antes de publicar

- [ ] [Lista de verificación de las bases](../docs/bases.md#lista-de-verificación-de-la-postulación) completa
- [ ] No queda ningún `[TODO]` y `node article/check-numbers.ts` no marca errores
- [ ] Cada número nuevo tiene su archivo o captura, y está en el comprobador
- [ ] Las imágenes se subieron a DEV: las rutas a `../evidence/` solo funcionan aquí
- [ ] Se dice que hubo un solo experto, que es quien postula y que ya conocía el proyecto
- [ ] Se cuenta lo que no funcionó
- [ ] Se declara que tres comentarios son anteriores a las reglas y que el experto leyó los textos en español
- [ ] Cada comentario citado está en la [revisión](../experiment/review/expert-review.md), con la redacción aprobada
- [ ] Créditos a `osm-mcp`, `open-meteo-mcp`, OpenStreetMap y Open-Meteo
- [ ] El pie dice que quien postula tomó las decisiones y revisó el texto: tiene que ser cierto
- [ ] Visto bueno explícito de quien postula
