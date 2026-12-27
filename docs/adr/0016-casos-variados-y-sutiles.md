# ADR-0016: Los casos se cambian por fallos variados y sutiles

- **Estado:** Aceptada. La persona responsable pidió el cambio el 26 de diciembre y aprobó las reglas el 27, hacia las 16:00.
- **Fecha:** 2026-12-26
- **Cambia de:** [ADR-0015](0015-un-experto-revisa-los-fallos.md) los casos que se revisan. El experto sigue siendo uno.

## Contexto

Cuatro de los siete casos eran la misma herramienta del clima con la misma confusión de fechas. Al llegar al cuarto, la persona responsable los encontró repetitivos y el error, demasiado evidente. Pidió casos distintos entre sí, con opciones, donde la herramienta esté mal de una forma creíble, aunque haya que repetir fases.

## Decisión

Usar ocho casos sobre fallos reales y silenciosos de las mismas herramientas, comprobados con llamadas, y repetir con ellos las tareas del modelo y la prueba del arreglo ([protocolo 1.4](../../experiment/protocol/protocol-1.4.md)).

## Alternativas

| Opción | Por qué no |
|---|---|
| Seguir con los siete casos | Repiten la misma pregunta y no dan comentarios que valga la pena publicar |
| Estropear una herramienta a propósito | Habría que declararlo y se perdería lo mejor del proyecto: que nadie provocó los fallos |
| Instalar otras herramientas | Las actuales ya tienen fallos de sobra, y queda día y medio |

## Consecuencias

- Los casos se eligieron buscando textos que engañan. **No dicen con qué frecuencia falla un agente en general,** y así se declara.
- Las 60 corridas anteriores se conservan y se publican como primera parte.
- Las 12 tareas reservadas del protocolo 1.0 no sirven para estos casos. Se quedan cerradas y se sortean otras.
- Hacen falta tareas, verificador y marcas nuevas, en archivos aparte: los sellados no se tocan.

## Cuándo revisarla

El límite era tener las tareas nuevas corridas el domingo 27 a las 11:00. **Pasó sin cumplirse.** Límite nuevo, aprobado con el protocolo: el domingo a las 19:00. Si a esa hora no están completas, se publica con los casos y el arreglo del protocolo 1.3.
