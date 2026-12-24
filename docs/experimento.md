# Experimento

**Versión 0.3, borrador.** Se congela como 1.0 antes de la primera sesión real ([ADR-0006](adr/0006-protocolo-congelado.md)). Los números de esta página son una propuesta.

| Versión | Fecha | Qué cambió y por qué |
|---|---|---|
| 0.1 | 24 dic | Primer piloto |
| 0.2 | 24 dic | Tareas de varios pasos, porque las primeras eran demasiado fáciles |
| 0.3 | 24 dic | El verificador admite hasta dos letras de error en la palabra `RESPUESTA`. Se cambió **después** de ver el segundo piloto |

## Pregunta

Con la misma información y las mismas herramientas, ¿en qué paso se separan una persona y el modelo, y qué dice eso sobre lo que hay que arreglar?

## Tareas

Tres grupos que no se mezclan:

| Grupo | Tareas | Para qué | Quién las ve |
|---|---|---|---|
| Piloto | 6 | Ajustar dificultad y encontrar errores de la aplicación | Quien desarrolla |
| Principal | 12 | Comparar persona y modelo | Participantes y modelo |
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

**Respuesta correcta.** La calcula el código, con una tolerancia definida antes de correr. Nunca la decide un modelo.

## Condiciones iguales

Persona y modelo reciben lo mismo: instrucciones del sistema, descripciones de herramientas, texto íntegro de cada resultado, límite de pasos e idioma del encargo. La persona no puede buscar nada fuera de la página.

**Diferencias inevitables, que se declaran:**
- La persona usa un formulario; el modelo escribe la llamada.
- El modelo puede pedir varias herramientas en un mismo turno; la persona, una. El límite de 15 turnos le aprieta más a ella.
- La persona aprende de una tarea a otra; el modelo empieza de cero.
- La persona trae conocimiento propio del mundo. También el modelo, pero distinto.

## Participantes

- De 3 a 5 personas adultas, con 6 tareas cada una (unos 20 minutos), en orden aleatorio y repartidas para que cada tarea principal la hagan al menos dos personas cuando sea posible.
- **A ciegas:** no saben qué se busca ni dónde podría fallar el sistema.
- Quien diseñó el proyecto conoce una trampa posible (el orden de las coordenadas), así que **no participa** en la muestra. Puede aparecer en el video, declarado como demostración.
- Consentimiento y privacidad: [ADR-0008](adr/0008-participantes-y-privacidad.md).

## Modelo

- Cada tarea se repite 5 veces, con la configuración fija y anotada.
- El modelo se elige con las tareas piloto, antes de ver cualquier dato de participantes ([ADR-0002](adr/0002-modelo-local.md)).

## Qué se mide

| Medida | Persona | Modelo |
|---|---|---|
| Acierto, por código | Sí | Sí |
| Llamadas a herramientas y errores | Sí | Sí |
| Tiempo decidiendo y tiempo esperando herramientas | Sí | Sí |
| Tokens | **Vacío** | Sí |
| Costo | **Vacío** | Cero de API por ser local; se aclara si Sentry muestra una estimación |

**Paso decisivo.** El primer paso tras el cual la respuesta correcta ya no se apoya en los datos obtenidos. Dos caminos distintos no son un error por sí mismos: solo importa la separación que cambia el resultado.

## Diagnóstico

Para cada tarea principal:
- El modelo **falla** si se equivoca en 3 o más de sus 5 intentos.
- La persona **falla** si se equivoca la mitad o más de quienes la hicieron.

El cruce da uno de los cuatro casos. El arreglo se elige por el caso más frecuente que no sea "ninguno falla". Si hay empate, se empieza por "fallan los dos".

## Comprobar el arreglo

1. Un solo cambio, descrito antes de probarlo.
2. El modelo repite el grupo principal y después hace el reservado, con la versión anterior y la nueva.
3. Se publica el resultado aunque no mejore.

## Cómo se cuenta

- Conteos ("7 de 12"), no porcentajes ni pruebas de significancia: la muestra es pequeña.
- Toda ejecución descartada se lista con su motivo. Solo se descarta por fallo técnico ajeno a la decisión, como un servicio caído.
- Los resultados crudos se publican con alias.
