# ADR-0003: Un solo bucle con dos ocupantes

- **Estado:** Propuesta
- **Fecha:** 2026-12-24

## Contexto

Si la persona usara una aplicación y el modelo otra, una diferencia entre trazas podría venir del programa y no de quien decide.

## Decisión

Un único bucle propio y pequeño. Pide decisiones a una interfaz llamada **silla**, que tiene dos implementaciones: el modelo local y una página web para la persona. El bucle ejecuta las herramientas y crea los spans en ambos casos.

## Alternativas

| Opción | Por qué no |
|---|---|
| Un framework de agentes | Esconde el contexto real y es difícil sentar a una persona dentro |
| Dos aplicaciones | Rompe la comparación |
| Que la persona comente trazas del modelo | Opinar después no es decidir con la misma información |

## Consecuencias

- La comparación es limpia y las trazas tienen la misma forma.
- Hay que instrumentar a mano, cosa que Sentry documenta.
- La página debe mostrar exactamente el texto que recibe el modelo, aunque sea feo. Embellecerlo sería una ventaja injusta. **Cambia con el [ADR-0011](0011-decisiones-en-tarjetas.md):** la tarjeta resume, el texto íntegro queda a un clic y el modelo también responde la tarjeta.

## Cuándo revisarla

Si el bucle propio crece demasiado o impide usar las herramientas elegidas.
