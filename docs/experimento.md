# Experimento

**Las reglas están congeladas en el [protocolo 1.0](../experiment/protocol/protocol-1.0.md), y ese archivo manda.** El [1.1](../experiment/protocol/protocol-1.1.md) solo cambia el diseño del aviso. Aquí están el porqué, los ensayos y los límites.

| Versión | Fecha | Qué cambió y por qué |
|---|---|---|
| 0.1 | 24 dic | Primer piloto |
| 0.2 | 24 dic | Tareas de varios pasos, porque las primeras eran demasiado fáciles |
| 0.3 | 24 dic | El verificador admite hasta dos letras de error en la palabra `RESPUESTA`. Se cambió **después** de ver el segundo piloto |
| 0.4 | 24 dic | Se puede quitar una herramienta para una prueba. Primera prueba: sin `geocoding`. Se comparan los pasos además del acierto ([ADR-0010](adr/0010-comparar-los-pasos.md)) y bastan 2 participantes |
| 0.5 | 24 dic | La persona decide momentos sueltos en tarjetas, no tareas completas ([ADR-0011](adr/0011-decisiones-en-tarjetas.md)). En los momentos, las herramientas dan a todos la misma respuesta grabada |
| 0.6 | 24 dic | Los momentos se buscan primero en Sentry ([ADR-0012](adr/0012-los-momentos-salen-de-sentry.md)). Cada llamada a una herramienta lleva una marca con lo que el código comprobó. Dos correcciones en qué cuenta como tropiezo, que no cambian ninguno de los 120 resultados del ensayo |
| **1.0** | 24 dic | Congelado. Cada momento se juzga con los datos de su tarea, sin nada escrito a mano. Las personas se comparan con el modelo que vio la tarjeta. Encargos en español ([ADR-0013](adr/0013-encargos-en-espanol.md)) y con el formato entre corchetes, porque Sentry ocultaba lo que iba entre `<` y `>` |
| **1.1** | 25 dic | Nuevo diseño de la pantalla del aviso, con el mismo texto, antes de la primera persona. Las tarjetas y las reglas no cambian ([detalle](../experiment/protocol/protocol-1.1.md)) |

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

**Sorteo del 24 de diciembre.** Las 12 principales salieron a la primera, con 20 descartes por las reglas. El sorteo de las reservadas se cortó en la 11 porque los servidores públicos de Overpass respondían HTTP 502. Se terminó hacia las 13:07 con la misma semilla y sin mirar las tareas, con 72 descartes, y su huella quedó guardada. Como las reglas consultan el pronóstico, que cambia con las horas, el resultado podría no ser idéntico al del primer intento; nadie pudo elegirlo.

**Corrida del 24 de diciembre, pausada a las 12:43.** Overpass siguió caído y las tres tareas de farmacias (m03, m07 y m11) no se pudieron resolver: 51 de sus búsquedas fallaron por el servicio en cuatro corridas. Son fallos técnicos. Cada una se repite una vez con la misma semilla cuando el servicio esté estable, y se publican las dos. Mientras tanto se repiten los tropiezos de las otras nueve tareas, que no lo usan, porque deben hacerse el mismo día UTC.

**Sentry y los archivos coinciden** (24 dic, 12:57). La consulta de tropiezos del primer intento da 74 llamadas en 19 grupos de tarea, herramienta y marca, los mismos que salen de los archivos. Diez minutos antes Sentry aún mostraba una estimación a partir de una muestra, con números distintos: solo se compara cuando la vista ya no dice «Estimated».

**Un error que no parece error** (m03, intento 4). El modelo pidió la farmacia más cercana con `limit: 1` y recibió una a 2,0 km, aunque hay otra a 225 m. La llamada terminó bien y la respuesta final salió mal: 38 minutos a pie en vez de unos 5. La herramienta dice «sorted by distance», pero su código pide a Overpass `limit × 4` lugares sin ordenar y ordena solo esos (`osm-mcp`, `dist/tools/pois.js`). En Sentry el span tiene estado `ok`, y solo la marca `missing_data` lo delata. Es una observación: los momentos se eligen con la regla, no por interesantes.

