# article

**[`post.md`](post.md)** es el artículo, en inglés, [publicado en DEV](https://dev.to/miguelch2903/i-fixed-one-tool-description-wrong-answers-went-from-8-to-17-4566) el 27 de diciembre a las 23:00. Se actualizó la noche del 27 al 28, antes del cierre, con el segundo arreglo. Tiene escrito todo lo que se midió, también que ninguno de los dos cumplió la regla. Si se corrige algo, hay que cambiarlo aquí y en DEV. El guion del video está en [`video-script.md`](video-script.md) y sus escenas en [`video/`](video/index.html).

`node article/check-numbers.ts` recalcula cada cifra medida desde los archivos, avisa si el texto dice otra cosa y cuenta lo que falta. Con `causes` al final, muestra además las causas de los tropiezos. Hay que ejecutarlo después de cada cambio y antes de publicar.

**Título, elegido por la persona responsable el 27 de diciembre:** *I Fixed One Tool Description. Wrong Answers Went From 8 to 17.*

**La frase que debe quedar:** *If I can't tell what a tool is asking for, why would the model?* La dijo la persona responsable, en español, al probar el prototipo: «Si yo no lo entiendo, claro, no lo va a entender la IA».

El título no puede prometer nada que no haya pasado. Este dice el resultado del primer arreglo: 8 respuestas incorrectas de 36 antes, 17 después. El segundo se cuenta en la primera pantalla.

## Primero para qué, después cómo

La persona responsable del proyecto jugó las tarjetas, le gustaron y aun así no entendió para qué servían. A quien lea le pasará lo mismo si no se explica. Este es el orden:

1. **Una decisión para el lector,** sin contarle nada todavía.
2. **La pregunta:** el modelo falló ahí. ¿Es culpa del modelo o de la herramienta?
3. **La silla:** antes de pagar un modelo más grande, leí lo mismo que él, elegí y dije si se entendía.
4. **Los ocho casos:** qué elegí, si funcionaba y cuántas veces falló el modelo.
5. **El arreglo** y si funcionó en tareas nuevas.

Nunca decir «personas» ni «participantes»: hubo un solo experto, y es quien postula. Tampoco presentar como suyo lo que propuso el asistente.

## Cómo se escribe

Sale de comparar, el 27 de diciembre, la estructura de 13 proyectos del concurso, entre ellos los de más reacciones, y de leer partes de 8:

- El resultado, con sus números, aparece en la primera pantalla. Aquí también, aunque sea malo.
- Cada captura va junto a la frase que demuestra, y su pie dice dónde mirar.
- El título de cada hallazgo dice qué se encontró, no «Resultados».
- Frases completas y normales. Sin lemas, sin frases cortas para dar efecto y con pocas negritas.
- Los límites se dicen claro y en pocas líneas.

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
- [x] No queda ningún `[TODO]` y `node article/check-numbers.ts` no marca errores
- [ ] Cada número nuevo tiene su archivo o captura, y está en el comprobador
- [x] Las imágenes se subieron a DEV: las rutas a `../evidence/` solo funcionan aquí. Sus direcciones están en [`dev-images.json`](dev-images.json)
- [ ] Se dice que hubo un solo experto, que es quien postula y que ya conocía el proyecto
- [x] Se cuenta lo que no funcionó: el arreglo
- [ ] Se declara que el experto recibió pistas de tres casos, leyó los textos en español y no escribió porqués
- [ ] La explicación y el arreglo figuran como redactados por la IA ([quién dijo qué](../experiment/review/cases-review.md))
- [ ] Créditos a `osm-mcp`, `open-meteo-mcp`, OpenStreetMap y Open-Meteo
- [x] El pie dice que quien postula tomó las decisiones. La frase «I reviewed the text» se quitó antes de publicar, porque nadie confirmó esa lectura
- [x] Visto bueno explícito de quien postula: pidió publicarlo y pulsó el botón final
