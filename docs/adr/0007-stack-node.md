# ADR-0007: Una sola tecnología, Node.js

- **Estado:** Propuesta
- **Fecha:** 2026-12-24

## Contexto

Hay menos de cuatro días. El equipo no tiene Python, Node.js ni Git. Las dos herramientas propuestas en el [ADR-0004](0004-herramientas-de-terceros.md) son paquetes de Node.js.

## Decisión

Todo en Node.js con TypeScript: el bucle, el servidor de la silla y la instrumentación con el SDK de Sentry para Node. Interfaz en HTML y CSS sin framework. Resultados en archivos JSON, sin base de datos. La demo pública es una página estática.

## Alternativas

| Opción | Por qué no |
|---|---|
| Python para el agente y Node.js para las herramientas | Dos entornos que instalar y mantener |
| Next.js con FastAPI | Mucha estructura para una sola página |
| Base de datos | Sobran archivos para unas cien ejecuciones |

## Consecuencias

- Una instalación y un lenguaje.
- La demo del jurado funciona sin servidor, modelo ni cuenta.
- Hay que comprobar que el SDK de Sentry cubre lo necesario con instrumentación manual.

## Cuándo revisarla

Si las herramientas elegidas cambian a otro lenguaje.
