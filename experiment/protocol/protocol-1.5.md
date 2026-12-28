# Protocolo 1.5

**Del 27 de diciembre de 2026, por la noche.** Lo pidió la persona responsable al decir que se mejorara, después de leer la propuesta de medir un segundo arreglo ([ADR-0017](../../docs/adr/0017-un-segundo-arreglo.md)). Los detalles los escribió el asistente, y se sella antes de sortear las ciudades. Rigen los protocolos anteriores, que no se editan, salvo lo que dice esta página.

## Por qué

El primer arreglo no funcionó: 8 respuestas incorrectas de 36 con los textos originales y 17 con el nuevo. Las trazas muestran dos errores: dar `rain_sum`, que deja fuera los chubascos, y sumar el día en GMT por no indicar la zona horaria. El primer texto no decía ninguna de las dos cosas.

## Qué cambia

**1. Un segundo texto,** en la misma herramienta, `weather_forecast` ([arreglo](../fixes/cases-reserved-2.json)). Dice las dos cosas y también qué campo usar para saber cuánto lloverá. El primero no lo decía. La [documentación de Open-Meteo](https://open-meteo.com/en/docs) dice que la zona horaria es obligatoria con los datos por día, y la herramienta no lo transmite.

**2. El texto se ensayó antes,** con ciudades de la primera prueba, que ya se conocían. Fueron tres redacciones, en el entorno `test`, con 5 o 6 corridas cada una: con las dos primeras el modelo elegía casi siempre el campo correcto, pero muchas veces no enviaba la zona horaria. Esos ensayos no cuentan como resultado.

**3. La prueba** usa 12 ciudades nuevas del caso de la lluvia, con la misma plantilla y las mismas reglas. Se sortean después de sellar el texto y nadie las mira hasta terminar. Son 3 intentos con los textos originales y 3 con el nuevo, el mismo día UTC, con las mismas semillas.

**4. El criterio no cambia. Funcionó** si las respuestas incorrectas bajan a la mitad o menos. Si con los textos originales hay menos de 4 incorrectas de 36, no se puede concluir.

**5. Se publica salga como salga,** junto con el primer resultado. No habrá un tercer intento para este concurso.

## Qué no cambia

El modelo, el bucle, las 12 herramientas, el verificador y la forma de contar y de repetir lo que falle por un servicio caído.

## Límites

- **Es un segundo intento,** escrito después de ver por qué falló el primero. Uno solo, acertado a la primera, sería una prueba más fuerte.
- **Son dos cambios a la vez,** el campo y la zona horaria. El resultado no dice cuánto aportó cada uno.
- **Solo prueba la pregunta de la lluvia.** El texto aconseja un campo para esa pregunta, así que no dice nada de las demás.
- **En las trazas,** `protocol.version` sigue diciendo `1.4`, porque lo escribe un archivo sellado. Estas corridas se distinguen por `task.set`: `cases-reserved-2-original` y `cases-reserved-2-fixed`.