**Las 60 corridas principales** terminaron el 24 de diciembre a las 13:59: 47 correctas, 4 fallos técnicos por Overpass (m03, m07 y m11 en el intento 1, m03 en el 2) y 9 fallos con los servicios respondiendo. De esos 9, cinco son de m09. En tres de ellos el modelo llegó a la hora de Samara, 15:26, y no a la de Ufá, 16:26: es un error suyo, porque el encargo pide la hora local de llegada.

Con las 60 corridas, Sentry y los archivos coinciden en las **733 llamadas**, en 20 grupos de herramienta y marca. El tropiezo más repetido es `geocode` rechazada: 149 de 255 llamadas. En las 149 el modelo usó `name`, el parámetro de `geocoding`, la herramienta parecida del otro servidor; `geocode` pide `query`.

**Repeticiones del primer intento** (24 dic, terminadas a las 13:28), sin las tres tareas de farmacias. En orden del sorteo:

| Candidato | Tropiezo | Tropieza | ¿Entra? |
|---|---|---|---|
| m02, decisión 7 | `weather_forecast` rechazada | 0 de 20 | No. En 9 respondió sin usar herramientas |
| m08, decisión 1 | `geocode` rechazada | 15 de 20 | **Sí** |
| m02, decisión 1 | `geocode` rechazada | 15 de 20 | **Sí** |
| m02, decisión 3 | `geocoding` sin el dato | 8 de 20 | No |
| m12, decisión 1 | `geocode` rechazada | 15 de 20 | No, ya hay dos iguales |
| m09, decisión 3 | `weather_forecast` sin el dato | 20 de 20 | **Sí** |
| m04, m06 y m10, decisión 1 | `geocode` rechazada | 16, 18 y 20 de 20 | No, ya hay dos iguales |
| m05, decisión 3 | `weather_forecast` sin el dato | 19 de 20 | **Sí** |
| m06, m10 y m01 | `weather_forecast` sin el dato | 18, 17 y 19 de 20 | No, ya hay dos iguales |

