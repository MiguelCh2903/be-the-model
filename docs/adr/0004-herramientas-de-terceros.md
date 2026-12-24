# ADR-0004: Herramientas públicas de terceros, sin modificar

- **Estado:** Propuesta. Probadas en este equipo el 24 de diciembre: arrancan en Windows y permiten resolver las tareas piloto. Falta el visto bueno.
- **Fecha:** 2026-12-24

## Contexto

El prototipo usó herramientas propias escritas cuando ya se conocía una trampa con el orden de las coordenadas. Con ellas, cualquier fallo parecería plantado. El concurso valora hallazgos reales.

## Decisión

Usar servidores MCP publicados por otras personas, en una versión fija y sin tocar su código:

| Servidor | Aporta | Licencia | Requiere |
|---|---|---|---|
| [`ni-c/osm-mcp`](https://github.com/ni-c/osm-mcp) | Buscar lugares, rutas y puntos de interés | MIT | Node.js 24 o superior |
| [`cmer81/open-meteo-mcp`](https://github.com/cmer81/open-meteo-mcp) | Clima | MIT | Node.js 22 o superior |

Tampoco se eligen a mano las herramientas: se usa el grupo `essential` que define `osm-mcp` y las que `open-meteo-mcp` clasifica como *Core*.

## Alternativas

| Opción | Por qué no |
|---|---|
| Herramientas propias | Sospecha de fallo plantado |
| Un conjunto de pruebas académico | Tareas difíciles de explicar a participantes sin experiencia técnica |

## Consecuencias

- Si algo está mal diseñado, es un hallazgo real y se puede reportar a sus autores.
- `osm-mcp` recibe siempre las coordenadas como `"lat,lon"`, así que **el error de Estocolmo del prototipo probablemente no aparecerá**. Es el precio de hacerlo bien.
- Usan servicios públicos con límites: una petición por segundo y uso razonable.
- Son proyectos pequeños (10 y 76 estrellas al 24 de diciembre) y pueden tener fallos. Hay que revisar su código antes de ejecutarlos.
- El arreglo no puede modificar el servidor original. Se hará en una capa propia o en un aporte a sus autores, y se explicará.

## Cuándo revisarla

Si alguno no arranca en Windows o no permite responder las plantillas de tareas.
