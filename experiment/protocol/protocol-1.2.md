# Protocolo 1.2

> **No se selló ni se usó.** Lo reemplazó el [1.3](protocol-1.3.md) el mismo día. Sus 7 tarjetas están en `reference/draft-cards-1.2/`, y las del 1.0 volvieron a `experiment/moments/main*.json`, sin el prefijo `main-1.0`. Lo demás queda como se escribió.

**Del 26 de diciembre de 2026, de madrugada,** antes de la primera persona. Rigen el [protocolo 1.0](protocol-1.0.md) y el [1.1](protocol-1.1.md), que no se editan, salvo lo que dice esta página. Las huellas están en [`fingerprints.json`](fingerprints.json).

## Por qué

La persona responsable revisó las 8 tarjetas y no la convencieron. Tenía razón en dos cosas:

- **Se repetían.** Cuatro preguntaban casi lo mismo, cómo buscar una ciudad, y dos pedían el clima de la misma forma.
- **No se entendía qué se pedía.** «geocode, con name y count» no muestra lo que se envía, y en la tarjeta de México faltaba `geocode` con sus propias casillas.

Las tarjetas son la parte central del proyecto y cada persona las responde una sola vez, así que se corrigen ahora.

**Lo que hay que saber al leer los resultados:** el cambio se hizo **después** de ver qué respondió el modelo a las tarjetas del 1.0. No es un fallo técnico, que era el motivo previsto en el [ADR-0006](../../docs/adr/0006-protocolo-congelado.md). Para no elegir a gusto, los momentos salen del mismo sorteo con una sola regla cambiada. Las tarjetas anteriores y las 160 respuestas del modelo se conservan y se publican.

## Qué cambia

**1. Elegir los momentos.** Como mucho **1** con la misma herramienta y la misma marca; antes eran 2. Y una tarjeta de comparación no repite la pregunta de otra. El resto del sorteo es igual, con las repeticiones ya hechas el 24 de diciembre.

| Momento | Papel | Herramienta y marca | Tropieza con todo el contexto | Cambio |
|---|---|---|---|---|
| m08-1-a1 | Tropiezo | `geocode` rechazada | 15 de 20 | Opciones nuevas |
| m09-3-a1 | Tropiezo | `weather_forecast` sin el dato | 20 de 20 | Casillas una por una y una opción más |
| m03-1-a1 | Tropiezo | `geocode` sin el dato | 20 de 20 | **Ninguno** |
| m02-5-a2 | Tropiezo | `weather_forecast` rechazada | 18 de 20 | Entra |
| m11-3-a2 | Tropiezo | `find_nearby_pois` sin el dato | 12 de 20 | Entra |
| m07-3-a1 | Comparación | `find_nearby_pois` | 0 de 20 | Aclara desde dónde se busca |
| m04-2-a1 | Comparación | `geocode` | 4 de 20 | Etiquetas nuevas |

Salen m02-1-a1 y m09-1-a1, que repetían la pregunta de m08-1-a1, y m05-3-a1, que repetía la de m09-3-a1. Quedan **7 tarjetas**.

**2. Escribir las opciones.** La etiqueta muestra la petición: herramienta, casillas y valores. Si la tarjeta presenta dos herramientas, cada una aparece al menos una vez con sus propias casillas; si el modelo no lo pidió, se añade y se declara. Solo hizo falta en m08-1-a1.

En m09-3-a1 se añade pedir la **hora de inicio y la de fin**. Es la forma directa de decir «ese día a esa hora», la herramienta la admite y ninguna opción la ofrecía. La persona responsable la echó en falta al probar la tarjeta. El modelo nunca la pidió en sus 20 repeticiones.

Las herramientas que se llenan por casillas se presentan como un formulario, con una línea por casilla y el aviso de que se pueden dejar vacías. Eso es lo que declara el servidor: solo exige el lugar y, al buscar lugares cercanos, la categoría.

**3. Nombres.** Las tarjetas con el texto cambiado llevan `-v2`, para no mezclar sus respuestas con las del 1.0 en los archivos ni en Sentry.

**4. El modelo responde 20 veces** las seis tarjetas nuevas o cambiadas. En m03-1-a1 valen sus 20 respuestas del 25 de diciembre.

## Qué no cambia

- La regla de tropiezo, los plazos, la forma de comparar y la de probar el arreglo.
- Las tareas, el bucle, la página y el modelo. Por eso las trazas siguen diciendo `protocol.version` 1.0.
- El contexto de cada momento, idéntico al que tuvo el modelo.
- Las respuestas grabadas de las herramientas. Los pronósticos que dependen del día en que se piden, como «1 día», son todos del 24 de diciembre. Para las dos opciones añadidas se pidieron de nuevo dos ciudades de México y una fecha y hora fijas en Ufá, que no dependen de ese día.

## Dónde está lo anterior

En `experiment/moments/`, con el prefijo `main-1.0`. Sus huellas son las mismas que se guardaron el 25 de diciembre. Se cuentan con `npm run stumbles -- main-1.0`.

## Límites

- **Las dos tarjetas del clima se parecen:** en ambas funciona pedir inicio y fin. Quien lo descubra en la primera puede acertar la segunda.
- **En la farmacia (m07-3-a1) ninguna opción tropieza.** Está para que no todas las tarjetas tengan trampa y no mide nada por sí sola.
- **Las dos opciones añadidas suben las que funcionan:** de 1 de 3 a 2 de 4 en m08-1-a1, y de 1 de 5 a 2 de 6 en m09-3-a1. El modelo podría tropezar menos que antes solo por eso.
- **En m09-3-a1 se dice «a la hora en que llegas»** y no una hora. Ufá va una hora por delante de Samara, y sin ese dato es fácil calcular 15:26 en vez de 16:26. Esa cuenta no es lo que mide la tarjeta.
