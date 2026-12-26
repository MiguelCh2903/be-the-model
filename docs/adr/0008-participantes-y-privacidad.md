# ADR-0008: Participantes con alias y consentimiento

- **Estado:** Aceptada. El 25 de diciembre la persona responsable aprobó el aviso y que las respuestas se publiquen sin nombre.
- **Fecha:** 2026-12-24

## Contexto

Las decisiones de los participantes se envían a Sentry y se publican. Probablemente sean familiares o amistades. Además, si saben qué se busca, el resultado deja de valer.

## Decisión

- Solo personas adultas y voluntarias.
- Se identifican como `p1`, `p2`… La relación entre alias y persona no se escribe en el proyecto.
- Antes de empezar leen y aceptan un aviso breve.
- No se graba voz, imagen ni ubicación. El video usa pantalla, no rostros, salvo permiso aparte.
- Pueden parar o pedir que se borre su sesión hasta el momento de publicar.
- Al terminar se les explica de qué trataba.

**Aviso propuesto**

> Vas a hacer el papel de una inteligencia artificial durante unos minutos. Guardaremos lo que elijas o escribas en esta página y cuánto tardas, con un alias y sin tu nombre. Se publicará en un artículo. No escribas datos personales. Puedes parar cuando quieras. Al final te contamos qué estábamos probando.

## Alternativas

| Opción | Por qué no |
|---|---|
| Usar nombres reales | No aporta nada y no se puede deshacer |
| Contar el objetivo desde el principio | Cambia lo que harán |
| Participar solo quien desarrolla | Conoce el diseño y es una sola persona |

## Consecuencias

- El aviso no dice qué se busca, pero sí qué se guarda y qué se publica.
- El título puede decir "mi familia" solo si es cierto y están de acuerdo.
- Los textos de cada sesión se revisan antes de publicar por si alguien escribió datos personales.

## Cuándo revisarla

Si participa alguien fuera del círculo cercano o se quiere mostrar a una persona en el video.
