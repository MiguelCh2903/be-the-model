# Experimento

**Versión 0.6, borrador.** Se congela como 1.0 antes de la primera sesión real ([ADR-0006](adr/0006-protocolo-congelado.md)). Los números de esta página son una propuesta.

| Versión | Fecha | Qué cambió y por qué |
|---|---|---|
| 0.1 | 24 dic | Primer piloto |
| 0.2 | 24 dic | Tareas de varios pasos, porque las primeras eran demasiado fáciles |
| 0.3 | 24 dic | El verificador admite hasta dos letras de error en la palabra `RESPUESTA`. Se cambió **después** de ver el segundo piloto |
| 0.4 | 24 dic | Se puede quitar una herramienta para una prueba. Primera prueba: sin `geocoding`. Se comparan los pasos además del acierto ([ADR-0010](adr/0010-comparar-los-pasos.md)) y bastan 2 participantes |
| 0.5 | 24 dic | La persona decide momentos sueltos en tarjetas, no tareas completas ([ADR-0011](adr/0011-decisiones-en-tarjetas.md)). En los momentos, las herramientas dan a todos la misma respuesta grabada |
| 0.6 | 24 dic | Los momentos se buscan primero en Sentry ([ADR-0012](adr/0012-los-momentos-salen-de-sentry.md)). Cada llamada a una herramienta lleva una marca con lo que el código comprobó. Dos correcciones en qué cuenta como tropiezo, que no cambian ninguno de los 120 resultados del ensayo |

## Pregunta

Cuando el modelo tropieza en una decisión, ¿tropiezan también las personas con la misma información? ¿Y qué dice eso sobre lo que hay que arreglar?

Es la idea del examen: si falla un alumno, se revisa al alumno; si falla toda la clase, se revisa la pregunta.

## Tareas

Tres grupos que no se mezclan:

| Grupo | Tareas | Para qué | Quién las ve |
|---|---|---|---|
| Piloto | 6 | Ajustar dificultad y encontrar errores de la aplicación | Quien desarrolla |
| Principal | 12 | Sacar los momentos que comparan a personas y modelo | El modelo las hace completas; los participantes ven solo los momentos elegidos |
| Reservado | 12 | Comprobar el arreglo | Nadie hasta después del arreglo |

**Cómo se crean.** Plantillas fijas combinadas con ciudades sorteadas de una lista pública (Natural Earth, más de un millón de habitantes), con la semilla anotada. Nadie elige ciudades a mano.

**Plantillas candidatas**, por validar en el piloto:
1. Temperatura actual en un lugar y minutos en auto hasta otro.
2. Cuál de dos lugares queda más cerca de un tercero.
3. La farmacia u hospital más cercano a un punto conocido y cuánto se tarda.
4. El mejor orden para visitar tres lugares.

**Resultado del primer piloto.** Con esas plantillas `qwen3.5:4b` acertó 24 de 24, así que no sirven para comparar ([ADR-0009](adr/0009-modelo-de-las-pruebas.md)).

**Segundo piloto (`pilot-2`), escrito antes de correrlo.** La dificultad sube encadenando pasos: cada dato depende del anterior. Las plantillas son:
1. Hora local de llegada a otra ciudad y temperatura prevista allí a esa hora.
2. De tres ciudades, la de mayor temperatura máxima un día dado, contando solo las que quedan a menos de cierto número de horas en auto.
3. El hospital más cercano a un aeropuerto, la farmacia más cercana a ese hospital y los minutos a pie entre ambos.
4. De tres ciudades, la que más llovió en una semana pasada y los minutos en auto hasta ella.

Reglas del segundo piloto:
- Semilla 20261225, tres intentos por tarea con `qwen3.5:4b`.
- Una tarea cuenta como acertada si sale bien en 2 de 3 intentos. Se buscan entre 2 y 5 aciertos de 6.
- Ninguna tarea pide más de 8 turnos a quien no se equivoca, para que una persona pueda completarla.
- **Se sabe de antemano** que `osm-mcp` recorta la lista de lugares antes de ordenarla por distancia, así que con un radio grande puede omitir el más cercano. La plantilla 3 ya estaba prevista antes de descubrirlo y no se ajustó para provocarlo.

**Resultado del segundo piloto.** `qwen3.5:4b`, 18 intentos. Datos en `experiment/results/pilot-2/` y `experiment/results/pilot-2-recheck.json`.

| | Regla escrita antes de correr | Con el verificador corregido |
|---|---|---|
| Intentos correctos | 14 de 18 | 16 de 18 |
| Tareas con 2 de 3 aciertos o más | **6 de 6** | **6 de 6** |

