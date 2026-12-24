# ADR-0005: Cómo aparece la persona en Sentry

- **Estado:** Propuesta. El 24 de diciembre se vio en Sentry una decisión de prueba: modelo `human`, sin tokens y con el costo vacío. Falta mirar el panel "Models" y el visto bueno.
- **Fecha:** 2026-12-24

## Contexto

La imagen más memorable del proyecto sería una persona junto a un modelo en el panel "Models" de Sentry. Pero una persona no consume tokens ni tiene precio de API, y un número inventado podría descalificar el trabajo.

## Decisión

Cada decisión de la persona es un span `gen_ai.chat` con `gen_ai.request.model` igual a `human`. Los campos de tokens y costo **se dejan sin enviar**. El atributo `seat.occupant` permite separar a ambos en cualquier consulta.

## Alternativas

| Opción | Por qué no |
|---|---|
| Estimar tokens a partir de lo que escribe | Número inventado |
| Calcular un costo por hora de trabajo | Gracioso, pero también inventado |
| Usar un tipo de span propio | No saldría en los paneles de agentes |
| Registrarla como herramienta | Es el papel contrario y [ya se ha hecho](https://dev.to/teo_furlan/my-agents-trace-blamed-the-human-for-48-seconds-the-gpu-did-it-4lgc) |

## Consecuencias

- Las dos trazas se leen igual y se comparan en una sola vista.
- El artículo debe aclarar que `human` no es un modelo.
- Los totales de tokens incluyen solo al modelo; se separan los entornos para no confundir.
- La postulación cumple el requisito de tokens gracias a las ejecuciones del modelo real.

## Cuándo revisarla

Si Sentry descarta estos spans o los muestra de forma engañosa.