Quedaba un quinto momento por elegir. Las decisiones sin tropiezo m09-1, m04-2 y m01-10 tropiezan 3, 4 y 1 de 20 y sirven de comparación; m06-4 tropieza 12 y se descarta. Era provisional, porque las corridas repetidas de m03, m07 y m11 entran en el mismo sorteo ([elección final](#momentos-elegidos)). Un fallo de red (`ECONNRESET`) se repitió una vez y se guardan las dos.

**Las 4 corridas que fallaron por el servicio se repitieron** el 24 de diciembre, de 16:06 a 16:10, una vez cada una y con la misma semilla. A las 16:01 Overpass volvía a fallar, así que se esperó a que uno de sus dos servidores respondiera bien 5 veces seguidas. Las cuatro salieron correctas y sin fallos del servicio: m03, m07 y m11 en el intento 1, y m03 en el 2. Contando la repetición en lugar de la corrida que falló, quedan **51 de 60 correctas**; las 64 están guardadas. Con ellas, Sentry y los archivos coinciden en las **751 llamadas**, en los mismos 20 grupos (17:01).

**Qué cambian en el sorteo.** Las corridas que fallaron por el servicio no dan candidatos, aunque `npm run summary` todavía los muestra: m03, decisión 7, y m11, decisión 15. De las repetidas salieron dos decisiones, que el modelo repitió 20 veces de 16:59 a 17:01. Sentry y los archivos coinciden en las 40:
- **m03, decisión 1:** `geocode` sin el dato. **Tropieza 20 de 20 y es el quinto momento.** El encargo dice «Logan International Airport (BOS)». Las 20 veces el modelo buscó ese nombre con «BOS» y la herramienta respondió sin resultados y sin error. El nombre salió del sorteo de tareas, y con la misma fórmula «Canberra International Airport (CBR)» sí apareció en m07.
- **m07, decisión 3:** sin tropiezo. **Tropieza 0 de 20 y sirve de comparación.** En el sorteo sale antes que m04-2 y m01-10, así que m01-10 queda fuera.

**Reserva del segundo intento** (14:12). Por el límite de las 19:00 se repitieron por adelantado los seis candidatos que podrían entrar, en orden del sorteo: m02, decisión 5, 18 de 20; m07, decisión 5, 2 de 20; m09, decisión 10, 15 de 20; m05, decisión 3, 19 de 20; m11, decisión 3, 12 de 20; m11, decisión 1, 1 de 20. Solo se usan si el quinto momento no sale del primer intento.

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

Sentry señala dónde tropezó el modelo, el modelo repite esas decisiones 20 veces y entran las que fallan en la mitad o más, junto con otras donde no tropieza. Los pasos exactos y el sorteo están en el [protocolo](../experiment/protocol/protocol-1.0.md#elegir-los-momentos), y la consulta, en [app](../app/README.md#trazas).

**Cuánto tarda.** Con las trazas de los pilotos, seis tareas dieron 4 y 5 candidatos. Doce tareas darían entre 8 y 10, unos 20 minutos de repeticiones (estimación con los tiempos del ensayo). Repetir todas las decisiones habría tomado cerca de dos horas.

**Límites de esta regla:**
- **La tarjeta sigue siendo manual.** Sentry señala la ejecución y la decisión, pero el resumen y las opciones los escribe el asistente de IA con las [reglas del protocolo](../experiment/protocol/protocol-1.0.md#escribir-las-tarjetas).
- **El código no juzga todo.** No revisa rutas, clima pasado ni el hospital de las tareas con farmacia: quedan como `unchecked`. Ahí solo ve los rechazos. En `geocode` y `geocoding` solo comprueba que haya algún resultado, no que sea el lugar correcto.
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

**Respuestas sin veredicto.** Si no se usa ninguna herramienta, como en «Haría otra cosa», no hay nada que comprobar. Se cuentan aparte.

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
- **Por eso las personas se comparan con el modelo en tarjeta,** que vio lo mismo que ellas. El contexto completo sirve para elegir los momentos y medir cuánto ayuda la tarjeta.
- **Hay respuestas sin veredicto:** 5 de 60 tarjetas fueron «Haría otra cosa».
- **A la tarjeta del pronóstico le falta una opción.** En 2 de 20 intentos el modelo pidió 8 días, que también funciona. Las opciones se escribieron con la muestra anterior de 12.
- **La primera versión de la tarjeta estaba mal** y se corrigió antes de medir. «¿Cómo lo buscas ahora?» se podía entender como buscar el hospital. Además, pedir una letra por escrito hacía que el modelo pensara más de un minuto; ahora responde con una herramienta, como en el resto de sus decisiones.
- **Sin fallos técnicos** en los 120 intentos.
- **Con el criterio del protocolo 1.0,** 119 de 120 dan el mismo resultado. Cambia una farmacia a 984 m: cuenta como buena porque las tareas admiten 500 m de margen sobre la más cercana.

### Momentos elegidos

Cerrados el 24 de diciembre a las 17:02 con la regla del protocolo. La reserva del segundo intento no hizo falta.

| Momento | Papel | Herramienta y marca | Tropieza con todo el contexto |
|---|---|---|---|
| m08, decisión 1 | Tropiezo | `geocode` rechazada | 15 de 20 |
| m02, decisión 1 | Tropiezo | `geocode` rechazada | 15 de 20 |
| m09, decisión 3 | Tropiezo | `weather_forecast` sin el dato | 20 de 20 |
| m05, decisión 3 | Tropiezo | `weather_forecast` sin el dato | 19 de 20 |
| m03, decisión 1 | Tropiezo | `geocode` sin el dato | 20 de 20 |
| m09, decisión 1 | Comparación | `geocode` | 3 de 20 |
| m07, decisión 3 | Comparación | `find_nearby_pois` | 0 de 20 |
| m04, decisión 2 | Comparación | `geocode` | 4 de 20 |

### Cómo se escribieron las tarjetas

Las redactó el asistente de IA el 24 de diciembre, con las reglas del protocolo y **antes de que el modelo respondiera ninguna**. Están en `experiment/moments/main-cards.json`. La persona responsable las aprobó sin cambios y sus huellas se guardaron el 25 de diciembre, antes de que respondieran el modelo o cualquier persona. Cada opción guarda en `asked` cuántas de las 20 repeticiones cayeron en ella.

- **Cómo se agruparon las peticiones:** por herramienta y casillas usadas. En los pronósticos, por la forma de indicar el periodo. En el aeropuerto, por cómo se escribe «BOS». En la farmacia, por el radio. Los grupos con menos de 2 peticiones quedan fuera.
- **Qué ejecuta cada opción:** una petición que el modelo hizo de verdad, con el periodo más repetido de su grupo. Se quitan la zona horaria y el formato de fecha, que la etiqueta no menciona.
- **Tres opciones añadidas,** porque ninguna otra servía: en m09-3, inicio y fin el 30; en m05-3, 16 días, que el modelo pidió bien una sola vez; en m03-1, el nombre sin «BOS».

| Tarjeta | Opciones que tropiezan |
|---|---|
| m08-1 y m02-1 | 2 de 3 en cada una |
| m09-3 y m05-3 | 4 de 5 en cada una |
| m03-1 | 2 de 3 |
| m09-1 y m04-2 | 1 de 4 en cada una |
| m07-3 | 0 de 2 |

**Límite.** Cuatro de las ocho tarjetas preguntan casi lo mismo: qué herramienta y qué casillas usar para buscar una ciudad. Sale de la regla, y quien aprenda en la primera acertará en las demás. En m07-3 solo se puede tropezar escribiendo otra cosa, que no tiene veredicto, así que esa tarjeta no mide nada por sí sola.

### El modelo ante las tarjetas

El 25 de diciembre el modelo respondió cada tarjeta 20 veces, con las huellas ya guardadas. Se cuenta con `npm run stumbles -- main`.

| Momento | Con todo el contexto | Con la tarjeta | Sin veredicto | ¿Tropieza con la tarjeta? |
|---|---|---|---|---|
| m08-1 | 15 de 20 | 18 de 19 | 1 | **Sí** |
| m05-3 | 19 de 20 | 15 de 15 | 5 | **Sí** |
| m09-3 | 20 de 20 | 7 de 12 | 8 | **Sí**, por poco |
| m03-1 | 20 de 20 | 9 de 19 | 1 | No, por poco |
| m02-1 | 15 de 20 | 7 de 16 | 4 | No, por poco |
| m09-1 | 3 de 20 | 1 de 20 | 0 | No |
| m04-2 | 4 de 20 | 0 de 20 | 0 | No |
| m07-3 | 0 de 20 | 0 de 13 | 7 | No |

- **Todavía no hay diagnóstico.** Falta comparar con las personas.
- **Tres resultados están cerca del límite.** En m09-3, m03-1 y m02-1, una o dos respuestas distintas cambiarían el «sí» o el «no».
- **Las opciones pesan mucho.** m08-1 y m02-1 hacen la misma pregunta y muestran los mismos textos de las herramientas. En m02-1 está la opción `geocode` con `query`, y el modelo la eligió 9 veces. En m08-1 no está, porque nunca la pidió ahí, y solo 1 de 20 respuestas funcionó.
- **26 de 160 respuestas no tienen veredicto:** 24 fueron «Haría otra cosa» y 2 llegaron sin ninguna opción marcada. No se repiten.
- **La tarjeta de la farmacia (m07-3) se puede entender mal.** No dice que las opciones buscan desde el hospital, y en 4 de sus 7 «Haría otra cosa» el modelo creyó que partían del aeropuerto. Ya estaba sellada y no se cambia.
- **La laptop entró en reposo de 04:10 a 13:47**, con la respuesta 7 de m09-1 a medias. La elección cuenta. Su duración, de 34.452 segundos, no se usa. Las otras 159 tomaron entre 3 y 28 segundos.
- **Sentry tiene 159 de las 160 decisiones,** y todas coinciden con los archivos en opción y veredicto. Falta esa misma respuesta de m09-1: su traza no llegó a enviarse.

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

- Meta de 5 personas adultas y mínimo 2, con 8 tarjetas cada una. Todas ven los mismos momentos. Cuentan todas las sesiones hasta el sábado 26 a las 12:00.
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

Los umbrales y la tabla que dice por dónde empezar están en el [protocolo](../experiment/protocol/protocol-1.0.md#comparar).

**Por qué al menos dos personas.** Con solo dos participantes, una ya sería la mitad, y un despiste parecería un defecto de la herramienta.

**Por qué se dice cuántas opciones tropiezan.** Si tres de cuatro opciones fallan, quien elige al azar falla casi siempre. Sin ese dato, un «tropezaron todos» diría más de lo que prueba.

**Es una pista, no una prueba.** Varias personas pueden compartir una interpretación equivocada. Lo que confirma o descarta el diagnóstico es el arreglo.

## Comprobar el arreglo

Un solo cambio, escrito antes de probarlo, y las 12 tareas reservadas con las dos versiones ([pasos y criterio](../experiment/protocol/protocol-1.0.md#probar-el-arreglo)).

**Por qué no en los mismos momentos.** Son los que inspiraron el arreglo: mejorar ahí no prueba nada. Además, otro día «7 días de pronóstico» significa otras fechas.

**Por qué se cuentan ejecuciones y no llamadas.** Quien falla una llamada suele repetirla, y un solo tropiezo contaría varias veces. En los pilotos, `weather_forecast` hizo tropezar 9 y 10 de cada 18 ejecuciones, así que hay de dónde bajar.

**El programa ya existe** desde el 25 de diciembre ([pasos](../app/README.md#probar-el-arreglo)). Cambia solo los textos que lee el modelo, en una capa propia; los servidores siguen intactos. Todavía no hay ningún arreglo elegido.

**Lo que el protocolo no detallaba,** decidido antes de escribir el arreglo y de abrir las tareas reservadas:
- **Fallo técnico:** la corrida se cortó, o respondió mal después de que un servicio fallara. Aplicada a las 64 corridas principales, esta regla señala las mismas 4 que se apartaron a mano.
- **Si una corrida falla así dos veces,** se deja fuera en las dos versiones, para que ambas se cuenten sobre las mismas tareas.
- **Quién va primero se alterna** entre una tarea y la siguiente.

**Ensayo del programa** (25 dic, 14:14). Dos tareas piloto con un cambio neutro: una frase más en `air_quality`, una herramienta que esas tareas no usan. **No es evidencia.** Sirvió para comprobar que el texto llega al modelo: su primera decisión recibió 7 tokens más. También dejó un aviso: en q01, con la misma semilla, el modelo acertó con los textos originales y falló por 0,1 °C con los otros. **Cualquier cambio de texto mueve algún resultado,** y por eso el protocolo pide que los tropiezos bajen a la mitad y no se conforma con una diferencia pequeña.

## Cómo se cuenta

- Conteos ("7 de 12"), no porcentajes ni pruebas de significancia: la muestra es pequeña.
- Toda ejecución descartada se lista con su motivo. Solo se descarta por fallo técnico ajeno a la decisión, como un servicio caído.
- Los resultados crudos se publican con alias.