- **No se cumple el objetivo** de entre 2 y 5 tareas de 6. Con las dos formas de contar, el modelo resuelve todas.
- **Dos rechazos eran culpa del verificador** (q01 y q06): la respuesta era correcta, pero el modelo escribió `RESUESTA`.
- **Un fallo es del modelo** (q02): en su razonamiento concluyó Virginia Beach, que era correcto, y entregó `<tiempo de viaje>`.
- **Un fallo viene de la herramienta** (q03): pidió un solo resultado y `find_nearby_pois` le dio una farmacia a 1,8 km cuando había otra a 893 m. En los otros dos intentos pidió cinco y acertó.
- Fallaron 41 de 195 llamadas a herramientas; 24 fueron `geocode` llamada con `name` en vez de `query`. El modelo se recuperó casi siempre.

**Prueba sin la herramienta duplicada (`pilot-2-without-geocoding`), escrita antes de correrla.** Los dos servidores ofrecen un buscador de lugares con nombre casi igual: `geocode` (de `osm-mcp`, pide `query`) y `geocoding` (de `open-meteo-mcp`, pide `name`). En los dos pilotos, las 36 llamadas fallidas de `qwen3.5:4b` a `geocode` usaron `name`, el parámetro de la otra. La sospecha es que el modelo las mezcla.

- **Único cambio:** se quita `geocoding`. Mismas 6 tareas, mismo modelo, mismas semillas y 3 intentos por tarea.
- **Punto de partida:** 24 llamadas a `geocode` con `name` y sin `query`, en 5 de 18 intentos.
- **Causa confirmada** si no aparece ninguna. **Descartada** si aparece en 5 intentos o más. Entre 1 y 4, no concluyente.
- **Sin daño** si siguen saliendo bien las 6 tareas en 2 de 3 intentos, con el verificador actual.
- También se anotan turnos y tokens, pero no se promete una mejora: el choque ocupó solo 6 de 131 turnos y el 3,5 % de los tokens de entrada, y ninguno de esos 5 intentos falló.
- **Límite:** son las mismas tareas donde se vio el problema. Confirma la causa, pero no prueba el arreglo en tareas nuevas; para eso está el grupo reservado.

**Resultado de la prueba sin `geocoding`.** 18 intentos. Datos en `experiment/results/pilot-2-without-geocoding/`.

| | Con `geocoding` | Sin `geocoding` |
|---|---|---|
| `geocode` llamada con `name` y sin `query` | 24, en 5 intentos | **0** |
| Llamadas fallidas | 41 de 195 | 25 de 171 |
| De ellas, `weather_forecast` | 16 de 61 | 24 de 63 |
| Llamadas repetidas | 10 | 16 |
| Intentos correctos, con el verificador actual | 16 de 18 | 16 de 18 |
| Tareas con 2 de 3 aciertos o más | 6 de 6 | 6 de 6 |
| Segundos decidiendo, en total | 698 | 948 |

- **Causa confirmada y sin daño**, según la regla escrita antes de correr. El modelo confundía las dos herramientas.
- **No mejora el resultado general:** acierta lo mismo y tardó más en decidir. Quitar la herramienta elimina esa confusión y nada más.
- **Los 2 intentos no correctos son fallos técnicos**, no respuestas equivocadas. En q01 se llenó el contexto de 32K, tras pedir pronósticos por hora cada vez más largos. En q05 el modelo escribió una llamada con el formato roto y Ollama la rechazó.
- **El tropiezo principal es `weather_forecast`.** Su descripción no dice que `start_date` exige `end_date` ni que no admite `forecast_days` a la vez. Si falta `end_date`, responde que ambas "must have the same number of elements". Aparece en las mismas cuatro tareas (q01, q02, q05 y q06) en las dos pruebas.
- **Por qué importa:** la tarjeta muestra esos mismos campos, así que la persona también podría tropezar. Sería un caso de «tropiezan los dos». Todavía es una suposición: no lo ha probado ninguna persona, y las plantillas no se cambian para favorecerlo.

## Momentos

Un **momento** es un punto real de una ejecución del modelo, congelado justo antes de que decidiera.

### Cómo se eligen

