# Revisión del experto

Las reglas están en el [protocolo 1.3](../protocol/protocol-1.3.md). El experto es la persona responsable del proyecto, que trabaja con agentes de IA. **El comentario es suyo, palabra por palabra;** el asistente solo lo redacta mejor y él aprueba la redacción.

Los conteos salen de las 60 ejecuciones válidas de las tareas principales. En total hay 271 tropiezos; estas 7 causas suman 264. Los otros 7 son fallos sueltos.

| Caso | Herramienta | Qué pasó | Veces | Ejecuciones | De ellas, con respuesta incorrecta |
|---|---|---|---|---|---|
| 1 | `geocode` y `geocoding` | Usó la casilla de una en la otra | 149 | 28 | 0 |
| 2 | `weather_forecast` | Los días u horas pedidos no llegaban a la fecha | 36 | 20 | 5 |
| 3 | `weather_forecast` | Puso fecha u hora en casillas que no la admiten | 8 | 1 | 1 |
| 4 | `weather_forecast` | Inicio sin fin, o fechas junto con días u horas | 21 | 11 | 4 |
| 5 | `weather_forecast` | No dijo qué dato quería, o lo pidió por día y era por hora | 31 | 11 | 5 |
| 6 | `find_nearby_pois` | Buscó demasiado cerca o pasó el máximo | 7 | 5 | 1 |
| 7 | `geocode` y `geocoding` | El texto buscado no dio resultados | 12 | 9 | 2 |

Se recalculan con `node article/check-numbers.ts causes`. Una ejecución puede tener varias causas, así que las dos últimas columnas no se suman. Una respuesta incorrecta puede deberse a otra cosa.

## Caso 1. Dos buscadores de lugares

- **Lo que lee la IA:** `geocode`: *"Converts a place name or address into coordinates using OpenStreetMap."* Casilla `query`: *"Place name or address"*. `geocoding`: *"Search for locations worldwide by place name or postal code."* Casilla `name`: *"Place name or postal code to search for."*
- **Comentario** (26 dic, 00:09, antes del protocolo): «En ese caso, primer caso, yo podría usarlo a cualquiera de los dos y no habría problema. […] elijo uno. Si hay respuesta positiva, ya ahí queda, y si no, pruebo la otra. […] O en sí no debería haber 2 herramientas, debería haber solo una, y que una sea fallback de la otra, porque hacen prácticamente lo mismo.»
- **Redacción, por aprobar:** Las dos hacen prácticamente lo mismo, así que usaría cualquiera y, si no me sirve, probaría la otra. Debería haber una sola herramienta, con la otra como respaldo.

## Caso 2. Días de pronóstico

- **Lo que lee la IA:** `forecast_days`: *"Days to forecast, starting today."*
- **Comentario** (26 dic, 00:53, antes del protocolo): «Eso parece un rango de tiempo. O sea, vas a pronosticar tiempo desde hoy hasta el 29, pero yo solo quiero saber el 29. […] O sea, el problema es la descripción. […] Si yo no lo entiendo, claro, no lo va a entender la IA.»
- **Redacción, por aprobar:** No se entiende. Parece un rango, de hoy al 29, y yo solo quiero el 29. El problema es la descripción: si yo no la entiendo, la IA tampoco.

## Caso 3. Fecha y hora

- **Lo que lee la IA:** `start_date` y `end_date`: *"Date in YYYY-MM-DD format."* `start_hour` y `end_hour`: *"Timestamp YYYY-MM-DDTHH:MM; hourly-precision alternative to start_date/end_date."*
- **Comentario** (26 dic, 00:34, antes del protocolo, al ver una tarjeta): «no se entiende bien los parámetros, el input […] debería ser una tool con un input que diga fecha y hora. Y pongo la fecha 30 de diciembre a las 15:26.»
- **Redacción, por aprobar:** No se entienden las casillas. Debería haber una que diga «fecha y hora», para poner directamente 30 de diciembre a las 15:26.

## Caso 4. Qué fechas van juntas

- **Lo que lee la IA:** `start_date` y `end_date`: *"Date in YYYY-MM-DD format."* `forecast_days`: *"Days to forecast, starting today."*
- **Comentario** (26 dic, por la mañana, después del protocolo 1.3; vale también para el caso 2): «Siempre te piden algo exacto de un día y las tools te dicen días que pronosticar empezando por hoy. Es muy repetitivo, ¿no? En los casos anteriores también ha sido así. […] las herramientas no se entienden bien, o sea, ya es un error muy estúpido poner eso».
- **Redacción, por aprobar:** Siempre piden el dato de un día exacto y la herramienta habla de días que pronosticar empezando hoy. No se entiende bien, y es un error muy básico. Además, estos casos repiten lo mismo.

## Caso 5. Qué dato devuelve

- **Lo que lee la IA:** `hourly` y `daily` no traen explicación, solo la lista de valores posibles. `current`: *"Variables to return for the current time."*
- **Comentario:** pendiente.

## Caso 6. Hasta dónde buscar

- **Lo que lee la IA:** `radius_m`: *"Search radius in meters, default 1000"*. Máximo, 10000.
- **Comentario:** pendiente.

## Caso 7. Qué texto buscar

- **Lo que lee la IA:** `query`: *"Place name or address"*.
- **Comentario:** pendiente.
