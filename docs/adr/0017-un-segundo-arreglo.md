# ADR-0017: Se mide un segundo arreglo antes del cierre

- **Estado:** Aceptada. La persona responsable pidió mejorar la postulación el 27 de diciembre hacia las 23:10, después de leer la propuesta de medir un segundo arreglo.
- **Fecha:** 2026-12-27
- **Cambia de:** [ADR-0016](0016-casos-variados-y-sutiles.md) y el protocolo 1.4 la regla de no ajustar ni repetir el arreglo.

## Contexto

El primer arreglo no funcionó: 8 respuestas incorrectas de 36 antes y 17 después. Las bases del concurso piden contar qué salió mal **y cómo se arregló**. Además, el 27 de diciembre se publicó [otra postulación con la misma idea](https://dev.to/yarra_vivek/i-gave-a-human-my-ai-agents-job-they-both-said-10-the-answer-was-24-5676) y un arreglo que sí funcionó.

Las trazas del primer intento dicen por qué falló, y el artículo ya anunciaba qué texto habría que probar después.

## Decisión

Medir un segundo texto con las mismas reglas de conteo y 12 ciudades nuevas ([protocolo 1.5](../../experiment/protocol/protocol-1.5.md)). El primer resultado se mantiene publicado, y el segundo se publica salga como salga.

## Alternativas

| Opción | Por qué no |
|---|---|
| Dejarlo como está | Falta la parte de «cómo se arregló», que piden las bases |
| Repetir con las mismas ciudades | Ya se conocen: no probaría nada nuevo |
| Cambiar el título y el texto sin medir | No aporta ningún dato |

## Consecuencias

- El artículo cuenta los dos intentos, en orden, y dice que el segundo se escribió después de ver el primero.
- Un segundo intento tiene más probabilidades de salir bien por azar. Por eso se fija antes de correr que **no habrá un tercero** para este concurso.
- La medición termina antes del cierre, el 28 a las 2:59. Después no se edita la publicación.

## Cuándo revisarla

Si a la 1:45 las corridas no han terminado, el artículo se queda con el primer resultado y dice que el segundo no se llegó a medir completo.