Con una regla que se escribe al congelar el protocolo, antes de ver las tareas principales. Propuesta:
1. El modelo hace las tareas principales y sus trazas llegan a Sentry.
2. **Una consulta de Sentry** reúne las llamadas que tropezaron en el primer intento de cada tarea ([cómo hacerla](../app/README.md#trazas)).
3. De cada tarea se toma el primer tropiezo con cada herramienta. Esos son los candidatos.
4. Cada candidato se repite 20 veces desde el mismo punto, con semillas distintas. Entran los momentos donde el modelo **tropieza** en la mitad de sus intentos o más. Si sobran, se sortean con la semilla anotada.
5. Si entran menos de 5, se sigue con el segundo intento de cada tarea, luego el tercero, y así hasta el último.
6. Se añaden momentos donde no tropieza, al menos uno por cada tres tarjetas, para que no parezcan todas trampas. Se sortean entre las decisiones del primer intento cuyas llamadas están todas en `ok`.
7. `npm run summary` hace la misma cuenta desde los archivos. Si no coincide con Sentry, no se sigue hasta saber por qué.

**Cuánto tarda.** Con las trazas de los pilotos, seis tareas dieron 4 y 5 candidatos. Doce tareas darían entre 8 y 10, unos 20 minutos de repeticiones (estimación con los tiempos del ensayo). Repetir todas las decisiones habría tomado cerca de dos horas.

**Límites de esta regla, por resolver al congelar:**
- **La tarjeta sigue siendo manual.** Sentry señala la ejecución y la decisión, pero el resumen, las opciones y el dato exacto que hacía falta se escriben a mano.
- **El código no juzga todo.** No revisa rutas, clima pasado ni el hospital de las tareas con farmacia: quedan como `unchecked` y no serán candidatos. En `geocode` y `geocoding` solo comprueba que haya algún resultado, no que sea el lugar correcto.
- **Caduca.** Con todo el contexto, un momento solo se puede repetir el mismo día UTC. En Lima ese día termina a las 19:00.

**Qué es tropezar.** La herramienta devuelve un error, o su respuesta no contiene el dato que hacía falta. Lo decide el código, nunca un modelo ni una persona.

**La marca de cada llamada.** En las tareas completas, el código compara cada respuesta con lo que ya sabe de la tarea y lo escribe en la traza:

| `tool.check` | Qué significa | ¿Tropiezo? |
|---|---|---|
| `rejected_call` | La herramienta rechazó lo que se le pidió | Sí |
| `missing_data` | Respondió sin error, pero sin el dato que hacía falta | Sí, y **ningún error lo muestra** |
| `service_failure` | Falló el servicio, no quien decidía | No |
| `ok` | Pasó la comprobación | No |
| `unchecked` | El código no puede juzgarla | No se sabe |

Es una pista para saber dónde mirar. El veredicto de un momento sale de repetirlo.

Aplicada a las 195 llamadas del segundo piloto, da 40 rechazadas, 24 sin el dato y 1 fallo de servicio. Las 24 se revisaron una por una y en todas faltaba el dato.

**Respuestas sin veredicto.** Si no se usa ninguna herramienta, como en «Haría otra cosa», no hay nada que comprobar. Hoy se cuentan aparte; falta decidir cómo entran en «la mitad o más».

**Opciones de la tarjeta.** Las que tomó el modelo en sus 20 intentos, agrupadas, más «Haría otra cosa». Si ninguna sirve, se añade una que sí y se declara. El orden se sortea.

**Respuesta correcta.** La calcula el código, con una tolerancia definida antes de correr. Nunca la decide un modelo.

### Ensayo del 24 de diciembre

Tres momentos del segundo piloto, elegidos a mano. El modelo decidió 20 veces en cada uno con todo su contexto y otras 20 con la tarjeta. **No es evidencia:** no siguió la regla de arriba. Los archivos están en `experiment/results/pilot-2-moments/` y se cuentan con `npm run stumbles`.

| Momento | Tropieza con el contexto completo | Tropieza con la tarjeta |
|---|---|---|
| Buscar el aeropuerto | 0 de 20 | 0 de 17, y 3 sin veredicto |
| Pronóstico del 31 | **17 de 20** | **11 de 18**, y 2 sin veredicto |
| Farmacia más cercana | **20 de 20** | **12 de 20** |

- **El pronóstico falla sobre todo en silencio.** De los 17 tropiezos, 8 trajeron el clima de hoy, 6 dieron el error de las fechas, 2 se quedaron a un día y 1 no trajo temperaturas diarias. Explicar solo que las dos fechas van juntas atendería 6 de 17.
- **Corrige una cifra anterior.** En una muestra previa de 12 el modelo no acertó ninguna. Con 20 acierta 3.
- **Con la tarjeta tropieza menos,** claramente en la farmacia. Al ver «Cinco» entre las opciones, a veces la elige; sin verla, siempre pidió una. Las opciones dan pistas, como se temía.
- **Por eso las personas se comparan con el modelo en tarjeta,** que vio lo mismo que ellas. El contexto completo sirve para elegir los momentos y medir cuánto ayuda la tarjeta. Es una propuesta, se decide al congelar.
- **Hay respuestas sin veredicto:** 5 de 60 tarjetas fueron «Haría otra cosa».
- **A la tarjeta del pronóstico le falta una opción.** En 2 de 20 intentos el modelo pidió 8 días, que también funciona. Las opciones se escribieron con la muestra anterior de 12.
- **La primera versión de la tarjeta estaba mal** y se corrigió antes de medir. «¿Cómo lo buscas ahora?» se podía entender como buscar el hospital. Además, pedir una letra por escrito hacía que el modelo pensara más de un minuto; ahora responde con una herramienta, como en el resto de sus decisiones.
- **Sin fallos técnicos** en los 120 intentos.

## Condiciones iguales

Persona y modelo deciden desde el mismo punto y con la misma información. La tarjeta la resume, y el contexto completo que recibió el modelo queda a un clic. La persona no puede buscar nada fuera de la página.

**Control.** El modelo también responde la tarjeta 20 veces, con los mismos textos y opciones que la persona, pero sin el contexto completo a un clic. Si con ella acierta y con el contexto completo no, el problema es cómo le llega la información, y eso también es un hallazgo.

**Diferencias inevitables, que se declaran:**
- La persona elige entre opciones; el modelo escribe la llamada. **Las opciones le dan pistas que él no tuvo.**
- La tarjeta resume; el modelo recibió unos 9.600 tokens solo en descripciones de herramientas.
- Si los textos de las herramientas se traducen, la persona no lee exactamente las mismas palabras.
- La persona aprende de una tarjeta a otra; el modelo empieza de cero.
- La persona trae conocimiento propio del mundo. También el modelo, pero distinto.

## Participantes

- Cinco personas adultas o más, dos como mínimo, con unas 8 tarjetas cada una en orden aleatorio. Todas ven los mismos momentos.
- **A ciegas:** no saben qué hizo el modelo ni para qué sirve la prueba. Se les explica al terminar.
- Durante la sesión no se les dice si acertaron, porque eso enseña. **El prototipo sí lo muestra:** es la versión para el lector.
- Quien diseñó el proyecto y quien ya jugó el prototipo **no participan** en la muestra. Pueden aparecer en el video, declarados como demostración.
- Consentimiento y privacidad: [ADR-0008](adr/0008-participantes-y-privacidad.md).

## Modelo

- Cada tarea principal se repite 5 veces y cada momento 20, con la configuración fija y anotada.
- El modelo se elige con las tareas piloto, antes de ver cualquier dato de participantes ([ADR-0002](adr/0002-modelo-local.md)).

## Qué se mide

| Medida | Persona | Modelo |
|---|---|---|
| Tropiezo en cada momento, por código | Sí | Sí |
| Qué opción tomó | Sí | Sí |
| Tiempo decidiendo | Sí | Sí |
| Tareas completas: acierto y llamadas totales, fallidas y repetidas | No las hace | Sí |
| Tokens | **Vacío** | Sí |
| Costo | **Vacío** | Cero de API por ser local; se aclara si Sentry muestra una estimación |

Dos caminos distintos no son un error por sí mismos: solo cuenta la decisión que deja sin el dato que hacía falta.

## Diagnóstico

Para cada momento:
- El modelo **tropieza** si le pasa en la mitad de sus 20 intentos **con la tarjeta** o más. Es una propuesta: antes no se decía con cuál de las dos vistas.
- Las personas **tropiezan** si le pasa a la mitad o más de quienes lo vieron.

| ¿Quién tropieza? | Por dónde se empieza |
|---|---|
| Los dos | La descripción o el diseño de la herramienta |
| Solo el modelo | Las instrucciones del agente o el modelo |
| Solo las personas | La tarjeta: quizá no se entiende |
| Nadie | Si el modelo sí tropieza con todo su contexto, cómo le llega la información. Si tampoco, no hay nada que arreglar ahí |

**Es una pista, no una prueba.** Varias personas pueden compartir una interpretación equivocada. Lo que confirma o descarta el diagnóstico es el arreglo.

Se arregla lo que más se repita. Si hay empate, se empieza por «los dos».

## Comprobar el arreglo

1. Un solo cambio, descrito antes de probarlo.
2. El modelo repite los mismos momentos y después hace las tareas reservadas, con la versión anterior y la nueva. **Por resolver:** si el arreglo llega otro día, los momentos ya no se pueden repetir con todo el contexto, y todavía no hay forma de cambiar la descripción de una herramienta.
3. En las reservadas se cuenta cuántas veces tropieza en la misma herramienta.
4. Se publica el resultado aunque no mejore.

## Cómo se cuenta

- Conteos ("7 de 12"), no porcentajes ni pruebas de significancia: la muestra es pequeña.
- Toda ejecución descartada se lista con su motivo. Solo se descarta por fallo técnico ajeno a la decisión, como un servicio caído.
- Los resultados crudos se publican con alias.
