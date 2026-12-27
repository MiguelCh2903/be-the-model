# ADR-0014: Las tarjetas se rehacen antes de la primera persona

- **Estado:** Reemplazada por el [ADR-0015](0015-un-experto-revisa-los-fallos.md), antes de usarse. La persona responsable la había pedido el 26 de diciembre.
- **Fecha:** 2026-12-26

## Contexto

Las 8 tarjetas del protocolo 1.0 estaban selladas y el modelo ya las había respondido. Al revisarlas, la persona responsable señaló que varias preguntaban lo mismo y que las opciones no mostraban qué se pedía. Todavía no había participado nadie.

Además, la confusión entre `geocode` y `geocoding`, que ocupaba cuatro tarjetas, no cambia el resultado: pasó en 28 de las 60 corridas principales y las 28 acabaron bien.

## Decisión

Rehacer las tarjetas con el [protocolo 1.2](../../experiment/protocol/protocol-1.2.md): 7 en vez de 8, una sola por tipo de fallo y con la petición completa en cada opción.

## Alternativas

| Opción | Por qué no |
|---|---|
| Dejarlas y darles menos peso en el artículo | Son la parte central. Gastaría el tiempo de las personas en preguntas repetidas |
| Solo quitar las repetidas | Quedarían dos tipos de fallo sin preguntar y las etiquetas seguirían sin entenderse |
| Dejar probar otra vez cuando la herramienta falla | Es como trabaja un agente, pero obliga a cambiar el bucle congelado. La tarjeta de China ya pregunta qué hacer tras un fallo |
| Unir las dos herramientas en una, con respaldo | Es mejor diseño, pero son de dos servidores ajenos y el choque es el hallazgo ([ADR-0004](0004-herramientas-de-terceros.md)). Va como recomendación en el artículo |

## Consecuencias

- Cada tarjeta pregunta algo distinto y aparecen tres herramientas en vez de concentrarse en una.
- **Resta rigor:** se cambió después de ver las respuestas del modelo. Se declara en el protocolo y en el artículo, y se publica lo anterior.
- El modelo tiene que responder 120 veces más.
- La tabla de momentos del artículo y su comprobador hay que actualizarlos.

## Cuándo revisarla

No se revisa: en cuanto responda la primera persona, las tarjetas ya no se tocan.
