# article

El artículo final irá en `post.md`, en inglés. Esto es solo el esquema.

**Título provisional:** *My Agent Failed. I Put People in Its Chair to Find Out Whose Fault It Was.*

**La frase que debe quedar:** *If people stumble in the same spot, don't swap the model. Fix the tool.*

El título definitivo depende del resultado y no puede prometer nada que no haya pasado.

## Primero para qué, después cómo

La persona responsable del proyecto jugó las tarjetas, le gustaron y aun así no entendió para qué servían. A quien lea le pasará lo mismo si no se explica. Este es el orden:

1. **Una decisión para el lector,** sin contarle nada todavía.
2. **La pregunta:** el modelo falló ahí. ¿Es culpa del modelo o de la herramienta?
3. **El examen:** si falla un alumno, se revisa al alumno; si falla toda la clase, se revisa la pregunta.
4. **La respuesta,** con las trazas de personas y modelo juntas.
5. **El arreglo** y si funcionó en tareas nuevas.

Nunca empezar por «reemplacé al modelo por personas»: suena a truco y no dice qué se gana.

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
| *What I Built* | El agente, la silla, el modelo y las herramientas de terceros |
| *Demo* | Video corto y enlace a las tarjetas |
| *Code* | Repositorio, si se decide publicarlo |
| *How I Traced My Agent with Sentry* | Un bucle, dos ocupantes, los mismos spans |
| *What the Traces Showed* | Rendimiento, qué salió mal y cómo se arregló |
| *Traces and Screenshots* | Pocas capturas, cada una con una sola idea |
| *Bonus* | Conversations, llamadas rotas o tokens desperdiciados que aparezcan de verdad |

## Antes de publicar

- [ ] [Lista de verificación de las bases](../docs/bases.md#lista-de-verificación-de-la-postulación) completa
- [ ] Cada número tiene su archivo o captura
- [ ] Se dice cuántas personas participaron y que la muestra es pequeña
- [ ] Se cuenta lo que no funcionó
- [ ] Se declara que la tarjeta da pistas y que en los momentos las herramientas responden con datos grabados
- [ ] Créditos a `osm-mcp`, `open-meteo-mcp`, OpenStreetMap y Open-Meteo
- [ ] Visto bueno explícito de quien postula
