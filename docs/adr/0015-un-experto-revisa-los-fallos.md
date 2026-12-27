# ADR-0015: Un experto humano revisa los fallos

- **Estado:** Aceptada. La persona responsable lo propuso y lo confirmó el 26 de diciembre.
- **Fecha:** 2026-12-26
- **Reemplaza a:** [ADR-0011](0011-decisiones-en-tarjetas.md) y [ADR-0014](0014-rehacer-las-tarjetas.md)

## Contexto

Las tarjetas se rehicieron y siguieron sin entenderse. El plan dependía además de reunir a varias personas el mismo día. Al probar los prototipos, la persona responsable hizo justo lo que se buscaba: se puso en el lugar del modelo y señaló qué explicación no se entendía y por qué.

## Decisión

Una persona experta revisa todas las causas de fallo del modelo. Con sus comentarios se corrigen los textos de una herramienta, y se mide si el modelo falla menos ([protocolo 1.3](../../experiment/protocol/protocol-1.3.md)).

El experto es la persona responsable. El asistente de IA redacta sus comentarios, pero no opina en su lugar.

## Alternativas

| Opción | Por qué no |
|---|---|
| Varias personas con tarjetas | Las tarjetas no se entendían y quedaba menos de medio día para reunir a la gente |
| Que el asistente de IA haga de experto | No es una persona y ya conoce los fallos. Presentarlo como experto humano sería falso |
| Un formulario para varias personas | Es viable, pero añade tiempo y no cambia la prueba principal, que es medir el arreglo |

## Consecuencias

- El plan deja de depender de terceros.
- El artículo pasa de «las personas también fallan» a «me senté en el lugar de mi modelo».
- **Se pierde la comparación entre personas y modelo.** No se puede afirmar que a otros les pase lo mismo.
- Las tarjetas, su página y sus respuestas quedan como trabajo previo, y así se cuentan.

## Cuándo revisarla

Si sobra tiempo y varias personas quieren responder el mismo cuestionario, con un protocolo nuevo.
