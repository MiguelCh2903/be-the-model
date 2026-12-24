# Protocolo 1.0

**Congelado el 24 de diciembre de 2026,** antes de sortear las tareas y de la primera persona. Las huellas están en [`fingerprints.json`](fingerprints.json).

Estas son las reglas. El porqué y los ensayos están en [docs/experimento.md](../../docs/experimento.md). Una vez congelado, este archivo no se edita: un cambio pide una versión nueva y su motivo.

## Pregunta

Cuando el modelo tropieza en una decisión, ¿tropiezan también las personas con la misma información? ¿Y sirve eso para saber qué arreglar?

## Modelo

`qwen3.5:4b` en Ollama, cuantización Q4_K_M, digest `d8b0f5e9760c…`. Ventana de 32.768 tokens, hasta 8.192 por decisión. Semilla: 1000 × intento + turno. Hasta 15 decisiones por tarea.

## Tareas

| Grupo | Tareas | Semilla | Intentos | Cuándo |
|---|---|---|---|---|
| Principal | 12 | 20261226 | 5 | Después de congelar |
| Reservado | 12 | 20261227 | 3 por versión | Después de describir el arreglo |

- Las cuatro plantillas del segundo piloto, tres tareas de cada una: hora de llegada y temperatura, ciudad más cálida al alcance, hospital y farmacia más cercanos, ciudad más lluviosa.
- En español, con las 12 herramientas originales.
- Las reservadas se sortean al congelar y **nadie las abre**: solo se guarda su huella.

## Qué es tropezar

La herramienta rechaza la llamada, o responde sin el dato que hacía falta. Lo decide el código (`tool.check` y `moment.stumbled`) con los datos calculados de cada tarea, sin nada escrito a mano. Una decisión tropieza si tropieza alguna de sus llamadas. Un servicio caído no es un tropiezo, y lo que el código no puede juzgar tampoco cuenta como tal.

«Haría otra cosa» **no tiene veredicto:** se cuenta aparte y no entra en las proporciones. Lo que escriba la persona se publica, pero nadie lo interpreta como acierto o tropiezo.

## Elegir los momentos

1. El modelo hace las tareas principales y las trazas llegan a Sentry.
2. Una consulta de Sentry reúne las llamadas que tropezaron en el primer intento de cada tarea.
3. De cada tarea, el primer tropiezo con cada herramienta es un candidato.
4. El modelo repite cada candidato 20 veces con todo su contexto, el mismo día UTC. Entra si tropieza en 10 o más.
5. Se toman 5, y **como mucho 2 con la misma herramienta y la misma marca**, para no preguntar lo mismo varias veces. Si sobran, se sigue el orden del sorteo.
6. Si faltan, se sigue con el segundo intento de cada tarea, y así hasta el quinto.
7. Se añaden 3 momentos sin tropiezo, sorteados entre las decisiones del primer intento con todas sus llamadas en `ok`. También se repiten 20 veces y deben tropezar en menos de 10; si no, se toma el siguiente del sorteo.
8. Si no entra ninguno con tropiezo, se pasa al plan B.
9. El conteo de los archivos locales debe coincidir con el de Sentry.

**El sorteo** ordena por el SHA-256 de «semilla, ejecución y decisión». El nombre de la ejecución no existe hasta que corre, así que nadie puede elegir quién sale primero. Lo calcula `npm run summary -- main`.

## Escribir las tarjetas

- **Encargo:** lo que hacía falta en ese momento, en una frase.
- **Datos:** solo lo que el modelo tenía delante. Lo que dice la herramienta sobre lo que hay que elegir se traduce literalmente, entre «comillas», sin añadir avisos.
- **Opciones:** lo que el modelo pidió 2 veces o más en sus 20 repeticiones, agrupado, hasta 4. Si ninguna sirve, se añade una que sí y se declara. Además, «Haría otra cosa».
- El orden de las tarjetas y de las opciones se sortea para cada persona.
- El modelo responde cada tarjeta 20 veces.
- Las huellas de las tarjetas se guardan antes de la primera persona. Después no se tocan.

## Participantes

- Personas adultas, voluntarias, con alias. Meta: 5. Mínimo: 2.
- 8 tarjetas cada una. No saben qué hizo el modelo ni qué se busca hasta terminar.
- Quien desarrolla y quien ya vio tarjetas de prueba no participan.
- Cuentan **todas** las sesiones hasta el sábado 26 a las 12:00 de Lima. Si alguien para antes, cuentan las tarjetas que respondió.

## Comparar

Las personas se comparan con **el modelo que vio la misma tarjeta**.

- El modelo tropieza en un momento si lo hace en la mitad o más de sus respuestas con veredicto.
- Las personas tropiezan si lo hace la mitad o más, y **al menos dos**.
- Con menos de 2 respuestas de personas con veredicto, el momento queda sin conclusión.
- Junto a cada conteo se dice cuántas opciones de la tarjeta tropiezan, porque elegir al azar también falla.

| ¿Quién tropieza? | Por dónde se empieza |
|---|---|
| Los dos | La descripción o el diseño de la herramienta |
| Solo el modelo | Las instrucciones del agente o el modelo |
| Solo las personas | La tarjeta |
| Nadie, pero el modelo sí con todo su contexto | Cómo le llega la información |
| Nadie | Nada que arreglar ahí |

## Probar el arreglo

1. Se arregla un solo momento. Primero los de «los dos»; entre ellos, el que más tropiece con todo el contexto.
2. Un solo cambio, escrito antes de probarlo.
3. El modelo hace las 12 tareas reservadas, 3 intentos con cada versión, el mismo día, con las mismas semillas y alternando las versiones.
4. Se cuentan las ejecuciones, de 36, con algún tropiezo en la herramienta arreglada.
5. **Funcionó** si bajan a la mitad o menos y las respuestas correctas no bajan en más de 2.
6. Si antes del cambio tropiezan menos de 4 ejecuciones, no se puede concluir.
7. Se publica el resultado, también si no mejora.

El arreglo **no** se mide en los mismos momentos que lo inspiraron: ya son conocidos, y otro día «7 días de pronóstico» significa otras fechas.

## Qué se descarta

Solo los fallos técnicos ajenos a la decisión: servicio caído, contexto lleno o una respuesta que Ollama no pudo leer. Se repite una vez con la misma semilla y se publican las dos.

## Cómo se cuenta

Conteos («7 de 12»), sin porcentajes ni pruebas de significancia. Tokens y costo de las personas quedan vacíos.

## Qué se puede añadir sin cambiar de versión

La forma de probar un arreglo, la demo y el artículo. No se tocan el bucle, las marcas, el verificador ni la regla de tropiezo.
